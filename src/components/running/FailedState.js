import Link from 'next/link';
import { CircleAlert, RotateCw } from 'lucide-react';
import { extractDomain } from '@/view/audit-view-model';

export default function FailedState({ audit }) {
  const params = new URLSearchParams({ url:audit.url, questions:audit.keywords || '', refresh:'1' });
  return (
    <div className="run-view">
      <div className="panel run-panel failure">
        <CircleAlert size={34}/>
        <h1>Couldn’t audit {extractDomain(audit.url)}</h1>
        <p>{audit.error_message || 'We couldn’t read any pages on this site. Check the URL and make sure the page is publicly accessible.'}</p>
        <Link className="btn btn-primary" href={'/?'+params}><RotateCw size={16}/>Review and retry</Link>
        <Link className="btn btn-ghost" href="/history">Audit history</Link>
      </div>
    </div>
  );
}
