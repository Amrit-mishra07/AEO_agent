import { Draft, ReportItem } from './ReportItems';

export default function RewriteViewer({ rewrites }) {
  return (
    <section id="rewrites">
      <h2>Content rewrites</h2>
      <p>Check each draft for accuracy and tone before publishing.</p>
      <div className="panel">
        {rewrites.map((item,i) =>
          <ReportItem key={i} title={item.pageUrl}>
            {item.originalExcerpt && <blockquote>{item.originalExcerpt}</blockquote>}
            {Array.isArray(item.changes) && item.changes.length > 0
              ? <ul>{item.changes.map((change, index) => <li key={index}>{change}</li>)}</ul>
              : item.rationale && <p>{item.rationale}</p>}
            <Draft text={item.rewrittenContent} title="Suggested rewrite"/>
          </ReportItem>
        )}
      </div>
    </section>
  );
}
