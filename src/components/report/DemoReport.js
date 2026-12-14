import Link from 'next/link';
import Report from '@/components/report/Report';
import { SAMPLE_AUDIT_SCENARIOS } from '@/view/fixtures/sample-audit';
import { toAuditViewModel } from '@/view/audit-view-model';

import { DEMO_ONLY, DEMO_PATH } from '@/config/site';

export default function DemoReport({ clean = false }) {
  const audit = toAuditViewModel(clean ? SAMPLE_AUDIT_SCENARIOS.clean : SAMPLE_AUDIT_SCENARIOS.saas);
  return (
    <div className="container document report">
      <div className="report-context">
        <span>Demo report</span>
        <nav className="segmented" aria-label="Choose a sample report">
          <Link href={DEMO_PATH} aria-current={!clean ? 'page' : undefined}>SaaS</Link>
          <Link href={DEMO_ONLY ? '/tools' : '/demo?sample=clean'} aria-current={clean ? 'page' : undefined}>Developer tools</Link>
        </nav>
      </div>
      <Report key={audit.id} audit={audit} sampleName={clean ? 'Acme Tools' : 'Northwind Analytics'}/>
    </div>
  );
}
