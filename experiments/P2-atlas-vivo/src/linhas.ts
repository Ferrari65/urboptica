/** Nomes públicos das linhas, pela chave do GTFS. */
const nomes: Record<string, [numero: string, nome: string]> = {
  "METRÔ L1": ["1", "Azul"], "METRÔ L2": ["2", "Verde"], "METRÔ L3": ["3", "Vermelha"], "METRÔ L4": ["4", "Amarela"],
  "METRÔ L5": ["5", "Lilás"], "METRÔ L6": ["6", "Laranja"], "CPTM L07": ["7", "Rubi"], "CPTM L08": ["8", "Diamante"],
  "CPTM L09": ["9", "Esmeralda"], "CPTM L10": ["10", "Turquesa"], "CPTM L11": ["11", "Coral"], "CPTM L12": ["12", "Safira"],
  "CPTM L13": ["13", "Jade"], "METRÔ 15": ["15", "Prata"], "METRÔ17A": ["17", "Ouro"], "METRÔ17W": ["17", "Ouro"],
};

export const numeroDa = (id: string) => nomes[id]?.[0] ?? id;
export const nomeDa = (id: string) => (nomes[id] ? `Linha ${nomes[id][0]} ${nomes[id][1]}` : id);

/** texto escuro sobre cores claras (amarelo, prata), claro sobre as demais */
export function tintaSobre(cor: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#111111" : "#ffffff";
}
