/* studio/screen-home.jsx — Tela 1: Home / Curadoria */

function HomeScreen({ theme, onToggleTheme, tone, setTone, onAudio, onCards, onAsk, onNav, onHistory, onProfile }) {
  return (
    <div className="screen tns">
      <div className="screen-scroll noscroll">
        {/* Top bar */}
        <div className="topbar">
          <BrandLogo size={17} />
          <div className="topbar-actions">
            <button className="iconbtn" onClick={onToggleTheme} aria-label="Tema">
              {theme === 'dark' ? <Icons.sun size={20} /> : <Icons.moon size={20} />}
            </button>
            <button className="topbar-link" onClick={onHistory}>histórico</button>
            <button onClick={onProfile} aria-label="Perfil" style={{
              width: 32, height: 32, borderRadius: 999, border: 'none', cursor: 'pointer',
              background: 'var(--surface-2)', color: 'var(--text-2)', display: 'grid', placeItems: 'center',
              fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 12,
            }}>BS</button>
          </div>
        </div>

        {/* Headline */}
        <div className="pad" style={{ marginTop: 8 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 12,
            background: 'var(--surface-sun)', color: 'var(--sun-a)', padding: '5px 11px',
            borderRadius: 999, fontWeight: 800, fontSize: 11, letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
            <Icons.bolt size={13} /> curadoria · perfil saas
          </div>
          <h1 className="headline">
            seu briefing diário pra quem <span className="grad">vive de saas</span>.
          </h1>
          <p className="subhead">
            transforme qualquer notícia em um podcast de 2 vozes ou em flashcards — em um toque.
          </p>
        </div>

        {/* Tone selector */}
        <div className="pad" style={{ marginTop: 22 }}>
          <ToneSelector value={tone} onChange={setTone} />
        </div>

        {/* News list */}
        <div className="pad" style={{ marginTop: 24, paddingBottom: 24 }}>
          <div className="section-h">
            <div className="eyebrow">notícias recomendadas pra você</div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3,
              color: 'var(--text-3)', fontWeight: 700, fontSize: 11.5 }}>
              {NEWS.length} hoje
            </div>
          </div>
          {NEWS.map((a, i) => (
            <NewsCard key={a.id} article={a} index={i}
              onAudio={onAudio} onCards={onCards} onAsk={onAsk} />
          ))}
        </div>
      </div>

      <BottomNav active="home" onNav={onNav} />
    </div>
  );
}

window.HomeScreen = HomeScreen;
