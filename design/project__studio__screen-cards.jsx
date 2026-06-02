/* studio/screen-cards.jsx — Tela 3: Flashcards + light Quiz */

function FlashcardsScreen({ article, onBack }) {
  const cards = FLASHCARDS[article.id] || FLASHCARDS['precos-dinamicos'];
  const quiz = QUIZ[article.id] || QUIZ['precos-dinamicos'];
  const [mode, setMode] = useState('cards');

  return (
    <div className="screen tns">
      <div className="topbar" style={{ paddingTop: 52 }}>
        <button className="iconbtn" onClick={onBack} aria-label="Voltar"><Icons.arrowL size={22} /></button>
        <div className="eyebrow">estudo</div>
        <button className="iconbtn" aria-label="Mais"><Icons.list size={20} /></button>
      </div>

      <div className="pad" style={{ marginTop: 4, marginBottom: 14 }}>
        <h2 style={{ fontFamily: 'var(--font-title)', fontWeight: 800, fontSize: 17, lineHeight: 1.25,
          letterSpacing: '-0.02em', margin: 0, textWrap: 'pretty', color: 'var(--text)' }}>
          {article.title}
        </h2>
        {/* segmented */}
        <div style={{ display: 'flex', gap: 6, background: 'var(--surface-2)', padding: 4,
          borderRadius: 13, marginTop: 14 }}>
          {[['cards','Flashcards','folder'],['quiz','Quiz','sparkle']].map(([id, label, icon]) => {
            const Icon = Icons[icon]; const on = mode === id;
            return (
              <button key={id} onClick={() => setMode(id)} style={{ flex: 1, height: 38, border: 'none',
                borderRadius: 10, cursor: 'pointer', display: 'inline-flex', alignItems: 'center',
                justifyContent: 'center', gap: 7, fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 13.5,
                background: on ? 'var(--surface)' : 'transparent', color: on ? 'var(--text)' : 'var(--text-2)',
                boxShadow: on ? 'var(--shadow-card)' : 'none', transition: 'all .15s ease' }}>
                <Icon size={16} /> {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="screen-scroll noscroll" style={{ paddingTop: 4 }}>
        {mode === 'cards'
          ? <CardsDeck cards={cards} />
          : <QuizView quiz={quiz} />}
      </div>
    </div>
  );
}

/* ── Flip deck ── */
function CardsDeck({ cards }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = cards[i];

  function go(d) {
    setFlipped(false);
    setTimeout(() => setI(p => Math.max(0, Math.min(cards.length - 1, p + d))), 120);
  }

  return (
    <div className="pad" style={{ display: 'flex', flexDirection: 'column', height: '100%', paddingBottom: 22 }}>
      {/* progress */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <div style={{ flex: 1, height: 5, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: ((i+1)/cards.length*100) + '%', background: 'var(--sun)',
            borderRadius: 999, transition: 'width .3s ease' }} />
        </div>
        <span style={{ fontWeight: 800, fontSize: 12, color: 'var(--text-3)' }}>{i+1}/{cards.length}</span>
      </div>

      {/* card — conditional face swap with a safe scale pop (no 3D mirror, no opacity trap) */}
      <div style={{ flex: 1, minHeight: 340, cursor: 'pointer' }} onClick={() => setFlipped(f => !f)}>
        {!flipped ? (
          <CardFace key={'q' + i}>
            <div className="eyebrow" style={{ color: 'var(--sun-a)' }}>pergunta</div>
            <div style={{ flex: 1, display: 'grid', placeItems: 'center' }}>
              <p style={{ fontFamily: 'var(--font-title)', fontWeight: 700, fontSize: 22, lineHeight: 1.3,
                letterSpacing: '-0.02em', textAlign: 'center', textWrap: 'balance', color: 'var(--text)', margin: 0 }}>
                {card.q}
              </p>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, alignSelf: 'center',
              color: 'var(--text-3)', fontWeight: 700, fontSize: 12.5 }}>
              <Icons.flip size={15} /> toque pra revelar
            </div>
          </CardFace>
        ) : (
          <CardFace key={'a' + i} back>
            <div className="eyebrow" style={{ color: '#fff', opacity: 0.7 }}>resposta</div>
            <div style={{ flex: 1, display: 'grid', placeItems: 'center' }}>
              <p style={{ fontSize: 16.5, lineHeight: 1.5, textAlign: 'center', textWrap: 'pretty',
                color: '#1a1100', fontWeight: 600, margin: 0 }}>
                {card.a}
              </p>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, alignSelf: 'center',
              color: 'rgba(26,17,0,0.55)', fontWeight: 700, fontSize: 12.5 }}>
              <Icons.flip size={15} /> toque pra voltar
            </div>
          </CardFace>
        )}
      </div>

      {/* nav */}
      <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
        <Btn variant="ghost" icon="prev" onClick={() => go(-1)} style={{ flex: 1, opacity: i === 0 ? 0.4 : 1 }}>Anterior</Btn>
        {i === cards.length - 1
          ? <Btn variant="sun" icon="check" onClick={() => { setI(0); setFlipped(false); }} style={{ flex: 1 }}>Recomeçar</Btn>
          : <Btn variant="dark" onClick={() => go(1)} style={{ flex: 1 }}>Próximo</Btn>}
      </div>
    </div>
  );
}

function CardFace({ children, back }) {
  return (
    <div style={{ width: '100%', height: '100%', borderRadius: 24, padding: 26,
      animation: 'tns-cardpop .26s cubic-bezier(.3,.7,.3,1) both',
      display: 'flex', flexDirection: 'column', gap: 14, boxSizing: 'border-box',
      background: back ? 'var(--sun)' : 'var(--surface)',
      border: back ? 'none' : '1px solid var(--hairline)',
      boxShadow: back ? 'var(--shadow-sun)' : 'var(--shadow-card)' }}>
      {children}
    </div>
  );
}

/* ── Quiz ── */
function QuizView({ quiz }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const q = quiz[i];

  function pick(idx) {
    if (picked != null) return;
    setPicked(idx);
    if (idx === q.correct) setScore(s => s + 1);
  }
  function next() {
    if (i === quiz.length - 1) { setDone(true); return; }
    setI(i + 1); setPicked(null);
  }
  function restart() { setI(0); setPicked(null); setScore(0); setDone(false); }

  if (done) {
    const pct = Math.round(score / quiz.length * 100);
    return (
      <div className="pad" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', height: '100%', textAlign: 'center', paddingBottom: 30 }}>
        <div style={{ width: 96, height: 96, borderRadius: 999, background: 'var(--sun)', display: 'grid',
          placeItems: 'center', color: '#1a1100', boxShadow: 'var(--shadow-sun)', marginBottom: 22,
          animation: 'tns-pop .4s ease both' }}>
          <Icons.sparkle size={40} />
        </div>
        <div className="eyebrow">quiz concluído</div>
        <div style={{ fontFamily: 'var(--font-title)', fontWeight: 800, fontSize: 46, letterSpacing: '-0.03em',
          color: 'var(--text)', margin: '6px 0 2px' }}>{score}<span style={{ color: 'var(--text-3)', fontSize: 28 }}>/{quiz.length}</span></div>
        <p style={{ color: 'var(--text-2)', fontSize: 14.5, fontWeight: 600, margin: '0 0 26px' }}>
          {pct >= 100 ? 'perfeito! você dominou o assunto.' : pct >= 66 ? 'muito bem! quase lá.' : 'bom começo — revise os flashcards.'}
        </p>
        <Btn variant="sun" icon="refresh" block onClick={restart}>Refazer o quiz</Btn>
      </div>
    );
  }

  return (
    <div className="pad" style={{ display: 'flex', flexDirection: 'column', height: '100%', paddingBottom: 22 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
        <div style={{ flex: 1, height: 5, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: ((i+1)/quiz.length*100) + '%', background: 'var(--sun)',
            borderRadius: 999, transition: 'width .3s ease' }} />
        </div>
        <span style={{ fontWeight: 800, fontSize: 12, color: 'var(--text-3)' }}>{i+1}/{quiz.length}</span>
      </div>

      <h3 style={{ fontFamily: 'var(--font-title)', fontWeight: 800, fontSize: 21, lineHeight: 1.3,
        letterSpacing: '-0.02em', textWrap: 'balance', color: 'var(--text)', margin: '4px 0 20px' }}>
        {q.q}
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
        {q.options.map((opt, idx) => {
          const isCorrect = idx === q.correct;
          const isPicked = idx === picked;
          let bg = 'var(--surface)', bd = 'var(--border)', fg = 'var(--text)', icon = null;
          if (picked != null) {
            if (isCorrect) { bg = 'var(--c-mint)'; bd = 'var(--c-mint-fg)'; fg = 'var(--c-mint-fg)'; icon = 'check'; }
            else if (isPicked) { bg = 'var(--c-pink)'; bd = 'var(--c-pink-fg)'; fg = 'var(--c-pink-fg)'; icon = 'close'; }
            else { fg = 'var(--text-3)'; }
          }
          const Ic = icon ? Icons[icon] : null;
          return (
            <button key={idx} onClick={() => pick(idx)} disabled={picked != null} style={{ display: 'flex',
              alignItems: 'center', gap: 12, textAlign: 'left', padding: '14px 15px', borderRadius: 15,
              background: bg, border: '1.5px solid ' + bd, cursor: picked == null ? 'pointer' : 'default',
              fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 14.5, color: fg, transition: 'all .2s ease' }}>
              <span style={{ width: 26, height: 26, borderRadius: 999, flex: '0 0 auto', display: 'grid',
                placeItems: 'center', fontWeight: 800, fontSize: 12, border: '1.5px solid currentColor',
                opacity: picked != null && !isCorrect && !isPicked ? 0.5 : 1 }}>
                {Ic ? <Ic size={15} /> : String.fromCharCode(65 + idx)}
              </span>
              <span style={{ flex: 1 }}>{opt}</span>
            </button>
          );
        })}
      </div>

      <div style={{ marginTop: 18, minHeight: 42 }}>
        {picked != null && (
          <Btn variant="dark" block icon={i === quiz.length - 1 ? 'check' : undefined}
            onClick={next} style={{ animation: 'tns-rise .25s ease both' }}>
            {i === quiz.length - 1 ? 'Ver resultado' : 'Próxima'}
          </Btn>
        )}
      </div>
    </div>
  );
}

window.FlashcardsScreen = FlashcardsScreen;
