'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, LogOut, CirclePlay, ArrowUpRight } from 'lucide-react';
import ThemeToggle from './ui/ThemeToggle';
import { APP_NAME, DEMO_ONLY, REPO_URL } from '@/config/site';

const links = DEMO_ONLY
  ? [['/', 'Demo report'], ['/compare', 'Compare'], ['/methodology', 'Methodology']]
  : [['/', 'New audit'], ['/history', 'History'], ['/compare', 'Compare'], ['/methodology', 'Methodology']];

export default function Header() {
  const [open, setOpen] = useState(false);
  const path = usePathname().replace(/\/$/, '') || '/';
  const login = path === '/sign-in';
  const [session, setSession] = useState(null);
  useEffect(() => {
    if (DEMO_ONLY || login) return;
    const controller = new AbortController();
    fetch('/api/session', { signal: controller.signal }).then(r => r.json()).then(setSession).catch(() => {});
    return () => controller.abort();
  }, [path, login]);
  async function signOut() {
    const result = await fetch('/api/session', { method: 'DELETE' });
    if (result.ok) window.location.replace('/sign-in');
  }
  const active = DEMO_ONLY && path === '/tools' ? '/' : path;
  const menu = useRef(null);
  const toggle = useRef(null);

  useEffect(() => {
    if (open) menu.current?.querySelector('a')?.focus({ preventScroll: true });
  }, [open]);

  function handleEscape(event) {
    if (event.key === 'Escape' && open) {
      setOpen(false);
      toggle.current?.focus();
    }
  }

  return (
    <header className="header" onKeyDown={handleEscape}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <div className="header-inner">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <span className="logomark" />{APP_NAME}
        </Link>
        {!login && <nav ref={menu} className="main-nav" id="navigation" data-open={open} aria-label="Main">
          {links.map(([url, label]) => (
            <Link key={url} href={url} aria-current={active === url ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</Link>
          ))}
          <a className="mobile-only" href={REPO_URL} target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={15}/></a>
        </nav>}
        <div className="utilities">
          <ThemeToggle />
          {DEMO_ONLY ? (
            <a className="demo-link" href={REPO_URL}>GitHub <ArrowUpRight size={16}/></a>
          ) : <Link href="/demo" className="demo-link" onClick={() => setOpen(false)} aria-current={path === '/demo' ? 'page' : undefined}>
            <CirclePlay size={17}/><span><span className="demo-verb">View </span>demo</span>
          </Link>}
          {session?.signedIn && !login && <button className="icon-btn" title="Sign out" aria-label="Sign out" onClick={signOut}><LogOut size={18}/></button>}
          {!login && <button ref={toggle} className="mobile-only icon-btn" aria-label="Toggle navigation" aria-controls="navigation"
            aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>}
        </div>
      </div>
    </header>
  );
}
