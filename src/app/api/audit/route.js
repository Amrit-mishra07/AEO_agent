import { NextResponse } from 'next/server';
import { saveReport } from '@/lib/archive';
import { findReport, recentReports } from '@/lib/report-store';
import { reserveAudit } from '@/lib/usage';
import { viewer, protectedApp } from '@/lib/audit-access';
import { 
  createAudit, 
  updateAudit, 
  updateAuditStage,
  addPages, 
  addSEOIssues, 
  addSchemaGaps, 
  addCitations,
  addContentScores, 
  addFixes,
  countActiveAudits,
  findRecentCompletedAudit
} from '@/lib/db';
import { withGeminiApiKey } from '@/lib/gemini';
import { crawlSite, validateSafeUrl } from '@/lib/crawler';
import { analyzeSEO } from '@/lib/seo-analyzer';
import { analyzeSchemas } from '@/lib/schema-analyzer';
import { scoreContentExtractability } from '@/lib/content-scorer';
import { generateLlmsTxt } from '@/lib/llmstxt-generator';
import { probeCitations } from '@/lib/citation-probe';
import { generateFixes } from '@/lib/fix-generator';
import { 
  calculateOverallScore, 
  calculateTechnicalReadinessScore, 
  calculateVisibilityScore, 
  formatScore 
} from '@/utils/scoring';
import { withTimeout } from '@/utils/timeout';

// In-memory sliding-window IP rate limiter
const ipRequestHistory = new Map();
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 5;

// Concurrency limiter across runtime instance
let activeAuditsCount = 0;
const MAX_CONCURRENT_AUDITS = 2;

function getActiveAuditsCount() {
  try {
    const dbCount = countActiveAudits();
    return Math.max(dbCount, activeAuditsCount);
  } catch {
    return activeAuditsCount;
  }
}

function checkRateLimit(ip) {
  const now = Date.now();

  // Prune expired IPs if history grows large
  if (ipRequestHistory.size > 500) {
    for (const [key, timestamps] of ipRequestHistory.entries()) {
      if (timestamps.every(t => now - t >= RATE_LIMIT_WINDOW_MS)) {
        ipRequestHistory.delete(key);
      }
    }
  }

  const timestamps = (ipRequestHistory.get(ip) || []).filter(t => now - t < RATE_LIMIT_WINDOW_MS);
  
  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }
  
  timestamps.push(now);
  ipRequestHistory.set(ip, timestamps);
  return true;
}

function getClientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return request.headers.get('x-real-ip') || '127.0.0.1';
}

// GET: list audits or get single audit
export async function GET(request) {
  const owner = viewer(request.headers, true);
  if (!owner) {
    return NextResponse.json({ error: 'Sign in to access your audits.' }, { status: 401 });
  }

  const searchParams = request.nextUrl.searchParams;
  const id = searchParams.get('id');
  if (id) {
    const audit = await findReport(id, owner);
    if (!audit) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(audit);
  }
  return NextResponse.json(await recentReports(owner));
}

