import { readHistory, requireViewer } from '@/lib/report-data';
import HistorySearch from './HistorySearch';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Audit history', robots: { index: false } };

export default async function HistoryPage() {
  // Keep the same scope as recent audits, and only send the fields shown in the list.
  const rows = (await readHistory()).map(({id,url,status,overall_score,created_at,completed_at}) =>
    ({id,url,status,overall_score,created_at,completed_at}));
  return <HistorySearch local={(await requireViewer()) === 'operator'} audits={rows}/>;
}
