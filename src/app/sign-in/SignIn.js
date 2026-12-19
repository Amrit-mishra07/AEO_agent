'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';

export default function SignIn({ clientId, operator, destination }) {
  const host = useRef(null);
  const observer = useRef(null);
  useEffect(() => () => observer.current?.disconnect(), []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(data) {
    setBusy(true);
    setError('');
    try {
      const result = await fetch('/api/session', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      });
      if (result.ok) {
        window.location.replace(destination);
        return;
      }
      setError(data.key ? 'Check your owner access key and try again.' : 'Google sign-in failed. Please try again.');
    } catch {
      setError('Could not reach AEO Agent. Please try again.');
    }
    setBusy(false);
  }

  function renderGoogle() {
    const google = window.google.accounts.id;
    google.initialize({ client_id: clientId, callback: ({ credential }) => submit({ credential }) });
    const container = host.current;
    let width = 0;
    observer.current?.disconnect();
    observer.current = new ResizeObserver(() => {
      const next = Math.min(container.clientWidth, 360);
      if (!next || next === width) return;
      width = next;
      container.replaceChildren();
      google.renderButton(container, { type: 'standard', size: 'large', shape: 'pill', text: 'continue_with', width });
    });
    observer.current.observe(container);
  }

  const form = <form onSubmit={event => {
    event.preventDefault();
    submit({ key: new FormData(event.currentTarget).get('key').trim() });
  }}>
    <label>Owner access key
      <input name="key" type="password" autoComplete="current-password" required placeholder="Enter your access key"/>
    </label>
    <button disabled={busy} className="btn btn-primary">{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={17}/></button>
  </form>;

  return <div className="signin-actions" aria-busy={busy}>
    {clientId && <>
      <Script src="https://accounts.google.com/gsi/client" onReady={renderGoogle}
        onError={() => setError('Google sign-in could not load. Allow accounts.google.com and reload.')}/>
      <div className="google-entry" ref={host}/>
    </>}
    {operator && (clientId ? <details><summary>Owner access</summary>{form}</details> : form)}
    {error && <p role="alert">{error}</p>}
  </div>;
}
