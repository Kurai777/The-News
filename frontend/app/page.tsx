"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getFeed,
  gerarEpisodioManual,
  gerarEpisodioPorUrl,
  gerarFlashcardsManual,
  gerarFlashcardsPorUrl,
  iniciarChatManual,
  iniciarChatPorUrl,
  type FeedItem,
} from "./lib/api";
import { loadProfile, type Profile } from "./lib/profile";
import { getTheme, toggleTheme, type Theme } from "./lib/theme";
import { Icons, SunMark } from "./lib/icons";

const TONS = [
  { id: "descontraido", label: "Descontraído" },
  { id: "formal", label: "Formal" },
  { id: "didatico", label: "Didático" },
];

type Loading = { msg: string; sub: string } | null;
const L_AUDIO: Loading = {
  msg: "montando o podcast em 2 vozes…",
  sub: "Lendo a matéria, escrevendo o roteiro e gravando as 2 vozes.",
};
const L_FLASH: Loading = {
  msg: "gerando seus flashcards…",
  sub: "Extraindo os conceitos-chave da matéria.",
};
const L_CHAT: Loading = {
  msg: "abrindo a conversa…",
  sub: "Lendo a matéria para você poder perguntar o que quiser.",
};

// Chip de categoria — tom creme/dourado "sun" (igual ao design).
const CHIP_STYLE = {
  background: "var(--surface-sun)",
  color: "var(--c-cream-fg)",
};

function iniciais(s: string) {
  const w = s.trim().split(/\s+/).filter(Boolean);
  if (w.length === 0) return "TN";
  return (w[0][0] + (w[1]?.[0] ?? "")).toUpperCase();
}

