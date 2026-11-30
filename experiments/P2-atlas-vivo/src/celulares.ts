/** Totais anuais de roubo e furto de celular. Base própria: não somar com as demais ocorrências. */
export interface Serie { roubo: number[]; furto: number[] }
export interface Celulares { meses: [number, number][]; cidade: Serie; areas: Record<string, Serie> }

export interface Ano { ano: number; roubo: number | null; furto: number | null }

/** abaixo disso a contagem de uma área não é mostrada */
const MINIMO = 5;

export function porAno(dados: Celulares, area: string | null): Ano[] | null {
  const serie = area === null ? dados.cidade : dados.areas[area];
  if (!serie) return null;
  return [...new Set(dados.meses.map(([a]) => a))].map((ano) => {
    const soma = (v: number[]) => {
      const total = v.reduce((s, n, i) => (dados.meses[i][0] === ano ? s + n : s), 0);
      return total > 0 && total < MINIMO ? null : total;
    };
    return { ano, roubo: soma(serie.roubo), furto: soma(serie.furto) };
  });
}
