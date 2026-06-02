"""
The News -> Podcast (MVP acadêmico) — rotas FastAPI.

Pipeline ponta a ponta:
  feed -> escolher matéria -> ingestão -> roteiro (Haiku) -> áudio (Gemini) ->
  persistência (Neon) -> player.
"""

from __future__ import annotations

import os

from dotenv import load_dotenv

load_dotenv()  # carrega .env ANTES de importar módulos que leem env

from contextlib import asynccontextmanager  # noqa: E402

from fastapi import FastAPI, HTTPException, Response  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from pydantic import BaseModel  # noqa: E402

import chat  # noqa: E402
import db  # noqa: E402
import flashcards  # noqa: E402
import ingest  # noqa: E402
import perfil as perfil_mod  # noqa: E402
import recomenda  # noqa: E402
import script  # noqa: E402
import tts  # noqa: E402


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Garante as tabelas no Neon ao subir. Se o banco estiver fora, loga e segue
    # (as rotas que usam banco retornam erro claro depois).
    try:
        db.init_db()
    except db.DBError as exc:
        print(f"[startup] aviso: não foi possível inicializar o banco: {exc}")
    yield


app = FastAPI(
    title="The News Studio",
    version="1.0.0",
    lifespan=lifespan,
    # Quando atrás de um prefixo (ex.: Vercel routePrefix /_/backend),
    # defina ROOT_PATH para os docs/openapi funcionarem.
    root_path=os.getenv("ROOT_PATH", ""),
)

# CORS: local (qualquer porta) + origem de produção via env FRONTEND_ORIGIN.
# Em deploy same-origin (frontend e backend no mesmo domínio) o CORS nem é
# exigido; mantemos permissivo para o caso de domínios separados.
_extra_origin = os.getenv("FRONTEND_ORIGIN", "")
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?"
    + (f"|{_extra_origin}" if _extra_origin else "")
    + r"|https://.*\.vercel\.app",
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---- Schemas -------------------------------------------------------------

class IngestUrlIn(BaseModel):
    url: str


class IngestManualIn(BaseModel):
    titulo: str | None = None
    texto: str


class ArticleOut(BaseModel):
    titulo: str
    texto: str
    url_origem: str | None
    chars: int


class RoteiroIn(BaseModel):
    titulo: str
    texto: str
    tom: str | None = None


class RoteiroOut(BaseModel):
    titulo: str
    roteiro: str


class TTSIn(BaseModel):
    roteiro: str


class PerfilIn(BaseModel):
    interesses: list[str] = []
    profissao: str | None = None
    objetivo: str | None = None


class FeedIn(BaseModel):
    interesses: list[str] = []
    profissao: str | None = None


class FeedItemOut(BaseModel):
    titulo: str
    url: str
    relevante: bool = False
    interesse: str | None = None


class GerarEpisodioIn(BaseModel):
    # Caminho 1: a partir da URL do The News.
    url: str | None = None
    # Caminho 2 (fallback): texto colado manualmente.
    titulo: str | None = None
    texto: str | None = None
    # Tom da conversa: descontraido | formal | didatico
    tom: str | None = None
    # Perfil do usuário (personalização)
    perfil: PerfilIn | None = None


class EpisodeOut(BaseModel):
    id: int
    titulo: str
    roteiro: str | None
    url_audio: str | None
    status: str
    url_origem: str | None = None


class GerarFlashcardsIn(BaseModel):
    url: str | None = None
    titulo: str | None = None
    texto: str | None = None
    perfil: PerfilIn | None = None


class HistoryItemOut(BaseModel):
    tipo: str  # "audio" | "flashcards"
    id: int
    titulo: str
    status: str
    criado_em: str


class ChatStartIn(BaseModel):
    url: str | None = None
    titulo: str | None = None
    texto: str | None = None


class ChatStartOut(BaseModel):
    article_id: int
    titulo: str


class ArticleMetaOut(BaseModel):
    id: int
    titulo: str
    url_origem: str | None = None


class ChatMsg(BaseModel):
    role: str
    content: str


class ChatIn(BaseModel):
    article_id: int
    mensagens: list[ChatMsg]
    perfil: PerfilIn | None = None


class ChatOut(BaseModel):
    resposta: str


class FlashcardOut(BaseModel):
    termo: str
    definicao: str


class FlashcardSetOut(BaseModel):
    id: int
    titulo: str
    cards: list[FlashcardOut]
    status: str
    url_origem: str | None = None


def _to_out(art: ingest.Article) -> ArticleOut:
    return ArticleOut(
        titulo=art.titulo,
        texto=art.texto,
        url_origem=art.url_origem,
        chars=len(art.texto),
    )


def _tom_valido(tom: str | None) -> str:
    """Normaliza o tom recebido; cai no padrão se ausente/desconhecido."""
    if tom and tom in script._TONS:
        return tom
    return script.TOM_PADRAO


