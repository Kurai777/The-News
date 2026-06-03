"""
Entrypoint da Vercel (Python Serverless Function).

A Vercel trata cada arquivo dentro de `frontend/api/` como uma função.
Aqui há UMA só função: ela monta o app FastAPI (que vive em `frontend/server/`)
sob o prefixo `/api`, de modo que:

    requisição  ->  /api/feed   (vista pela Vercel)
    ASGI path   ->  /api/feed   (rewrite preserva o path original)
    após mount  ->  /feed       (o backend casa com @app.get("/feed"))

O rewrite que joga `/api/:path*` para esta função está no `frontend/vercel.json`.
"""

from __future__ import annotations

import os
import sys

# Os módulos do backend (main, db, tts, ...) ficam em frontend/server/.
# Esse diretório é empacotado na função via `includeFiles` no vercel.json.
_SERVER_DIR = os.path.join(os.path.dirname(__file__), "..", "server")
if _SERVER_DIR not in sys.path:
    sys.path.insert(0, _SERVER_DIR)

from contextlib import asynccontextmanager  # noqa: E402

from fastapi import FastAPI  # noqa: E402

import db  # noqa: E402
from main import app as backend_app  # noqa: E402


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Sub-apps montados não disparam lifespan automaticamente; garantimos aqui
    # que as tabelas existam no Neon a cada cold start (init_db é idempotente).
    try:
        db.init_db()
    except db.DBError as exc:
        print(f"[startup] aviso: não foi possível inicializar o banco: {exc}")
    yield


app = FastAPI(lifespan=lifespan)
app.mount("/api", backend_app)
