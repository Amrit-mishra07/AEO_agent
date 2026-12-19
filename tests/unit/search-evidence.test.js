import { beforeEach, expect, it, vi } from 'vitest';
import { probeCitations } from '@/lib/citation-probe';
import { summarizeCitations } from '@/view/audit-view-model';
import { calculateVisibilityScore } from '@/utils/scoring';

const request = vi.hoisted(() => vi.fn());
vi.mock('@google/genai', () => ({
  GoogleGenAI: class { models = { generateContent: request }; },
}));
beforeEach(() => request.mockReset());
const url = 'https://www.python.org/';
const answer = { text: 'Python is a language. [Source](https://www.python.org/)' };
const support = { segment: { text: 'Python is a programming language.' }, groundingChunkIndices: [0] };
const evidence = {
  urlContextMetadata: { urlMetadata: [{ retrievedUrl: url, urlRetrievalStatus: 'URL_RETRIEVAL_STATUS_SUCCESS' }] },
  groundingMetadata: { groundingChunks: [{ web: { uri: url } }], groundingSupports: [
    support, { ...support, segment: { text: '(Source: [Python.org Homepage](https://www.python.org/))' } },
  ] },
};
const quota = Object.assign(new Error('quota'), { status: 429 });

it('stops retrying quota errors and separates verified links from search frequency', async () => {
  request.mockRejectedValueOnce(quota).mockResolvedValueOnce(answer)
    .mockResolvedValueOnce({ candidates: [evidence] })
    .mockResolvedValueOnce({ text: 'See https://elsewhere.org/' });
  const { results, summary } = await probeCitations(url, ['Which language?', 'Unrelated?'], { delayMs: 1 });
  expect(request).toHaveBeenCalledTimes(4);
  expect(request.mock.calls[1][0].contents).not.toContain('python.org');
  expect(results[0]).toMatchObject({ citationType: 'url_citation', sourceUrl: url, citationContext: support.segment.text });
  expect(results[1].sourceUrl).toBeNull();
  expect(summary.citationRate).toBeNull();
  expect(summarizeCitations(results).groundedEligibleCount).toBe(0);
  expect(calculateVisibilityScore([results[0]])).toBe(50);
});

it.each([
  { ...evidence, urlContextMetadata: {} },
  { ...evidence, groundingMetadata: { ...evidence.groundingMetadata, groundingSupports: [] } },
  { ...evidence, groundingMetadata: { ...evidence.groundingMetadata, groundingChunks: [{ web: { uri: 'https://other.org/' } }] } },
])('requires retrieval and a matching supported passage', async candidate => {
  request.mockRejectedValueOnce(quota).mockResolvedValueOnce(answer).mockResolvedValueOnce({ candidates: [candidate] });
  const { results } = await probeCitations(url, ['Which language?']);
  expect(results[0]).toMatchObject({ citationType: 'brand_mention', sourceUrl: null, isUngrounded: true });
});

it('counts a genuine supported search result and ignores unused chunks', async () => {
  const groundingMetadata = { ...evidence.groundingMetadata, groundingChunks: [{ web: { uri: url } }, { web: { uri: 'https://other.org' } }] };
  request.mockResolvedValueOnce({ candidates: [{ groundingMetadata }] });
  const { results, summary } = await probeCitations(url, ['Which language?']);
  expect(results[0]).toMatchObject({ citationType: 'grounded_citation', sourceUrl: url, competitors: [] });
  expect(summary.citationRate).toBe(100);
});

it('accepts an exact quote after retrieval only on the linked page', async () => {
  const text = 'Python is a programming language that lets you work quickly and integrate systems more effectively.';
  for (const [pageUrl, expected] of [[url, 'url_citation'], [url + 'other', 'brand_mention']]) {
    request.mockRejectedValueOnce(quota).mockResolvedValueOnce(answer)
      .mockResolvedValueOnce({ text: '“' + text + '”', candidates: [{ urlContextMetadata: evidence.urlContextMetadata }] });
    const { results } = await probeCitations(url, ['Which language?'], { pages: [{ url: pageUrl, citationText: text, textContent: "" }] });
    expect(results[0].citationType).toBe(expected);
    if (pageUrl === url) expect(results[0].citationContext).toBe(text);
  }
});
