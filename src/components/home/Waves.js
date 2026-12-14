import { useId } from 'react';

// Sweep two families of Bézier curves across the margins. The middle stays clear for the form.
export default function Waves() {
  const id = useId();
  return (
    <svg aria-hidden="true" className="waves" viewBox="0 0 1440 520" preserveAspectRatio="none" fill="none">
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#217aff"/>
          <stop offset=".2" stopColor="#379cff"/>
          <stop offset=".38" stopColor="#84caff" stopOpacity="0"/>
          <stop offset=".62" stopColor="#84caff" stopOpacity="0"/>
          <stop offset=".85" stopColor="#578bff"/>
          <stop offset="1" stopColor="#325cff"/>
        </linearGradient>
      </defs>
      <g stroke={`url(#${id})`} strokeWidth=".85">
        {Array.from({length: 55}, (_, i) => {
          const t = i / 54;
          return <path key={i} opacity={.18 + .45 * Math.sin(Math.PI * t)}
            d={`M-30 ${160 + 205*t} C165 ${95 + 500*t} ${185 + 90*t} ${525 - 325*t*t} 560 ${390 - 60*t}
              M880 ${385 - 120*t} C1160 ${355 + 225*t} 1260 ${80 - 40*t} 1470 ${190 + 235*t}`}/>;
        })}
      </g>
      <g stroke={`url(#${id})`} strokeWidth=".6">
        {Array.from({length: 34}, (_, i) => {
          const t = i / 33;
          return <path key={i} opacity={.12 + .21 * t}
            d={`M-30 ${430 - 110*t} C140 ${460 - 320*t} 270 ${160 + 195*t} 580 300
              M860 310 C1070 ${170 + 80*t} 1280 ${580 - 150*t} 1470 ${290 - 220*t}`}/>;
        })}
      </g>
    </svg>
  );
}
