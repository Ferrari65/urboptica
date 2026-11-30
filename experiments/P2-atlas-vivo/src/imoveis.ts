/** Leitura das séries de venda por distrito. Funções puras. */
export type Registro = [vendas: number, m2: number, m2Corrigido: number, valorMediano: number];
export type Serie = Record<string, Registro>;
export type Metrica = "m2" | "corrigido" | "vendas";
export interface Distrito { id: string; nome: string; centro: [number, number]; anos: Serie }

export const metricas: Record<Metrica, { nome: string; indice: number; prefixo: string }> = {
  m2: { nome: "Preço do m² (valor da época)", indice: 1, prefixo: "R$ " },
  corrigido: { nome: "Preço do m² corrigido pela inflação", indice: 2, prefixo: "R$ " },
  vendas: { nome: "Quantidade de vendas", indice: 0, prefixo: "" },
};

export const valor = (s: Serie, ano: string, m: Metrica): number | null => s[ano]?.[metricas[m].indice] ?? null;

export const texto = (v: number, m: Metrica) => `${metricas[m].prefixo}${v.toLocaleString("pt-BR")}`;

/** mudança percentual em relação a `anos` antes; null sem base */
export function mudanca(s: Serie, ano: string, m: Metrica, anos = 5): number | null {
  const agora = valor(s, ano, m);
  const antes = valor(s, String(Number(ano) - anos), m);
  return agora === null || !antes ? null : ((agora - antes) / antes) * 100;
}
