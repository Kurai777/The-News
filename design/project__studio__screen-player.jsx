/* studio/screen-player.jsx — Tela 2: episode player
   Loading state → live player with 2-voice script highlighting. */

/* Per-line timing derived from text length (so the highlight tracks speech). */
function lineTimings(script) {
  let t = 0;
  return script.map(l => {
    const dur = Math.max(4.5, Math.min(13, l.t.length * 0.072));
    const start = t; t += dur;
    return { start, end: t, dur };
  });
}

const VOICE = {
  A: { name: 'Locutor A', color: 'var(--voice-a)', soft: 'var(--voice-a-soft)' },
  B: { name: 'Locutor B', color: 'var(--voice-b)', soft: 'var(--voice-b-soft)' },
};

/* ── Loading ── */
const GEN_STEPS = [
  { icon: 'paper', label: 'lendo a notícia' },
  { icon: 'sparkle', label: 'escrevendo o roteiro' },
  { icon: 'mic', label: 'sintetizando as 2 vozes' },
  { icon: 'check', label: 'finalizando o episódio' },
];
function GeneratingView({ article, step }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '0 30px', textAlign: 'center' }}>
      {/* animated orb */}
      <div style={{ position: 'relative', width: 132, height: 132, marginBottom: 30 }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 999, background: 'var(--sun)',
          filter: 'blur(22px)', opacity: 0.5, animation: 'tns-pulse 1.8s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', inset: 6, borderRadius: 999, background: 'var(--sun)',
          display: 'grid', placeItems: 'center', boxShadow: 'var(--shadow-sun)' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 38 }}>
            {[0,1,2,3,4].map(i => (
              <span key={i} style={{ width: 5, height: '100%', borderRadius: 3, background: '#1a1100',
                transformOrigin: 'bottom', animation: `tns-bar 0.9s ease-in-out ${i*0.12}s infinite` }} />
            ))}
          </div>
        </div>
      </div>
      <div className="eyebrow" style={{ marginBottom: 8 }}>gerando seu episódio</div>
      <h2 style={{ fontFamily: 'var(--font-title)', fontWeight: 800, fontSize: 21, lineHeight: 1.2,
        letterSpacing: '-0.02em', margin: 0, textWrap: 'balance', color: 'var(--text)' }}>
        montando o podcast em 2 vozes…
      </h2>
      <p style={{ color: 'var(--text-2)', fontSize: 13.5, marginTop: 10, marginBottom: 30, maxWidth: 260 }}>
        “{article.title}”
      </p>
      <div style={{ width: '100%', maxWidth: 280, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {GEN_STEPS.map((s, i) => {
          const Icon = Icons[s.icon];
          const done = i < step, active = i === step;
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 4px',
              opacity: done || active ? 1 : 0.38, transition: 'opacity .4s ease' }}>
              <span style={{ width: 30, height: 30, borderRadius: 9, flex: '0 0 auto', display: 'grid',
                placeItems: 'center', background: done ? 'var(--c-mint)' : active ? 'var(--surface-sun)' : 'var(--surface-2)',
                color: done ? 'var(--c-mint-fg)' : active ? 'var(--sun-a)' : 'var(--text-3)' }}>
                {done ? <Icons.check size={16} /> : <Icon size={16} />}
              </span>
              <span style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--text)' }}>{s.label}</span>
              {active && <span style={{ marginLeft: 'auto', width: 14, height: 14, borderRadius: 999,
                border: '2px solid var(--border)', borderTopColor: 'var(--sun-a)', animation: 'tns-spin .7s linear infinite' }} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── Script ── */
function ScriptLine({ line, state }) {
  const v = VOICE[line.v];
  return (
    <div style={{ display: 'flex', gap: 11, padding: '10px 0',
      opacity: state === 'past' ? 0.45 : 1, transition: 'opacity .3s ease' }}>
      <div style={{ width: 30, height: 30, borderRadius: 999, flex: '0 0 auto', display: 'grid',
        placeItems: 'center', fontFamily: 'var(--font-title)', fontWeight: 800, fontSize: 12,
        color: '#fff', background: v.color,
        boxShadow: state === 'active' ? `0 0 0 4px ${v.soft}` : 'none', transition: 'box-shadow .3s ease' }}>
        {line.v}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase',
          color: v.color, marginBottom: 3 }}>{v.name}</div>
        <div style={{ fontSize: 14, lineHeight: 1.5, fontWeight: state === 'active' ? 600 : 400,
          color: state === 'active' ? 'var(--text)' : 'var(--text-2)',
          background: state === 'active' ? v.soft : 'transparent',
          padding: state === 'active' ? '8px 11px' : '0', borderRadius: 12,
          margin: state === 'active' ? '-2px -4px' : 0, transition: 'all .3s ease' }}>
          {line.t}
        </div>
      </div>
    </div>
  );
}

function PlayerScreen({ episode, pb, onBack, onToggle, onSeek, onSkip, onSpeed }) {
  const { article, script } = episode;
  const timings = React.useMemo(() => lineTimings(script), [script]);
  const total = timings[timings.length - 1].end;
  const elapsed = pb.elapsed;
  const curIdx = timings.findIndex(t => elapsed >= t.start && elapsed < t.end);
  const activeIdx = curIdx === -1 ? (elapsed >= total ? script.length - 1 : 0) : curIdx;

  const scrollRef = useRef(null);
  const lineRefs = useRef([]);
  useEffect(() => {
    const c = scrollRef.current, el = lineRefs.current[activeIdx];
    if (c && el) c.scrollTo({ top: el.offsetTop - c.clientHeight * 0.42, behavior: 'smooth' });
  }, [activeIdx]);

  const pct = Math.min(100, (elapsed / total) * 100);

  function seekBar(e) {
    const r = e.currentTarget.getBoundingClientRect();
    onSeek(((e.clientX - r.left) / r.width) * total);
  }

  if (pb.generating) {
    return (
      <div className="screen tns">
        <PlayerHeader article={article} onBack={onBack} />
        <GeneratingView article={article} step={pb.genStep} />
      </div>
    );
  }

  return (
    <div className="screen tns">
      <PlayerHeader article={article} onBack={onBack} />

      {/* Script (scrolls) */}
      <div ref={scrollRef} className="screen-scroll noscroll" style={{ paddingTop: 8 }}>
        <div className="pad">
          {/* hero */}
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', margin: '6px 0 18px' }}>
            <div style={{ width: 76, height: 76, borderRadius: 18, background: 'var(--sun)', flex: '0 0 auto',
              display: 'grid', placeItems: 'center', color: '#1a1100', boxShadow: 'var(--shadow-sun)' }}>
              <Icons.headphones size={32} />
            </div>
            <div>
              <CatChip cat={article.cat} />
              <h2 style={{ fontFamily: 'var(--font-title)', fontWeight: 800, fontSize: 18, lineHeight: 1.2,
                letterSpacing: '-0.02em', margin: '7px 0 0', textWrap: 'pretty', color: 'var(--text)' }}>
                {article.title}
              </h2>
            </div>
          </div>

          {/* voices legend */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            {['A','B'].map(k => (
              <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 7, flex: 1,
                background: VOICE[k].soft, borderRadius: 12, padding: '8px 11px' }}>
                <span style={{ width: 22, height: 22, borderRadius: 999, background: VOICE[k].color,
                  display: 'grid', placeItems: 'center', color: '#fff', fontFamily: 'var(--font-title)',
                  fontWeight: 800, fontSize: 11 }}>{k}</span>
                <span style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--text)' }}>{VOICE[k].name}</span>
              </div>
            ))}
          </div>

          {/* transcript */}
          <div className="eyebrow" style={{ margin: '14px 0 2px' }}>roteiro do diálogo</div>
          <div style={{ paddingBottom: 30 }}>
            {script.map((l, i) => (
              <div key={i} ref={el => lineRefs.current[i] = el}>
                <ScriptLine line={l} state={i === activeIdx ? 'active' : i < activeIdx ? 'past' : 'future'} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Player controls dock */}
      <div style={{ padding: '14px 20px 26px', background: 'var(--player-bg)', borderTopLeftRadius: 26,
        borderTopRightRadius: 26, boxShadow: '0 -10px 30px rgba(0,0,0,0.18)' }}>
        {/* progress */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700,
          color: 'var(--player-text-2)', marginBottom: 8 }}>
          <span>{fmt(elapsed)}</span><span>{fmt(total)}</span>
        </div>
        <div onClick={seekBar} style={{ height: 6, borderRadius: 999, background: 'rgba(255,255,255,0.16)',
          cursor: 'pointer', position: 'relative', marginBottom: 16 }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: pct + '%',
            background: 'var(--sun)', borderRadius: 999 }} />
          <div style={{ position: 'absolute', left: pct + '%', top: '50%', width: 14, height: 14,
            borderRadius: 999, background: '#fff', transform: 'translate(-50%,-50%)',
            boxShadow: '0 1px 4px rgba(0,0,0,0.4)' }} />
        </div>
        {/* buttons */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button className="mp-speed" onClick={onSpeed} style={{ minWidth: 46 }}>{pb.speed}x</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <button className="mp-btn ghost" onClick={() => onSkip(-15)}><Icons.back15 size={22} /></button>
            <button onClick={onToggle} style={{ width: 66, height: 66, borderRadius: 999, border: 'none',
              cursor: 'pointer', background: 'var(--yellow)', color: '#1a1100', display: 'grid', placeItems: 'center',
              boxShadow: '0 6px 20px rgba(255,199,0,0.4)' }}>
              {pb.playing ? <Icons.pause size={26} /> : <Icons.play size={26} />}
            </button>
            <button className="mp-btn ghost" onClick={() => onSkip(15)}><Icons.fwd15 size={22} /></button>
          </div>
          <div style={{ minWidth: 46, display: 'grid', placeItems: 'center' }}>
            <button className="mp-btn ghost" onClick={() => onSeek(0)}><Icons.refresh size={18} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PlayerHeader({ article, onBack }) {
  return (
    <div className="topbar" style={{ paddingTop: 52 }}>
      <button className="iconbtn" onClick={onBack} aria-label="Voltar"><Icons.arrowL size={22} /></button>
      <div className="eyebrow">episódio</div>
      <button className="iconbtn" aria-label="Mais"><Icons.list size={20} /></button>
    </div>
  );
}

window.PlayerScreen = PlayerScreen;
window.lineTimings = lineTimings;
