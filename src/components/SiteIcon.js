// Draw marks locally so opening history never discloses audited domains to a favicon service.
export default function SiteIcon({ host }) {
  let mark;
  if (host === 'stripe.com') {
    mark = <path fill="#635bff" d="M18.2 2.9v4.7c-1.7-.9-3.4-1.4-5-1.4-1.2 0-2 .4-2 1.2 0 2.3 8 1.2 8 7.8 0 4-3.1 6.2-7.6 6.2-2.2 0-4.4-.4-6.3-1.3v-4.9c1.9 1.1 4.1 1.8 6.3 1.8 1.2 0 2.1-.3 2.1-1.3 0-2.5-8.1-1.6-8.1-7.7 0-3.6 2.8-6.1 7.3-6.1 2 0 3.8.4 5.3 1Z"/>;
  } else if (host === 'vercel.com' || host.endsWith('.vercel.app')) {
    mark = <path fill="currentColor" d="M12 2 24 22H0Z"/>;
  } else if (host === 'linear.app') {
    mark = <path fill="#5963e8" d="M3.65 5.05A10.9 10.9 0 0 1 19 20.4ZM2.75 6.4 17.6 21.25l-2.3 1L1.75 8.7ZM1.27 10.5 13.5 22.73l-3.5-.1-8.63-8.6ZM2.4 17l4.6 4.6A11 11 0 0 1 2.4 17"/>;
  } else if (host === 'supabase.com') {
    mark = <path fill="#28bb85" d="M13 1 2 13q-1 1.5 1 1.5h8V23L22 10q1-1.5-1-1.5h-8Z"/>;
  } else if (host === 'claude.ai') {
    mark = Array.from({length: 13}, (_, i) => <path key={i} fill="#d87752" transform={`rotate(${i*360/13} 12 12)`} d="M11 1 13 1 12.9 13H11Z"/>);
  } else if (host === 'vitest.dev') {
    mark = <><path d="M2 13l7 7L22 7" stroke="#70a225" strokeWidth="3" fill="none"/><path fill="#ffb517" d="m9 1-6 9h5l-1 6L16 5h-6l2-4Z"/></>;
  } else {
    return <span className="site-initial" aria-hidden="true">{host.charAt(0).toUpperCase()}</span>;
  }
  return <svg className="site-icon" aria-hidden="true" viewBox="0 0 24 24">{mark}</svg>;
}
