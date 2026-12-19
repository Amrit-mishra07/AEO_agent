'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Report from './Report';

// Store the display model only. Never persist request headers or form credentials.
function reports(operation, write = false) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('aeo-reports', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('reports', { keyPath: 'id' });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('reports', write ? 'readwrite' : 'readonly');
      const store = tx.objectStore('reports');
      tx.onabort = () => reject(tx.error);
      try {
        const request = operation(store);
        tx.oncomplete = () => resolve(request.result);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

export function useReportHistory(serverRows, enabled) {
  const [local, setLocal] = useState([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    reports(store => store.getAll()).then(setLocal).catch(() => setError(true));
  }, [enabled]);
  const ids = new Set(serverRows.map(row => row.id));
  const saved = local.filter(row => !ids.has(row.id)).map(row => ({
    id: row.id, url: row.url, status: 'completed', created_at: row.createdAt, completed_at: row.completedAt,
    checked: row.completedAt || row.createdAt, questions: row.keywords, overall_score: row.overallScore,
    seo_score: row.scores.seo, schema_score: row.scores.schema, content_score: row.scores.content,
    visibility_score: row.scores.visibility, local: true,
  }));
  const rows = [...serverRows, ...saved].sort((a,b) =>
    Date.parse(b.checked || b.created_at) - Date.parse(a.checked || a.created_at));
  async function clear() {
    if (!window.confirm('Remove all report copies saved in this browser? Reports on the server will stay.')) return;
    try {
      await reports(store => store.clear(), true);
      setLocal([]);
    } catch {
      setError(true);
    }
  }
  return { rows, count: local.length, clear, error };
}

export default function SavedReport({ id, audit }) {
  const [copy, setCopy] = useState();
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (audit) {
      reports(store => store.put(audit), true)
        .then(() => setMessage('Saved in this browser. Manage copies in History.'))
        .catch(() => setMessage('Browser storage unavailable. Print a PDF to keep this report.'));
    } else {
      reports(store => store.get(id)).then(row => setCopy(row || null)).catch(() => setCopy(null));
    }
  }, [id, audit]);

  if (!audit && !copy) return <p role="status">{copy === undefined ? 'Checking this browser…' :
    'This report is unavailable on the server and in this browser.'} <Link href="/history">History</Link></p>;
  return <>
    <p className="pagination no-print" role="status">{audit ? message : 'Saved copy · Only available in this browser'}</p>
    <Report audit={audit || copy}/>
  </>;
}
