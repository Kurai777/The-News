"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { INTERESSES, OBJETIVOS, loadProfile, saveProfile } from "../lib/profile";
import { Icons, SunMark } from "../lib/icons";

export default function PerfilPage() {
  const router = useRouter();
  const [novo, setNovo] = useState(true);
  const [interesses, setInteresses] = useState<string[]>([]);
  const [profissao, setProfissao] = useState("");
  const [objetivo, setObjetivo] = useState("rapido");
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const p = loadProfile();
    if (p) {
      setNovo(false);
      setInteresses(p.interesses);
      setProfissao(p.profissao);
      setObjetivo(p.objetivo || "rapido");
    }
  }, []);

  function toggle(i: string) {
    setInteresses((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i],
    );
  }

  function salvar() {
    if (interesses.length === 0) {
      setErro("Escolha pelo menos uma área de interesse.");
      return;
    }
    saveProfile({ interesses, profissao: profissao.trim(), objetivo });
    router.push("/");
  }

  return (
    <main className="container">
      <div className="topbar">
        {novo ? (
          <div className="brand">
            <SunMark size={23} />
            <div className="brand-name">
              the news <span className="studio">studio</span>
            </div>
          </div>
        ) : (
          <button className="back" style={{ margin: 0 }} onClick={() => router.push("/")}>
            <Icons.arrowL size={18} /> voltar
          </button>
        )}
      </div>

      <h1 className="headline" style={{ fontSize: 24, marginTop: 14 }}>
        {novo ? "bem-vindo ao studio" : "seu perfil"}
      </h1>
      <p className="subhead">
        {novo
          ? "conte um pouco sobre o seu mundo para a gente personalizar cada notícia para você."
          : "ajuste seus interesses quando quiser — a curadoria e o conteúdo se adaptam."}
      </p>

      {erro && <div className="error">{erro}</div>}

      <div className="eyebrow" style={{ margin: "26px 0 10px" }}>
        áreas de interesse
      </div>
      <div className="pillrow">
        {INTERESSES.map((i) => (
          <button
            key={i}
            className={`pill ${interesses.includes(i) ? "sun" : ""}`}
            onClick={() => toggle(i)}
          >
            {i}
          </button>
        ))}
      </div>

      <div className="eyebrow" style={{ margin: "26px 0 10px" }}>
        no que você trabalha?
      </div>
      <input
        className="field"
        placeholder="Ex.: dono de e-commerce, estudante de direito, dev…"
        value={profissao}
        onChange={(e) => setProfissao(e.target.value)}
      />

      <div className="eyebrow" style={{ margin: "26px 0 10px" }}>
        seu objetivo com as notícias
      </div>
      <div className="objlist">
        {OBJETIVOS.map((o) => (
          <button
            key={o.id}
            className={`objitem ${objetivo === o.id ? "active" : ""}`}
            onClick={() => setObjetivo(o.id)}
          >
            <span className="radio" />
            {o.label}
          </button>
        ))}
      </div>

      <button className="btn btn-sun btn-block" style={{ marginTop: 26 }} onClick={salvar}>
        {novo ? "começar" : "salvar perfil"}
      </button>
    </main>
  );
}
