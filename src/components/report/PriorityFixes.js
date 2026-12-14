import { extractPriorityFixes } from '@/view/priority';
import { Draft, Empty, ReportItem } from './ReportItems';

export default function PriorityFixes({ audit }) {
  const fixes = extractPriorityFixes(audit);
  return (
    <section id="priority-fixes">
      <h2>Priority fixes</h2>
      <div className="panel">
        {fixes.length ? fixes.map(fix =>
          <ReportItem key={fix.id} rank={fix.rank} title={fix.title} subtitle={fix.category}
            label={fix.severity === 'critical' ? 'High' : fix.severity === 'warning' ? 'Medium' : 'Low'}
            tone={fix.severity === 'critical' ? 'bad' : fix.severity === 'warning' ? 'warn' : 'neutral'}>
            {fix.pageUrl && <p className="path">{fix.pageUrl}</p>}
            {fix.category !== 'Technical SEO' && <p>{fix.description}</p>}
            <p>{fix.impact}</p>
            {fix.codeSnippet && <Draft text={fix.codeSnippet}/>}
          </ReportItem>
        ) : <Empty>No priority fixes were identified for these pages.</Empty>}
      </div>
    </section>
  );
}
