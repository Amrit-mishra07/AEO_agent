import { DEMO_ONLY, REPO_URL } from '@/config/site';
import Link from 'next/link';
import { ArrowRight, Info } from 'lucide-react';
import ReportHeader from './ReportHeader';
import ReportNav from './ReportNav';
import ExecutiveSummary from './ExecutiveSummary';
import PriorityFixes from './PriorityFixes';
import SeoSection from './SeoSection';
import SchemaSection from './SchemaSection';
import ContentSection from './ContentSection';
import VisibilitySection from './VisibilitySection';
import LlmsTxtSection from './LlmsTxtSection';
import RewriteViewer from './RewriteViewer';
import PagesSection from './PagesSection';

export default function Report({ audit, sampleName }) {
  const hasRewrites = audit.contentRewrites.length > 0;
  return (
    <>
      <ReportHeader audit={audit} sampleName={sampleName}/>
      {audit.scores.content == null && audit.scores.visibility == null &&
        <p className="notice"><Info size={17}/>This score uses SEO and structured data only. AI checks were unavailable.</p>}
      {audit.citations.some(item => item.isUngrounded) &&
        <p className="notice"><Info size={17}/>Live search was unavailable for some queries. Model-only mentions count toward visibility but are excluded from citation frequency.</p>}
      {audit.spaPages.length > 0 && <p className="notice"><Info size={17}/>Some pages load content with JavaScript. The crawler could only read the initial HTML.</p>}
      <ReportNav hasRewrites={hasRewrites}/>
      <ExecutiveSummary audit={audit}/>
      <PriorityFixes audit={audit}/>
      <SeoSection issues={audit.seoIssues} pageMetaFixes={audit.pageMetaFixes}/>
      <SchemaSection gaps={audit.schemaGaps}/>
      <ContentSection contentScores={audit.contentScores}/>
      <VisibilitySection citations={audit.citations} domain={audit.domain} keywords={audit.keywords}/>
      <LlmsTxtSection content={audit.llmsTxt}/>
      {hasRewrites && <RewriteViewer rewrites={audit.contentRewrites}/>}
      <PagesSection pages={audit.pages} sample={!!sampleName}/>
      <div className="section-heading no-print">
        <Link href="/methodology">How scoring works</Link>
        <Link href={DEMO_ONLY ? REPO_URL + '#quickstart' : '/'} className="btn btn-primary">
          {DEMO_ONLY ? 'Run your own audit' : 'New audit'} <ArrowRight size={16}/>
        </Link>
      </div>
    </>
  );
}
