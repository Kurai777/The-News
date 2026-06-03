"""
Recomendação de notícias (The News Studio).

Dado o feed atual + os interesses do usuário, usa o Claude Haiku para marcar
quais notícias casam com cada interesse e reordena (relevantes primeiro).

Resiliente: qualquer falha cai no feed original, sem quebrar a home.
"""

from __future__ import annotations

import json
import os
import re

import anthropic

_MODEL = "claude-haiku-4-5"


def _extrai_json_array(texto: str) -> list:
    try:
        return json.loads(texto)
    except json.JSONDecodeError:
        m = re.search(r"\[.*\]", texto, re.DOTALL)
        if not m:
            return []
        try:
            return json.loads(m.group(0))
        except json.JSONDecodeError:
            return []


def ranquear(itens: list, interesses: list[str], profissao: str = "") -> list[dict]:
    """Recebe FeedItems + interesses (+ profissão); devolve dicts
    {titulo, url, relevante, interesse}.

    Sem interesses ou em qualquer falha, devolve todos com relevante=False na
    ordem original (a home segue funcionando).
    """
    base = [
        {"titulo": it.titulo, "url": it.url, "relevante": False, "interesse": None}
        for it in itens
    ]
    if not interesses or not os.getenv("ANTHROPIC_API_KEY"):
        return base

    lista = "\n".join(f"{i}. {it.titulo}" for i, it in enumerate(itens))
    interesses_txt = ", ".join(interesses)
    perfil_linha = f"Interesses do usuário: {interesses_txt}."
    if profissao:
        perfil_linha += f" Profissão/área: {profissao}."
    prompt = (
        f"{perfil_linha}\n\n"
        f"Notícias (índice. título):\n{lista}\n\n"
        "Marque cada notícia como relevante SOMENTE se tiver relação CLARA e DIRETA "
        "com um dos interesses ou com a profissão do usuário. Seja rigoroso: notícias "
        "genéricas, de entretenimento, esporte ou política sem ligação direta NÃO são "
        "relevantes. Na dúvida, marque false. É normal a maioria não ser relevante.\n"
        "Responda APENAS um array JSON, um objeto por notícia, no formato: "
        '[{"i": 0, "relevante": true, "interesse": "Tecnologia"}, ...]. '
        "Em 'interesse' use exatamente um dos interesses listados (o que melhor casa), "
        "ou null quando não for relevante."
    )

    try:
        client = anthropic.Anthropic()
        resp = client.messages.create(
            model=_MODEL,
            max_tokens=800,
            messages=[{"role": "user", "content": prompt}],
        )
        bruto = "".join(b.text for b in resp.content if b.type == "text").strip()
        dados = _extrai_json_array(bruto)
    except Exception:
        return base

    for item in dados:
        if not isinstance(item, dict):
            continue
        i = item.get("i")
        if isinstance(i, int) and 0 <= i < len(base):
            base[i]["relevante"] = bool(item.get("relevante"))
            interesse = item.get("interesse")
            base[i]["interesse"] = interesse if base[i]["relevante"] else None

    # Relevantes primeiro, mantendo a ordem original dentro de cada grupo.
    base.sort(key=lambda x: not x["relevante"])
    return base
