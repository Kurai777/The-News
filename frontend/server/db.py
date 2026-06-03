"""
Persistência no Neon Postgres.

Modelo mínimo (spec):
  articles: id, titulo, texto, url_origem, data_coleta
  episodes: id, article_id (FK), roteiro, url_audio, status, criado_em
"""

from __future__ import annotations

import os
from typing import Any

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Json

# status válidos para um episódio
STATUS_GERANDO = "gerando"
STATUS_PRONTO = "pronto"
STATUS_ERRO = "erro"


class DBError(Exception):
    """Erro tratável de banco."""


def _dsn() -> str:
    dsn = os.getenv("DATABASE_URL")
    if not dsn:
        raise DBError("DATABASE_URL não configurada no .env.")
    return dsn


def get_connection() -> psycopg.Connection:
    """Abre conexão com o Neon (linhas como dict)."""
    try:
        return psycopg.connect(_dsn(), row_factory=dict_row)
    except psycopg.Error as exc:
        raise DBError(f"Falha ao conectar no banco: {exc}") from exc


def init_db() -> None:
    """Cria as tabelas se ainda não existirem. Idempotente."""
    ddl = """
    CREATE TABLE IF NOT EXISTS articles (
        id          SERIAL PRIMARY KEY,
        titulo      TEXT NOT NULL,
        texto       TEXT NOT NULL,
        url_origem  TEXT,
        data_coleta TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS episodes (
        id         SERIAL PRIMARY KEY,
        article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
        roteiro    TEXT,
        url_audio  TEXT,
        audio      BYTEA,
        status     TEXT NOT NULL DEFAULT 'gerando',
        criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    -- garante a coluna em bancos criados antes desta versão
    ALTER TABLE episodes ADD COLUMN IF NOT EXISTS audio BYTEA;
    CREATE TABLE IF NOT EXISTS flashcard_sets (
        id         SERIAL PRIMARY KEY,
        article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
        cards      JSONB NOT NULL DEFAULT '[]',
        status     TEXT NOT NULL DEFAULT 'gerando',
        criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    """
    try:
        with get_connection() as conn, conn.cursor() as cur:
            cur.execute(ddl)
            conn.commit()
    except psycopg.Error as exc:
        raise DBError(f"Falha ao criar tabelas: {exc}") from exc


def insert_article(titulo: str, texto: str, url_origem: str | None) -> int:
    """Insere uma matéria e devolve o id."""
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(
            "INSERT INTO articles (titulo, texto, url_origem) "
            "VALUES (%s, %s, %s) RETURNING id",
            (titulo, texto, url_origem),
        )
        row = cur.fetchone()
        conn.commit()
        return row["id"]


def get_article(article_id: int) -> dict | None:
    """Devolve a matéria (id, titulo, texto, url_origem) ou None."""
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(
            "SELECT id, titulo, texto, url_origem FROM articles WHERE id = %s",
            (article_id,),
        )
        return cur.fetchone()


def create_episode(article_id: int) -> int:
    """Cria um episódio em status 'gerando' e devolve o id."""
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(
            "INSERT INTO episodes (article_id, status) VALUES (%s, %s) RETURNING id",
            (article_id, STATUS_GERANDO),
        )
        row = cur.fetchone()
        conn.commit()
        return row["id"]


def update_episode(
    episode_id: int,
    *,
    roteiro: str | None = None,
    url_audio: str | None = None,
    audio: bytes | None = None,
    status: str | None = None,
) -> None:
    """Atualiza campos do episódio (só os fornecidos)."""
    sets: list[str] = []
    vals: list[Any] = []
    if roteiro is not None:
        sets.append("roteiro = %s")
        vals.append(roteiro)
    if url_audio is not None:
        sets.append("url_audio = %s")
        vals.append(url_audio)
    if audio is not None:
        sets.append("audio = %s")
        vals.append(audio)
    if status is not None:
        sets.append("status = %s")
        vals.append(status)
    if not sets:
        return
    vals.append(episode_id)
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(f"UPDATE episodes SET {', '.join(sets)} WHERE id = %s", vals)
        conn.commit()


def get_episode_audio(episode_id: int) -> bytes | None:
    """Devolve os bytes do áudio (WAV) do episódio, ou None."""
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute("SELECT audio FROM episodes WHERE id = %s", (episode_id,))
        row = cur.fetchone()
        if not row or row["audio"] is None:
            return None
        return bytes(row["audio"])


def create_flashcard_set(article_id: int) -> int:
    """Cria um conjunto de flashcards em status 'gerando' e devolve o id."""
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(
            "INSERT INTO flashcard_sets (article_id, status) VALUES (%s, %s) "
            "RETURNING id",
            (article_id, STATUS_GERANDO),
        )
        row = cur.fetchone()
        conn.commit()
        return row["id"]


def update_flashcard_set(
    set_id: int,
    *,
    cards: list | None = None,
    status: str | None = None,
) -> None:
    """Atualiza os cards e/ou o status do conjunto."""
    sets: list[str] = []
    vals: list = []
    if cards is not None:
        sets.append("cards = %s")
        vals.append(Json(cards))
    if status is not None:
        sets.append("status = %s")
        vals.append(status)
    if not sets:
        return
    vals.append(set_id)
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(f"UPDATE flashcard_sets SET {', '.join(sets)} WHERE id = %s", vals)
        conn.commit()


def get_flashcard_set(set_id: int) -> dict | None:
    """Devolve o conjunto de flashcards + título da matéria, ou None."""
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(
            """
            SELECT f.id, f.article_id, f.cards, f.status, f.criado_em,
                   a.titulo, a.url_origem
            FROM flashcard_sets f
            JOIN articles a ON a.id = f.article_id
            WHERE f.id = %s
            """,
            (set_id,),
        )
        return cur.fetchone()


def list_history(limite: int = 50) -> list[dict]:
    """Lista áudios e flashcards já gerados, mais recentes primeiro."""
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(
            """
            SELECT 'audio' AS tipo, e.id, a.titulo, e.status, e.criado_em
            FROM episodes e JOIN articles a ON a.id = e.article_id
            UNION ALL
            SELECT 'flashcards' AS tipo, f.id, a.titulo, f.status, f.criado_em
            FROM flashcard_sets f JOIN articles a ON a.id = f.article_id
            ORDER BY criado_em DESC
            LIMIT %s
            """,
            (limite,),
        )
        return cur.fetchall()


def get_episode(episode_id: int) -> dict | None:
    """Devolve o episódio + título/origem da matéria, ou None."""
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(
            """
            SELECT e.id, e.article_id, e.roteiro, e.url_audio, e.status, e.criado_em,
                   a.titulo, a.url_origem
            FROM episodes e
            JOIN articles a ON a.id = e.article_id
            WHERE e.id = %s
            """,
            (episode_id,),
        )
        return cur.fetchone()
