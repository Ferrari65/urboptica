/** Uma frase que resume o endereço, sem nota e sem dizer se é bom ou seguro. */
import type { Item } from "./resumo.ts";

const curtas: Record<string, [bom: string, atencao: string]> = {
  estacao: ["perto de metrô ou trem", "longe de metrô ou trem"],
  mercado: ["mercado perto", "mercado longe"],
  farmacia: ["farmácia perto", "farmácia longe"],
  agua: ["", "em área com tendência a alagar"],
  ocorrencias: ["", "furtos e roubos em alta"],
};

const juntar = (v: string[]) => (v.length < 2 ? v.join("") : `${v.slice(0, -1).join(", ")} e ${v.at(-1)}`);
const maiuscula = (s: string) => s && s[0].toUpperCase() + s.slice(1);

export function conclusao(itens: Item[]): string {
  const de = (tom: "bom" | "atencao") =>
    itens.filter((i) => i.tom === tom).map((i) => (i.id.startsWith("destino")
      ? (tom === "bom" ? `${i.curto} até o destino` : "deslocamento demorado")
      : curtas[i.id]?.[tom === "bom" ? 0 : 1] ?? "")).filter(Boolean);
  const bons = juntar(de("bom"));
  const atencao = juntar(de("atencao"));
  const faltam = itens.filter((i) => i.tom === "semdado").length;
  const partes = [
    bons && `A favor: ${bons}.`,
    atencao && `Atenção: ${atencao}.`,
    faltam > 0 && `Sem dado em ${faltam} ${faltam === 1 ? "item" : "itens"}.`,
  ].filter(Boolean);
  return maiuscula(partes.join(" ")) || "Ainda calculando este endereço.";
}
