import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import ExecutiveSummary from '@/components/report/ExecutiveSummary';
import { SAMPLE_AUDIT_SCENARIOS } from '@/view/fixtures/sample-audit';
import { toAuditViewModel } from '@/view/audit-view-model';

export default function SampleReportPreview() {
  return (
    <section>
      <div className="section-heading">
        <h2>Sample report</h2>
        <Link href="/demo">Explore demo <ArrowUpRight size={17}/></Link>
      </div>
      <ExecutiveSummary audit={toAuditViewModel(SAMPLE_AUDIT_SCENARIOS.saas)} preview/>
    </section>
  );
}
