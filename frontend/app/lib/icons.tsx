// Conjunto de ícones outline (stroke = currentColor) — design The News Studio.

type P = { size?: number; sw?: number; style?: React.CSSProperties };

function Ic({
  size = 22,
  sw = 1.8,
  fill = "none",
  vb = "0 0 24 24",
  style,
  children,
}: P & { fill?: string; vb?: string; children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={vb}
      fill={fill}
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
    >
      {children}
    </svg>
  );
}

// Marca: disco com gradiente + raio (logo do app)
export function SunMark({ size = 24 }: { size?: number }) {
  const id = "sun" + Math.round(size);
  return (
    <svg width={size} height={(size * 24) / 28} viewBox="0 0 28 24" style={{ flex: "0 0 auto" }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF8A00" />
          <stop offset="0.5" stopColor="#FFB300" />
          <stop offset="1" stopColor="#FFC700" />
        </linearGradient>
      </defs>
      <rect x="0" y="10.5" width="11" height="3" rx="1.5" fill={`url(#${id})`} />
      <circle cx="17" cy="12" r="9" fill={`url(#${id})`} />
    </svg>
  );
}

export const Icons = {
  headphones: (p: P) => (
    <Ic {...p}>
      <path d="M4 14v-2a8 8 0 0116 0v2" />
      <rect x="2.5" y="13.5" width="4" height="7" rx="2" />
      <rect x="17.5" y="13.5" width="4" height="7" rx="2" />
    </Ic>
  ),
  folder: (p: P) => (
    <Ic {...p}>
      <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
    </Ic>
  ),
  help: (p: P) => (
    <Ic {...p}>
      <path d="M21 11.5a8.5 8.5 0 01-12.3 7.6L3 20.5l1.4-5.2A8.5 8.5 0 1121 11.5z" />
      <path d="M9.6 9.4a2.4 2.4 0 014.6.9c0 1.6-2.2 2-2.2 2" />
      <circle cx="12" cy="15.6" r="0.4" fill="currentColor" stroke="currentColor" />
    </Ic>
  ),
  clock: (p: P) => (
    <Ic {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Ic>
  ),
  play: (p: P) => (
    <Ic {...p} fill="currentColor" sw={0}>
      <path d="M7 5.5v13a1 1 0 001.5.86l11-6.5a1 1 0 000-1.72l-11-6.5A1 1 0 007 5.5z" />
    </Ic>
  ),
  pause: (p: P) => (
    <Ic {...p} fill="currentColor" sw={0}>
      <rect x="6.5" y="5" width="4" height="14" rx="1.4" />
      <rect x="13.5" y="5" width="4" height="14" rx="1.4" />
    </Ic>
  ),
  back15: (p: P) => (
    <Ic {...p}>
      <path d="M4 12a8 8 0 108-8M4 12V6m0 6h6" />
      <text x="12" y="15.5" fontSize="7" fontWeight="700" stroke="none" fill="currentColor" textAnchor="middle">15</text>
    </Ic>
  ),
  fwd15: (p: P) => (
    <Ic {...p}>
      <path d="M20 12a8 8 0 11-8-8M20 12V6m0 6h-6" />
      <text x="12" y="15.5" fontSize="7" fontWeight="700" stroke="none" fill="currentColor" textAnchor="middle">15</text>
    </Ic>
  ),
  refresh: (p: P) => (
    <Ic {...p}>
      <path d="M21 12a9 9 0 11-2.6-6.3M21 4v5h-5" />
    </Ic>
  ),
  arrowL: (p: P) => <Ic {...p}><path d="M19 12H5m0 0l6-6m-6 6l6 6" /></Ic>,
  list: (p: P) => (
    <Ic {...p}>
      <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
    </Ic>
  ),
  flip: (p: P) => (
    <Ic {...p}>
      <path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5" />
      <path d="M21 12a9 9 0 01-15 6.7L3 16M3 21v-5h5" />
    </Ic>
  ),
  prev: (p: P) => (
    <Ic {...p} fill="currentColor" sw={0}>
      <path d="M18 6.5v11a1 1 0 01-1.5.86L8 13.4V17a1 1 0 01-2 0V7a1 1 0 012 0v3.6l8.5-4.96A1 1 0 0118 6.5z" />
    </Ic>
  ),
  next: (p: P) => (
    <Ic {...p} fill="currentColor" sw={0}>
      <path d="M6 6.5v11a1 1 0 001.5.86L16 13.4V17a1 1 0 002 0V7a1 1 0 00-2 0v3.6L7.5 5.64A1 1 0 006 6.5z" />
    </Ic>
  ),
  check: (p: P) => <Ic {...p}><path d="M5 13l4 4L19 7" /></Ic>,
  close: (p: P) => <Ic {...p}><path d="M6 6l12 12M18 6L6 18" /></Ic>,
  sparkle: (p: P) => (
    <Ic {...p} fill="currentColor" sw={0}>
      <path d="M12 3l1.6 4.6L18 9l-4.4 1.4L12 15l-1.6-4.6L6 9l4.4-1.4L12 3z" />
      <path d="M19 14l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z" />
    </Ic>
  ),
  bolt: (p: P) => (
    <Ic {...p} fill="currentColor" sw={0}>
      <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />
    </Ic>
  ),
  sun: (p: P) => (
    <Ic {...p}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </Ic>
  ),
  moon: (p: P) => <Ic {...p}><path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z" /></Ic>,
  paper: (p: P) => (
    <Ic {...p}>
      <path d="M5 4h11a1 1 0 011 1v13a2 2 0 002 2H6a1 1 0 01-1-1V4z" />
      <path d="M8 8h6M8 11h6M8 14h4" />
    </Ic>
  ),
};

export type IconName = keyof typeof Icons;
