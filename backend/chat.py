"""
Chat interativo por matéria (The News Studio).

O usuário conversa sobre UMA matéria específica e pode perguntar coisas como
"como isso afeta o meu trabalho?". As respostas são ancoradas no texto da
matéria e personalizadas pelo perfil do usuário.

Stateless no servidor: o histórico da conversa vem do frontend a cada turno.
"""

from __future__ import annotations

import os

import anthropic

import perfil as perfil_mod

_MODEL = "claude-haiku-4-5"

# Limite defensivo de turnos enviados ao modelo.
_MAX_MENSAGENS = 20


class ChatError(Exception):
    """Erro tratável no chat."""


def _build_system(titulo: str, texto: str, perfil) -> str:
    base = f"""\
Você é o assistente do The News Studio, conversando com o usuário sobre UMA \
matéria específica. Responda sempre em português do Brasil.

Regras:
- Baseie suas respostas no conteúdo da matéria abaixo. Seja fiel aos fatos; não \
invente dados, números ou nomes.
- Seja direto e conversacional: respostas curtas (1 a 4 frases), salvo se pedirem \
para detalhar.
- Se a pergunta for sobre algo que não está na matéria, você pode dar um contexto \
geral, mas deixe claro que aquilo não está na matéria.
- Quando o usuário perguntar como a notícia o afeta, conecte à realidade dele \
(trabalho, interesses) de forma concreta e honesta.

=== MATÉRIA ===
Título: {titulo}

{texto}
=== FIM DA MATÉRIA ==="""
    return base + perfil_mod.to_prompt(perfil)


def responder(titulo: str, texto: str, mensagens: list[dict], perfil=None) -> str:
    """Recebe o histórico da conversa e devolve a próxima resposta do assistente.

    `mensagens`: lista de {"role": "user"|"assistant", "content": str}.
    """
    if not texto or not texto.strip():
        raise ChatError("Matéria sem conteúdo para conversar.")

    # Sanitiza/limita o histórico vindo do frontend.
    limpos: list[dict] = []
    for m in (mensagens or [])[-_MAX_MENSAGENS:]:
        role = m.get("role")
        content = str(m.get("content") or "").strip()
        if role in ("user", "assistant") and content:
            limpos.append({"role": role, "content": content})

    if not limpos or limpos[-1]["role"] != "user":
        raise ChatError("Envie uma pergunta para o assistente responder.")

    if not os.getenv("ANTHROPIC_API_KEY"):
        raise ChatError("ANTHROPIC_API_KEY não configurada. Preencha o backend/.env.")

    client = anthropic.Anthropic()

    try:
        resp = client.messages.create(
            model=_MODEL,
            max_tokens=700,
            system=_build_system(titulo, texto, perfil),
            messages=limpos,
        )
    except anthropic.AuthenticationError as exc:
        raise ChatError("Chave da Anthropic inválida. Verifique o .env.") from exc
    except anthropic.RateLimitError as exc:
        raise ChatError(
            "Limite de requisições atingido. Tente de novo em instantes."
        ) from exc
    except anthropic.APIError as exc:
        raise ChatError(
            f"Falha no chat (Anthropic): {exc.__class__.__name__}."
        ) from exc

    resposta = "".join(b.text for b in resp.content if b.type == "text").strip()
    if not resposta:
        raise ChatError("O assistente não retornou resposta.")
    return resposta
