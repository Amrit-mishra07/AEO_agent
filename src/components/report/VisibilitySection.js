import { ArrowUpRight } from 'lucide-react';
import { computeShareOfVoice } from '@/view/share-of-voice';
import { CITATION_STATUS_LABELS } from '@/view/labels';
import { Empty, ReportItem } from './ReportItems';

export default function VisibilitySection({ citations, domain, keywords }) {
  const { entities, totalProbes } = computeShareOfVoice(citations, domain);
  return (
    <section id="citations">
      <h2>AI visibility</h2>
      <p>Open a query to see the response excerpt, source, and other brands Gemini cited.</p>
      <div className="panel">
        {citations.map(item => item.citationType === 'failed' ? (
          <ReportItem key={item.id} title={item.query} label={CITATION_STATUS_LABELS.failed} tone="warn">
            <p>Gemini could not answer this query. It was excluded from your score.</p>
          </ReportItem>
        ) :
          <ReportItem key={item.id} title={item.query} subtitle={item.citationType === 'url_citation' ? 'Verified separately from Google Search' : item.isUngrounded ? 'Fallback without live search' : null}
            label={CITATION_STATUS_LABELS[item.citationType]} tone={item.citationType === 'grounded_citation' ? 'good' : 'neutral'}>
            <p>{item.engine}</p>
            {item.citationType === 'url_citation' && <p>Gemini suggested and retrieved this link. The passage below matches the crawled page or carries a source attribution from Google. This check is excluded from Google Search citation frequency.</p>}
            {item.snippet && <blockquote>“{item.snippet}”</blockquote>}
            {item.sourceUrl && (domain.endsWith('.example') ? <p>{item.sourceUrl}</p> :
              <p><a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Open cited source <ArrowUpRight size={14}/></a></p>)}
            <p>{item.competitors.length ? 'Other sources include ' + item.competitors.join(', ') + '.' : 'No other sources recorded.'}</p>
          </ReportItem>
        )}
        {!citations.length && <Empty>{keywords.length ? 'No results were returned for these queries.' : 'Add a query to check for citations in your next audit.'}</Empty>}
        {!!totalProbes && <div className="share">
          <h3>Citation frequency</h3>
          <p>Share of the {totalProbes} search {totalProbes === 1 ? 'response' : 'responses'} that cited each site. One response can cite multiple sites.</p>
          {entities.map(entity => <div key={entity.name} className="frequency" data-target={entity.isTarget}>
            <span>{entity.name}</span>
            <span className="track"><i style={{width:entity.sharePercent+'%'}}/></span>
            <span>{entity.sharePercent}%</span>
          </div>)}
        </div>}
      </div>
    </section>
  );
}
