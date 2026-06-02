"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { API_URL, getEpisode, type Episode } from "../../lib/api";
import { Icons } from "../../lib/icons";

type Linha = { v: "A" | "B"; t: string };

const VOICE = {
  A: { name: "Locutor A", color: "var(--voice-a)", soft: "var(--voice-a-soft)" },
  B: { name: "Locutor B", color: "var(--voice-b)", soft: "var(--voice-b-soft)" },
};

function parseRoteiro(roteiro: string): Linha[] {
  const linhas: Linha[] = [];
  for (const raw of roteiro.split("\n")) {
    const t = raw.trim();
    if (!t) continue;
    const m = t.match(/^Locutor\s+([AB])\s*:\s*(.*)$/i);
    if (m) {
      linhas.push({ v: m[1].toUpperCase() as "A" | "B", t: m[2] });
    } else if (linhas.length) {
      linhas[linhas.length - 1].t += " " + t;
    }
  }
  return linhas;
}

function fmt(s: number) {
  s = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const SPEEDS = [1, 1.25, 1.5, 2];

export default function EpisodePage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [ep, setEp] = useState<Episode | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(0);

  const audioRef = useRef<HTMLAudioElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    getEpisode(params.id)
      .then(setEp)
      .catch((e) => setErro(e.message));
  }, [params.id]);

  const linhas = useMemo(
    () => (ep?.roteiro ? parseRoteiro(ep.roteiro) : []),
    [ep?.roteiro],
  );

  // Timings por linha, proporcionais ao tamanho do texto, escalados à duração real.
  const timings = useMemo(() => {
    const pesos = linhas.map((l) => Math.max(8, l.t.length));
    const soma = pesos.reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    return pesos.map((p) => {
      const start = (acc / soma) * duration;
      acc += p;
      return { start, end: (acc / soma) * duration };
    });
  }, [linhas, duration]);

  const activeIdx = useMemo(() => {
    if (!duration) return -1;
    const i = timings.findIndex((t) => elapsed >= t.start && elapsed < t.end);
    return i === -1 ? (elapsed >= duration ? linhas.length - 1 : 0) : i;
  }, [timings, elapsed, duration, linhas.length]);

  useEffect(() => {
    const c = scrollRef.current,
      el = lineRefs.current[activeIdx];
    if (c && el) c.scrollTo({ top: el.offsetTop - c.clientHeight * 0.4, behavior: "smooth" });
  }, [activeIdx]);

  function toggle() {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play();
    else a.pause();
  }
  function skip(d: number) {
    const a = audioRef.current;
    if (a) a.currentTime = Math.max(0, Math.min(duration, a.currentTime + d));
  }
  function seekPct(e: React.MouseEvent<HTMLDivElement>) {
    const a = audioRef.current;
    if (!a || !duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    a.currentTime = ((e.clientX - r.left) / r.width) * duration;
  }
  function cycleSpeed() {
    const next = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(next);
    if (audioRef.current) audioRef.current.playbackRate = SPEEDS[next];
  }

  const pct = duration ? Math.min(100, (elapsed / duration) * 100) : 0;

  return (
    <div
      className="container"
      style={{
        display: "flex",
        flexDirection: "column",
        paddingBottom: 0,
        height: "100dvh",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div className="topbar">
        <button className="iconbtn" aria-label="Voltar" onClick={() => router.push("/")}>
          <Icons.arrowL size={22} />
        </button>
        <div className="eyebrow">episódio</div>
        <span style={{ width: 38 }} />
      </div>

      {erro && <div className="error">{erro}</div>}
      {!ep && !erro && <p className="center-muted">carregando episódio…</p>}

      {ep && (
        <>
          <div
            ref={scrollRef}
            style={{ flex: 1, overflowY: "auto", paddingTop: 8 }}
          >
            {/* Hero */}
            <div className="player-hero">
              <div className="player-cover">
                <Icons.headphones size={32} />
              </div>
              <h2
                style={{
                  fontFamily: "var(--font-title)",
                  fontWeight: 800,
                  fontSize: 18,
                  lineHeight: 1.2,
                  letterSpacing: "-0.02em",
                  margin: 0,
                  color: "var(--text)",
                }}
              >
                {ep.titulo}
              </h2>
            </div>

            {/* Vozes */}
            <div className="voices-legend">
              {(["A", "B"] as const).map((k) => (
                <div key={k} className="voice-box" style={{ background: VOICE[k].soft }}>
                  <span className="voice-av" style={{ background: VOICE[k].color }}>
                    {k}
                  </span>
                  <span style={{ fontWeight: 700, fontSize: 12.5, color: "var(--text)" }}>
                    {VOICE[k].name}
                  </span>
                </div>
              ))}
            </div>

            {/* Roteiro */}
            <div className="eyebrow" style={{ margin: "14px 0 2px" }}>
              roteiro do diálogo
            </div>
            {!ep.roteiro && (
              <p className="center-muted">
                {ep.status === "erro" ? "Houve um erro ao gerar este episódio." : "Roteiro indisponível."}
              </p>
            )}
            <div style={{ paddingBottom: 20 }}>
              {linhas.map((l, i) => {
                const state = i === activeIdx ? "active" : i < activeIdx ? "past" : "future";
                const v = VOICE[l.v];
                return (
                  <div
                    key={i}
                    ref={(el) => { lineRefs.current[i] = el; }}
                    className="script-line"
                    style={{ opacity: state === "past" ? 0.45 : 1 }}
                  >
                    <div
                      className="script-av"
                      style={{
                        background: v.color,
                        boxShadow: state === "active" ? `0 0 0 4px ${v.soft}` : "none",
                      }}
                    >
                      {l.v}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className="script-name" style={{ color: v.color }}>
                        {v.name}
                      </div>
                      <div
                        className="script-text"
                        style={{
                          fontWeight: state === "active" ? 600 : 400,
                          color: state === "active" ? "var(--text)" : "var(--text-2)",
                          background: state === "active" ? v.soft : "transparent",
                          padding: state === "active" ? "8px 11px" : 0,
                          borderRadius: 12,
                          margin: state === "active" ? "-2px -4px" : 0,
                        }}
                      >
                        {l.t}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dock */}
          <div className="player-dock">
            <audio
              ref={audioRef}
              src={ep.url_audio ? `${API_URL}${ep.url_audio}` : undefined}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
              onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => setPlaying(false)}
              preload="metadata"
            />
            <div className="dock-times">
              <span>{fmt(elapsed)}</span>
              <span>{fmt(duration)}</span>
            </div>
            <div className="dock-bar" onClick={seekPct}>
              <div className="fill" style={{ width: pct + "%" }} />
              <div className="knob" style={{ left: pct + "%" }} />
            </div>
            <div className="dock-ctrls">
              <button className="mp-speed" onClick={cycleSpeed}>
                {SPEEDS[speedIdx]}x
              </button>
              <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <button className="mp-btn" onClick={() => skip(-15)}>
                  <Icons.back15 size={22} />
                </button>
                <button className="mp-play" onClick={toggle} aria-label="Play/Pause">
                  {playing ? <Icons.pause size={26} /> : <Icons.play size={26} />}
                </button>
                <button className="mp-btn" onClick={() => skip(15)}>
                  <Icons.fwd15 size={22} />
                </button>
              </div>
              <button
                className="mp-btn"
                style={{ width: 40, height: 40 }}
                onClick={() => skip(-elapsed)}
                aria-label="Recomeçar"
              >
                <Icons.refresh size={18} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
