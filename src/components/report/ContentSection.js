import HeatTable from '@/components/viz/HeatTable';
import { CONTENT_DIMENSION_LABELS } from '@/view/labels';
import { Empty, ReportItem } from './ReportItems';

export default function ContentSection({ contentScores }) {
  const measured = contentScores.filter(page => !page.isPageFailed);
  return (
    <section id="extractability">
      <h2>Content readiness</h2>
      <p>How easily can Gemini pull a clear answer from each page?</p>
      <div className="panel">
        {!!measured.length && <div className="matrix"><HeatTable contentScores={measured}/></div>}
        {contentScores.map(page => (
          <ReportItem key={page.id} title={page.pageUrl} label={page.isPageFailed ? 'Unavailable' : page.overallPageScore + '/100'}>
            {page.isPageFailed ? <p>Gemini could not score this page.</p> : <>
              <dl className="readiness">
                {Object.entries(page.dimensions).map(([key,score]) =>
                  <div key={key}><dt>{CONTENT_DIMENSION_LABELS[key]} <strong>{score}</strong></dt>
                    <dd>{String(page.feedback?.[key] || '')}</dd></div>)}
              </dl>
              {typeof page.feedback === 'string' ? <p>{page.feedback}</p> : Object.entries(page.feedback || {})
                .filter(([key]) => !(key in page.dimensions)).map(([key, text]) => <p key={key}>{String(text)}</p>)}
              {!!page.suggestedImprovements.length && <ul>{page.suggestedImprovements.map((text,i) => <li key={i}>{String(text)}</li>)}</ul>}
            </>}
          </ReportItem>
        ))}
        {!contentScores.length && <Empty>No page scores are available.</Empty>}
      </div>
    </section>
  );
}
