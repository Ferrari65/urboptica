/** Roteiro de quem visita: guardado neste navegador e levado num link. */
export interface Parada { nome: string; ponto: [number, number] }

const MAXIMO = 8;
const dentro = ([lng, lat]: [number, number]) => lat > -24.1 && lat < -23.3 && lng > -46.9 && lng < -46.3;

export function codificar(roteiro: Parada[]): string {
  return new URLSearchParams(roteiro.slice(0, MAXIMO).map((p) => ["p", `${p.ponto[1].toFixed(5)},${p.ponto[0].toFixed(5)},${p.nome}`])).toString();
}

/** ignora o que vier fora do formato ou da região atendida */
export function decodificar(texto: string): Parada[] {
  return new URLSearchParams(texto.replace(/^#/, "")).getAll("p").flatMap((item): Parada[] => {
    const [lat, lng, ...nome] = item.split(",");
    const ponto: [number, number] = [Number(lng), Number(lat)];
    return dentro(ponto) && nome.length ? [{ nome: nome.join(",").slice(0, 80), ponto }] : [];
  }).slice(0, MAXIMO);
}

export function incluir(roteiro: Parada[], parada: Parada): Parada[] {
  if (!dentro(parada.ponto) || roteiro.length >= MAXIMO || roteiro.some((p) => p.nome === parada.nome)) return roteiro;
  return [...roteiro, parada];
}

const CHAVE = "urbo.roteiro";

export function lerRoteiro(): Parada[] | null {
  try {
    const t = localStorage.getItem(CHAVE);
    return t === null ? null : decodificar(t);
  } catch {
    return null;
  }
}

export function gravarRoteiro(roteiro: Parada[]): void {
  try {
    localStorage.setItem(CHAVE, codificar(roteiro));
  } catch {
    // navegação privada: vale só nesta aba
  }
}
