export type ThemeId = "sinal" | "noite" | "maquete";

export interface Theme {
  nome: string;
  land: string; water: string; green: string; road: string; roadCase: string; building: string;
  label: string; halo: string; limit: string;
  /** 5 classes ordenadas, usadas pelo mapa e pela legenda */
  ramp: [string, string, string, string, string];
  pitch: number;
}

const clara: Theme["ramp"] = ["#efe58a", "#8fcd8c", "#2fa0ac", "#23609f", "#2a1f6b"];

export const themes: Record<ThemeId, Theme> = {
  sinal: {
    nome: "Sinalização", land: "#f1f1ee", water: "#bfd8e6", green: "#d6e6c8", road: "#ffffff", roadCase: "#d7d7d2",
    building: "#e3e3de", label: "#3a3a38", halo: "#ffffff", limit: "#111111", ramp: clara, pitch: 0,
  },
  noite: {
    nome: "Noite", land: "#17181b", water: "#0d1a24", green: "#1b2a20", road: "#3a3c42", roadCase: "#26282d",
    building: "#222429", label: "#d6d6d2", halo: "#111214", limit: "#f4f4f0",
    ramp: ["#4a3f9f", "#2f74c0", "#22b0b8", "#8bdc86", "#f9ee8f"], pitch: 0,
  },
  maquete: {
    nome: "Maquete", land: "#dededa", water: "#c6d6df", green: "#d7e0cf", road: "#fbfbf9", roadCase: "#d2d2ce",
    building: "#ffffff", label: "#45464a", halo: "#ffffff", limit: "#111111", ramp: clara, pitch: 55,
  },
};

/** escala da nota "combina com você": quanto mais escuro, mais combina */
export const faixasNota: [minimo: number, cor: string, texto: string][] = [
  [82, "#14532d", "combina muito (82 a 100)"],
  [70, "#2f8f4e", "combina bem (70 a 81)"],
  [55, "#86bf6a", "combina em parte (55 a 69)"],
  [40, "#d5e59a", "combina pouco (40 a 54)"],
  [0, "#f6f1c9", "quase não combina (abaixo de 40)"],
];
