"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getFlashcards, type FlashcardSet } from "../../lib/api";
import { Icons } from "../../lib/icons";

export default function FlashcardsPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const [fs, setFs] = useState<FlashcardSet | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    getFlashcards(params.id)
      .then(setFs)
      .catch((e) => setErro(e.message));
  }, [params.id]);

  function go(d: number) {
    setFlipped(false);
    const total = fs?.cards.length ?? 1;
    setTimeout(() => setI((p) => Math.max(0, Math.min(total - 1, p + d))), 120);
  }

  const cards = fs?.cards ?? [];
  const card = cards[i];

  return (
    <div className="container" style={{ display: "flex", flexDirection: "column" }}>
      <div className="topbar">
        <button className="iconbtn" aria-label="Voltar" onClick={() => router.push("/")}>
          <Icons.arrowL size={22} />
        </button>
        <div className="eyebrow">estudo</div>
        <span style={{ width: 38 }} />
      </div>

      {erro && <div className="error">{erro}</div>}
      {!fs && !erro && <p className="center-muted">carregando flashcards…</p>}

      {fs && (
        <>
          <h2
            style={{
              fontFamily: "var(--font-title)",
              fontWeight: 800,
              fontSize: 17,
              lineHeight: 1.25,
              letterSpacing: "-0.02em",
              margin: "4px 0 18px",
              color: "var(--text)",
            }}
          >
            {fs.titulo}
          </h2>

          {cards.length === 0 ? (
            <p className="center-muted">Nenhum flashcard disponível.</p>
          ) : (
            <>
              {/* progresso */}
              <div className="deck-progress">
                <div className="deck-track">
                  <div
                    className="fill"
                    style={{ width: ((i + 1) / cards.length) * 100 + "%" }}
                  />
                </div>
                <span className="deck-count">
                  {i + 1}/{cards.length}
                </span>
              </div>

              {/* card */}
              <div onClick={() => setFlipped((f) => !f)}>
                {!flipped ? (
                  <div className="cardface front" key={"t" + i}>
                    <div className="eyebrow" style={{ color: "var(--sun-a)" }}>
                      termo
                    </div>
                    <div style={{ flex: 1, display: "grid", placeItems: "center" }}>
                      <p className="term">{card.termo}</p>
                    </div>
                    <div className="hint" style={{ color: "var(--text-3)" }}>
                      <Icons.flip size={15} /> toque pra revelar
                    </div>
                  </div>
                ) : (
                  <div className="cardface back" key={"d" + i}>
                    <div className="eyebrow" style={{ color: "#1a1100", opacity: 0.6 }}>
                      definição
                    </div>
                    <div style={{ flex: 1, display: "grid", placeItems: "center" }}>
                      <p className="def">{card.definicao}</p>
                    </div>
                    <div className="hint" style={{ color: "rgba(26,17,0,0.55)" }}>
                      <Icons.flip size={15} /> toque pra voltar
                    </div>
                  </div>
                )}
              </div>

              {/* navegação */}
              <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
                <button
                  className="btn btn-ghost"
                  style={{ flex: 1, opacity: i === 0 ? 0.4 : 1 }}
                  onClick={() => go(-1)}
                >
                  <Icons.prev size={16} /> Anterior
                </button>
                {i === cards.length - 1 ? (
                  <button
                    className="btn btn-sun"
                    style={{ flex: 1 }}
                    onClick={() => {
                      setI(0);
                      setFlipped(false);
                    }}
                  >
                    <Icons.check size={16} /> Recomeçar
                  </button>
                ) : (
                  <button className="btn btn-dark" style={{ flex: 1 }} onClick={() => go(1)}>
                    Próximo
                  </button>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
