"""
Geração de flashcards (The News Studio).

Claude Haiku transforma o texto da matéria num conjunto de flashcards no formato
termo -> definição (glossário dos conceitos-chave), para ajudar a absorver a notícia.

Saída: lista de dicts {"termo": ..., "definicao": ...}.
"""

from __future__ import annotations

import json
import os
import re

import anthropic

import perfil as perfil_mod

_MODEL = "claude-haiku-4-5"

_SYSTEM = """\
Você é um assistente de estudos brasileiro. A partir de uma matéria de jornal, \
você cria flashcards no formato "termo -> definição" (um glossário) para ajudar \
o leitor a absorver a notícia.

Regras:
- Gere de 5 a 8 flashcards, dos conceitos/termos MAIS importantes da matéria.
- "termo": curto (1 a 4 palavras) — um conceito, sigla, nome próprio ou expressão.
- "definicao": 1 a 2 frases claras e didáticas, em português do Brasil, fiéis à \
matéria. Não invente dados.
- Sem repetir termos. Ordene do mais central para o mais periférico.

Responda APENAS com um array JSON válido, sem texto antes ou depois, no formato:
[{"termo": "...", "definicao": "..."}, ...]"""

_USER_TEMPLATE = """\
Crie os flashcards (termo -> definição) a partir da matéria abaixo.

Título: {titulo}

Matéria:
{texto}"""


class FlashcardError(Exception):
    """Erro tratável na geração de flashcards."""


def _extrai_json_array(texto: str) -> list:
    """Tenta json.loads direto; se falhar, recorta do primeiro [ ao último ]."""
    try:
        return json.loads(texto)
    except json.JSONDecodeError:
        pass
    m = re.search(r"\[.*\]", texto, re.DOTALL)
    if not m:
        raise FlashcardError("Não consegui interpretar os flashcards retornados.")
    try:
        return json.loads(m.group(0))
    except json.JSONDecodeError as exc:
        raise FlashcardError(
            "Os flashcards vieram em formato inválido."
        ) from exc


def gerar_flashcards(
    titulo: str,
    texto: str,
    perfil: "perfil_mod.Perfil | None" = None,
) -> list[dict]:
    """Recebe a matéria e devolve uma lista de {termo, definicao}.

    `perfil` (opcional) faz priorizar os termos mais relevantes para a pessoa.
    """
    if not texto or not texto.strip():
        raise FlashcardError("Texto da matéria vazio — nada para resumir.")

    if not os.getenv("ANTHROPIC_API_KEY"):
        raise FlashcardError(
            "ANTHROPIC_API_KEY não configurada. Preencha o backend/.env."
        )

    client = anthropic.Anthropic()

    try:
        resp = client.messages.create(
            model=_MODEL,
            max_tokens=1500,
            system=_SYSTEM + perfil_mod.to_prompt(perfil),
            messages=[
                {
                    "role": "user",
                    "content": _USER_TEMPLATE.format(titulo=titulo, texto=texto),
                }
            ],
        )
    except anthropic.AuthenticationError as exc:
        raise FlashcardError("Chave da Anthropic inválida. Verifique o .env.") from exc
    except anthropic.RateLimitError as exc:
        raise FlashcardError(
            "Limite de requisições da Anthropic atingido. Tente de novo em instantes."
        ) from exc
    except anthropic.APIError as exc:
        raise FlashcardError(
            f"Falha ao gerar flashcards (Anthropic): {exc.__class__.__name__}."
        ) from exc

    bruto = "".join(b.text for b in resp.content if b.type == "text").strip()
    dados = _extrai_json_array(bruto)

    cards: list[dict] = []
    for item in dados:
        if not isinstance(item, dict):
            continue
        termo = str(item.get("termo", "")).strip()
        definicao = str(item.get("definicao", "")).strip()
        if termo and definicao:
            cards.append({"termo": termo, "definicao": definicao})

    if not cards:
        raise FlashcardError("Nenhum flashcard válido foi gerado.")

    return cards
