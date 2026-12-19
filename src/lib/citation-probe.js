import { generateGroundedSearch, generateContent, verifyUrlCitation } from './gemini.js';
import { getDomain } from 'tldts';

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Normalizes a URL or hostname to its Apex domain (e.g. blog.posthog.com -> posthog.com).
 * @param {string} urlOrHostname
 * @returns {string}
 */
export function getApexDomain(urlOrHostname) {
  // Include private suffixes so two projects on the same host stay distinct.
  return getDomain(urlOrHostname, { allowPrivateDomains: true }) || urlOrHostname;
}

/**
 * Extracts or resolves the effective apex domain from a citation source,
 * correctly handling Google Grounding redirect URLs where domain is stored in title.
 * @param {{ url?: string, title?: string }} src
 * @returns {string}
 */
export function resolveSourceDomain(src) {
  if (!src) return '';
  const url = src.url || '';
  const title = (src.title || '').trim();

  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'vertexaisearch.cloud.google.com' && parsed.pathname.startsWith('/grounding-api-redirect/')) {
      return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(title) ? getApexDomain(title) : '';
    }
    return getApexDomain(parsed.hostname);
  } catch {
    return '';
  }
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWordBoundary(text, word) {
  if (!text || !word) return false;
  const regex = new RegExp(`\\b${escapeRegex(word)}\\b`, 'i');
  return regex.test(text);
}

/**
 * Analyzes sentiment from the sentence contexts where the brand is mentioned.
 * @param {string} contextText
 * @returns {'recommended' | 'neutral' | 'criticized'}
 */
export function detectSentiment(contextText) {
  if (!contextText) return 'neutral';

  const positiveSignals = ['best', 'top', 'recommend', 'excellent', 'leader', 'preferred', 'popular', 'great', 'ideal', 'standout', 'strong'];
  const negativeSignals = ['expensive', 'drawback', 'limitation', 'struggle', 'lacks', 'downside', 'poor', 'complex', 'steep', 'issue', 'hard'];

  let positiveScore = 0;
  let negativeScore = 0;

  for (const word of positiveSignals) {
    if (containsWordBoundary(contextText, word)) positiveScore++;
  }
  for (const word of negativeSignals) {
    if (containsWordBoundary(contextText, word)) negativeScore++;
  }

  if (positiveScore > negativeScore) return 'recommended';
  if (negativeScore > positiveScore) return 'criticized';
  return 'neutral';
}

/**
 * Analyzes grounded search response against target site and query.
 * Distinguishes verified Grounded Citations, Brand Mentions, Sentiment, and Autonomous Competitors.
 * @param {object} groundedResult 
 * @param {string} siteUrl 
 * @param {string} keyword 
 * @returns {object}
 */
export function analyzeCitation(groundedResult, siteUrl, keyword) {
  const targetApex = getApexDomain(siteUrl);
  const brandName = targetApex.split('.')[0].toLowerCase();
  const text = groundedResult.text || '';

  let citationType = 'not_cited';
  let sourceUrl = null;
  let citationContext = null;

  // 1. Check if any grounded chunk matches the target apex domain
  const matchingSource = (groundedResult.sources || []).find(src => {
    return resolveSourceDomain(src) === targetApex;
  });

  if (matchingSource) {
    citationType = 'grounded_citation';
    sourceUrl = matchingSource.url;
  }

  // 2. Check if brand name or domain is mentioned with word boundaries in text synthesis
  const hasDomainMention = containsWordBoundary(text, targetApex);
  const hasBrandMention = brandName.length >= 3 && containsWordBoundary(text, brandName);

  if (!matchingSource && (hasDomainMention || hasBrandMention)) {
    citationType = 'brand_mention';
  }

  // 3. Extract relevant citation context snippet
  if (citationType !== 'not_cited') {
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    const matchingSentences = sentences.filter(s => {
      return containsWordBoundary(s, targetApex) || (brandName.length >= 3 && containsWordBoundary(s, brandName));
    });
    citationContext = matchingSource?.excerpt || matchingSentences.slice(0, 2).join(' ').trim();
  }

  // 4. Sentiment detection
  const sentiment = detectSentiment(citationContext);

  // 5. Unbiased Competitor Discovery from Grounding Metadata
  const utilityDomains = new Set(['google.com', 'wikipedia.org', 'youtube.com', 'reddit.com', 'twitter.com', 'x.com']);
  const competitors = [];
  const seenCompetitors = new Set();

  for (const src of (groundedResult.sources || [])) {
    const srcApex = resolveSourceDomain(src);
    if (srcApex && srcApex !== targetApex && !utilityDomains.has(srcApex) && !seenCompetitors.has(srcApex)) {
      seenCompetitors.add(srcApex);
      competitors.push(srcApex);
    }
  }

  return {
    citationType,
    isCited: citationType === 'grounded_citation' || citationType === 'brand_mention',
    sourceUrl,
    citationContext,
    sentiment,
    competitors
  };
}

