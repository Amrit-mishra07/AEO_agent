'use client';

import { useState } from 'react';
import { SEVERITY_LABELS } from '@/view/labels';
import { Draft, Empty, ReportItem } from './ReportItems';

export default function SeoSection({ issues, pageMetaFixes }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const matches = value => value.toLowerCase().includes(search.trim().toLowerCase());
  const results = issues.filter(item => (filter === 'all' || filter === item.severity) &&
    matches([item.issue, item.pageUrl, item.category].join(' ')));
  const drafts = pageMetaFixes.filter(item => matches(item.pageUrl));
  return (
    <section id="seo-issues">
      <h2>Technical SEO</h2>
      <div className="panel">
        {!!issues.length && <div className="filters">
          <select aria-label="Filter SEO issues" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">All issues ({issues.length})</option>
            {Object.entries(SEVERITY_LABELS).map(([key,label]) => {
              const count = issues.filter(item => item.severity === key).length;
              return count > 0 && <option key={key} value={key}>{label} ({count})</option>;
            })}
            {!!pageMetaFixes.length && <option value="meta">Metadata drafts ({pageMetaFixes.length})</option>}
          </select>
          <input type="search" placeholder="Search issues or pages" aria-label="Search issues or pages" value={search} onChange={e => setSearch(e.target.value)}/>
        </div>}
        {filter === 'meta' ? drafts.map(item =>
          <ReportItem key={item.pageUrl} title={item.pageUrl}>
            <Draft text={JSON.stringify(item.fixes,null,2)} title="Metadata draft"/>
          </ReportItem>
        ) : results.map(item => (
          <ReportItem key={item.id} title={item.issue} subtitle={item.pageUrl} label={SEVERITY_LABELS[item.severity]}
            tone={item.severity === 'critical' ? 'bad' : item.severity === 'warning' ? 'warn' : 'neutral'}>
            <p>{item.fixSuggestion || 'Review this page against the SEO checks.'}</p>
            {item.generatedFix && <Draft text={item.generatedFix} title="HTML draft"/>}
          </ReportItem>
        ))}
        {!(filter === 'meta' ? drafts : results).length && <Empty>{issues.length ? 'No results match your filters.' : 'No SEO issues were recorded.'}</Empty>}
      </div>
    </section>
  );
}
