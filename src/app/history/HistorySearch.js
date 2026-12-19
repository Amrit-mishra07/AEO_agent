'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import { useReportHistory } from '@/components/report/SavedReport';
import RecentAudits from '@/components/home/RecentAudits';

export default function HistorySearch({ audits: serverRows, local }) {
  const { rows: audits, count, clear, error } = useReportHistory(serverRows, local);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const filtered = audits.filter(row =>
    (status === 'all' || row.status === status) && row.url.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="container document history">
      <div className="section-heading">
        <h1>Audit history</h1>
        <Link className="btn btn-primary" href="/"><Plus size={17}/>New audit</Link>
      </div>
      <div className="search-form">
        <label><Search size={17}/><input type="search" aria-label="Search by website" placeholder="Search by website"
          value={query} onChange={e => setQuery(e.target.value)}/></label>
        <select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="completed">Completed</option>
          <option value="running">Running</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
        </select>
      </div>
      {filtered.length ? <RecentAudits audits={filtered} history/> :
        <p className="empty panel">{audits.length ? 'No audits match your search.' : 'Your first report will appear here.'}</p>}
      <p role="status" className="pagination">{filtered.length} of {audits.length} audits · Latest 20 server runs{local && ' and browser copies'}</p>
      {error && <p role="alert">Browser storage is unavailable.</p>}
      {count > 0 && <button className="btn btn-secondary btn-sm" onClick={clear}>Clear browser copies ({count})</button>}
    </div>
  );
}
