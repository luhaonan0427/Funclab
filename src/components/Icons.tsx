const paths = {
  share:'M9 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM21 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8.6 10.5l6.8-4M8.6 13.5l6.8 4',
  copy:'M9 9h12v12H9zM15 6V3H3v12h3',
  print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
  function:'M3 16c3 0 4-9 7-9s4 10 7 10 3-6 5-7M4 3v18h17',
  plus:'M4 12h16M12 4v16',
  minus:'M4 12h16',
  fit:'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M8 12h8m-4-4v8',
  switch:'M4 8h16l-4-4m4 12H4l4 4',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  diagonal: 'M5 19 19 5m-12 0h12v12',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M4 5h.5m0 7H4m0 7h.5M9 5h11M9 12h11M9 19h11',
  pin: 'M14 3l7 7-3 1-4 5-1 4-9-9 4-1 5-4zM9 15l-6 6',
  wave: 'M1 12h4l3-9 5 18 3-13 2 4h5',
  down:'M6 9l6 6 6-6',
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
  return <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true" fill="none" stroke="#3854ee" strokeWidth="3.2">
    {[0,60,120].map(deg=><ellipse key={deg} cx="20" cy="20" rx="7" ry="18" transform={'rotate('+deg+' 20 20)'}/>)}
  </svg>
}
