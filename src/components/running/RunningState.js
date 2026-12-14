'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Circle, LoaderCircle } from 'lucide-react';
import Waves from '@/components/home/Waves';
import { extractDomain } from '@/view/audit-view-model';

const stages = [
  ['crawl', 'Crawl website'],
  ['seo', 'Check technical SEO'],
  ['schema', 'Check structured data'],
  ['content', 'Score content readiness'],
  ['llms_txt', 'Draft llms.txt'],
  ['citation', 'Check Gemini citations'],
  ['fixes', 'Prepare suggested fixes'],
];

export default function RunningState({ auditId, url, initialStage, hasQueries }) {
  const router = useRouter();
  const [stage,setStage] = useState(initialStage);
  const [seconds,setSeconds] = useState(0);
  const [error,setError] = useState('');
  const steps = stages.filter(([id]) => hasQueries || id !== 'citation');
  const current = stage === 'citation' && !hasQueries ? 'fixes' : stage;
  const active = Math.max(0, steps.findIndex(([id]) => id === current));

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start)/1000)), 1000);
    const controller = new AbortController();
    let timeout;
    let busy = false;
    let done = false;
    async function poll() {
      if (document.hidden || busy || done || controller.signal.aborted) return;
      clearTimeout(timeout);
      busy = true;
      try {
        const res = await fetch('/api/audit?id=' + encodeURIComponent(auditId), {signal:controller.signal});
        if ([401,403,404].includes(res.status)) {
          done = true;
          setError(res.status === 404 ? 'This report is no longer available.' : 'Access to live updates is restricted.');
          return;
        }
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (['completed','failed'].includes(data.status)) {
          done = true;
          router.refresh();
          return;
        }
        setError('');
        if (data.current_stage) setStage(data.current_stage);
      } catch {
        if (!controller.signal.aborted) setError('Connection interrupted. Retrying…');
      } finally {
        busy = false;
        if (!controller.signal.aborted && !done) timeout = setTimeout(poll, Date.now() - start > 60000 ? 5000 : 2500);
      }
    }
    poll();
    document.addEventListener('visibilitychange',poll);
    return () => {
      controller.abort();
      clearInterval(timer);
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange',poll);
    };
  },[auditId,router]);

  return (
    <div className="run-view">
      <Waves/>
      <div className="panel run-panel">
        <h1>Auditing {extractDomain(url)}</h1>
        <div className="section-heading"><span aria-live="polite">Step {active+1} of {steps.length}</span>
          <span>{Math.floor(seconds/60)}m {String(seconds%60).padStart(2,'0')}s</span></div>
        <ol>{steps.map(([id,title],i) =>
          <li key={id} aria-current={i === active ? 'step' : undefined}>
            {i < active ? <Check size={18}/> : i === active ? <LoaderCircle className="animate-spin" size={18}/> : <Circle size={15}/>}
            {title}
          </li>)}</ol>
        {error && <p role="alert">{error}</p>}
        <p>You can leave this page and return from <Link href="/history">audit history</Link>.</p>
      </div>
    </div>
  );
}
