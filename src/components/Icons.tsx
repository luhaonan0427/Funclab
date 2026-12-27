const paths = {
  history: 'M3 5v5h5 M3.8 9.8a9 9 0 1 1 1.7 8.5 M12 7v5l3.5 2',
  book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14',
  full: 'M8 3H4q-1 0-1 1v4 M16 3h4q1 0 1 1v4 M21 16v4q0 1-1 1h-4 M3 16v4q0 1 1 1h4',
  shrink: 'M3 8h5V3 M21 8h-5V3 M16 21v-5h5 M8 21v-5H3',
  settings: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  save: 'M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4zM9 9h6m-3-3v6',
  trash: 'M4 6h16M10 10v7m4-7v7M6 6l1 15h10l1-15M9 6V3h6v3',
  close: 'M6 6l12 12M6 18 18 6',
  bulb: 'M9 17c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8H9Zm1 4h4M12 17v-6m-2-2 2 2 2-2',
  play: 'M6 4l13 8-13 8z',
  pause: 'M8 5v14M16 5v14',
  drag: 'M3 12h18M6 9l-3 3 3 3m12-6 3 3-3 3',
}

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
}

export function Logo() {
  return <svg viewBox="0 0 46 42" width="45" height="41" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 31c8 0 10-22 19-22s10 22 20 22" stroke="#225ee9" strokeWidth="6.2"/>
    <path d="M4 20c8-1 10 15 18 15s11-27 19-28" stroke="#62a4ff" strokeWidth="6.2"/>
    <path d="M13 19C16 12 18 9 22 9c4.3 0 6.8 5.1 9.5 11.4" stroke="#225ee9" strokeWidth="6.2"/>
  </svg>
}

// A compact preview of the actual construction in each lab.
export function Thumbnail({ id }: { id: string }) {
  return <svg className="thumbnail" viewBox="0 0 72 50" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id={'t-' + id} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="currentColor" stopOpacity=".37" />
        <stop offset="1" stopColor="currentColor" stopOpacity=".06" />
      </linearGradient>
    </defs>
    {id === 'normal' && <>
      <path d="M4 42C25 42 21 7 36 7S47 42 68 42" fill="url(#t-normal)"/>
      <path d="M36 9V42" strokeDasharray="2.5 4" strokeWidth="1.4" opacity=".7"/>
      <path d="M4 42H68" strokeWidth="1.2" opacity=".45"/>
    </>}
    {id === 'limit' && <>
      <path d="M5 9H68" strokeDasharray="3 4" strokeWidth="1.6" opacity=".75"/>
      <path d="M5 43Q17 16 40 13L66 10" />
      {[8,19,33,49,64].map((x,i)=><circle key={x} cx={x} cy={[37,23,15,12,10][i]} r={i===4?3.5:2.4} fill={i===4?'var(--surface)':'currentColor'} strokeWidth="2"/>)}
    </>}
    {id === 'derivative' && <>
      <path d="M5 43Q41 43 56 5" />
      <path d="M17 44L66 5" strokeWidth="2" strokeDasharray="4 4"/>
      <circle cx="38" cy="27" r="3.5" fill="currentColor" />
    </>}
    {id === 'integral' && <>
      {[6,12,21,34].map((h,i)=><rect key={h} x={12+i*12} y={43-h} width="10.5" height={h} rx="1" fill="currentColor" fillOpacity={0.19+i*0.11} strokeWidth="1.4"/>)}
      <path d="M5 40Q39 39 56 5M5 43H66"/>
    </>}
  </svg>
}
