'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import { difference, initialPair, matchingScope } from '@/view/compare';

const metrics = [
  ['overall_score', 'AEO score'], ['seo_score', 'Technical SEO'], ['schema_score', 'Structured data'],
  ['content_score', 'Content readiness'], ['visibility_score', 'AI visibility'],
];

function site(row) {
  return new URL(row.url).hostname;
}

function label(row) {
  if (!row.id) return site(row);
  return row.url.replace(/^https?:\/\//, '') + ' · ' + row.checked.replace('T',' ').slice(0,19) + ' UTC';
}

export default function Comparison({ reports, benchmark = false }) {
  const [[left, right], setPair] = useState(() => benchmark ? [0, 1] : initialPair(reports));
  const a = reports[left], b = reports[right];
  const matched = a && b && matchingScope(a, b);
  const columns = benchmark ? metrics.slice(1,3) : metrics;

  function picker(index, first) {
    const row = reports[index];
    return (
      <div className="pick">
        <label><span>{first ? 'Baseline' : 'Comparison'}</span>
          <select value={index} onChange={e => setPair(first ? [+e.target.value, right] : [left, +e.target.value])}>
            {reports.map((item, i) => <option key={item.id || item.url} value={i}
              disabled={i === (first ? right : left)}>{label(item)}</option>)}
          </select>
        </label>
        {benchmark ? <p>{row.words.toLocaleString('en-US')} words · {row.issues.length} SEO {row.issues.length === 1 ? 'finding' : 'findings'}</p> :
          <p>{row.questions.join(' · ') || 'No queries'} · <Link href={'/audit/' + row.id}>Report <ArrowUpRight size={13}/></Link></p>}
      </div>
    );
  }

  return (
    <div className="container document compare">
      <div className="section-heading">
        <h1>{benchmark ? 'Compare websites' : 'Compare audits'}</h1>
        <Link href={benchmark ? '/methodology' : '/history'}>{benchmark ? 'Scoring guide' : 'History'} <ArrowUpRight size={16}/></Link>
      </div>
      <p>{benchmark ? `Technical checks on ${reports.length} public homepages · ${reports[0].checked.slice(0,10)} UTC. One page per site, without Gemini.` :
        'Choose two completed reports from recent runs or browser copies. Compare the same URL and questions to track changes.'}</p>
      {!a || !b ? <div className="panel empty"><p>Two completed audits are needed. Use Options → Run fresh to retest a site.</p>
        <Link className="btn btn-primary" href="/">New audit</Link></div> : <>
        <div className="picks">
          {picker(left, true)}
          <button className="btn btn-secondary" aria-label="Swap reports" onClick={() => setPair([right,left])}><ArrowLeftRight size={17}/></button>
          {picker(right, false)}
        </div>
        <div className="panel comparison" aria-live="polite">
          <div className="metric"><span>Score / 100</span><span>Baseline</span><span>Comparison</span><span>Change</span></div>
          {columns.map(([field, name]) => {
            const delta = difference(a[field], b[field]);
            return <div className="metric" key={field}>
              <strong>{name}</strong>
              {[a,b].map(row => <div key={row.id || row.url}>{row[field] ?? '—'}
                <div className="meter"><div style={{width: (row[field] ?? 0) + '%'}}/></div>
              </div>)}
              <strong className={+delta > 0 ? 'gain' : +delta < 0 ? 'loss' : ''}>{delta}</strong>
            </div>;
          })}
        </div>
        <p>{matched ? 'Change is the comparison score minus the baseline, in points. A dash means a check was unavailable.' :
          'These reports cover different sites or questions. Use the point differences to compare them side by side.'}</p>
        {benchmark && <>
          <div className="findings">
            {[a,b].map(row => <section key={row.url} className="panel">
              <h2>{site(row)}</h2>
              <ul>{row.issues.map(issue => <li key={issue}>{issue}</li>)}</ul>
              <p>Suggested schema types missing from JSON-LD</p>
              <strong>{row.gaps.join(', ') || 'None flagged'}</strong>
            </section>)}
          </div>
          <p>These checks use initial HTML and heuristic rules. A zero schema score can mean the analyzer found none of the expected JSON-LD types. It does not measure search rankings.</p>
        </>}
      </>}
    </div>
  );
}
