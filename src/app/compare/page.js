import { readHistory, requireViewer } from '@/lib/report-data';
import { normalizeKeywords } from '@/view/audit-view-model';
import CompareHistory from './CompareHistory';

export const metadata = { title: 'Compare audits', robots: { index: false } };

export default async function ComparePage() {
  const reports = (await readHistory())
    .filter(row => row.status === 'completed' && row.overall_score != null)
    .map(({ id, url, completed_at, created_at, keywords, overall_score, seo_score, schema_score, content_score, visibility_score }) => ({
      id, url, checked: completed_at || created_at, questions: normalizeKeywords(keywords),
      overall_score, seo_score, schema_score, content_score, visibility_score,
    }));
  return <CompareHistory local={(await requireViewer()) === 'operator'} reports={reports}/>;
}
