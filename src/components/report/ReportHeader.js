'use client';

import Link from 'next/link';
import { ArrowUpRight, Printer, RotateCw } from 'lucide-react';
import LocalTime from '@/components/ui/LocalTime';
import CopyBadgeButton from './CopyBadgeButton';
import CopyButton from '@/components/ui/CopyButton';
import { generatePlainTextSummary } from '@/view/summary';

export default function ReportHeader({ audit, sampleName }) {
  const retryParams = new URLSearchParams({url:audit.url, questions:JSON.stringify(audit.keywords), refresh:'1'});
  const pages = audit.pages.length;
  return (
    <div className="report-title">
      <div>
        <h1>{sampleName || audit.domain}
          {!sampleName && <a href={audit.url} aria-label="Open audited site" target="_blank" rel="noopener noreferrer"><ArrowUpRight size={21}/></a>}
        </h1>
        <div className="byline">
          <span>{pages} {pages === 1 ? 'page' : 'pages'} crawled</span>
          <span>{audit.keywords.length} {audit.keywords.length === 1 ? 'query' : 'queries'}</span>
          <LocalTime date={audit.completedAt}/>
        </div>
        {!sampleName && audit.url?.split('/').slice(3).join('/') !== '' && <small>{audit.url}</small>}
      </div>
      <div className="report-actions no-print">
        <CopyButton label="Copy summary" text={() => generatePlainTextSummary(audit, window.location.href)}/>
        <CopyBadgeButton score={audit.overallScore} grade={audit.grade} auditId={audit.id}/>
        <button className="btn btn-secondary btn-sm" onClick={() => window.print()}><Printer size={15}/>Print PDF</button>
        {!sampleName && <Link className="btn btn-primary btn-sm" href={'/?'+retryParams}><RotateCw size={15}/>Re-audit</Link>}
      </div>
    </div>
  );
}
