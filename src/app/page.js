import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import AuditForm from '@/components/home/AuditForm';
import RecentAudits from '@/components/home/RecentAudits';
import SampleReportPreview from '@/components/home/SampleReportPreview';
import Waves from '@/components/home/Waves';
import { remaining, dailyLimit } from '@/lib/usage';
import { protectedApp } from '@/lib/audit-access';
import { readHistory, requireViewer } from '@/lib/report-data';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const account = await requireViewer();
  const [audits, left] = await Promise.all([readHistory(), protectedApp() ? remaining(account).catch(() => null) : null]);
  return (
    <>
      <section className="hero" aria-labelledby="home-title">
        <Waves/>
        <div className="container">
          <h1 id="home-title">Does AI recommend <span>your brand?</span></h1>
          <p>{process.env.GEMINI_API_KEY
            ? 'See how Gemini finds, understands, and cites your website.'
            : 'Check SEO and structured data for free. Add a Gemini key in Options for AI checks.'}</p>
          {left !== null && <div className="allowance">{left} of {dailyLimit()} audits left today · Resets at 00:00 UTC</div>}
          <Suspense fallback={<div className="composer skeleton"/>}><AuditForm/></Suspense>
        </div>
      </section>
      <div className="container home-sections">
        {audits.length > 0 && (
          <section id="recent-audits">
            <div className="section-heading">
              <h2>Recent audits</h2>
              <Link href="/history">View all <ArrowRight size={16}/></Link>
            </div>
            <RecentAudits audits={audits} limit={3}/>
          </section>
        )}
        <SampleReportPreview/>
      </div>
    </>
  );
}
