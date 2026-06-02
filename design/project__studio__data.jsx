/* studio/data.jsx — curated content for the SaaS persona.
   News cards, 2-voice episode scripts, flashcards/quiz. */

const CATEGORIES = {
  tecnologia: { label: 'tecnologia', tone: 'blue' },
  saas:       { label: 'saas',       tone: 'lilac' },
  produto:    { label: 'produto',    tone: 'mint' },
  mercado:    { label: 'mercado',    tone: 'cream' },
  ia:         { label: 'ia',         tone: 'pink' },
};

const NEWS = [
  {
    id: 'precos-dinamicos',
    cat: 'saas',
    title: 'Preços dinâmicos viram padrão no SaaS B2B',
    summary: 'Cada vez mais empresas trocam planos fixos por cobrança baseada em uso e em valor entregue.',
    minutes: 16, plays: '2,3k',
  },
  {
    id: 'ia-suporte',
    cat: 'ia',
    title: 'Agentes de IA já resolvem 60% dos tickets de suporte',
    summary: 'O atendimento deixou de ser custo e virou alavanca de retenção para produtos enxutos.',
    minutes: 12, plays: '1,8k',
  },
  {
    id: 'plg-vendas',
    cat: 'produto',
    title: 'Product-led growth não matou o time de vendas — fundiu os dois',
    summary: 'O novo manual junta self-service no topo do funil com vendas consultivas no enterprise.',
    minutes: 14, plays: '3,1k',
  },
  {
    id: 'churn-2026',
    cat: 'mercado',
    title: 'O churn médio caiu, mas a expansão ficou mais difícil',
    summary: 'Reter virou fácil; crescer dentro da base virou o jogo difícil de 2026.',
    minutes: 11, plays: '980',
  },
  {
    id: 'micro-saas',
    cat: 'tecnologia',
    title: 'A era do micro-SaaS: times de uma pessoa faturando 7 dígitos',
    summary: 'Ferramentas de IA e infraestrutura barata derrubaram o custo de fundar uma empresa de software.',
    minutes: 13, plays: '4,6k',
  },
];

const NEWS_BY_ID = Object.fromEntries(NEWS.map(n => [n.id, n]));

/* Episode scripts — keyed by article. Two hosts, alternating turns.
   Tone variants shape the opening; body stays consistent for the demo. */
const TONE_OPENERS = {
  descontraido: [
    { v: 'A', t: 'Bom dia! Senta que lá vem história — hoje o assunto é preço de SaaS.' },
    { v: 'B', t: 'E olha, esse é daqueles que mexe no bolso de todo fundador. Bora?' },
  ],
  formal: [
    { v: 'A', t: 'Olá. No episódio de hoje, analisamos a transição para modelos de cobrança dinâmica no SaaS B2B.' },
    { v: 'B', t: 'Um tema central para quem define estratégia de receita. Vamos aos pontos.' },
  ],
  didatico: [
    { v: 'A', t: 'Oi! Antes de tudo: o que significa "preço dinâmico"? Vou explicar do zero.' },
    { v: 'B', t: 'Perfeito. E eu vou trazendo exemplos práticos pra fixar cada ideia.' },
  ],
};

const SCRIPT_BODY = [
  { v: 'A', t: 'A ideia é simples: em vez de três planos fixos, o cliente paga pelo valor que extrai do produto.' },
  { v: 'B', t: 'Tipo cobrar por mensagem enviada, por usuário ativo, por receita processada — não por uma caixinha.' },
  { v: 'A', t: 'Exato. O dado mais forte: empresas com cobrança por uso cresceram 38% mais rápido na base existente.' },
  { v: 'B', t: 'Mas tem um porém, né? Previsibilidade de receita despenca se você não souber medir o uso direito.' },
  { v: 'A', t: 'Esse é o ponto. Sem telemetria boa, preço dinâmico vira loteria. Instrumentação vem antes do preço.' },
  { v: 'B', t: 'E pro fundador ouvindo: comece híbrido. Um piso fixo que cobre o custo, mais um componente variável.' },
  { v: 'A', t: 'Assim você protege o caixa e ainda captura o cliente que cresce. O melhor dos dois mundos.' },
  { v: 'B', t: 'Resumo: meça primeiro, cobre pelo valor, e mantenha um piso. É isso por hoje!' },
];

function buildScript(articleId, tone) {
  const opener = TONE_OPENERS[tone] || TONE_OPENERS.descontraido;
  return [...opener, ...SCRIPT_BODY];
}

const FLASHCARDS = {
  'precos-dinamicos': [
    { q: 'O que é cobrança baseada em uso?', a: 'Um modelo em que o cliente paga proporcionalmente ao quanto usa o produto — por mensagem, usuário ativo ou volume processado — em vez de um plano fixo.' },
    { q: 'Qual o principal risco do preço dinâmico?', a: 'Perda de previsibilidade de receita. Sem boa telemetria de uso, a estimativa de faturamento fica imprecisa.' },
    { q: 'Quanto mais rápido cresce a base com cobrança por uso?', a: '~38% mais rápido na expansão dentro da base existente, segundo o dado citado no episódio.' },
    { q: 'Qual estratégia híbrida é recomendada?', a: 'Um piso fixo que cobre o custo operacional, somado a um componente variável atrelado ao valor entregue.' },
  ],
};

const QUIZ = {
  'precos-dinamicos': [
    {
      q: 'Qual a vantagem central da cobrança baseada em uso?',
      options: [
        'Receita mais previsível mês a mês',
        'O preço acompanha o valor que o cliente extrai',
        'Elimina a necessidade de time de vendas',
        'Reduz o custo de infraestrutura',
      ],
      correct: 1,
    },
    {
      q: 'O que deve vir ANTES de definir um preço dinâmico?',
      options: [
        'Uma rodada de investimento',
        'Boa instrumentação e telemetria de uso',
        'Contratar mais vendedores',
        'Lançar um app mobile',
      ],
      correct: 1,
    },
    {
      q: 'O que é o modelo híbrido recomendado?',
      options: [
        'Só plano gratuito + anúncios',
        'Piso fixo + componente variável por valor',
        'Pagamento único vitalício',
        'Cobrança apenas anual',
      ],
      correct: 1,
    },
  ],
};

Object.assign(window, { CATEGORIES, NEWS, NEWS_BY_ID, buildScript, FLASHCARDS, QUIZ });
