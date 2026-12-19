'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { APP_NAME, DEMO_ONLY, DEMO_PATH, REPO_URL } from '@/config/site';
import { useEffect, useState } from 'react';

export default function Footer() {
  const [health, setHealth] = useState(null);
  useEffect(() => {
    if (DEMO_ONLY) return;
    fetch('/api/health').then(r => r.json()).then(data => setHealth(data.status)).catch(() => setHealth('offline'));
  }, []);
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <span>{APP_NAME}{health && <span className="service" data-state={health}>
          {health === 'healthy' ? 'System ready' : health === 'technical' ? 'Technical audits ready' : 'Limited availability'}
        </span>}</span>
        <nav aria-label="Footer">
          <Link href={DEMO_PATH}>Demo</Link>
          <Link href="/methodology">Methodology</Link>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={14}/></a>
        </nav>
      </div>
    </footer>
  );
}