export default function Home() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [theme, setThemeState] = useState<Theme>("light");
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [carregandoFeed, setCarregandoFeed] = useState(true);
  const [feedErro, setFeedErro] = useState<string | null>(null);

  const [loading, setLoading] = useState<Loading>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [tom, setTom] = useState("descontraido");

  const [mostrarManual, setMostrarManual] = useState(false);
  const [mostrarOutras, setMostrarOutras] = useState(false);
  const [tituloManual, setTituloManual] = useState("");
  const [textoManual, setTextoManual] = useState("");

  useEffect(() => {
    setThemeState(getTheme());
    const p = loadProfile();
    if (!p) {
      router.replace("/perfil");
      return;
    }
    setProfile(p);
    getFeed(p.interesses, p.profissao)
      .then(setFeed)
      .catch((e) => setFeedErro(e.message))
      .finally(() => setCarregandoFeed(false));
  }, [router]);

  async function comLoading<T extends { id: number }>(
    msg: Loading,
    rota: string,
    fn: () => Promise<T>,
  ) {
    setErro(null);
    setLoading(msg);
    try {
      const r = await fn();
      router.push(`/${rota}/${r.id}`);
    } catch (e) {
      setErro((e as Error).message);
      setLoading(null);
    }
  }

  function textoCurto() {
    if (textoManual.trim().length < 100) {
      setErro("Cole a matéria completa (pelo menos alguns parágrafos).");
      return true;
    }
    return false;
  }

  function renderCard(item: FeedItem) {
    return (
      <article className="newscard" key={item.url}>
        {item.relevante && item.interesse && (
          <span className="catchip" style={CHIP_STYLE}>
            {item.interesse}
          </span>
        )}
        <h3 className="newscard-title">{item.titulo}</h3>
        <div className="newscard-actions">
          <button
            className="btn btn-sun"
            disabled={!!loading}
            onClick={() =>
              comLoading(L_AUDIO, "episode", () =>
                gerarEpisodioPorUrl(item.url, tom, profile),
              )
            }
          >
            <Icons.headphones size={18} /> Áudio
          </button>
          <button
            className="btn btn-outline"
            disabled={!!loading}
            onClick={() =>
              comLoading(L_FLASH, "flashcards", () =>
                gerarFlashcardsPorUrl(item.url, profile),
              )
            }
          >
            <Icons.folder size={18} /> Flashcards
          </button>
          <button
            className="btn btn-outline btn-icononly"
            aria-label="Perguntar"
            disabled={!!loading}
            onClick={() =>
              comLoading(L_CHAT, "chat", () =>
                iniciarChatPorUrl(item.url).then((r) => ({ id: r.article_id })),
              )
            }
          >
            <Icons.help size={18} />
          </button>
        </div>
      </article>
    );
  }

  if (!profile) {
    return (
      <main className="container">
        <p className="center-muted">…</p>
      </main>
    );
  }

  const recomendadas = feed.filter((f) => f.relevante);
  const outras = feed.filter((f) => !f.relevante);

  const headlineGrad = profile.profissao
    ? `trabalha com ${profile.profissao}`
    : `vive de ${profile.interesses[0] ?? "notícia"}`;

  return (
    <main className="container">
      {/* Top bar */}
      <div className="topbar">
        <div className="brand">
          <SunMark size={23} />
          <div className="brand-name">
            the news <span className="studio">studio</span>
          </div>
        </div>
        <div className="topbar-actions">
          <button
            className="iconbtn"
            aria-label="Tema"
            onClick={() => setThemeState(toggleTheme())}
          >
            {theme === "dark" ? <Icons.sun size={20} /> : <Icons.moon size={20} />}
          </button>
          <button className="topbar-link" onClick={() => router.push("/history")}>
            histórico
          </button>
          <button
            className="avatar"
            aria-label="Perfil"
            onClick={() => router.push("/perfil")}
          >
            {iniciais(profile.profissao)}
          </button>
        </div>
      </div>

      {/* Headline */}
      <div style={{ marginTop: 8 }}>
        <span className="eyebrow-pill">
          <Icons.bolt size={13} /> curadoria · {profile.interesses[0] ?? "pra você"}
        </span>
        <h1 className="headline">
          seu briefing diário pra quem <span className="grad">{headlineGrad}</span>.
        </h1>
        <p className="subhead">
          transforme qualquer notícia em áudio de 2 vozes, flashcards ou uma
          conversa — em um toque.
        </p>
      </div>

      {erro && <div className="error">{erro}</div>}

      {/* Tom */}
      <div style={{ marginTop: 22 }}>
        <div className="eyebrow" style={{ marginBottom: 9 }}>
          tom da conversa · áudio
        </div>
        <div className="pillrow">
          {TONS.map((t) => (
            <button
              key={t.id}
              className={`pill ${tom === t.id ? "sun" : ""}`}
              onClick={() => setTom(t.id)}
              disabled={!!loading}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Recomendadas */}
      <div className="section-h">
        <div className="eyebrow">notícias recomendadas pra você</div>
        {!carregandoFeed && recomendadas.length > 0 && (
          <div style={{ color: "var(--text-3)", fontWeight: 700, fontSize: 11.5 }}>
            {recomendadas.length} pra você
          </div>
        )}
      </div>

      {carregandoFeed && (
        <p className="center-muted">selecionando notícias do seu interesse…</p>
      )}
      {feedErro && (
        <div className="error">
          Não consegui carregar as notícias ({feedErro}). Use o campo de colar o
          texto abaixo.
        </div>
      )}

      {!carregandoFeed && recomendadas.length === 0 && !feedErro && (
        <p className="center-muted" style={{ padding: "16px 0" }}>
          Nada do seu perfil hoje. Ajuste seus interesses no{" "}
          <button
            className="topbar-link"
            style={{ padding: 0, color: "var(--sun-a)", textTransform: "none" }}
            onClick={() => router.push("/perfil")}
          >
            perfil
          </button>{" "}
          ou veja as outras notícias abaixo.
        </p>
      )}

      {!carregandoFeed && recomendadas.map(renderCard)}

      {/* Outras notícias — escondidas por padrão */}
      {!carregandoFeed && outras.length > 0 && (
        <>
          {!mostrarOutras ? (
            <button
              className="btn btn-ghost btn-block"
              style={{ marginTop: 14 }}
              onClick={() => setMostrarOutras(true)}
            >
              ver outras {outras.length} notícias de hoje
            </button>
          ) : (
            <>
              <div className="section-h">
                <div className="eyebrow">outras notícias de hoje</div>
              </div>
              {outras.map(renderCard)}
            </>
          )}
        </>
      )}

      {/* Paste manual */}
      <div className="section-h">
        <div className="eyebrow">ou cole o texto da matéria</div>
      </div>
      {!mostrarManual ? (
        <button className="btn btn-ghost" onClick={() => setMostrarManual(true)}>
          colar texto manualmente
        </button>
      ) : (
        <div>
          <input
            className="field"
            style={{ marginBottom: 10 }}
            placeholder="Título (opcional)"
            value={tituloManual}
            onChange={(e) => setTituloManual(e.target.value)}
          />
          <textarea
            rows={6}
            placeholder="Cole aqui o texto completo da matéria…"
            value={textoManual}
            onChange={(e) => setTextoManual(e.target.value)}
          />
          <div className="newscard-actions" style={{ marginTop: 12 }}>
            <button
              className="btn btn-sun"
              disabled={!!loading}
              onClick={() => {
                if (textoCurto()) return;
                comLoading(L_AUDIO, "episode", () =>
                  gerarEpisodioManual(tituloManual, textoManual, tom, profile),
                );
              }}
            >
              <Icons.headphones size={18} /> Áudio
            </button>
            <button
              className="btn btn-outline"
              disabled={!!loading}
              onClick={() => {
                if (textoCurto()) return;
                comLoading(L_FLASH, "flashcards", () =>
                  gerarFlashcardsManual(tituloManual, textoManual, profile),
                );
              }}
            >
              <Icons.folder size={18} /> Flashcards
            </button>
            <button
              className="btn btn-outline btn-icononly"
              aria-label="Perguntar"
              disabled={!!loading}
              onClick={() => {
                if (textoCurto()) return;
                comLoading(L_CHAT, "chat", () =>
                  iniciarChatManual(tituloManual, textoManual).then((r) => ({
                    id: r.article_id,
                  })),
                );
              }}
            >
              <Icons.help size={18} />
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="overlay">
          <div className="orb">
            <div className="bars">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} style={{ animationDelay: `${i * 0.12}s` }} />
              ))}
            </div>
          </div>
          <div className="msg">{loading.msg}</div>
          <div className="sub">{loading.sub}</div>
        </div>
      )}
    </main>
  );
}
