import { PILLAR_LABELS } from '@/view/labels';
import { ArrowUpRight } from 'lucide-react';

const dimensions = [
  ['seo', 'seo-issues', '#3079f9'],
  ['schema', 'schemas', '#8463eb'],
  ['content', 'extractability', '#13ad91'],
  ['visibility', 'citations', '#ed9c23'],
];

export default function ExecutiveSummary({ audit, preview = false }) {
  const { overallScore, grade, citationsSummary, scores, keywords } = audit;
  const { groundedCount, groundedEligibleCount, mentionCount } = citationsSummary;
  const verified = audit.citations.filter(item => item.citationType === 'url_citation').length;
  const prefix = preview ? '/demo' : '';
  return (
    <section className="panel overview" id="summary" aria-label="Audit summary">
      <div className="gauge" role="img" aria-label={`Overall AEO score ${overallScore} out of 100, grade ${grade}`}>
        <svg viewBox="0 0 200 200" aria-hidden="true">
          {Array.from({length:100}, (_, i) => <path key={i} d="M100 7v14" strokeWidth="3.3"
            stroke={i < overallScore ? `hsl(${199 + 32*i/100} 95% 56%)` : 'var(--border)'}
            transform={`rotate(${i*3.6} 100 100)`} strokeLinecap="round"/>)}
        </svg>
        <span>AEO score</span><strong>{overallScore}</strong><span>Grade {grade}</span>
      </div>
      <div className="breakdown">
        {dimensions.map(([key, id, color]) => (
          <a href={prefix + '#' + id} key={key}>
            <span>{PILLAR_LABELS[key]}</span>
            <strong>{scores[key] ?? '—'}</strong>
            <span className="track"><i style={{width:(scores[key] ?? 0) + '%', background:color}}/></span>
          </a>
        ))}
      </div>
      <div className="overview-insight">
        <a href={prefix+'#citations'}>Gemini citations <ArrowUpRight size={17}/></a>
        {groundedEligibleCount ? <>
          <div><strong>{groundedCount}</strong> / {groundedEligibleCount}</div>
          <p>Gemini linked to the site in {groundedCount} of {groundedEligibleCount} search {groundedEligibleCount === 1 ? 'response' : 'responses'}.
            {mentionCount > 0 && ` It mentioned the brand without linking ${mentionCount === 1 ? 'once' : mentionCount+' times'}.`}</p>
        </> : verified ? <>
          <div><strong>{verified}</strong> verified</div>
          <p>Gemini cited this site with URL Context. Google Search frequency is unavailable.</p>
        </> : <>
          <h3>{keywords.length ? 'Unavailable' : 'No queries'}</h3>
          <p>{keywords.length ? 'No search results were available for these queries.' : 'Add queries to your next audit to see how often Gemini links to you.'}</p>
        </>}
      </div>
    </section>
  );
}
