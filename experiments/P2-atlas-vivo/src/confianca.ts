/**
 * Confiança da posição do endereço, com raio calibrado contra 395 endereços de referência do
 * OpenStreetMap (percentil 90 do erro, metade da amostra para calibrar e metade para conferir).
 */
import calibracao from "./calibracao.json" with { type: "json" };

export type NivelConfianca = "alta" | "media" | "baixa" | "manual";
export interface Confianca { nivel: NivelConfianca; raio: number | null; texto: string }

interface Achado { precisao: "exato" | "aproximado" | "rua"; salto?: number; nomeParcial?: boolean; ambiguo?: boolean }

const R = calibracao.raios as Record<string, number>;

export function classificar(r: Achado | null): Confianca {
  if (!r) return { nivel: "manual", raio: null, texto: "Ponto escolhido no mapa" };
  if (r.nomeParcial || r.ambiguo || r.precisao === "rua") {
    return { nivel: "baixa", raio: null, texto: "Posição incerta: a rua ou o número não batem com o cadastro. Arraste o marcador até o imóvel." };
  }
  if (r.precisao === "exato") return { nivel: "alta", raio: R.exato, texto: `Número encontrado no cadastro do IBGE. Em 9 de 10 casos, a menos de ${R.exato} m.` };
  if ((r.salto ?? Infinity) <= 20) return { nivel: "media", raio: R.vizinho, texto: `Número estimado pelos vizinhos. Em 9 de 10 casos, a menos de ${R.vizinho} m.` };
  return { nivel: "baixa", raio: null, texto: "Número não encontrado e sem vizinhos próximos: a posição pode errar por quilômetros. Arraste o marcador até o imóvel." };
}

export const rotuloConfianca: Record<NivelConfianca, string> = {
  alta: "Posição confiável", media: "Posição aproximada", baixa: "Posição incerta", manual: "Posição escolhida no mapa",
};
