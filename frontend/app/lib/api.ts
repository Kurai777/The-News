import type { Profile } from "./profile";

// Base da API do backend FastAPI. Sobrescreva com NEXT_PUBLIC_API_URL se precisar.
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type FeedItem = {
  titulo: string;
  url: string;
  relevante: boolean;
  interesse: string | null;
};

export type Episode = {
  id: number;
  titulo: string;
  roteiro: string | null;
  url_audio: string | null;
  status: string;
  url_origem?: string | null;
};

export type Flashcard = { termo: string; definicao: string };

export type FlashcardSet = {
  id: number;
  titulo: string;
  cards: Flashcard[];
  status: string;
  url_origem?: string | null;
};

export type HistoryItem = {
  tipo: "audio" | "flashcards";
  id: number;
  titulo: string;
  status: string;
  criado_em: string;
};

async function handle<T>(resp: Response): Promise<T> {
  if (!resp.ok) {
    let detail = `Erro ${resp.status}`;
    try {
      const data = await resp.json();
      if (data?.detail) detail = data.detail;
    } catch {
      /* corpo não-JSON */
    }
    throw new Error(detail);
  }
  return resp.json() as Promise<T>;
}

function postJson<T>(path: string, body: unknown): Promise<T> {
  return fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then((r) => handle<T>(r));
}

export async function getFeed(
  interesses: string[],
  profissao?: string,
): Promise<FeedItem[]> {
  return postJson("/feed", { interesses, profissao });
}

export async function getHistory(): Promise<HistoryItem[]> {
  return handle(await fetch(`${API_URL}/history`, { cache: "no-store" }));
}

export async function gerarEpisodioPorUrl(
  url: string,
  tom: string,
  perfil: Profile | null,
): Promise<Episode> {
  return postJson("/episodes", { url, tom, perfil });
}

export async function gerarEpisodioManual(
  titulo: string,
  texto: string,
  tom: string,
  perfil: Profile | null,
): Promise<Episode> {
  return postJson("/episodes", { titulo, texto, tom, perfil });
}

export async function getEpisode(id: string | number): Promise<Episode> {
  return handle(
    await fetch(`${API_URL}/episodes/${id}`, { cache: "no-store" }),
  );
}

export async function gerarFlashcardsPorUrl(
  url: string,
  perfil: Profile | null,
): Promise<FlashcardSet> {
  return postJson("/flashcards", { url, perfil });
}

export async function gerarFlashcardsManual(
  titulo: string,
  texto: string,
  perfil: Profile | null,
): Promise<FlashcardSet> {
  return postJson("/flashcards", { titulo, texto, perfil });
}

export async function getFlashcards(
  id: string | number,
): Promise<FlashcardSet> {
  return handle(
    await fetch(`${API_URL}/flashcards/${id}`, { cache: "no-store" }),
  );
}

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type ArticleMeta = {
  id: number;
  titulo: string;
  url_origem?: string | null;
};

export async function iniciarChatPorUrl(
  url: string,
): Promise<{ article_id: number; titulo: string }> {
  return postJson("/chat/start", { url });
}

export async function iniciarChatManual(
  titulo: string,
  texto: string,
): Promise<{ article_id: number; titulo: string }> {
  return postJson("/chat/start", { titulo, texto });
}

export async function getArticle(id: string | number): Promise<ArticleMeta> {
  return handle(await fetch(`${API_URL}/articles/${id}`, { cache: "no-store" }));
}

export async function enviarChat(
  articleId: number,
  mensagens: ChatMessage[],
  perfil: Profile | null,
): Promise<string> {
  const r = await postJson<{ resposta: string }>("/chat", {
    article_id: articleId,
    mensagens,
    perfil,
  });
  return r.resposta;
}
