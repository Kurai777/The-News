/* studio/icons.jsx — thin outline icon set (stroke = currentColor)
   Matches The News' light, outlined icon language. */

const Ic = ({ d, size = 22, sw = 1.8, fill = 'none', children, vb = '0 0 24 24', style }) => (
  <svg width={size} height={size} viewBox={vb} fill={fill}
       stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
       style={style}>
    {d ? <path d={d} /> : children}
  </svg>
);

const Icons = {
  headphones: (p) => <Ic {...p}><path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="2.5" y="13.5" width="4" height="7" rx="2"/><rect x="17.5" y="13.5" width="4" height="7" rx="2"/></Ic>,
  heart: (p) => <Ic {...p} d="M12 20s-7-4.4-9.3-8.3C1.2 9 2.2 5.7 5.2 5.1c1.9-.4 3.6.6 4.8 2 1.2-1.4 2.9-2.4 4.8-2 3 .6 4 3.9 2.5 6.6C19 15.6 12 20 12 20z"/>,
  chat: (p) => <Ic {...p}><path d="M21 11.5a8.5 8.5 0 01-12.3 7.6L3 20.5l1.4-5.2A8.5 8.5 0 1121 11.5z"/></Ic>,
  gear: (p) => <Ic {...p}><circle cx="12" cy="12" r="3"/><path d="M19.4 13a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-2.9 1.2v.2a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.6 1.7 1.7 0 00-1.9.4l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00-1.2-2.9H3a2 2 0 110-4h.1A1.7 1.7 0 004.7 8a1.7 1.7 0 00-.4-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3H9a1.7 1.7 0 001-1.5V2a2 2 0 114 0v.1a1.7 1.7 0 001 1.6 1.7 1.7 0 001.9-.4l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9V8a1.7 1.7 0 001.5 1H22a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></Ic>,
  play: (p) => <Ic {...p} fill="currentColor" sw={0}><path d="M7 5.5v13a1 1 0 001.5.86l11-6.5a1 1 0 000-1.72l-11-6.5A1 1 0 007 5.5z"/></Ic>,
  pause: (p) => <Ic {...p} fill="currentColor" sw={0}><rect x="6.5" y="5" width="4" height="14" rx="1.4"/><rect x="13.5" y="5" width="4" height="14" rx="1.4"/></Ic>,
  back15: (p) => <Ic {...p}><path d="M4 12a8 8 0 108-8M4 12V6m0 6h6"/><text x="12" y="15.5" fontSize="7" fontWeight="700" stroke="none" fill="currentColor" textAnchor="middle" fontFamily="var(--font-ui)">15</text></Ic>,
  fwd15: (p) => <Ic {...p}><path d="M20 12a8 8 0 11-8-8M20 12V6m0 6h-6"/><text x="12" y="15.5" fontSize="7" fontWeight="700" stroke="none" fill="currentColor" textAnchor="middle" fontFamily="var(--font-ui)">15</text></Ic>,
  prev: (p) => <Ic {...p} fill="currentColor" sw={0}><path d="M18 6.5v11a1 1 0 01-1.5.86L8 13.4V17a1 1 0 01-2 0V7a1 1 0 012 0v3.6l8.5-4.96A1 1 0 0118 6.5z"/></Ic>,
  next: (p) => <Ic {...p} fill="currentColor" sw={0}><path d="M6 6.5v11a1 1 0 001.5.86L16 13.4V17a1 1 0 002 0V7a1 1 0 00-2 0v3.6L7.5 5.64A1 1 0 006 6.5z"/></Ic>,
  close: (p) => <Ic {...p} d="M6 6l12 12M18 6L6 18"/>,
  chevR: (p) => <Ic {...p} d="M9 6l6 6-6 6"/>,
  chevD: (p) => <Ic {...p} d="M6 9l6 6 6-6"/>,
  arrowL: (p) => <Ic {...p} d="M19 12H5m0 0l6-6m-6 6l6 6"/>,
  folder: (p) => <Ic {...p}><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/></Ic>,
  help: (p) => <Ic {...p}><path d="M21 11.5a8.5 8.5 0 01-12.3 7.6L3 20.5l1.4-5.2A8.5 8.5 0 1121 11.5z"/><path d="M9.6 9.4a2.4 2.4 0 014.6.9c0 1.6-2.2 2-2.2 2"/><circle cx="12" cy="15.6" r="0.4" fill="currentColor" stroke="currentColor"/></Ic>,
  sparkle: (p) => <Ic {...p} fill="currentColor" sw={0}><path d="M12 3l1.6 4.6L18 9l-4.4 1.4L12 15l-1.6-4.6L6 9l4.4-1.4L12 3z"/><path d="M19 14l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z"/></Ic>,
  home: (p) => <Ic {...p}><path d="M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6h-6v6H5a1 1 0 01-1-1v-8z"/></Ic>,
  paper: (p) => <Ic {...p}><path d="M5 4h11a1 1 0 011 1v13a2 2 0 002 2H6a1 1 0 01-1-1V4z"/><path d="M8 8h6M8 11h6M8 14h4"/></Ic>,
  flame: (p) => <Ic {...p}><path d="M12 3c1 3-2 4-2 7a2 2 0 104 0c0 0 1 1 1 2.5A3.5 3.5 0 0112 16a4 4 0 01-4-4c0-4 4-5 4-9z"/></Ic>,
  book: (p) => <Ic {...p}><path d="M4 5a2 2 0 012-2h6v16H6a2 2 0 00-2 2V5z"/><path d="M20 5a2 2 0 00-2-2h-6v16h6a2 2 0 012 2V5z"/></Ic>,
  menu: (p) => <Ic {...p} d="M4 7h16M4 12h16M4 17h16"/>,
  sun: (p) => <Ic {...p}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></Ic>,
  moon: (p) => <Ic {...p} d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/>,
  mic: (p) => <Ic {...p}><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></Ic>,
  check: (p) => <Ic {...p} d="M5 13l4 4L19 7"/>,
  refresh: (p) => <Ic {...p}><path d="M21 12a9 9 0 11-2.6-6.3M21 4v5h-5"/></Ic>,
  bolt: (p) => <Ic {...p} fill="currentColor" sw={0}><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/></Ic>,
  clock: (p) => <Ic {...p}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></Ic>,
  flip: (p) => <Ic {...p}><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5"/><path d="M21 12a9 9 0 01-15 6.7L3 16M3 21v-5h5"/></Ic>,
  user: (p) => <Ic {...p}><circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0114 0"/></Ic>,
  list: (p) => <Ic {...p} d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>,
  waveform: (p) => <Ic {...p} d="M4 12h2M8 8v8M12 5v14M16 9v6M20 12h0"/>,
};

window.Icons = Icons;
