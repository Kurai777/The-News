// Perfil do usuário, guardado no navegador (sem login).

export type Profile = {
  interesses: string[];
  profissao: string;
  objetivo: string;
};

const KEY = "tns_profile";

// Opções oferecidas no onboarding.
export const INTERESSES = [
  "Tecnologia",
  "Economia",
  "Negócios",
  "Mundo",
  "Brasil",
  "Esportes",
  "Saúde",
  "Tendências",
  "Ciência",
  "Trabalho",
];

export const OBJETIVOS = [
  { id: "negocios", label: "Focar no que afeta meus negócios" },
  { id: "rapido", label: "Me manter atualizado rápido" },
  { id: "aprofundar", label: "Aprender o tema a fundo" },
];

export function loadProfile(): Profile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Profile;
    if (!p || !Array.isArray(p.interesses)) return null;
    return p;
  } catch {
    return null;
  }
}

export function saveProfile(p: Profile): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(p));
}

export function hasProfile(): boolean {
  return loadProfile() !== null;
}
