/* studio/app.jsx — The News Studio shell: state, theme, playback, routing, tweaks */

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "dark": false,
  "titleFont": "Sora",
  "primary": "sun",
  "cards": "shadow"
}/*EDITMODE-END*/;

const FONT_STACK = {
  "Sora": "'Sora', system-ui, sans-serif",
  "Plus Jakarta": "'Plus Jakarta Sans', system-ui, sans-serif",
  "Space Grotesk": "'Space Grotesk', system-ui, sans-serif",
};
const SPEEDS = [1, 1.25, 1.5, 2];

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const theme = t.dark ? 'dark' : 'light';

  const [screen, setScreen] = useState('home');       // home | player | cards
  const [tone, setTone] = useState('descontraido');
  const [episode, setEpisode] = useState(null);        // { article, tone, script, total }
  const [cardsArticle, setCardsArticle] = useState(null);
  const [ask, setAsk] = useState(null);                // article | null
  const [pb, setPb] = useState({ generating: false, genStep: 0, playing: false, elapsed: 0, speed: 1.5 });

  const genTimer = useRef(null);
  const tickTimer = useRef(null);

  // apply title font tweak
  useEffect(() => {
    document.documentElement.style.setProperty('--font-title', FONT_STACK[t.titleFont] || FONT_STACK.Sora);
  }, [t.titleFont]);

  // ── playback tick ──
  useEffect(() => {
    clearInterval(tickTimer.current);
    if (pb.playing && !pb.generating && episode) {
      tickTimer.current = setInterval(() => {
        setPb(p => {
          const next = p.elapsed + 0.2 * p.speed;
          if (next >= episode.total) { return { ...p, elapsed: episode.total, playing: false }; }
          return { ...p, elapsed: next };
        });
      }, 200);
    }
    return () => clearInterval(tickTimer.current);
  }, [pb.playing, pb.generating, pb.speed, episode]);

  function startEpisode(article) {
    const script = buildScript(article.id, tone);
    const timings = lineTimings(script);
    const total = timings[timings.length - 1].end;
    setEpisode({ article, tone, script, total });
    setScreen('player');
    setPb({ generating: true, genStep: 0, playing: false, elapsed: 0, speed: 1.5 });
    // step through generation
    clearInterval(genTimer.current);
    let step = 0;
    genTimer.current = setInterval(() => {
      step += 1;
      if (step >= 4) {
        clearInterval(genTimer.current);
        setPb(p => ({ ...p, generating: false, genStep: 4, playing: true, elapsed: 0 }));
      } else {
        setPb(p => ({ ...p, genStep: step }));
      }
    }, 850);
  }

  const togglePlay = () => setPb(p => ({ ...p, playing: !p.playing }));
  const seek = (s) => setPb(p => ({ ...p, elapsed: Math.max(0, Math.min(episode ? episode.total : 0, s)), playing: p.playing }));
  const skip = (d) => seek(pb.elapsed + d);
  const cycleSpeed = () => setPb(p => ({ ...p, speed: SPEEDS[(SPEEDS.indexOf(p.speed) + 1) % SPEEDS.length] }));
  const closeEpisode = () => { setEpisode(null); setPb({ generating: false, genStep: 0, playing: false, elapsed: 0, speed: 1.5 }); };

  function openCards(article) { setCardsArticle(article); setScreen('cards'); }

  // mini-player visible on home when an episode exists
  const showMini = episode && !pb.generating && screen === 'home';

  return (
    <div data-theme={theme} data-primary={t.primary} data-cards={t.cards}
      style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 24, background: t.dark ? '#0A0A0B' : '#E4E4E9', transition: 'background .3s ease' }}>

      <IOSDevice dark={t.dark} width={402} height={860}>
        <div className="tns" style={{ height: '100%', position: 'relative', overflow: 'hidden' }}>

          {screen === 'home' && (
            <HomeScreen theme={theme} onToggleTheme={() => setTweak('dark', !t.dark)}
              tone={tone} setTone={setTone}
              onAudio={startEpisode} onCards={openCards} onAsk={setAsk}
              onNav={() => {}} onHistory={() => {}} onProfile={() => {}} />
          )}

          {screen === 'player' && episode && (
            <PlayerScreen episode={episode} pb={pb}
              onBack={() => setScreen('home')}
              onToggle={togglePlay} onSeek={seek} onSkip={skip} onSpeed={cycleSpeed} />
          )}

          {screen === 'cards' && cardsArticle && (
            <FlashcardsScreen article={cardsArticle} onBack={() => setScreen('home')} />
          )}

          {showMini && (
            <MiniPlayer title={episode.article.title} elapsed={pb.elapsed} total={episode.total}
              playing={pb.playing} speed={pb.speed}
              onToggle={togglePlay} onOpen={() => setScreen('player')} onClose={closeEpisode}
              onSpeed={cycleSpeed} />
          )}

          {ask && <AskSheet article={ask} onClose={() => setAsk(null)} />}
        </div>
      </IOSDevice>

      <TweaksPanel>
        <TweakSection label="Tema" />
        <TweakToggle label="Modo escuro" value={t.dark} onChange={v => setTweak('dark', v)} />
        <TweakSection label="Tipografia" />
        <TweakRadio label="Fonte dos títulos" value={t.titleFont}
          options={['Sora', 'Plus Jakarta', 'Space Grotesk']}
          onChange={v => setTweak('titleFont', v)} />
        <TweakSection label="Identidade" />
        <TweakRadio label="Destaque (botão / aba ativa)" value={t.primary}
          options={['sun', 'yellow', 'black']}
          onChange={v => setTweak('primary', v)} />
        <TweakRadio label="Estilo dos cards" value={t.cards}
          options={['shadow', 'border', 'flat']}
          onChange={v => setTweak('cards', v)} />
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
