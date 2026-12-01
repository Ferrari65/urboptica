/** Busca de endereços em índice estático. Funções puras; a leitura de arquivos é injetada. */
export type Rua = [nome: string, bairro: string, cep: string, menor: number, maior: number, lat: number, lon: number];
export type Numero = [numero: number, lat: number, lon: number, nivel: number];

export interface Resultado {
  rua: string;
  bairro: string;
  cep: string;
  numero: number | null;
  lng: number;
  lat: number;
  /** exato: o número está no cadastro; aproximado: número vizinho; rua: sem número */
  precisao: "exato" | "aproximado" | "rua";
  /** o mesmo número existe em outra rua de mesmo nome, longe daqui */
  ambiguo?: boolean;
  /** nível de geocodificação do CNEFE do ponto usado (1 a 6; menor é mais preciso) */
  nivel?: number;
  /** número do cadastro cuja posição foi usada (difere do pedido quando aproximado) */
  numeroUsado?: number;
  /** distância, em números da rua, até o cadastro mais próximo usado; 0 quando exato */
  salto?: number;
  /** o nome achado tem palavras que a busca não tinha (ex.: pediu "Peroba", achou "Peroba Rosa") */
  nomeParcial?: boolean;
}

const abreviaturas: Record<string, string> = {
  R: "RUA", AV: "AVENIDA", AL: "ALAMEDA", PC: "PRACA", PCA: "PRACA", TV: "TRAVESSA", EST: "ESTRADA", ROD: "RODOVIA",
  DR: "DOUTOR", DRA: "DOUTORA", PROF: "PROFESSOR", PROFA: "PROFESSORA", PE: "PADRE", STA: "SANTA", STO: "SANTO",
  CEL: "CORONEL", CAP: "CAPITAO", GEN: "GENERAL", ENG: "ENGENHEIRO", SEN: "SENADOR", DEP: "DEPUTADO", VER: "VEREADOR",
  BRIG: "BRIGADEIRO", MAL: "MARECHAL", PRES: "PRESIDENTE", NSA: "NOSSA", SRA: "SENHORA",
};
const TIPOS = new Set(["RUA", "AVENIDA", "ALAMEDA", "PRACA", "TRAVESSA", "ESTRADA", "RODOVIA", "VIELA", "LARGO"]);
const LIGACOES = new Set(["DE", "DA", "DO", "DAS", "DOS", "E"]);

export function normalizar(texto: string): string[] {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(Boolean)
    .map((p) => abreviaturas[p] ?? p);
}

export function interpretar(consulta: string): { palavras: string[]; numero: number | null; cep: string | null } {
  const cep = consulta.match(/\b(\d{5})-?(\d{3})\b/);
  const resto = cep ? consulta.replace(cep[0], " ") : consulta;
  // o número do imóvel é o último grupo de dígitos separado por vírgula ou no fim
  const achado = resto.match(/(?:,|\s)\s*(?:n[º°.]?\s*)?(\d{1,5})\s*(?:,.*)?$/i);
  const texto = achado ? resto.slice(0, achado.index) : resto;
  return {
    palavras: normalizar(texto).filter((p) => !LIGACOES.has(p)),
    numero: achado ? Number(achado[1]) : null,
    cep: cep ? cep[1] + cep[2] : null,
  };
}

export interface Indice {
  ruas: Rua[];
  palavras: string[][];
}

export function indexar(ruas: Rua[]): Indice {
  return { ruas, palavras: ruas.map((r) => normalizar(r[0]).filter((p) => !LIGACOES.has(p))) };
}

/** um erro de digitação: troca, falta ou sobra de uma letra */
function quase(a: string, b: string): boolean {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const resto = (s: string, de: number) => s.slice(de);
  return resto(a, i + 1) === resto(b, i + 1) || resto(a, i) === resto(b, i + 1) || resto(a, i + 1) === resto(b, i);
}

/** ids das ruas que contêm todas as palavras (por prefixo), da melhor para a pior */
export function procurarRuas(indice: Indice, palavras: string[], numero: number | null, limite = 8): number[] {
  const nucleo = palavras.filter((p) => !TIPOS.has(p));
  if (!nucleo.length || nucleo.join("").length < 2) return [];
  const tentar = (tolerante: boolean) => {
    const achados: [number, number][] = [];
    indice.palavras.forEach((rua, id) => {
      let nota = 0;
      for (const p of palavras) {
        if (rua.includes(p)) nota += 3;
        else if (rua.some((r) => r.startsWith(p))) nota += 2;
        else if (tolerante && rua.some((r) => quase(p, r))) nota += 1;
        else if (!TIPOS.has(p)) return;
      }
      const sobra = rua.filter((r) => !TIPOS.has(r)).length - nucleo.length;
      const [, , , menor, maior] = indice.ruas[id];
      const cabe = numero !== null && numero >= menor && numero <= maior ? 2 : 0;
      // ruas mais longas (maior numeração) desempatam homônimas
      achados.push([id, nota * 10 - sobra * 4 + cabe * 8 + Math.min(maior, 5000) / 1000]);
    });
    return achados;
  };
  let achados = tentar(false);
  if (!achados.length) achados = tentar(true);
  return achados.sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, limite).map(([id]) => id);
}

