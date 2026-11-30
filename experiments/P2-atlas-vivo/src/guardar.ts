/** Endereços salvos (neste navegador) e link de compartilhamento. */
export interface Salvo { nome: string; lng: number; lat: number }

export function paraLink(base: string, s: Salvo): string {
  const p = new URLSearchParams({ lat: s.lat.toFixed(5), lng: s.lng.toFixed(5), nome: s.nome });
  return `${base}#${p}`;
}

/** null se o link não traz um ponto válido dentro da região atendida */
export function doLink(hash: string): Salvo | null {
  const p = new URLSearchParams(hash.replace(/^#/, ""));
  const lat = Number(p.get("lat"));
  const lng = Number(p.get("lng"));
  if (!(lat > -24.1 && lat < -23.3 && lng > -46.9 && lng < -46.3)) return null;
  return { nome: (p.get("nome") ?? "Endereço compartilhado").slice(0, 120), lat, lng };
}

const CHAVE = "habitat.salvos";

export function lerSalvos(): Salvo[] {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? "[]") as Salvo[];
    return Array.isArray(v) ? v.filter((s) => typeof s.lat === "number" && typeof s.lng === "number") : [];
  } catch {
    return [];
  }
}

export function gravarSalvos(lista: Salvo[]): void {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(lista.slice(0, 30)));
  } catch {
    // navegação privada: salva só até fechar a aba
  }
}