// The model chooses links before it sees the audit target. Only check a link it supplied.
async function checkModelLink(text, siteUrl, keyword, pages = []) {
  for (const link of text.match(/https:\/\/[^\s<>"`\]]+/gi) || []) {
    const url = URL.parse(link.replace(/[).,;:]+$/, ''));
    if (!url || url.username || url.password || url.port || getApexDomain(url.hostname) !== getApexDomain(siteUrl)) continue;
    url.hash = '';
    const page = pages.find(page => URL.parse(page.url)?.href === url.href);
    return verifyUrlCitation(keyword, url.href, page?.citationText ?? page?.textContent).catch(() => null);
  }
  return null;
}

/**
 * Checks if a site is cited by AI engines with live Google Search Grounding.
 * @param {string} siteUrl
 * @param {string[]} keywords
 * @param {object} options
 * @returns {Promise<{ results: Array, summary: object }>}
 */
export async function probeCitations(siteUrl, keywords, options = {}) {
  const results = [];
  let searchAvailable = true;
  let totalGroundedCitations = 0;
  let totalBrandMentions = 0;
  
  // Cap keywords to 5 max to respect rate limits and latency
  const targetKeywords = (keywords || []).slice(0, 5);
  const delayMs = options.delayMs || 2000;

  for (let i = 0; i < targetKeywords.length; i++) {
    const keyword = targetKeywords[i];
    
    try {
      // 1. Probe Gemini with Google Search Grounding
      const prompt = `Answer the following user query objectively as a modern generative search engine. Cite specific authoritative sources, services, and companies where appropriate:\nQuery: "${keyword}"`;
      
      let groundedResult;
      let engineName = 'Gemini (Google Search Grounded)';

      if (searchAvailable) {
        try {
          groundedResult = await generateGroundedSearch(prompt);
        } catch (error) {
          // Avoid spending the rest of this audit retrying a blocked tool.
          if (error.status === 429) searchAvailable = false;
        }
      }

      let verified = null;
      if (!groundedResult?.sources.length) {
        const text = await generateContent(prompt + '\nInclude the direct HTTPS URL of each cited source. Use only links you know.');
        verified = await checkModelLink(text, siteUrl, keyword, options.pages);
        groundedResult = { text, sources: verified ? [verified] : [] };
        engineName = verified ? 'Gemini (URL Context)' : 'Gemini (Ungrounded Fallback)';
      }

      const analysis = analyzeCitation(groundedResult, siteUrl, keyword);
      if (verified) analysis.citationType = 'url_citation';
      const isUngrounded = engineName.includes('Ungrounded');

      results.push({
        keyword,
        engine: engineName,
        isUngrounded,
        isCited: analysis.isCited,
        citationType: analysis.citationType,
        sourceUrl: analysis.sourceUrl,
        sentiment: analysis.sentiment,
        competitors: analysis.competitors,
        competitorsCited: analysis.competitors.length > 0 ? analysis.competitors.join(', ') : 'None detected',
        citationContext: analysis.citationContext,
        responseText: groundedResult.text,
        status: verified ? 'verified' : analysis.citationType === 'grounded_citation' ? 'cited' : (analysis.citationType === 'brand_mention' ? 'mentioned' : 'not_cited')
      });

      if (analysis.citationType === 'grounded_citation') {
        totalGroundedCitations++;
      } else if (analysis.citationType === 'brand_mention') {
        totalBrandMentions++;
      }

    } catch (error) {
      console.error('Citation probe failed', error.status);
      results.push({
        keyword,
        engine: 'Gemini',
        isUngrounded: false,
        isCited: false,
        citationType: 'failed',
        sourceUrl: null,
        sentiment: 'neutral',
        competitors: [],
        competitorsCited: 'N/A',
        citationContext: null,
        responseText: null,
        status: 'failed',
        error: error.message
      });
    }

    if (i < targetKeywords.length - 1) {
      await delay(delayMs);
    }
  }

  const validProbed = results.filter(r => r.status !== 'failed');
  const searches = validProbed.filter(r => !r.isUngrounded && r.citationType !== 'url_citation');
  const totalVerifiedLinks = validProbed.filter(r => r.citationType === 'url_citation').length;
  const totalProbed = results.length;
  // Citation rate measures true grounded source citations (failed probes excluded)
  const citationRate = searches.length > 0 ? Math.round((totalGroundedCitations / searches.length) * 100) : null;
  // Visibility rate measures grounded citations + brand mentions (failed probes excluded)
  const visibilityRate = validProbed.length > 0 ? Math.round(((totalGroundedCitations + (totalBrandMentions + totalVerifiedLinks) * 0.5) / validProbed.length) * 100) : null;

  return {
    results,
    summary: {
      citationRate,
      visibilityRate,
      totalProbed,
      validProbedCount: validProbed.length,
      totalGroundedCitations,
      totalVerifiedLinks,
      totalBrandMentions
    }
  };
}
