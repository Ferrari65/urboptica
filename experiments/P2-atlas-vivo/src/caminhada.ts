/** Caminhada pela rede de ruas: funções puras. Coordenadas em graus * 1e5. */
export type No = number;
export interface Rede {
  xy: [number, number][];
  vizinhos: [No, number][][];
}

/** 4,3 km/h, o mesmo ritmo usado no cálculo do transporte público */
export const METROS_POR_MINUTO = 72;

export function distancia(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot((by - ay) * 1.1132, (bx - ax) * 1.1132 * Math.cos((ay / 1e5) * (Math.PI / 180)));
}

export function montar(linhas: number[][]): Rede {
  const ids = new Map<string, No>();
  const rede: Rede = { xy: [], vizinhos: [] };
  const no = (x: number, y: number) => {
    const chave = `${x},${y}`;
    let id = ids.get(chave);
    if (id === undefined) {
      id = rede.xy.push([x, y]) - 1;
      ids.set(chave, id);
      rede.vizinhos.push([]);
    }
    return id;
  };
  for (const l of linhas) {
    for (let i = 2; i < l.length; i += 2) {
      const a = no(l[i - 2], l[i - 1]);
      const b = no(l[i], l[i + 1]);
      if (a === b) continue;
      const d = distancia(l[i - 2], l[i - 1], l[i], l[i + 1]);
      rede.vizinhos[a].push([b, d]);
      rede.vizinhos[b].push([a, d]);
    }
  }
  return rede;
}

export function maisProximo(rede: Rede, x: number, y: number, limite = 300): No | null {
  let melhor: No | null = null;
  let menor = limite;
  rede.xy.forEach(([nx, ny], id) => {
    // nós soltos de um único trecho curto não servem de origem
    const d = distancia(x, y, nx, ny);
    if (d < menor) {
      menor = d;
      melhor = id;
    }
  });
  return melhor;
}

export interface Alcance {
  metros: Float64Array;
  anterior: Int32Array;
}

/** Dijkstra a partir de um nó, até o limite em metros */
export function alcance(rede: Rede, origem: No, limite: number): Alcance {
  const metros = new Float64Array(rede.xy.length).fill(Infinity);
  const anterior = new Int32Array(rede.xy.length).fill(-1);
  const heap: [number, No][] = [[0, origem]];
  metros[origem] = 0;
  const troca = (i: number, j: number) => ([heap[i], heap[j]] = [heap[j], heap[i]]);
  while (heap.length) {
    const [d, no] = heap[0];
    const ultimo = heap.pop()!;
    if (heap.length) {
      heap[0] = ultimo;
      for (let i = 0; ;) {
        let m = i;
        for (const f of [2 * i + 1, 2 * i + 2]) if (f < heap.length && heap[f][0] < heap[m][0]) m = f;
        if (m === i) break;
        troca(i, m);
        i = m;
      }
    }
    if (d > metros[no]) continue;
    for (const [viz, peso] of rede.vizinhos[no]) {
      const nd = d + peso;
      if (nd > limite || nd >= metros[viz]) continue;
      metros[viz] = nd;
      anterior[viz] = no;
      heap.push([nd, viz]);
      for (let i = heap.length - 1; i > 0;) {
        const pai = (i - 1) >> 1;
        if (heap[pai][0] <= heap[i][0]) break;
        troca(i, pai);
        i = pai;
      }
    }
  }
  return { metros, anterior };
}

export function caminho(rede: Rede, a: Alcance, destino: No): [number, number][] {
  const pontos: [number, number][] = [];
  for (let no = destino; no >= 0; no = a.anterior[no]) pontos.push([rede.xy[no][0] / 1e5, rede.xy[no][1] / 1e5]);
  return pontos.reverse();
}

/** trechos alcançados, com o minuto em que a caminhada chega ao fim de cada um */
export function trechos(rede: Rede, a: Alcance): { t: number; linha: [number, number][] }[] {
  const saida: { t: number; linha: [number, number][] }[] = [];
  rede.vizinhos.forEach((lista, de) => {
    for (const [para] of lista) {
      if (para <= de || a.metros[de] === Infinity || a.metros[para] === Infinity) continue;
      saida.push({
        t: Math.ceil(Math.max(a.metros[de], a.metros[para]) / METROS_POR_MINUTO),
        linha: [[rede.xy[de][0] / 1e5, rede.xy[de][1] / 1e5], [rede.xy[para][0] / 1e5, rede.xy[para][1] / 1e5]],
      });
    }
  });
  return saida;
}
