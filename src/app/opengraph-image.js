import { ImageResponse } from 'next/og';

export const alt = 'AEO Agent — Does AI recommend your brand?';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    <div style={{
      ...size, display: 'flex', alignItems: 'center', flexDirection: 'column',
      background: 'linear-gradient(180deg, #fff, #eaf3ff)', color: '#12151c',
      fontFamily: 'sans-serif', fontWeight: 700,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 77, fontSize: 36, letterSpacing: '-0.04em' }}>
        <svg width="52" height="52" viewBox="0 0 40 40">
          <path fill="#164be2" d="M16 6q4-7 8 0l15 29h-8q-3 0-4.5-3L15 10Z"/>
          <path fill="#318aff" d="M1 35 15.9 6c2-4.2 6.2-4.2 8.2 0l1.6 3.1L13 32q-1.6 3-4.8 3Z"/>
          <circle fill="#2586ff" cx="20" cy="31.5" r="3.5"/>
        </svg>
        AEO Agent
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
        marginTop: 55, fontSize: 93, letterSpacing: '-0.055em', lineHeight: 1.05 }}>
        <span>Does AI recommend</span>
        <span style={{ color: '#1260f9' }}>your brand?</span>
      </div>
      <span style={{ fontSize: 29, fontWeight: 400, marginTop: 30, color: '#4a5365' }}>
        See how Gemini finds, understands, and cites your website.
      </span>
      <svg style={{ position: 'absolute', bottom: 0 }} width="1200" height="200" viewBox="0 0 1200 200" fill="none">
        {Array.from({ length: 55 }, (_, i) => (
          <path key={i} stroke="#318aff" opacity=".46" d={`M-20 ${16 + i * 3} C300 ${45 + 6*i} 340 ${300 - 5*i} 600 165 S960 ${-65 + i * 4} 1220 ${115 - i}`}/>
        ))}
      </svg>
    </div>,
    size
  );
}
