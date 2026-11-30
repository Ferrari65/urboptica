/** distância em linha reta, aproximação equirretangular (suficiente na escala da cidade) */
export function metros([lng, lat]: number[], [lng2, lat2]: number[]): number {
  const k = 111_320;
  return Math.hypot((lat2 - lat) * k, (lng2 - lng) * k * Math.cos((lat * Math.PI) / 180));
}

export function circulo([lng, lat]: number[], raio: number): [number, number][] {
  return Array.from({ length: 73 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2;
    return [lng + (raio * Math.cos(a)) / (111_320 * Math.cos((lat * Math.PI) / 180)), lat + (raio * Math.sin(a)) / 111_320];
  });
}

/** mantém a ordem e descarta o que fica perto demais de um já escolhido */
export function espalhar<T extends { lng: number; lat: number }>(lista: T[], minimo: number, quantos: number): T[] {
  const escolhidos: T[] = [];
  for (const item of lista) {
    if (escolhidos.length === quantos) break;
    if (escolhidos.every((e) => metros([e.lng, e.lat], [item.lng, item.lat]) >= minimo)) escolhidos.push(item);
  }
  return escolhidos;
}
