/** de 0 (menor mês da linha) a 1 (maior); null quando não há número */
export function intensidade(v: number | null, linha: (number | null)[]): number | null {
  if (v === null) return null;
  const validos = linha.filter((x): x is number => x !== null);
  const min = Math.min(...validos);
  const max = Math.max(...validos);
  return max === min ? 0 : (v - min) / (max - min);
}
