"""
Perfil do usuário (The News Studio) — sem login.

O perfil é montado no navegador (localStorage) e enviado junto nas gerações
para personalizar o conteúdo (áudio e flashcards) à realidade da pessoa.

Campos:
  interesses: lista de áreas de interesse (ex.: ["Tecnologia", "Negócios"])
  profissao:  no que a pessoa trabalha (texto livre curto)
  objetivo:   o que ela busca na notícia (chave de _OBJETIVOS)
"""

from __future__ import annotations

from dataclasses import dataclass

# Objetivos possíveis -> instrução que entra no prompt.
_OBJETIVOS = {
    "negocios": "focar em como a notícia afeta os negócios e o trabalho da pessoa",
    "rapido": "manter a pessoa atualizada de forma rápida e direta, sem enrolação",
    "aprofundar": "explicar o tema a fundo, com contexto, para a pessoa aprender",
}


@dataclass
class Perfil:
    interesses: list[str]
    profissao: str
    objetivo: str


def from_dict(d: dict | None) -> Perfil | None:
    """Constrói um Perfil a partir do dict recebido na request (ou None)."""
    if not d:
        return None
    interesses = [str(x).strip() for x in (d.get("interesses") or []) if str(x).strip()]
    profissao = str(d.get("profissao") or "").strip()
    objetivo = str(d.get("objetivo") or "").strip()
    if not interesses and not profissao and not objetivo:
        return None
    return Perfil(interesses=interesses, profissao=profissao, objetivo=objetivo)


def to_prompt(perfil: Perfil | None) -> str:
    """Bloco de instrução para personalizar o conteúdo (vazio se sem perfil)."""
    if perfil is None:
        return ""

    partes: list[str] = []
    if perfil.profissao:
        partes.append(f"trabalha com: {perfil.profissao}")
    if perfil.interesses:
        partes.append("interesses: " + ", ".join(perfil.interesses))
    objetivo_txt = _OBJETIVOS.get(perfil.objetivo)
    if objetivo_txt:
        partes.append(f"objetivo ao consumir a notícia: {objetivo_txt}")

    if not partes:
        return ""

    perfil_txt = "; ".join(partes)
    return (
        "\n\nPERFIL DO USUÁRIO (personalize para esta pessoa): "
        f"{perfil_txt}. "
        "Quando fizer sentido, conecte a notícia à realidade dele — como isso "
        "afeta a área, o trabalho ou os interesses dele — de forma natural e "
        "sem forçar. NÃO invente fatos sobre a vida dele nem distorça a notícia."
    )
