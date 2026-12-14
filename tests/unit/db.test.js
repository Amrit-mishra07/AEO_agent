import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { 
  setDB, 
  createAudit, 
  getAudit, 
  updateAudit, 
  updateAuditStage,
  cleanupStaleAudits,
  addPages, 
  addSEOIssues, 
  addSchemaGaps, 
  addCitations,
  addContentScores, 
  addFixes,
  findRecentCompletedAudit,
  listAudits
} from '@/lib/db';

describe('SQLite Database Operations (In-Memory)', () => {
  let memDb;

  beforeEach(() => {
    memDb = new Database(':memory:');
    memDb.pragma('foreign_keys = ON');
    setDB(memDb);
  });

  it('creates and retrieves an audit record with default stages', () => {
    const audit = createAudit('https://example.com', ['ai', 'agent']);
    expect(audit).toBeDefined();
    expect(audit.url).toBe('https://example.com');
    expect(audit.status).toBe('pending');
    expect(audit.current_stage).toBe('pending');

    const retrieved = getAudit(audit.id);
    expect(retrieved.id).toBe(audit.id);
    expect(retrieved.pages).toEqual([]);
    expect(retrieved.seo_issues).toEqual([]);
    expect(retrieved.schema_gaps).toEqual([]);
    expect(retrieved.content_scores).toEqual([]);
  });

  it('updates audit status and decoupled score fields', () => {
    const audit = createAudit('https://example.com', ['seo']);
    updateAudit(audit.id, {
      status: 'completed',
      overall_score: 88,
      technical_score: 85,
      visibility_score: 90,
      seo_score: 90,
      content_score: 85
    });

    const updated = getAudit(audit.id);
    expect(updated.status).toBe('completed');
    expect(updated.overall_score).toBe(88);
    expect(updated.technical_score).toBe(85);
    expect(updated.visibility_score).toBe(90);
    expect(updated.seo_score).toBe(90);
    expect(updated.content_score).toBe(85);
  });

  it('updates current stage dynamically', () => {
    const audit = createAudit('https://example.com', ['crawler']);
    updateAuditStage(audit.id, 'crawl');
    expect(getAudit(audit.id).current_stage).toBe('crawl');

    updateAuditStage(audit.id, 'content');
    expect(getAudit(audit.id).current_stage).toBe('content');
  });

  it('cleans up stale audits stuck in running state', () => {
    const audit = createAudit('https://stale.com', ['test']);
    updateAudit(audit.id, { status: 'running' });

    // Artificially age the audit record updated_at by 30 minutes
    memDb.prepare(`
      UPDATE audits 
      SET updated_at = datetime('now', '-30 minutes') 
      WHERE id = ?
    `).run(audit.id);

    const cleaned = cleanupStaleAudits(memDb, 15);
    expect(cleaned).toBe(1);

    const afterCleanup = getAudit(audit.id);
    expect(afterCleanup.status).toBe('failed');
  });

  it('stores and retrieves citations with type, sentiment, and competitors', () => {
    const audit = createAudit('https://example.com', ['analytics']);
    addCitations(audit.id, [
      {
        keyword: 'best product analytics',
        engine: 'Gemini (Google Search Grounded)',
        sourceUrl: 'https://example.com/docs',
        snippet: 'Example is recommended for product analytics.',
        citationType: 'grounded_citation',
        sentiment: 'recommended',
        competitors: ['mixpanel.com', 'amplitude.com']
      }
    ]);

    const retrieved = getAudit(audit.id);
    expect(retrieved.citations.length).toBe(1);
    const cite = retrieved.citations[0];
    expect(cite.target_query).toBe('best product analytics');
    expect(cite.citation_type).toBe('grounded_citation');
    expect(cite.sentiment).toBe('recommended');
    expect(JSON.parse(cite.competitors)).toContain('mixpanel.com');
  });

  it('stores and retrieves granular content scores', () => {
    const audit = createAudit('https://example.com', ['extractability']);
    const scores = [
      {
        url: 'https://example.com/about',
        overallPageScore: 82,
        scores: {
          firstSentenceAnswerability: 85,
          definitionClarity: 80,
          factSpecificity: 75,
          scannableStructure: 90,
          faqPresence: 70,
          citationReadiness: 90
        },
        feedback: { general: 'Good clarity' },
        suggestedImprovements: ['Add FAQ schema', 'Include dates']
      }
    ];

    addContentScores(audit.id, scores);

    const fullAudit = getAudit(audit.id);
    expect(fullAudit.content_scores.length).toBe(1);
    const cs = fullAudit.content_scores[0];
    expect(cs.page_url).toBe('https://example.com/about');
    expect(cs.first_sentence_answerability).toBe(85);
    expect(cs.scannable_structure).toBe(90);
    expect(cs.overall_page_score).toBe(82);
    expect(cs.feedback).toContain('Good clarity');
    expect(JSON.parse(cs.suggested_improvements)).toContain('Add FAQ schema');
  });

  it('persists generated fixes for schema gaps, seo issues, and page rewrites', () => {
    const audit = createAudit('https://example.com', ['fixes']);
    
    // Add page, seo issue, schema gap
    addPages(audit.id, [{ url: 'https://example.com/post', title: 'A Post' }]);
    addSEOIssues(audit.id, [{
      url: 'https://example.com/post',
      category: 'metadata',
      severity: 'warning',
      issue: 'Missing Meta Description'
    }]);
    addSchemaGaps(audit.id, [{
      pageUrl: 'https://example.com/post',
      schemaType: 'Article',
      status: 'missing',
      details: 'Missing Article schema'
    }]);

    // Apply fixes
    const fixes = [
      {
        type: 'schema',
        pageUrl: 'https://example.com/post',
        fix: {
          schemaType: 'Article',
          jsonLd: '{"@context":"https://schema.org","@type":"Article"}',
          instructions: 'Insert in head'
        }
      },
      {
        type: 'meta',
        pageUrl: 'https://example.com/post',
        fix: [{ type: 'description', suggested: 'Optimized meta description' }]
      },
      {
        type: 'content_rewrite',
        pageUrl: 'https://example.com/post',
        fix: { rewrittenContent: '# Restructured Post', changes: ['Clear first sentence'] }
      }
    ];

    addFixes(audit.id, fixes);

    const fullAudit = getAudit(audit.id);
    
    // Check schema fix
    expect(fullAudit.schema_gaps[0].generated_fix).toContain('"@type":"Article"');

    // Check meta fix
    expect(fullAudit.seo_issues[0].generated_fix).toContain('Optimized meta description');

    // Check page rewrite
    expect(fullAudit.pages[0].content_rewrite).toContain('# Restructured Post');
  });

  it('persists and retrieves error_message on audit failure', () => {
    const audit = createAudit('https://error-example.com', ['test']);
    updateAudit(audit.id, {
      status: 'failed',
      current_stage: 'failed',
      error_message: 'Crawl timed out: host unreachable'
    });

    const retrieved = getAudit(audit.id);
    expect(retrieved.status).toBe('failed');
    expect(retrieved.error_message).toBe('Crawl timed out: host unreachable');
  });

  describe('Seven-day audit cache', () => {
    function complete(url, keywords = []) {
      const audit = createAudit(url, keywords);
      addPages(audit.id, [{ url }]);
      updateAudit(audit.id, { status: 'completed', completed_at: new Date().toISOString() });
      return audit.id;
    }

    it('matches exact addresses and query sets even after 51 other runs', () => {
      const url = 'https://alpha.vercel.app/docs';
      const id = complete(url, ['plans', 'cost, per team']);
      updateAudit(id, { completed_at: new Date(Date.now() - 60000).toISOString() });
      for (let i = 0; i < 51; i++) complete('https://other.example/' + i);
      const queries = ['Cost, per team', 'plans'];
      expect(findRecentCompletedAudit('https://ALPHA.vercel.app:443/docs#top', 7, queries)?.id).toBe(id);
      expect(findRecentCompletedAudit(url)).toBeNull();
      expect(findRecentCompletedAudit(url, 7, ['plans', 'cost', 'per team'])).toBeNull();
      for (const other of ['https://bravo.vercel.app/docs', url + '/pricing', url + '?page=2', 'http://alpha.vercel.app/docs']) {
        expect(findRecentCompletedAudit(other, 7, queries)).toBeNull();
      }
    });

    it('accepts the seven-day boundary and rejects older or unsuccessful reports', () => {
      const url = 'https://example.com';
      const id = complete(url);
      for (const [age, hit] of [[604799, true], [604800, true], [604801, false]]) {
        memDb.prepare("UPDATE audits SET completed_at = datetime('now', ?) WHERE id = ?").run('-' + age + ' seconds', id);
        expect(Boolean(findRecentCompletedAudit(url))).toBe(hit);
      }
      for (const status of ['failed', 'running']) {
        updateAudit(id, { status, completed_at: new Date().toISOString() });
        expect(findRecentCompletedAudit(url)).toBeNull();
      }
    });

    it('keeps legacy empty reports out of cache and marks them failed in history', () => {
      const url = 'https://empty.example';
      const { id } = createAudit(url, []);
      updateAudit(id, { status: 'completed', overall_score: 100 });
      expect(findRecentCompletedAudit(url)).toBeNull();
      expect(listAudits()[0]).toMatchObject({ status: 'failed', overall_score: null });
    });
  });
});
