'use client';

import { useState } from 'react';
import { AEO_WEIGHTS } from '@/utils/scoring';
import { PILLAR_LABELS } from '@/view/labels';

const rows = [
  ['seo', 'Twelve checks cover titles, descriptions, headings, images, links, mobile layout, and indexing.', '#3079f9'],
  ['schema', 'We look for missing or incomplete markup that describes the organization, page, or product.', '#8463eb'],
  ['content', 'Gemini checks for direct answers, clear definitions, specific facts, readable structure, FAQs, and quotable passages.', '#13ad91'],
  ['visibility', 'We check whether Gemini cites or mentions your site when answering your questions.', '#ed9c23'],
];

export default function ScoreWeights() {
  const [queries, setQueries] = useState(true);
  const weights = queries ? AEO_WEIGHTS.composite : AEO_WEIGHTS.technical;
  const metrics = rows.map(([key,desc,color]) => ({
    label:PILLAR_LABELS[key], desc, color, percent:Math.round((key === 'visibility' ? weights.citation : weights[key]) * 100),
  })).filter(item => item.percent);
  return (
    <section className="panel weights">
      <div className="section-heading">
        <h2>Score breakdown</h2>
        <div className="segmented" role="group" aria-label="Scoring mode">
          <button aria-pressed={queries} onClick={() => setQueries(true)}>With queries</button>
          <button aria-pressed={!queries} onClick={() => setQueries(false)}>Without queries</button>
        </div>
      </div>
      <div className="weight-bar" aria-hidden="true">
        {metrics.map(item => <span key={item.label} style={{flex:item.percent,background:item.color}}/>)}
      </div>
      <dl className="guide-list" aria-live="polite">
        {metrics.map(item => <div key={item.label}>
          <dt><i style={{background:item.color}}/>{item.label}<strong>{item.percent}%</strong></dt>
          <dd>{item.desc}</dd>
        </div>)}
      </dl>
    </section>
  );
}
