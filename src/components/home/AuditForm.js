'use client';

import { useState, useRef, useSyncExternalStore } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, CircleAlert, Globe, KeyRound, Plus, SlidersHorizontal, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import SiteIcon from '@/components/SiteIcon';
import { useToast } from '@/components/Toast';
import { normalizeKeywords } from '@/view/audit-view-model';

const examples = [
  ['stripe.com', 'best payment API for startups'],
  ['vercel.com', 'Next.js hosting platforms'],
  ['linear.app', 'issue tracking for software teams'],
  ['supabase.com', 'open source Firebase alternatives'],
];
const MAX = 5;
const storageKey = 'aeo_gemini_api_key';

function subscribe(callback) {
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}
function readKey() {
  try { return localStorage.getItem(storageKey) || ''; } catch { return ''; }
}
function parseQueries(value) {
  return value.split(/[,\n]+/).map(s => s.trim()).filter(Boolean);
}

export default function AuditForm() {
  const params = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const [url, setUrl] = useState(params.get('url') || params.get('retry_url') || '');
  const [keywords, setKeywords] = useState(() => normalizeKeywords(params.get('questions') || params.get('retry_questions') || '').slice(0, MAX));
  const [draft, setDraft] = useState('');
  const [panel, setPanel] = useState(keywords.length ? 'queries' : '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fresh, setFresh] = useState(params.get('refresh') === '1');
  const savedKey = useSyncExternalStore(subscribe, readKey, () => '');
  const [keyOverride, setKeyOverride] = useState(null);
  const key = keyOverride ?? savedKey;
  const urlField = useRef(null);
  const queryField = useRef(null);

  function toggle(name) {
    setPanel(panel === name ? '' : name);
    if (name === 'queries' && panel !== name) requestAnimationFrame(() => queryField.current?.focus());
  }

  function collectQueries(value) {
    return [...new Set([...keywords, ...parseQueries(value)])].slice(0, MAX);
  }

  function addQueries(value) {
    setKeywords(collectQueries(value));
    setDraft('');
  }

  function changeKey(next) {
    setKeyOverride(next);
    if (savedKey) {
      try { localStorage.removeItem(storageKey); } catch { toast.error('Could not clear the saved key in this browser.'); }
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const address = url.trim();
    const target = /^https?:\/\//i.test(address) ? address : 'https://' + address;
    try {
      const parsed = new URL(target);
      if (!parsed.hostname.includes('.') || parsed.username || parsed.password || (/^[a-z]+:\/\//i.test(address) && target !== address)) throw new Error();
    } catch {
      setError('Enter a valid website address, like example.com.');
      urlField.current.focus();
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(key.trim() && { 'x-gemini-api-key': key.trim() }) },
        body: JSON.stringify({ url: target, keywords: collectQueries(draft), forceRefresh: fresh }),
      });
      const data = await response.json();
      if (!response.ok || !data.id) throw new Error(data.error || 'Could not start the audit. Try again.');
      if (data.isCached) toast.info('Opened a recent report. Choose “Run fresh” in Options to check again.', 6000);
      router.push('/audit/' + data.id);
    } catch (err) {
      setError(err instanceof SyntaxError ? 'The server did not respond. Please try again.' : err.message);
      setLoading(false);
    }
  }

  const count = collectQueries(draft).length;
  return (
    <div className="audit-entry">
      <form onSubmit={handleSubmit} className="composer">
        <div className="url-field">
          <Globe size={23} strokeWidth={1.7}/>
          <input aria-label="Website URL" inputMode="url" value={url} ref={urlField}
            placeholder="Enter your website URL" disabled={loading} aria-describedby={url ? 'history-notice' : undefined}
            onChange={e => { setUrl(e.target.value); setError(''); }}
            autoCapitalize="none" autoCorrect="off" spellCheck="false" />
          {url && <button type="button" aria-label="Clear website" className="icon-btn" disabled={loading}
            onClick={() => { setUrl(''); setError(''); urlField.current.focus(); }}><X size={18}/></button>}
        </div>
        {url && <p className="history-notice" id="history-notice">Reports appear in shared history. Use public URLs and queries only.</p>}
        {panel === 'queries' && (
          <div className="composer-panel" id="queries">
            <label htmlFor="questions">What might customers ask Gemini? <span>{count} / {MAX}</span></label>
            <div className="tag-box">
              {keywords.map(q => <button key={q} type="button" aria-label={`Remove ${q}`}
                onClick={() => setKeywords(keywords.filter(v => v !== q))}>{q}<X size={14}/></button>)}
              {keywords.length < MAX && <input id="questions" value={draft} ref={queryField}
                placeholder="e.g. Best payment tools for startups"
                onChange={e => setDraft(e.target.value)}
                onPaste={e => {
                  const pasted = e.clipboardData.getData('text');
                  if (/[,\n]/.test(pasted)) { e.preventDefault(); addQueries(pasted); }
                }}
                onKeyDown={e => {
                  if (e.nativeEvent.isComposing) return;
                  if (['Enter', ','].includes(e.key)) { e.preventDefault(); addQueries(draft); }
                  if (e.key === 'Backspace' && !draft) setKeywords(keywords.slice(0, -1));
                }}/>}
            </div>
            <p>Press Enter after each query. Gemini checks whether it cites your site for each one.</p>
          </div>
        )}
        {panel === 'options' && (
          <div className="composer-panel" id="options">
            <label className="refresh-option">
              <input type="checkbox" checked={fresh} onChange={e => setFresh(e.target.checked)}/>
              Run fresh <span>Skip the 7-day cache</span>
            </label>
            <label htmlFor="gemini"><KeyRound size={16}/> Gemini API key <span>Optional</span></label>
            <div className="tag-box">
              <input id="gemini" type="password" autoComplete="off" value={key}
                onChange={e => changeKey(e.target.value)} placeholder="Use your own key"/>
              {key && <button type="button" onClick={() => changeKey('')}>Clear key <X size={14}/></button>}
            </div>
            <p>{key && savedKey && 'A previously saved key is in use. Clear it to remove it from this browser. '}
              Your key goes to this server to run the audit. New keys stay in this form until you leave.{' '}
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Get a key</a>
            </p>
          </div>
        )}
        {error && <p className="form-error" role="alert"><CircleAlert size={17}/>{error}</p>}
        <div className="composer-actions">
          <button type="button" className="option-btn" onClick={() => toggle('queries')} aria-expanded={panel === 'queries'}>
            <Plus size={18}/> {count ? `${count} ${count === 1 ? 'query' : 'queries'}` : 'Add queries'}
          </button>
          <button type="button" className="option-btn" onClick={() => toggle('options')} aria-expanded={panel === 'options'}>
            <SlidersHorizontal size={16}/>{key.trim() ? 'Own key' : fresh ? 'Run fresh' : 'Options'}
          </button>
          <Button type="submit" isLoading={loading} variant="primary" icon={<ArrowRight size={18}/>} iconPosition="right">
            {loading ? 'Starting' : 'Run audit'}
          </Button>
        </div>
      </form>
      <div className="examples">
        <span>Try</span>
        {examples.map(([host, question]) => <button key={host} disabled={loading} onClick={() => {
          setUrl('https://' + host);
          setKeywords([question]);
          setDraft('');
          setError('');
          setPanel('queries');
        }}><SiteIcon host={host}/>{host}</button>)}
      </div>
    </div>
  );
}