def _perfil(p: "PerfilIn | None"):
    """Converte o PerfilIn da request em perfil_mod.Perfil (ou None)."""
    if p is None:
        return None
    return perfil_mod.from_dict(p.model_dump())


def _episode_out(ep: dict) -> EpisodeOut:
    return EpisodeOut(
        id=ep["id"],
        titulo=ep["titulo"],
        roteiro=ep.get("roteiro"),
        url_audio=ep.get("url_audio"),
        status=ep["status"],
        url_origem=ep.get("url_origem"),
    )


def _flashset_out(fs: dict) -> FlashcardSetOut:
    return FlashcardSetOut(
        id=fs["id"],
        titulo=fs["titulo"],
        cards=[FlashcardOut(**c) for c in (fs.get("cards") or [])],
        status=fs["status"],
        url_origem=fs.get("url_origem"),
    )


def _ingerir(url: str | None, titulo: str | None, texto: str | None) -> ingest.Article:
    """Ingestão compartilhada: por URL ou texto colado. Lança HTTPException."""
    try:
        if url:
            return ingest.fetch_from_url(url)
        if texto:
            return ingest.from_manual(titulo or "", texto)
    except ingest.IngestError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    raise HTTPException(
        status_code=422, detail="Informe uma URL ou cole o texto da matéria."
    )


# ---- Rotas básicas / fases 1-3 ------------------------------------------

@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/feed", response_model=list[FeedItemOut])
def feed(body: FeedIn | None = None):
    """Lista as matérias atuais do The News, personalizadas pelos interesses.

    Sem interesses, devolve o feed na ordem original. Com interesses, reordena
    (relevantes primeiro) e marca o interesse que casou.
    """
    try:
        itens = ingest.fetch_feed()
    except ingest.IngestError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    interesses = body.interesses if body else []
    profissao = (body.profissao if body else None) or ""
    ranqueados = recomenda.ranquear(itens, interesses, profissao)
    return [FeedItemOut(**r) for r in ranqueados]


@app.get("/history", response_model=list[HistoryItemOut])
def history():
    """Lista os áudios e flashcards já gerados (mais recentes primeiro)."""
    try:
        itens = db.list_history()
    except db.DBError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return [
        HistoryItemOut(
            tipo=it["tipo"],
            id=it["id"],
            titulo=it["titulo"],
            status=it["status"],
            criado_em=it["criado_em"].isoformat(),
        )
        for it in itens
    ]


@app.post("/ingest/url", response_model=ArticleOut)
def ingest_url(body: IngestUrlIn):
    """Tenta extrair a matéria a partir da URL do The News."""
    try:
        art = ingest.fetch_from_url(body.url)
    except ingest.IngestError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _to_out(art)


@app.post("/ingest/manual", response_model=ArticleOut)
def ingest_manual(body: IngestManualIn):
    """Fallback: recebe o texto colado manualmente."""
    try:
        art = ingest.from_manual(body.titulo or "", body.texto)
    except ingest.IngestError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _to_out(art)


@app.post("/roteiro", response_model=RoteiroOut)
def roteiro(body: RoteiroIn):
    """Gera o roteiro de diálogo (2 locutores) a partir do texto da matéria."""
    try:
        texto_roteiro = script.gerar_roteiro(
            body.titulo, body.texto, _tom_valido(body.tom)
        )
    except script.ScriptError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return RoteiroOut(titulo=body.titulo, roteiro=texto_roteiro)


@app.post(
    "/tts",
    responses={200: {"content": {"audio/wav": {}}}},
    response_class=Response,
)
def tts_endpoint(body: TTSIn):
    """Gera o áudio (WAV, 2 vozes) a partir do roteiro e devolve os bytes."""
    try:
        audio = tts.tts_generate(body.roteiro)
    except tts.TTSError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return Response(content=audio, media_type="audio/wav")


# ---- Orquestração: gerar episódio (Fase 4) ------------------------------

