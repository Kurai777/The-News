"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  enviarChat,
  getArticle,
  type ArticleMeta,
  type ChatMessage,
} from "../../lib/api";
import { loadProfile } from "../../lib/profile";
import { Icons } from "../../lib/icons";

const SUGESTOES = [
  "Como isso afeta o meu trabalho?",
  "Me resume em 1 frase.",
  "Por que isso é importante?",
  "O que eu faço com essa informação?",
];

export default function ChatPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const articleId = Number(params.id);
  const [meta, setMeta] = useState<ArticleMeta | null>(null);
  const [mensagens, setMensagens] = useState<ChatMessage[]>([]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const fimRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getArticle(articleId)
      .then(setMeta)
      .catch((e) => setErro(e.message));
  }, [articleId]);

  useEffect(() => {
    fimRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensagens, pensando]);

  async function enviar(pergunta: string) {
    const q = pergunta.trim();
    if (!q || pensando) return;
    setErro(null);
    setTexto("");
    const novas: ChatMessage[] = [...mensagens, { role: "user", content: q }];
    setMensagens(novas);
    setPensando(true);
    try {
      const resposta = await enviarChat(articleId, novas, loadProfile());
      setMensagens([...novas, { role: "assistant", content: resposta }]);
    } catch (e) {
      setErro((e as Error).message);
      setMensagens(mensagens);
    } finally {
      setPensando(false);
    }
  }

  return (
    <div className="container" style={{ display: "flex", flexDirection: "column" }}>
      <div className="topbar">
        <button className="iconbtn" aria-label="Voltar" onClick={() => router.push("/")}>
          <Icons.arrowL size={22} />
        </button>
        <div className="eyebrow">perguntar</div>
        <span style={{ width: 38 }} />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "4px 0 12px" }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 11,
            background: "var(--c-lilac)",
            color: "var(--c-lilac-fg)",
            display: "grid",
            placeItems: "center",
            flex: "0 0 auto",
          }}
        >
          <Icons.help size={19} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: "var(--font-title)", fontWeight: 800, fontSize: 14, color: "var(--text)" }}>
            sobre a notícia
          </div>
          <div
            style={{
              fontSize: 11.5,
              color: "var(--text-3)",
              fontWeight: 600,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              maxWidth: 320,
            }}
          >
            {meta?.titulo ?? "…"}
          </div>
        </div>
      </div>

      {erro && <div className="error">{erro}</div>}

      <div className="chat-thread" style={{ flex: 1 }}>
        {mensagens.length === 0 && !erro && (
          <div style={{ paddingTop: 6 }}>
            <div className="eyebrow" style={{ marginBottom: 10 }}>
              experimente perguntar
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {SUGESTOES.map((s) => (
                <button
                  key={s}
                  className="suggest"
                  disabled={pensando}
                  onClick={() => enviar(s)}
                >
                  <span style={{ color: "var(--sun-a)", display: "grid", placeItems: "center" }}>
                    <Icons.sparkle size={15} />
                  </span>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {mensagens.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.content}
          </div>
        ))}
        {pensando && (
          <div className="thinking-dots">
            {[0, 1, 2].map((i) => (
              <span key={i} style={{ animationDelay: `${i * 0.18}s` }} />
            ))}
          </div>
        )}
        <div ref={fimRef} />
      </div>

      <div className="chat-input">
        <input
          className="field"
          placeholder="escreva sua pergunta…"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") enviar(texto);
          }}
          disabled={pensando}
        />
        <button
          className="send-btn"
          disabled={pensando || !texto.trim()}
          onClick={() => enviar(texto)}
          aria-label="Enviar"
        >
          <Icons.next size={20} />
        </button>
      </div>
    </div>
  );
}
