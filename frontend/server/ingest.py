"""
Ingestão da matéria do The News.

Três caminhos, nesta ordem de robustez:
  1. Portal The News (thenews.com.br): o corpo da matéria vem no payload RSC
     do Next.js (dentro de <div class="tn-article">), não no HTML estático.
     Extraímos e decodificamos esse payload.
  2. Genérico: qualquer outra URL -> extração simples de <article>/<p>.
  3. Fallback: texto colado manualmente.

Uso acadêmico/demonstração apenas — não redistribuir conteúdo.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from urllib.parse import urlparse

import httpx
from bs4 import BeautifulSoup

# User-Agent de navegador comum: alguns portais bloqueiam clients sem UA.
_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/124.0 Safari/537.36"
    ),
    "Accept-Language": "pt-BR,pt;q=0.9",
}

# Limite defensivo para não mandar texto gigante ao LLM depois.
_MAX_CHARS = 12000

# Hosts tratados pelo extrator específico do The News.
_THENEWS_HOSTS = {"thenews.com.br", "www.thenews.com.br"}


class IngestError(Exception):
    """Erro de ingestão tratável (mensagem clara para o usuário)."""


@dataclass
class Article:
    titulo: str
    texto: str
    url_origem: str | None


@dataclass
class FeedItem:
    titulo: str
    url: str


_PORTAL_HOME = "https://thenews.com.br/pt-BR/portal/home"
_BASE = "https://thenews.com.br"


def _clean_text(raw: str) -> str:
    # Normaliza espaços, remove linhas vazias e descarta linhas consecutivas
    # duplicadas (o portal renderiza alguns <li> em duplicata no payload RSC).
    linhas: list[str] = []
    for ln in raw.splitlines():
        ln = ln.strip()
        if ln and (not linhas or ln != linhas[-1]):
            linhas.append(ln)
    texto = "\n".join(linhas)
    return texto[:_MAX_CHARS].strip()


def _titulo_from_meta(soup: BeautifulSoup) -> str:
    og = soup.find("meta", property="og:title")
    if og and og.get("content"):
        return og["content"].strip()
    if soup.h1 and soup.h1.get_text(strip=True):
        return soup.h1.get_text(strip=True)
    if soup.title:
        return soup.title.get_text(strip=True)
    return "Matéria sem título"


# ---- Extrator específico The News (payload RSC do Next.js) ----------------

def _js_unescape(s: str) -> str:
    """Decodifica escapes do payload RSC sem corromper UTF-8 já correto."""
    s = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m: chr(int(m.group(1), 16)), s)
    return (
        s.replace('\\"', '"')
        .replace("\\/", "/")
        .replace("\\n", "\n")
        .replace("\\\\", "\\")
    )


# Marcador de "row" do protocolo React Flight (ex.: "1e:T8e9,"). Separa o corpo
# da matéria principal do próximo bloco (imagem/recomendação) no stream RSC.
_FLIGHT_MARKER = re.compile(r"[0-9a-f]{1,4}:T[0-9a-f]+,")

# Legenda de imagem no corpo (ex.: "(Imagem: Spotify)") — ruído para o roteiro.
_LEGENDA_IMG = re.compile(r"^\(Imagem:.*?\)\s*", re.IGNORECASE)


def _extract_thenews(soup: BeautifulSoup, url: str) -> Article:
    blob = "".join(
        s.string
        for s in soup.find_all("script")
        if s.string and "self.__next_f" in s.string
    )
    if not blob:
        raise IngestError("Página do The News sem conteúdo embutido reconhecível.")

    # 1) Costura os pushes consecutivos do Next.js para o corpo virar contíguo.
    stitched = re.sub(r'"\]\)\s*self\.__next_f\.push\(\[\d+,"', "", blob)
    # 2) Decodifica os escapes JS preservando UTF-8.
    texto_rsc = _js_unescape(stitched)

    # 3) O corpo da matéria principal é a 1ª <div class="tn-article">; ele vai até
    #    o próximo marcador de row do Flight (início das recomendações).
    abertura = re.search(r'tn-article"[^>]*>', texto_rsc)
    if not abertura:
        raise IngestError(
            "Não encontrei o corpo da matéria no The News. "
            "Use o campo de colar o texto manualmente."
        )
    depois = texto_rsc[abertura.end():]
    corte = _FLIGHT_MARKER.search(depois)
    bloco = depois[: corte.start()] if corte else depois[:8000]

    frag = BeautifulSoup(bloco, "html.parser")
    paragrafos = []
    for p in frag.find_all(["p", "li"]):
        t = _LEGENDA_IMG.sub("", p.get_text(" ", strip=True)).strip()
        if t:
            paragrafos.append(t)
    texto = _clean_text("\n".join(paragrafos))

    if len(texto) < 150:
        raise IngestError(
            "O corpo extraído do The News ficou curto demais. "
            "Use o campo de colar o texto manualmente."
        )

    return Article(titulo=_titulo_from_meta(soup), texto=texto, url_origem=url)


# ---- Extrator genérico ---------------------------------------------------

def _extract_generic(soup: BeautifulSoup, url: str) -> Article:
    for tag in soup(["script", "style", "nav", "header", "footer", "aside", "form"]):
        tag.decompose()

    container = soup.find("article") or soup.body or soup
    paragrafos = [p.get_text(" ", strip=True) for p in container.find_all("p")]
    texto = _clean_text("\n".join(paragrafos))

    if len(texto) < 200:
        raise IngestError(
            "Não consegui extrair o texto da matéria nesta página. "
            "Use o campo de colar o texto manualmente."
        )

    return Article(titulo=_titulo_from_meta(soup), texto=texto, url_origem=url)


# ---- API pública ---------------------------------------------------------

def fetch_from_url(url: str) -> Article:
    """Baixa e parseia a matéria a partir da URL. Lança IngestError em falha."""
    if not url or not url.strip():
        raise IngestError("URL vazia.")

    url = url.strip()
    try:
        resp = httpx.get(url, headers=_HEADERS, timeout=15.0, follow_redirects=True)
        resp.raise_for_status()
    except httpx.HTTPStatusError as exc:
        raise IngestError(
            f"O portal respondeu com status {exc.response.status_code}. "
            "Tente colar o texto manualmente."
        ) from exc
    except httpx.HTTPError as exc:
        raise IngestError(
            f"Não consegui acessar a URL ({exc.__class__.__name__}). "
            "Verifique o link ou cole o texto manualmente."
        ) from exc

    resp.encoding = "utf-8"
    soup = BeautifulSoup(resp.text, "html.parser")

    host = (urlparse(url).hostname or "").lower()
    if host in _THENEWS_HOSTS:
        return _extract_thenews(soup, url)
    return _extract_generic(soup, url)


def _titulo_from_slug(slug: str) -> str:
    return slug.replace("-", " ").strip().capitalize()


# Prefixo de tempo relativo que o portal coloca no texto do link (ex.: "há 1 dia").
_RELATIVO = re.compile(r"^h[áa]\s+\d+\s+\S+\s+", re.IGNORECASE)


def _limpa_titulo_feed(t: str) -> str:
    return _RELATIVO.sub("", t).strip()


def fetch_feed(limite: int = 12) -> list[FeedItem]:
    """Lista as matérias atuais do portal The News (título + URL).

    Os links da home (/pt-BR/portal/news/<slug>) já vêm no HTML estático.
    """
    try:
        resp = httpx.get(_PORTAL_HOME, headers=_HEADERS, timeout=15.0, follow_redirects=True)
        resp.raise_for_status()
    except httpx.HTTPError as exc:
        raise IngestError(
            f"Não consegui carregar a lista de notícias ({exc.__class__.__name__})."
        ) from exc

    resp.encoding = "utf-8"
    soup = BeautifulSoup(resp.text, "html.parser")

    itens: list[FeedItem] = []
    vistos: set[str] = set()
    for a in soup.find_all("a", href=True):
        href = a["href"]
        if "/portal/news/" not in href:
            continue
        slug = href.rstrip("/").split("/portal/news/")[-1]
        # ignora "listas do dia" (slugs com timestamp numérico no fim)
        if not slug or slug in vistos or slug[-1].isdigit():
            continue
        vistos.add(slug)
        titulo = _limpa_titulo_feed(a.get_text(" ", strip=True)) or _titulo_from_slug(slug)
        url = href if href.startswith("http") else _BASE + href
        itens.append(FeedItem(titulo=titulo, url=url))
        if len(itens) >= limite:
            break

    if not itens:
        raise IngestError("Nenhuma matéria encontrada no portal no momento.")
    return itens


def from_manual(titulo: str, texto: str) -> Article:
    """Fallback: monta a Article a partir de texto colado pelo usuário."""
    texto_limpo = _clean_text(texto or "")
    if len(texto_limpo) < 100:
        raise IngestError(
            "O texto colado é muito curto. Cole a matéria completa "
            "(pelo menos alguns parágrafos)."
        )
    titulo_final = (titulo or "").strip() or "Matéria colada manualmente"
    return Article(titulo=titulo_final, texto=texto_limpo, url_origem=None)
