/** Risco no ponto e textos de leitura. Funções puras. */
export type Poligono = number[][][];
export interface Suscetibilidade {
  features: {
    geometry: { type: "Polygon"; coordinates: Poligono } | { type: "MultiPolygon"; coordinates: Poligono[] };
    properties: { tipo: "inundacao" | "enxurrada" | "corrida"; classe: string; ano: number | null };
  }[];
}

export const nomesRisco = { inundacao: "inundação", enxurrada: "enxurrada", corrida: "corrida de massa" } as const;
const ordem = ["Baixa", "Média", "Alta"];

function noAnel(x: number, y: number, anel: number[][]): boolean {
  let dentro = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i];
    const [xj, yj] = anel[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

/** dentro do contorno externo e fora dos buracos */
export const noPoligono = (x: number, y: number, p: Poligono) =>
  noAnel(x, y, p[0]) && !p.slice(1).some((buraco) => noAnel(x, y, buraco));

/** a classe mais alta de cada tipo de suscetibilidade no ponto */
export function riscosNoPonto(s: Suscetibilidade, lng: number, lat: number): { tipo: keyof typeof nomesRisco; classe: string; ano: number | null }[] {
  const achados = new Map<keyof typeof nomesRisco, { classe: string; ano: number | null }>();
  for (const f of s.features) {
    const partes = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    if (!partes.some((p) => noPoligono(lng, lat, p))) continue;
    const { tipo, classe, ano } = f.properties;
    const atual = achados.get(tipo);
    if (!atual || ordem.indexOf(classe) > ordem.indexOf(atual.classe)) achados.set(tipo, { classe, ano });
  }
  return [...achados].map(([tipo, v]) => ({ tipo, ...v }));
}