export function localizar(rua: Rua, numeros: Numero[] | undefined, numero: number | null): Resultado {
  const [nome, bairro, cep, , , lat, lon] = rua;
  const base = { rua: nome, bairro, cep };
  if (numero === null || !numeros?.length) return { ...base, numero: null, lat: lat / 1e5, lng: lon / 1e5, precisao: "rua" };
  const exato = numeros.find((n) => n[0] === numero);
  if (exato) {
    return {
      ...base, numero, lat: exato[1] / 1e5, lng: exato[2] / 1e5,
      // níveis 5 e 6 do CNEFE são localidade ou setor: não são endereço exato
      precisao: exato[3] <= 4 ? "exato" : "aproximado", nivel: exato[3], numeroUsado: exato[0], salto: 0,
    };
  }
  // sem o número: interpola entre os vizinhos do mesmo lado da rua, se houver um de cada lado
  const mesmoLado = numeros.filter((n) => n[0] % 2 === numero % 2);
  const lado = mesmoLado.length ? mesmoLado : numeros;
  const abaixo = lado.filter((n) => n[0] < numero).reduce<Numero | null>((a, b) => (!a || b[0] > a[0] ? b : a), null);
  const acima = lado.filter((n) => n[0] > numero).reduce<Numero | null>((a, b) => (!a || b[0] < a[0] ? b : a), null);
  const perto = [abaixo, acima].filter((n): n is Numero => !!n).reduce((a, b) => (Math.abs(b[0] - numero) < Math.abs(a[0] - numero) ? b : a));
  const salto = Math.abs(perto[0] - numero);
  let py = perto[1];
  let px = perto[2];
  // só interpola se os dois vizinhos estão perto um do outro: senão podem ser trechos diferentes da via
  if (abaixo && acima && Math.hypot(acima[1] - abaixo[1], acima[2] - abaixo[2]) < 1500) {
    const f = (numero - abaixo[0]) / (acima[0] - abaixo[0]);
    py = abaixo[1] + (acima[1] - abaixo[1]) * f;
    px = abaixo[2] + (acima[2] - abaixo[2]) * f;
  }
  return { ...base, numero, lat: py / 1e5, lng: px / 1e5, precisao: "aproximado", nivel: perto[3], numeroUsado: perto[0], salto };
}

/** mesmo nome e número em lugares diferentes: nenhum pode ser afirmado como exato */
export function marcarAmbiguos(lista: Resultado[]): Resultado[] {
  const longe = (a: Resultado, b: Resultado) => Math.hypot(a.lat - b.lat, a.lng - b.lng) * 111_320 > 300;
  return lista.map((r) =>
    r.precisao === "exato" && lista.some((o) => o !== r && o.rua === r.rua && o.numero === r.numero && o.precisao !== "rua" && longe(r, o) && o.precisao === "exato")
      ? { ...r, precisao: "aproximado" as const, ambiguo: true }
      : r);
}

export type Ler = <T>(caminho: string) => Promise<T | null>;

export function criarBusca(ler: Ler) {
  let indice: Promise<Indice> | null = null;
  const carregar = () => (indice ??= ler<Rua[]>("ruas.json").then((r) => {
    if (!r) throw new Error("Falta o índice de endereços. Rode build_index.py.");
    return indexar(r);
  }));
  const numerosDe = async (id: number) => (await ler<Record<string, Numero[]>>(`n/${Math.floor(id / 200)}.json`))?.[id];

  return {
    async buscar(consulta: string, limite = 8): Promise<Resultado[]> {
      const { palavras, numero, cep } = interpretar(consulta);
      const idx = await carregar();
      const ids = cep
        ? ((await ler<Record<string, number[]>>("ceps.json"))?.[cep] ?? []).slice(0, limite)
        : procurarRuas(idx, palavras, numero, limite * 3);
      const achados = await Promise.all(ids.map(async (id) =>
        localizar(idx.ruas[id], numero === null ? undefined : await numerosDe(id), numero)));
      // entre homônimas, quem tem o número cadastrado vem primeiro; depois, a que tem número mais próximo do pedido
      const ordem = achados.sort((x, y) => Number(y.precisao === "exato") - Number(x.precisao === "exato") || (x.salto ?? 1e9) - (y.salto ?? 1e9));
      // palavras do nome achado que não estavam na busca indicam outra via
      const pedidas = new Set(palavras.filter((p) => !TIPOS.has(p) && !LIGACOES.has(p)));
      const conferidos = ordem.map((r) => {
        const extras = normalizar(r.rua).filter((p) => !TIPOS.has(p) && !LIGACOES.has(p) && !pedidas.has(p));
        return extras.length && !cep ? { ...r, nomeParcial: true } : r;
      });
      return marcarAmbiguos(conferidos).slice(0, limite);
    },

    /** endereço cadastrado mais próximo, até 150 m */
    async reversa(lng: number, lat: number): Promise<(Resultado & { metros: number }) | null> {
      const idx = await carregar();
      const x = Math.floor(lng / 0.005);
      const y = Math.floor(lat / 0.005);
      const blocos = await Promise.all(
        [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => ler<[number, number, number, number][]>(`r/${x + i}_${y + j}.json`))),
      );
      let melhor: [number, number, number, number] | null = null;
      let menor = 150;
      for (const p of blocos.flatMap((b) => b ?? [])) {
        const d = Math.hypot((p[2] / 1e5 - lat) * 111_320, (p[3] / 1e5 - lng) * 111_320 * Math.cos((lat * Math.PI) / 180));
        if (d < menor) {
          menor = d;
          melhor = p;
        }
      }
      if (!melhor) return null;
      const [nome, bairro, cep] = idx.ruas[melhor[0]];
      return { rua: nome, bairro, cep, numero: melhor[1], lat: melhor[2] / 1e5, lng: melhor[3] / 1e5, precisao: "aproximado", metros: menor };
    },
  };
}
