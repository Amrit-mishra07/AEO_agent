import { readReport } from '@/lib/report-data';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import RunningState from '@/components/running/RunningState';
import FailedState from '@/components/running/FailedState';
import SavedReport from '@/components/report/SavedReport';
import { extractDomain, toAuditViewModel } from '@/view/audit-view-model';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const audit = await readReport((await params).id);
  return {title:audit ? 'Audit · ' + extractDomain(audit.url) : 'Saved audit', robots:{index:false,follow:false}};
}

export default async function AuditReportPage({ params }) {
  const { id } = await params;
  const audit = await readReport(id);
  if (!audit) return <div className="container document report"><SavedReport key={id} id={id}/></div>;
  if (['running','pending'].includes(audit.status)) {
    return <RunningState auditId={id} url={audit.url} initialStage={audit.current_stage} hasQueries={!!audit.keywords}/>;
  }
  if (audit.status === 'failed' || !audit.pages.length) return <FailedState audit={audit}/>;
  return (
    <div className="container document report">
      <Link href="/history" className="report-context no-print"><ArrowLeft size={16}/>Audit history</Link>
      <SavedReport key={id} id={id} audit={toAuditViewModel(audit)}/>
    </div>
  );
}
