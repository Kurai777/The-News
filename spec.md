Papel
Você é um engenheiro full-stack sênior com bom senso de produto e UX. Você prioriza
código simples que funciona, valida cada etapa antes de seguir, e nunca adiciona
dependência fora da stack definida sem perguntar antes.
Objetivo
Construir um MVP funcional que transforma uma matéria do The News em um podcast em
2 vozes (estilo "conversa", tom de "fofoca informativa"), com áudio real gerado por IA.
É uma única feature-herói. Tudo que não serve a esse caminho fica de fora.
Contexto e restrições

Protótipo acadêmico para uma aula de Marketing de Serviços. Não é produto de produção.
O scraping do The News é apenas para demonstração acadêmica; não redistribuir conteúdo.
MVP enxuto: SEM autenticação, SEM pagamentos, SEM RAG, SEM LangChain, SEM vetores.
Português do Brasil em toda a interface e no áudio.

Stack fixa (não substituir sem perguntar)

Frontend: Next.js 14
Backend: FastAPI (Python)
Roteiro (LLM): Claude Haiku via Anthropic API (model id: confirmar atual, ex. claude-haiku-4-5)
Áudio (TTS): Google Gemini 3.1 Flash TTS (model id: gemini-3.1-flash-tts-preview)
Banco: Neon Postgres

Arquitetura (o pipeline, em ordem)

Frontend: usuário vê uma lista de notícias e clica em "Gerar episódio".
API (FastAPI) recebe o pedido e orquestra os passos abaixo.
Ingestão: pega o texto da matéria a partir do portal do The News (thenews.waffle.com.br).
Se o scraping falhar, cair no fallback: campo para colar o texto da matéria manualmente.
Roteiro: Claude Haiku transforma o texto em um diálogo entre dois locutores
(Locutor A e Locutor B), em pt-BR, tom leve e didático, ~2 a 3 minutos de fala.
Áudio: Gemini 3.1 Flash TTS renderiza o diálogo com as duas vozes em uma única chamada
(multi-speaker nativo). Salvar como arquivo de áudio.
Persistência: salvar metadados no Neon e o link/arquivo do áudio.
Frontend: player toca o episódio e mostra o roteiro na tela.

Estrutura de arquivos sugerida
backend/
  main.py            # rotas FastAPI
  ingest.py          # busca/parse da matéria (+ fallback manual)
  script.py          # chamada Claude Haiku -> roteiro 2 locutores
  tts.py             # chamada Gemini TTS -> bytes de áudio (ISOLAR aqui)
  db.py              # conexão Neon + queries
  .env.example       # ANTHROPIC_API_KEY, GEMINI_API_KEY, DATABASE_URL
frontend/
  app/page.tsx       # lista de notícias
  app/episode/[id]/page.tsx  # player + roteiro
Detalhes técnicos críticos

IMPORTANTE: confirme o id do modelo do Gemini TTS e o formato exato da requisição
multi-speaker na documentação atual do Google antes de codar — o modelo está em preview
e o schema pode ter mudado. Não invente parâmetros.
Isole TODA a chamada de TTS atrás de uma única função tts_generate(roteiro) -> bytes.
Motivo: se a qualidade da voz não agradar, trocamos o motor sem mexer no resto.
O roteiro deve sair do Claude Haiku já marcado por locutor (ex.: "Locutor A: ..." /
"Locutor B: ..."), pronto para o formato multi-speaker do Gemini.
Use as audio tags do Gemini entre colchetes (ex.: [animado], [pausa]) com moderação,
para dar naturalidade à conversa.
Todas as chaves em variáveis de ambiente (.env). NUNCA hardcode chave no código.
Tratamento de erro em cada etapa: se a ingestão, o roteiro ou o áudio falharem,
retornar mensagem clara e não derrubar a aplicação.

Modelo de dados (mínimo)

articles: id, titulo, texto, url_origem, data_coleta
episodes: id, article_id (FK), roteiro, url_audio, status (gerando|pronto|erro), criado_em

UX (frontend) — simples e mobile-friendly

Tela 1 (lista): cada notícia mostra título + botão "Gerar episódio".
Ao clicar: estado de loading visível (ex.: "Gerando seu episódio...") — não deixar a tela parada.
Tela 2 (player): player de áudio + o roteiro do diálogo visível abaixo.
Visual limpo, sem firula. Foco em conseguir ouvir rápido.

Critério de "pronto" (definition of done)

 Consigo escolher uma notícia (ou colar o texto, se a ingestão falhar).
 O sistema gera um roteiro de diálogo em 2 locutores.
 O sistema gera o áudio com as 2 vozes a partir desse roteiro.
 Consigo ouvir o episódio no player.
 Erros são tratados sem quebrar a aplicação.

Ordem de construção (faça por fases — me peça para validar cada uma antes de seguir)

Setup do projeto + ingestão (ou paste manual). Resultado: vejo o texto da matéria.
Roteiro com Claude Haiku. Resultado: vejo o diálogo em 2 locutores na tela/terminal.
TTS com Gemini. Resultado: ouço o áudio com as 2 vozes.
Frontend + player. Resultado: demo completa, ponta a ponta.

Regras de ouro

Pergunte antes de adicionar qualquer biblioteca fora da stack fixa.
Não otimize prematuramente. MVP primeiro, melhorias depois.
Ao terminar cada fase, pare e me diga o que testar para validar.