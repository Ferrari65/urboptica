/** O que a pessoa considera bom. Vale para os filtros, o resumo e a comparação. */
import type { Lugar } from "./score.ts";

export const exigencias = { trilho: "metrô ou trem", mercado: "mercado", farmacia: "farmácia", saude: "saúde", escola: "escola", parque: "parque" } as const;
export type Exigencia = keyof typeof exigencias;

export interface Prefs {
  /** caminhada máxima aceitável, em minutos */
  minutos: number;
  /** sem isto, a área nem aparece */
  precisa: Exigencia[];
  foraDeInundacao: boolean;
}

export const prefsIniciais: Prefs = { minutos: 10, precisa: [], foraDeInundacao: false };
/** metros por minuto a 4,3 km/h */
export const PASSO = 72;

/** falta de dado não cumpre exigência: não dá para afirmar que há */
export function atende(lugar: Lugar, prefs: Prefs, emInundacao: boolean): boolean {
  if (prefs.foraDeInundacao && emInundacao) return false;
  const limite = prefs.minutos * PASSO;
  return prefs.precisa.every((e) => {
    const metros = e === "trilho" ? lugar.trilho?.[0] : lugar.servicos?.[e][0];
    return metros != null && metros <= limite;
  });
}

const CHAVE = "habitat.prefs";

export function lerPrefs(): Prefs {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? "{}") as Partial<Prefs>;
    return {
      minutos: [5, 10, 15, 20].includes(v.minutos as number) ? (v.minutos as number) : prefsIniciais.minutos,
      precisa: (v.precisa ?? []).filter((e) => e in exigencias),
      foraDeInundacao: v.foraDeInundacao === true,
    };
  } catch {
    return prefsIniciais;
  }
}

export function gravarPrefs(p: Prefs): void {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(p));
  } catch {
    // navegação privada: vale só nesta aba
  }
}
