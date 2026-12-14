'use client';

import { useEffect, useRef, useState } from 'react';

const sections = [
  ['summary','Overview'], ['priority-fixes','Priority fixes'], ['seo-issues','SEO'],
  ['schemas','Structured data'], ['extractability','Content'],
  ['citations','AI visibility'], ['llmstxt','llms.txt'], ['rewrites','Rewrites'], ['pages','Pages'],
];

export default function ReportNav({ hasRewrites }) {
  const [active, setActive] = useState('summary');
  const nav = useRef(null);
  useEffect(() => {
    const anchors = sections.map(([id]) => document.getElementById(id)).filter(Boolean);
    function update() {
      if (!nav.current) return;
      const threshold = nav.current.getBoundingClientRect().bottom + 60;
      const last = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3;
      setActive((last ? anchors.at(-1) : anchors.findLast(el => el.getBoundingClientRect().top <= threshold))?.id || 'summary');
    }
    update();
    window.addEventListener('scroll', update, { passive:true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  useEffect(() => {
    const el = nav.current.querySelector('[aria-current]');
    if (el) nav.current.scrollLeft = el.offsetLeft - (nav.current.clientWidth - el.clientWidth) / 2;
  }, [active]);
  return (
    <nav ref={nav} aria-label="Report sections" className="report-subnav">
      {sections.map(([id, label]) => id !== 'rewrites' || hasRewrites ?
        <a key={id} href={'#'+id} aria-current={active === id ? 'location' : undefined}>{label}</a> : null)}
    </nav>
  );
}
