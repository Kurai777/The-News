/* studio/components.jsx — shared UI primitives */

const { useState, useEffect, useRef } = React;

/* The sun mark — gradient disc with a ray, as in the app logo */
function SunMark({ size = 22 }) {
  const id = 'sun' + Math.round(size);
  return (
    <svg width={size} height={size} viewBox="0 0 28 24" style={{ flex: '0 0 auto' }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF8A00" />
          <stop offset="0.5" stopColor="#FFB300" />
          <stop offset="1" stopColor="#FFC700" />
        </linearGradient>
      </defs>
      <rect x="0" y="10.5" width="11" height="3" rx="1.5" fill={`url(#${id})`} />
      <circle cx="17" cy="12" r="9" fill={`url(#${id})`} />
    </svg>);

}

function BrandLogo({ size = 18 }) {
  return (
    <div className="brand">
      <SunMark size={size + 6} />
      <div className="brand-name" style={{ fontSize: size }}>
        the news <span className="studio">studio</span>
      </div>
    </div>);

}

function IconBtn({ icon, badge, onClick, label, size = 22 }) {
  const Icon = Icons[icon];
  return (
    <button className="iconbtn" onClick={onClick} aria-label={label}>
      <Icon size={size} />
      {badge != null && <span className="badge">{badge}</span>}
    </button>);

}

function CatChip({ cat }) {
  const c = CATEGORIES[cat] || CATEGORIES.tecnologia;
  const tone = c.tone;
  return (
    <span className="catchip" style={{ ...{
        background: `var(--c-${tone})`, color: `var(--c-${tone}-fg)`, backgroundColor: "rgb(255, 246, 230)"
      }, color: "rgb(207, 154, 18)" }}>{c.label}</span>);

}

function Pill({ children, active, sun, dot, onClick }) {
  return (
    <button className={'pill' + (active ? ' active' : '') + (sun ? ' sun' : '')} onClick={onClick}>
      {dot && <span className="dot" style={dot === true ? null : { background: dot }} />}
      {children}
    </button>);

}

function Btn({ variant = 'outline', icon, children, onClick, size, block, iconOnly, style }) {
  const Icon = icon ? Icons[icon] : null;
  return (
    <button
      className={'btn btn-' + variant + (size === 'sm' ? ' btn-sm' : '') + (block ? ' btn-block' : '') + (iconOnly ? ' btn-icononly' : '')}
      onClick={onClick} style={style}>
      {Icon && <Icon size={size === 'sm' ? 16 : 18} />}
      {children}
    </button>);

}

/* Tone selector — Descontraído / Formal / Didático */
const TONES = [
{ id: 'descontraido', label: 'Descontraído' },
{ id: 'formal', label: 'Formal' },
{ id: 'didatico', label: 'Didático' }];

function ToneSelector({ value, onChange }) {
  return (
    <div>
      <div className="eyebrow" style={{ marginBottom: 9 }}>tom da conversa · áudio</div>
      <div style={{ display: 'flex', gap: 8 }}>
        {TONES.map((t, i) =>
        <Pill key={t.id} active={value === t.id} sun={value === t.id}
        onClick={() => onChange(t.id)}>{t.label}</Pill>
        )}
      </div>
    </div>);

}

function NewsCard({ article, onAudio, onCards, onAsk, index = 0 }) {
  return (
    <article className="newscard" style={{ animationDelay: index * 60 + 'ms' }}>
      <div className="newscard-top">
        <div style={{ flex: 1 }}>
          <CatChip cat={article.cat} />
          <h3 className="newscard-title">{article.title}</h3>
          <p className="newscard-sum">{article.summary}</p>
          <div className="newscard-meta">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Icons.clock size={13} /> {article.minutes} min
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Icons.headphones size={13} /> {article.plays}
            </span>
          </div>
        </div>
      </div>
      <div className="newscard-actions">
        <Btn variant="sun" icon="headphones" onClick={() => onAudio(article)}>Áudio</Btn>
        <Btn variant="outline" icon="folder" onClick={() => onCards(article)}>Flashcards</Btn>
        <Btn variant="outline" icon="help" iconOnly onClick={() => onAsk(article)} aria-label="Perguntar" />
      </div>
    </article>);

}

const NAV = [
{ id: 'edicao', label: 'edição', icon: 'paper' },
{ id: 'habitos', label: 'hábitos', icon: 'flame' },
{ id: 'home', label: 'home', icon: 'home' },
{ id: 'livros', label: 'livros', icon: 'book' },
{ id: 'mais', label: 'mais', icon: 'menu' }];

function BottomNav({ active = 'home', onNav }) {
  return (
    <nav className="bottomnav">
      {NAV.map((n) => {
        const Icon = Icons[n.icon];
        return (
          <button key={n.id} className={'navitem' + (active === n.id ? ' active' : '')}
          onClick={() => onNav && onNav(n.id)}>
            <span className="navicon"><Icon size={21} /></span>
            {n.label}
          </button>);

      })}
    </nav>);

}

/* Docked mini-player */
function MiniPlayer({ title, elapsed, total, playing, speed, onToggle, onOpen, onClose, onSpeed }) {
  return (
    <div className="miniplayer" onClick={onOpen}>
      <div className="mp-cover"><Icons.headphones size={20} /></div>
      <div className="mp-info">
        <div className="mp-title">{title}</div>
        <div className="mp-time">{fmt(elapsed)} / {fmt(total)}</div>
      </div>
      <button className="mp-btn ghost" onClick={(e) => {e.stopPropagation();onToggle();}}>
        {playing ? <Icons.pause size={18} /> : <Icons.play size={18} />}
      </button>
      <button className="mp-speed" onClick={(e) => {e.stopPropagation();onSpeed();}}>{speed}x</button>
      <button className="mp-btn ghost" style={{ width: 32, height: 32 }} onClick={(e) => {e.stopPropagation();onClose();}}>
        <Icons.close size={15} />
      </button>
    </div>);

}

function fmt(s) {
  s = Math.max(0, Math.floor(s));
  const m = Math.floor(s / 60);
  const ss = String(s % 60).padStart(2, '0');
  return m + ':' + ss;
}

Object.assign(window, {
  SunMark, BrandLogo, IconBtn, CatChip, Pill, Btn, ToneSelector,
  NewsCard, BottomNav, MiniPlayer, NAV, TONES, fmt
});