@app.post("/episodes", response_model=EpisodeOut)
def gerar_episodio(body: GerarEpisodioIn):
    """Pipeline completo: ingestão -> roteiro -> áudio -> persistência.

    Aceita uma URL do The News OU texto colado manualmente (fallback).
    Cada etapa trata erro sem derrubar a aplicação; em falha, o episódio fica
    com status 'erro' e a API responde com mensagem clara.
    """
    # 1) Ingestão (URL ou manual)
    art = _ingerir(body.url, body.titulo, body.texto)

    # 2) Persiste a matéria e cria o episódio em 'gerando'
    try:
        article_id = db.insert_article(art.titulo, art.texto, art.url_origem)
        episode_id = db.create_episode(article_id)
    except db.DBError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    # 3) Roteiro (Claude Haiku) — com o tom escolhido e o perfil do usuário
    try:
        roteiro_txt = script.gerar_roteiro(
            art.titulo, art.texto, _tom_valido(body.tom), _perfil(body.perfil)
        )
        db.update_episode(episode_id, roteiro=roteiro_txt)
    except script.ScriptError as exc:
        db.update_episode(episode_id, status=db.STATUS_ERRO)
        raise HTTPException(status_code=502, detail=f"Roteiro: {exc}") from exc

    # 4) Áudio (Gemini TTS) -> guarda os bytes no banco (funciona em serverless)
    try:
        audio = tts.tts_generate(roteiro_txt)
    except tts.TTSError as exc:
        db.update_episode(episode_id, status=db.STATUS_ERRO)
        raise HTTPException(status_code=502, detail=f"Áudio: {exc}") from exc

    # 5) Finaliza — url_audio é uma rota lógica servida por /audio/{id}.wav
    db.update_episode(
        episode_id,
        url_audio=f"/audio/{episode_id}.wav",
        audio=audio,
        status=db.STATUS_PRONTO,
    )

    ep = db.get_episode(episode_id)
    return _episode_out(ep)


@app.get("/audio/{episode_id}.wav")
def servir_audio(episode_id: int):
    """Serve o áudio do episódio a partir do banco (Neon)."""
    try:
        audio = db.get_episode_audio(episode_id)
    except db.DBError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    if audio is None:
        raise HTTPException(status_code=404, detail="Áudio não encontrado.")
    return Response(
        content=audio,
        media_type="audio/wav",
        headers={"Cache-Control": "public, max-age=86400"},
    )


@app.get("/episodes/{episode_id}", response_model=EpisodeOut)
def obter_episodio(episode_id: int):
    """Retorna o episódio (roteiro + áudio) para o player."""
    try:
        ep = db.get_episode(episode_id)
    except db.DBError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    if not ep:
        raise HTTPException(status_code=404, detail="Episódio não encontrado.")
    return _episode_out(ep)


# ---- Flashcards (The News Studio) ---------------------------------------

@app.post("/flashcards", response_model=FlashcardSetOut)
def gerar_flashcards_ep(body: GerarFlashcardsIn):
    """Pipeline: ingestão -> flashcards (termo/definição) -> persistência."""
    art = _ingerir(body.url, body.titulo, body.texto)

    try:
        article_id = db.insert_article(art.titulo, art.texto, art.url_origem)
        set_id = db.create_flashcard_set(article_id)
    except db.DBError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    try:
        cards = flashcards.gerar_flashcards(art.titulo, art.texto, _perfil(body.perfil))
    except flashcards.FlashcardError as exc:
        db.update_flashcard_set(set_id, status=db.STATUS_ERRO)
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    db.update_flashcard_set(set_id, cards=cards, status=db.STATUS_PRONTO)
    fs = db.get_flashcard_set(set_id)
    return _flashset_out(fs)


@app.get("/flashcards/{set_id}", response_model=FlashcardSetOut)
def obter_flashcards(set_id: int):
    """Retorna um conjunto de flashcards para exibição."""
    try:
        fs = db.get_flashcard_set(set_id)
    except db.DBError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    if not fs:
        raise HTTPException(status_code=404, detail="Flashcards não encontrados.")
    return _flashset_out(fs)


# ---- Chat interativo por matéria ----------------------------------------

@app.post("/chat/start", response_model=ChatStartOut)
def chat_start(body: ChatStartIn):
    """Ingere a matéria, persiste e devolve o article_id para abrir a conversa."""
    art = _ingerir(body.url, body.titulo, body.texto)
    try:
        article_id = db.insert_article(art.titulo, art.texto, art.url_origem)
    except db.DBError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return ChatStartOut(article_id=article_id, titulo=art.titulo)


@app.get("/articles/{article_id}", response_model=ArticleMetaOut)
def obter_artigo(article_id: int):
    """Metadados da matéria (para o cabeçalho da conversa)."""
    try:
        art = db.get_article(article_id)
    except db.DBError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    if not art:
        raise HTTPException(status_code=404, detail="Matéria não encontrada.")
    return ArticleMetaOut(id=art["id"], titulo=art["titulo"], url_origem=art["url_origem"])


@app.post("/chat", response_model=ChatOut)
def chat_responder(body: ChatIn):
    """Responde a próxima mensagem da conversa, ancorado na matéria + perfil."""
    try:
        art = db.get_article(body.article_id)
    except db.DBError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    if not art:
        raise HTTPException(status_code=404, detail="Matéria não encontrada.")

    mensagens = [m.model_dump() for m in body.mensagens]
    try:
        resposta = chat.responder(
            art["titulo"], art["texto"], mensagens, _perfil(body.perfil)
        )
    except chat.ChatError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return ChatOut(resposta=resposta)
