import Database from 'better-sqlite3';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setDB, createAudit, getAudit, addContentScores, addCitations } from '@/lib/db';
import { scoreContentExtractability } from '@/lib/content-scorer';
import { generateJSON } from '@/lib/gemini';
import { calculateVisibilityScore, calculateTechnicalReadinessScore } from '@/utils/scoring';
import { toAuditViewModel } from '@/view/audit-view-model';
import { generatePlainTextSummary } from '@/view/summary';
import { computeShareOfVoice } from '@/view/share-of-voice';

vi.mock('@/lib/gemini', () => ({ generateJSON: vi.fn() }));
const url = 'https://example.com';
let db;

beforeEach(() => {
  db = new Database(':memory:');
  setDB(db);
});
afterEach(() => {
  db.close();
  vi.restoreAllMocks();
});

it('distinguishes a failed content score from a genuine zero', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  for (const score of [null, 0]) {
    const { id } = createAudit(url);
    generateJSON.mockResolvedValueOnce(score === null ? null : { overallPageScore: score });
    const { overallScore } = await scoreContentExtractability([{ url }], {
      onPageScored: page => addContentScores(id, [page]),
    });
    expect(overallScore).toBe(score);
    const report = toAuditViewModel({ ...getAudit(id), content_score: overallScore });
    expect(report.contentScore).toBe(score);
    expect(report.contentScores[0].isPageFailed).toBe(score === null);
    expect(calculateTechnicalReadinessScore(100, 100, score)).toBe(score === null ? 100 : 60);
  }
});

it('excludes failures from scoring and only counts live results in the report and clipboard', () => {
  const { id } = createAudit(url, ['a, b', 'c', 'd']);
  const failed = { keyword: 'c', status: 'failed', citationType: 'not_cited' };
  const cited = { keyword: 'a, b', citationType: 'grounded_citation' };
  const fallback = { keyword: 'd', engine: 'Gemini (Ungrounded Fallback)', citationType: 'brand_mention' };
  expect(calculateVisibilityScore([failed])).toBeNull();
  expect(calculateVisibilityScore([failed, cited])).toBe(100);
  addCitations(id, [failed, cited, fallback]);
  const report = toAuditViewModel(getAudit(id));
  expect(report.keywords).toEqual(['a, b', 'c', 'd']);
  expect(report.citations.some(c => c.citationType === 'failed')).toBe(true);
  expect(report.citationsSummary).toMatchObject({ groundedCount: 1, groundedEligibleCount: 1, mentionCount: 0 });
  expect(computeShareOfVoice(report.citations).totalProbes).toBe(1);
  expect(generatePlainTextSummary(report)).toContain('1 of 1');
  expect(generatePlainTextSummary({ ...report, citationsSummary: undefined, citations: [] })).toContain('unavailable');
});
