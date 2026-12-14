'use client';

import Link from 'next/link';
import { CircleAlert, RotateCw } from 'lucide-react';

export default function ErrorBoundary({ retry }) {
  return (
    <div className="run-view">
      <div className="panel run-panel failure" role="alert">
        <CircleAlert size={34}/>
        <h1>This page couldn’t load</h1>
        <p>Try loading it again. If you already started an audit, check its status in history.</p>
        <button className="btn btn-primary" onClick={() => retry()}><RotateCw size={16}/>Try again</button>
        <Link className="btn btn-ghost" href="/history">Audit history</Link>
      </div>
    </div>
  );
}