// POST: create and run audit
export async function POST(request) {
  // 1. Optional API key authentication if configured
  const owner = viewer(request.headers, true);
  if (!owner) {
    return NextResponse.json({ error: 'Sign in to access your audits.' }, { status: 401 });
  }

  // 2. Sliding window IP rate limiter
  const clientIp = owner === 'operator' ? getClientIp(request) : owner;
  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Maximum 5 audits per 10 minutes per account or operator IP.' },
      { status: 429 }
    );
  }

  const invalid = error => NextResponse.json({ error }, { status: 400 });
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return invalid('Expected an application/json request.');
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) return invalid('Expected a JSON object.');
  if (typeof body.url !== 'string' || !body.url.trim()) return invalid('URL is required');

  const { keywords: queries = [], forceRefresh = false } = body;
  if (!Array.isArray(queries) || queries.length > 5 || queries.some(q => typeof q !== 'string' || !q.trim())) {
    return invalid('Provide up to five nonempty text queries.');
  }
  if (typeof forceRefresh !== 'boolean') return invalid('forceRefresh must be a boolean.');
  if ([body.apiKey, body.geminiApiKey].some(key => key !== undefined && typeof key !== 'string')) {
    return invalid('The Gemini API key must be text.');
  }
  const url = body.url.trim();
  const keywords = [...new Set(queries.map(q => q.trim()))];
  const effectiveApiKey = request.headers.get('x-gemini-api-key')?.trim() || body.apiKey?.trim() || body.geminiApiKey?.trim();

  const hasGemini = Boolean(effectiveApiKey || process.env.GEMINI_API_KEY);
  if (keywords.length && !hasGemini) {
    return invalid('Add a Gemini key in Options to test queries, or remove the queries for a technical audit.');
  }

  // Early SSRF check
  const safety = await validateSafeUrl(url);
  if (!safety.valid) {
    return NextResponse.json({ error: `Disallowed URL: ${safety.reason}` }, { status: 400 });
  }

  if (!forceRefresh && hasGemini) {
    const cachedAudit = findRecentCompletedAudit(url, 7, keywords, owner);
    if (cachedAudit) {
      return NextResponse.json({
        id: cachedAudit.id,
        status: 'completed',
        stage: 'completed',
        isCached: true
      }, { status: 200 });
    }
  }

  // The crawler and database share the same capacity regardless of who pays for Gemini.
  if (getActiveAuditsCount() >= MAX_CONCURRENT_AUDITS) {
    return NextResponse.json(
      { error: 'Server capacity reached. A maximum of 2 audits can run simultaneously. Please retry shortly.' },
      { status: 429 }
    );
  }

  if (protectedApp()) {
    try {
      if (!await reserveAudit(owner)) {
        return NextResponse.json({ error: 'Daily audit limit reached. Your allowance resets at 00:00 UTC.' }, { status: 429 });
      }
    } catch {
      return NextResponse.json({ error: 'Could not check your daily allowance. Try again shortly.' }, { status: 503 });
    }
  }
  const audit = createAudit(url, keywords, owner);
  const auditId = audit.id;
  
  // Start the audit process (don't await — let it run asynchronously, scoped with user key if provided)
  const auditExecution = effectiveApiKey
    ? withGeminiApiKey(effectiveApiKey, () => runAudit(auditId, url, keywords, hasGemini))
    : runAudit(auditId, url, keywords, hasGemini);

  auditExecution.catch(err => console.error('Could not save audit failure', auditId, err));

  return NextResponse.json({ id: auditId, status: 'running', stage: 'pending' }, { status: 201 });
}

async function completeAudit(id, fields) {
  const report = updateAudit(id, fields);
  try {
    await saveReport(report);
  } catch {
    // A storage outage should not invalidate a completed local report.
    console.error('Could not archive completed report', id);
  }
}

