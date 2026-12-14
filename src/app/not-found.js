import Link from 'next/link';
import { Search } from 'lucide-react';
import Waves from '@/components/home/Waves';

export default function NotFound() {
  return (
    <div className="run-view">
      <Waves/>
      <div className="panel run-panel failure">
        <Search size={32} style={{ color: 'var(--accent)' }}/>
        <h1>Page not found</h1>
        <p>Check the link or look for your report in recent audits.</p>
        <Link className="btn btn-primary" href="/history">Audit history</Link>
        <Link className="btn btn-ghost" href="/">New audit</Link>
      </div>
    </div>
  );
}
