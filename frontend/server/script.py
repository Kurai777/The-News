"""
Geração do roteiro (Fase 2).

Claude Haiku transforma o texto da matéria em um diálogo entre Locutor A e
Locutor B, em pt-BR, tom leve e didático ("fofoca informativa"), ~2-3 min de fala.

A saída já vem marcada por locutor e com audio tags do Gemini entre colchetes,
pronta para o formato multi-speaker do TTS (Fase 3).
"""

from __future__ import annotations

import os

import anthropic

import perfil as perfil_mod

# Model id confirmado (alias atual do Claude Haiku 4.5).
_MODEL = "claude-haiku-4-5"

# Chamada única e curta por matéria -> prompt caching não compensa
# (cada texto é diferente e o system prompt é menor que o mínimo cacheável).

# Tons disponíveis. A chave é o que vem do frontend; o valor entra no system prompt.
_TONS = {
    "descontraido": (
        "Tom leve, divertido e descontraído — como dois amigos comentando a "
        "notícia, com bom humor. Pode usar expressões coloquiais do dia a dia. "
        "Use as audio tags com moderação para dar naturalidade."
    ),
    "formal": (
        "Tom formal e jornalístico — sério, profissional e informativo, como "
        "dois apresentadores de telejornal. Vocabulário culto e preciso, sem "
        "gírias. Use audio tags com muita parcimônia (quase nenhuma)."
    ),
    "didatico": (
        "Tom didático — como dois professores explicando o assunto passo a passo "
        "para quem não conhece o tema. Definam os termos técnicos, deem exemplos "
        "simples e analogias do cotidiano. Use audio tags com moderação."
    ),
}
TOM_PADRAO = "descontraido"


def _build_system(tom: str, perfil_txt: str = "") -> str:
    tom_txt = _TONS.get(tom, _TONS[TOM_PADRAO])
    return f"""\
Você é um roteirista brasileiro. Sua tarefa é transformar uma matéria de jornal \
em um diálogo curto e natural entre dois apresentadores, em português do Brasil.

Regras do roteiro:
- Exatamente dois locutores, identificados como "Locutor A" e "Locutor B".
- {tom_txt}
- Duração de fala equivalente a ~2 a 3 minutos (em torno de 14 a 22 falas no total).
- Locutor A geralmente puxa o assunto e faz perguntas; Locutor B complementa e \
explica. Eles se revezam de forma equilibrada.
- Seja fiel aos fatos da matéria. Não invente dados, números ou nomes.
- Comece com uma abertura curta e termine com um fechamento curto.
- Audio tags do Gemini ficam entre colchetes. Exemplos válidos: [animado], \
[pausa], [rindo], [curioso], [empolgado]. Nunca explique as tags.{perfil_txt}

Formato de saída (siga EXATAMENTE, uma fala por linha):
Locutor A: [tag opcional] fala...
Locutor B: fala...

Responda APENAS com o roteiro. Não escreva título, introdução, comentários, nem \
nada antes ou depois das falas."""

_USER_TEMPLATE = """\
Transforme a matéria abaixo em um roteiro de podcast em 2 locutores, seguindo todas \
as regras.

Título: {titulo}

Matéria:
{texto}"""


class ScriptError(Exception):
    """Erro tratável na geração do roteiro."""


def gerar_roteiro(
    titulo: str,
    texto: str,
    tom: str = TOM_PADRAO,
    perfil: "perfil_mod.Perfil | None" = None,
) -> str:
    """Recebe a matéria e devolve o roteiro marcado por locutor.

    `tom` controla o estilo da conversa (descontraido | formal | didatico).
    `perfil` (opcional) personaliza o conteúdo à realidade da pessoa.
    Saída (pronta para o multi-speaker do Gemini):
        Locutor A: [animado] ...
        Locutor B: ...
    """
    if not texto or not texto.strip():
        raise ScriptError("Texto da matéria vazio — nada para roteirizar.")

    if not os.getenv("ANTHROPIC_API_KEY"):
        raise ScriptError(
            "ANTHROPIC_API_KEY não configurada. Preencha o backend/.env."
        )

    client = anthropic.Anthropic()  # lê ANTHROPIC_API_KEY do ambiente

    try:
        resp = client.messages.create(
            model=_MODEL,
            max_tokens=2000,
            system=_build_system(tom, perfil_mod.to_prompt(perfil)),
            messages=[
                {
                    "role": "user",
                    "content": _USER_TEMPLATE.format(titulo=titulo, texto=texto),
                }
            ],
        )
    except anthropic.AuthenticationError as exc:
        raise ScriptError("Chave da Anthropic inválida. Verifique o .env.") from exc
    except anthropic.RateLimitError as exc:
        raise ScriptError(
            "Limite de requisições da Anthropic atingido. Tente de novo em instantes."
        ) from exc
    except anthropic.APIError as exc:
        raise ScriptError(
            f"Falha ao gerar o roteiro (Anthropic): {exc.__class__.__name__}."
        ) from exc

    roteiro = "".join(b.text for b in resp.content if b.type == "text").strip()
    if not roteiro or "Locutor" not in roteiro:
        raise ScriptError("O roteiro retornado veio vazio ou fora do formato esperado.")

    return roteiro