async function runAudit(auditId, url, keywords, hasGemini) {
  activeAuditsCount++;
  try {
    updateAudit(auditId, { status: 'running', current_stage: 'crawl' });
    
    // Step 1: Crawl the site (with SSRF protection & timeout guards)
    const pages = await crawlSite(url, { maxPages: 10, maxDepth: 1 });
    if (!pages.length) {
      updateAudit(auditId, {
        status: 'failed', current_stage: 'failed',
        error_message: 'No readable pages found. Check the URL and whether the site allows crawling.',
      });
      return;
    }
    addPages(auditId, pages);
    
    // Step 2: SEO Analysis
    updateAuditStage(auditId, 'seo');
    const seoResults = analyzeSEO(pages);
    addSEOIssues(auditId, seoResults.issues);
    const seoScore = formatScore(seoResults.overallScore);
    
    // Step 3: Schema Analysis
    updateAuditStage(auditId, 'schema');
    const schemaResults = analyzeSchemas(pages);
    addSchemaGaps(auditId, schemaResults.gaps);
    const schemaScore = formatScore(schemaResults.overallScore);
    
    if (!hasGemini) {
      const score = calculateTechnicalReadinessScore(seoScore, schemaScore);
      await completeAudit(auditId, {
        status: 'completed', current_stage: 'completed', cache_key: null,
        seo_score: seoScore, schema_score: schemaScore,
        technical_score: score, overall_score: score, completed_at: new Date().toISOString(),
      });
      return;
    }

    // Step 4: Content Scoring (LLM with partial saves & concurrency pool)
    updateAuditStage(auditId, 'content');
    let contentScore = null;
    let contentResults = null;
    try {
      contentResults = await withTimeout(
        scoreContentExtractability(pages, {
          onPageScored: async (scored) => {
            addContentScores(auditId, [scored]);
          }
        }),
        60000,
        null,
        'Content scoring'
      );
      if (contentResults && typeof contentResults.overallScore === 'number') {
        contentScore = formatScore(contentResults.overallScore);
      }
    } catch (e) {
      console.error('Content scoring failed:', e);
      contentScore = null;
    }
    
    // Step 5: Generate llms.txt
    updateAuditStage(auditId, 'llms_txt');
    let llmsTxt = '';
    try {
      const llmsResult = await withTimeout(
        generateLlmsTxt(url, pages),
        30000,
        { content: '' },
        'llms.txt generation'
      );
      llmsTxt = llmsResult?.content || '';
    } catch (e) {
      console.error('llms.txt generation failed:', e);
    }
    
    // Step 6: Empirical Citation Probing (Google Search Grounding)
    updateAuditStage(auditId, 'citation');
    let citationResults = null;
    const hasKeywords = keywords.length > 0;

    try {
      if (hasKeywords) {
        citationResults = await withTimeout(
          probeCitations(url, keywords, { pages }),
          45000,
          { results: [], summary: { citationRate: null, visibilityRate: null, timedOut: true } },
          'Citation probing'
        );
        if (citationResults?.results?.length > 0) {
          addCitations(auditId, citationResults.results);
        }
      }
    } catch (e) {
      console.error('Citation probing failed:', e);
    }
    
    // Step 7: Generate fixes
    updateAuditStage(auditId, 'fixes');
    try {
      const lowExtractabilityPages = (contentResults?.pageScores || [])
        .filter(p => !p.error && p.overallPageScore < 70)
        .map(p => ({
          pageUrl: p.url,
          pageData: pages.find(pg => pg.url === p.url) || {},
          feedback: p.feedback || {}
        }));

      const fixResults = await withTimeout(
        generateFixes({
          siteUrl: url,
          pages,
          seoIssues: seoResults.issues,
          schemaGaps: schemaResults.gaps,
          lowExtractabilityPages
        }),
        60000,
        { fixes: [] },
        'Fix generation'
      );

      if (fixResults?.fixes?.length > 0) {
        addFixes(auditId, fixResults.fixes);
      }
    } catch (e) {
      console.error('Fix generation failed:', e);
    }
    
    // Calculate decoupled scores
    const technicalScore = calculateTechnicalReadinessScore(seoScore, schemaScore, contentScore);
    const visibilityScore = calculateVisibilityScore(citationResults?.results);
    const incomplete = contentScore == null || contentResults?.pageScores?.some(page => page.error) ||
      (hasKeywords && (citationResults?.results?.length !== keywords.length || citationResults.results.some(c => c.status === 'failed' || c.isUngrounded)));
    const overallScore = calculateOverallScore(seoScore, schemaScore, contentScore, visibilityScore);
    
    // Update audit with complete results
    await completeAudit(auditId, {
      status: 'completed',
      ...(incomplete && { cache_key: null }),
      current_stage: 'completed',
      technical_score: technicalScore,
      visibility_score: visibilityScore,
      overall_score: overallScore,
      seo_score: seoScore,
      schema_score: schemaScore,
      content_score: contentScore,
      citation_score: visibilityScore,
      llms_txt: llmsTxt,
      completed_at: new Date().toISOString(),
    });
    
  } catch (error) {
    console.error('Audit failed:', error);
    updateAudit(auditId, { 
      status: 'failed', 
      current_stage: 'failed',
      error_message: error?.message || 'Pipeline execution failed'
    });
  } finally {
    activeAuditsCount = Math.max(0, activeAuditsCount - 1);
  }
}
