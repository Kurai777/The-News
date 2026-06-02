/* studio/screen-ask.jsx — "Perguntar" bottom sheet (simulated AI) */

const SUGGESTED = [
  'Qual o principal aprendizado?',
  'Como isso afeta meu SaaS?',
  'Me dá um exemplo prático',
];
const CANNED = {
  'Qual o principal aprendizado?': 'O preço deve acompanhar o valor que o cliente extrai. Cobrança por uso cresce mais rápido na base, mas exige boa telemetria antes de tudo — meça primeiro, precifique depois.',
  'Como isso afeta meu SaaS?': 'Se você cobra plano fixo hoje, vale testar um modelo híbrido: um piso que cobre seu custo + um componente variável atrelado ao uso. Você protege o caixa e captura o cliente que cresce.',
  'Me dá um exemplo prático': 'Imagine uma ferramenta de e-mail: em vez de 3 planos fixos, você cobra um piso de R$49 + R$0,002 por e-mail enviado. Quem manda 10 mil paga pouco; quem escala paga proporcional ao valor.',
  _default: 'Ótima pergunta. Resumindo a notícia: a tendência é cobrar pelo valor entregue, não por uma caixinha fixa. Comece instrumentando o uso, depois adote um modelo híbrido com piso + variável.',
};

function AskSheet({ article, onClose }) {
  const [q, setQ] = useState('');
  const [thread, setThread] = useState([]);
  const [thinking, setThinking] = useState(false);
  const [mounted, setMounted] = useState(false);
  const bodyRef = useRef(null);
  useEffect(() => { requestAnimationFrame(() => setMounted(true)); }, []);
  useEffect(() => { if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight; }, [thread, thinking]);

  function ask(text) {
    if (!text.trim() || thinking) return;
    setThread(t => [...t, { role: 'user', text }]);
    setQ(''); setThinking(true);
    setTimeout(() => {
      setThinking(false);
      setThread(t => [...t, { role: 'ai', text: CANNED[text] || CANNED._default }]);
    }, 1400);
  }

  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, zIndex: 60, display: 'flex',
      flexDirection: 'column', justifyContent: 'flex-end',
      background: mounted ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0)', transition: 'background .3s ease' }}>
      <div onClick={e => e.stopPropagation()} style={{ background: 'var(--surface)', borderTopLeftRadius: 26,
        borderTopRightRadius: 26, maxHeight: '82%', display: 'flex', flexDirection: 'column',
        transform: mounted ? 'translateY(0)' : 'translateY(100%)', transition: 'transform .35s cubic-bezier(.4,.1,.2,1)',
        boxShadow: 'var(--shadow-pop)' }}>
        {/* grabber + header */}
        <div style={{ padding: '10px 18px 6px' }}>
          <div style={{ width: 38, height: 4, borderRadius: 999, background: 'var(--border)', margin: '0 auto 12px' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 11, background: 'var(--c-lilac)',
              color: 'var(--c-lilac-fg)', display: 'grid', placeItems: 'center', flex: '0 0 auto' }}>
              <Icons.help size={19} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: 'var(--font-title)', fontWeight: 800, fontSize: 15, color: 'var(--text)' }}>perguntar sobre a notícia</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-3)', fontWeight: 600, whiteSpace: 'nowrap',
                overflow: 'hidden', textOverflow: 'ellipsis' }}>{article.title}</div>
            </div>
            <button className="iconbtn" onClick={onClose} aria-label="Fechar"><Icons.close size={18} /></button>
          </div>
        </div>

        {/* body */}
        <div ref={bodyRef} className="noscroll" style={{ flex: 1, overflowY: 'auto', padding: '8px 18px 4px', minHeight: 120 }}>
          {thread.length === 0 && (
            <div style={{ padding: '18px 0 8px' }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>experimente perguntar</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {SUGGESTED.map(s => (
                  <button key={s} onClick={() => ask(s)} style={{ textAlign: 'left', padding: '12px 14px',
                    borderRadius: 13, border: '1.5px solid var(--border)', background: 'var(--surface)',
                    color: 'var(--text)', fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 13.5,
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 9 }}>
                    <Icons.sparkle size={15} style={{ color: 'var(--sun-a)' }} /> {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {thread.map((m, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
              margin: '8px 0', animation: 'tns-rise .3s ease both' }}>
              <div style={{ maxWidth: '84%', padding: '11px 14px', borderRadius: 16, fontSize: 14, lineHeight: 1.5,
                background: m.role === 'user' ? 'var(--text)' : 'var(--surface-2)',
                color: m.role === 'user' ? 'var(--bg)' : 'var(--text)',
                borderBottomRightRadius: m.role === 'user' ? 4 : 16,
                borderBottomLeftRadius: m.role === 'ai' ? 4 : 16, fontWeight: m.role === 'user' ? 600 : 400 }}>
                {m.text}
              </div>
            </div>
          ))}
          {thinking && (
            <div style={{ display: 'flex', gap: 6, padding: '12px 4px', alignItems: 'center' }}>
              {[0,1,2].map(i => (
                <span key={i} style={{ width: 8, height: 8, borderRadius: 999, background: 'var(--text-3)',
                  animation: `tns-pulse 1s ease-in-out ${i*0.18}s infinite` }} />
              ))}
            </div>
          )}
        </div>

        {/* input */}
        <div style={{ padding: '10px 14px calc(14px + env(safe-area-inset-bottom))', borderTop: '1px solid var(--hairline)',
          display: 'flex', gap: 8, alignItems: 'center' }}>
          <input value={q} onChange={e => setQ(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && ask(q)}
            placeholder="escreva sua pergunta…" style={{ flex: 1, height: 44, border: '1.5px solid var(--border)',
            borderRadius: 13, padding: '0 15px', fontFamily: 'var(--font-ui)', fontSize: 14, background: 'var(--surface-2)',
            color: 'var(--text)', outline: 'none' }} />
          <button onClick={() => ask(q)} disabled={!q.trim()} style={{ width: 44, height: 44, borderRadius: 13,
            border: 'none', background: q.trim() ? 'var(--sun)' : 'var(--surface-2)',
            color: q.trim() ? '#1a1100' : 'var(--text-3)', display: 'grid', placeItems: 'center', cursor: 'pointer',
            boxShadow: q.trim() ? 'var(--shadow-sun)' : 'none' }}>
            <Icons.next size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}

window.AskSheet = AskSheet;
