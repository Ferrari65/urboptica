/** Marcas redondas para um eixo que começa em zero. */
export function marcas(maximo: number, divisoes = 4): number[] {
  if (!(maximo > 0)) return [0, 1];
  const bruto = maximo / divisoes;
  const base = 10 ** Math.floor(Math.log10(bruto));
  const passo = ([1, 2, 2.5, 5, 10].find((m) => m * base >= bruto) ?? 10) * base;
  const n = Math.ceil(maximo / passo - 1e-9);
  return Array.from({ length: n + 1 }, (_, i) => +(i * passo).toFixed(6));
}

export const curto = (v: number) =>
  v >= 1000 ? `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : v.toLocaleString("pt-BR");
