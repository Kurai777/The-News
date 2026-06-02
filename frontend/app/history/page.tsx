"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getHistory, type HistoryItem } from "../lib/api";
import { Icons } from "../lib/icons";

function formataData(iso: string): string {
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function HistoryPage() {
  const router = useRouter();
  const [itens, setItens] = useState<HistoryItem[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    getHistory()
      .then(setItens)
      .catch((e) => setErro(e.message));
  }, []);

  return (
    <main className="container">
      <div className="topbar">
        <button className="iconbtn" aria-label="Voltar" onClick={() => router.push("/")}>
          <Icons.arrowL size={22} />
        </button>
        <div className="eyebrow">histórico</div>
        <span style={{ width: 38 }} />
      </div>

      <h1 className="headline" style={{ fontSize: 24, marginTop: 14 }}>
        seu histórico
      </h1>
      <p className="subhead">tudo o que você já gerou no studio.</p>

      <div style={{ marginTop: 20 }}>
        {erro && <div className="error">{erro}</div>}
        {!itens && !erro && <p className="center-muted">carregando…</p>}
        {itens && itens.length === 0 && (
          <p className="center-muted">
            você ainda não gerou nada. volte para a{" "}
            <Link href="/" style={{ color: "var(--sun-a)", fontWeight: 700 }}>
              página inicial
            </Link>{" "}
            e crie seu primeiro áudio ou flashcard.
          </p>
        )}

        {itens?.map((it) => {
          const href = it.tipo === "audio" ? `/episode/${it.id}` : `/flashcards/${it.id}`;
          const Icon = it.tipo === "audio" ? Icons.headphones : Icons.folder;
          const rotulo = it.tipo === "audio" ? "áudio" : "flashcards";
          return (
            <Link className="hist-card" key={`${it.tipo}-${it.id}`} href={href}>
              <span style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0 }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    flex: "0 0 auto",
                    display: "grid",
                    placeItems: "center",
                    background: it.tipo === "audio" ? "var(--surface-sun)" : "var(--c-lilac)",
                    color: it.tipo === "audio" ? "var(--sun-a)" : "var(--c-lilac-fg)",
                  }}
                >
                  <Icon size={17} />
                </span>
                <span style={{ minWidth: 0 }}>
                  <span className="eyebrow" style={{ display: "block" }}>
                    {rotulo}
                  </span>
                  <span
                    style={{
                      display: "block",
                      fontWeight: 700,
                      fontSize: 14,
                      color: "var(--text)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      maxWidth: 360,
                    }}
                  >
                    {it.titulo}
                  </span>
                </span>
              </span>
              <span className="hist-data">{formataData(it.criado_em)}</span>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
