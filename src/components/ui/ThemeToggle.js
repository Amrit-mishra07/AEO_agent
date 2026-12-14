'use client';

import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';

function subscribe(callback) {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  function sync() {
    let theme;
    try { theme = localStorage.getItem('theme'); } catch {}
    document.documentElement.dataset.theme = theme || (media.matches ? 'dark' : 'light');
    callback();
  }
  media.addEventListener('change', sync);
  window.addEventListener('storage', sync);
  window.addEventListener('themechange', callback);
  return () => {
    media.removeEventListener('change', sync);
    window.removeEventListener('storage', sync);
    window.removeEventListener('themechange', callback);
  };
}

export default function ThemeToggle() {
  const isDark = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === 'dark', () => false);
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
  function toggle() {
    const theme = isDark ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('theme',theme); } catch {}
    window.dispatchEvent(new Event('themechange'));
  }
  return (
    <button type="button" onClick={toggle} className="btn btn-ghost btn-icon" aria-label={label} title={label}>
      {isDark ? <Sun size={19}/> : <Moon size={19}/>}
    </button>
  );
}
