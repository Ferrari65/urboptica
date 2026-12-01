import { NoMapa } from "./NoMapa";
import type { Tipo3d } from "./mapa3d";
import { arquivoUnico, fonte, parado as reduzido } from "./fonte";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Busca, enderecos, rotulo } from "./CampoBusca";
import type { Resultado } from "./busca";
import { camadas } from "./camadas";
import { categorias, listaCategorias, type Categoria } from "./categorias";
import { describe, familias, loadData, type Dados, type Familia, type Place } from "./data";
import { Descobrir } from "./Descobrir";
import { Dock } from "./Dock";
import { Dossie, titulo, type Camada, type Destino } from "./Dossie";
import { entorno as calcularEntorno, type Entorno } from "./entorno";
import { nomeDa, numeroDa, tintaSobre } from "./linhas";
import { fundoClaro, inundacao, rampa } from "./cores";
import { espalhar } from "./geo.ts";
import { MapView } from "./MapView";
import { motivos } from "./motivos.ts";
import { Projeto } from "./Projeto";
import { celulaDe, descobrir, firmeza, loadBase, minutosEntre, sugestoes, type Base } from "./recomendar";
import { riscosNoPonto, nomesRisco, type Suscetibilidade } from "./ambiente";
import { PainelAmbiente, type Alagamentos, type CamadasRisco, type Subprefeitura } from "./PainelAmbiente";
import { metricas, texto, valor, type Distrito, type Metrica, type Serie } from "./imoveis";
import { PainelImoveis } from "./PainelImoveis";
import { PainelRaio } from "./PainelRaio";
import { dentroDoRaio, type Local, type NoRaio } from "./raio";
import { pesosIniciais, type Pesos } from "./score";
import { PainelSeguranca, type Area, type Medida } from "./PainelSeguranca";
import { cortes, taxa, totalizar, variacao, type Periodo, type Seguranca } from "./seguranca";
import { themes, type ThemeId } from "./themes";
import { Icon } from "./ui";
import { noPoligono, type Poligono } from "./ambiente";
import { doLink, gravarSalvos, lerSalvos, type Salvo } from "./guardar";
import { atende, exigencias, gravarPrefs, lerPrefs, type Exigencia, type Prefs } from "./prefs.ts";
import { Comparar } from "./Comparar";
import { Inicio } from "./Inicio";
import { Relatorio } from "./Relatorio";
import { classificar } from "./confianca";
import { Hospedar, type MapaStay } from "./Hospedar";
import { decodificar } from "./roteiro.ts";
import { PainelDados } from "./PainelDados";
import { Legenda } from "./Legenda";
import { Perguntas } from "./Perguntas";
import { Tutorial } from "./Tutorial";
import { desenhos, type Meio } from "./Transporte";
import { metros } from "./geo.ts";
import { Resumo } from "./PainelResumo";
import { resumir, type Item } from "./resumo";
import type { Pois } from "./vizinhanca";

const listaFamilias = Object.keys(familias) as Familia[];
type Gaveta = "pesos" | "lugar" | "fontes" | "estilo" | "seguranca" | "camadas" | "ambiente" | "imoveis" | null;
type Modo = "explorar" | "morar" | "seguranca" | "servicos" | "mobilidade" | "ambiente" | "imoveis";
const modos: [Modo, string, string][] = [
  ["explorar", "Explorar", "Mapa limpo para navegar. Clique em um ponto para ver o entorno."],
  ["morar", "Onde morar", "Oito áreas que combinam com o que você pediu. Aponte um número para saber o porquê."],
  ["seguranca", "Segurança", "Registros de ocorrências por área de delegacia."],
  ["servicos", "Serviços", "Mercados, saúde, escolas e outros. Ligue os tipos à direita."],
  ["mobilidade", "Mobilidade", "Metrô, trem e até onde se chega a partir de um ponto."],
  ["imoveis", "Imóveis", "Preço declarado nas vendas, por distrito, de 2006 a 2026."],
  ["ambiente", "Alagamento e risco", "Onde o terreno tende a inundar e quantos alagamentos já foram registrados."],
];
const coresVariacao = ["#2166ac", "#92c5de", "#6b7280", "#f4a582", "#b2182b"];

const frase = [
  ["trilho", "metrô ou trem"], ["mercado", "mercado"], ["farmacia", "farmácia"], ["saude", "saúde"],
  ["escola", "escola"], ["parque", "parque"], ["academia", "academia"],
] as const;

interface Feicao {
  geometry: { type: "Polygon"; coordinates: Poligono } | { type: "MultiPolygon"; coordinates: Poligono[] };
  properties: { id: string; nome: string; anos?: Record<string, number[]> };
}
const contendo = (lista: Feicao[], lng: number, lat: number) =>
  lista.find((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).some((p) => noPoligono(lng, lat, p)))?.properties;


/** relógio das isócronas: sobe de 0 ao máximo em cerca de quatro segundos */
function useMinuto(ativo: string, maximo: number): [number, () => void] {
  const [minuto, setMinuto] = useState(maximo);
  const [volta, setVolta] = useState(0);
  useEffect(() => {
    if (!ativo || reduzido()) {
      setMinuto(maximo);
      return;
    }
    let atual = 0;
    setMinuto(0);
    const passo = maximo > 20 ? 2 : 1;
    const timer = setInterval(() => {
      atual = Math.min(maximo, atual + passo);
      setMinuto(atual);
      if (atual === maximo) clearInterval(timer);
    }, 4000 / (maximo / passo));
    return () => clearInterval(timer);
  }, [ativo, maximo, volta]);
  return [minuto, () => setVolta((v) => v + 1)];
}

const i = (d: string) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
const icones = {
  casa: i("M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"),
  alfinete: i("M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"),
  mapa: i("M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"),
  cama: i("M3 18v-9M3 13h18v5M21 13v-2a3 3 0 0 0-3-3h-8v5M7 11.5a1.5 1.5 0 1 0 0-.01"),
  grafico: i("M4 20V10M10 20V4M16 20v-7M22 20H2"),
};

function lerAcesso(): { texto: boolean; contraste: boolean; parado: boolean } {
  const padrao = { texto: false, contraste: false, parado: false };
  try {
    return { ...padrao, ...(JSON.parse(localStorage.getItem("habitat.acesso") ?? "{}") as object) };
  } catch {
    return padrao;
  }
}

export function App() {
  const [data, setData] = useState<Dados | null>(null);
  const [base, setBase] = useState<Base | null>(null);
  const [pois, setPois] = useState<Pois | null>(null);
  const [erro, setErro] = useState("");
  const [theme, setTheme] = useState<ThemeId>("claro");
  const coresTotal = rampa(theme);
  const [familia, setFamilia] = useState<Familia | null>(null);
  const [trilhos, setTrilhos] = useState(true);
  const [visiveis, setVisiveis] = useState<Set<Categoria>>(new Set());
  const [pesos, setPesos] = useState<Pesos>(pesosIniciais);
  const [maximo, setMaximo] = useState(45);
  const [destinos, setDestinos] = useState<Destino[]>([]);
  const [escolhendo, setEscolhendo] = useState(false);
  const [places, setPlaces] = useState<Place[]>([]);
  const [comparing, setComparing] = useState(false);
  const [camada, setCamada] = useState<Camada>("pe");
  const [entornos, setEntornos] = useState<Record<string, Entorno | null>>({});
  const [gaveta, setGaveta] = useState<Gaveta>(null);
  const [guia, setGuia] = useState(true);
  const [soMapa, setSoMapa] = useState(false);
  const [projeto, setProjeto] = useState(false);
  const [modo, setModo] = useState<Modo>("explorar");
  const [locais, setLocais] = useState<Local[]>([]);
  const [raioM, setRaioM] = useState(500);
  const [raioLigado, setRaioLigado] = useState(true);
  const [ocultos, setOcultos] = useState<Set<string>>(new Set(["onibus"]));
  const [localFoco, setLocalFoco] = useState<NoRaio | null>(null);
  const [seg, setSeg] = useState<Seguranca | null>(null);
  const [areas, setAreas] = useState<Map<string, Area>>(new Map());
  const [categoriasCrime, setCategoriasCrime] = useState<string[]>(["furto", "roubo"]);
  const [periodo, setPeriodo] = useState<Periodo>({ fim: 32, tamanho: 12 });
  const [medida, setMedida] = useState<Medida>("total");
  const [selecionadas, setSelecionadas] = useState<string[]>([]);
  const [opacidade, setOpacidade] = useState(1);
  const [restaurar, setRestaurar] = useState(0);
  const [prefs, setPrefs] = useState<Prefs>(lerPrefs);
  const [tutorial, setTutorial] = useState(false);
  const [entradas, setEntradas] = useState<Record<string, { ponto: [number, number]; acessivel: boolean }[]>>({});
  useEffect(() => {
    fetch(fonte("entradas.json")).then((r) => r.json()).then(setEntradas).catch(() => undefined);
  }, []);
  const [fotoMapa, setFotoMapa] = useState<{ imagem: string; x: number; y: number } | null>(null);
  const [dadosAbertos, setDadosAbertos] = useState(false);
  const [icones3d, setIcones3d] = useState<Set<Tipo3d>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem("urbo.pontos") ?? '["delegacia","metro"]') as Tipo3d[]);
    } catch {
      return new Set<Tipo3d>(["delegacia", "metro"]);
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("urbo.pontos", JSON.stringify([...icones3d]));
    } catch {
      // navegação privada
    }
  }, [icones3d]);
  const [hospedando, setHospedando] = useState(() => decodificar(location.hash).length > 0);
  const [mapaStay, setMapaStay] = useState<MapaStay | null>(null);
  const [exigindo, setExigindo] = useState(false);
  const [perguntando, setPerguntando] = useState(false);
  const [vista, setVista] = useState<"lista" | "mapa">("lista");
  const [acesso, setAcesso] = useState(lerAcesso);
  useEffect(() => {
    const d = document.documentElement.dataset;
    d.texto = acesso.texto ? "maior" : "";
    d.contraste = acesso.contraste ? "alto" : "";
    d.parado = acesso.parado ? "sim" : "";
    try {
      localStorage.setItem("habitat.acesso", JSON.stringify(acesso));
    } catch {
      // navegação privada: vale só nesta aba
    }
  }, [acesso]);
  const [altura, setAltura] = useState<"meia" | "alta" | "baixa">("meia");
  const [inicio, setInicio] = useState(() => !doLink(location.hash) && !decodificar(location.hash).length);
  const [detalhes, setDetalhes] = useState(false);
  const [salvos, setSalvos] = useState<Salvo[]>(lerSalvos);
  const [poligonos, setPoligonos] = useState<{ delegacias: Feicao[]; distritos: Feicao[] } | null>(null);
  const [mostrarAreas, setMostrarAreas] = useState(false);
  const [destaque, setDestaque] = useState<string | null>(null);
  const [distritos, setDistritos] = useState<Distrito[]>([]);
  const [precos, setPrecos] = useState<{ cidade: Serie; ultimo: string } | null>(null);
  const [anoVenda, setAnoVenda] = useState("2025");
  const [metrica, setMetrica] = useState<Metrica>("m2");
  const [escolhidos, setEscolhidos] = useState<string[]>([]);
  const [animando, setAnimando] = useState(false);
  const [alag, setAlag] = useState<Alagamentos | null>(null);
  const [subs, setSubs] = useState<Subprefeitura[]>([]);
  const [susc, setSusc] = useState<Suscetibilidade | null>(null);
  const [sub, setSub] = useState<string | null>(null);
  const [anoAlag, setAnoAlag] = useState("2025");
  const [camadasRisco, setCamadasRisco] = useState<CamadasRisco>({ inundacao: true, enxurrada: false, corrida: false, setores: true, historico: false });

  useEffect(() => {
    loadData().then(setData).catch((e: Error) => setErro(e.message));
    fetch(fonte("pois.geojson")).then((r) => r.json() as Promise<Pois>).then(setPois)
      .catch(() => setErro("Falta pois.geojson. Rode build_services.py."));
  }, []);
  useEffect(() => {
    const json = <T,>(u: string) => fetch(u).then((r) => r.json() as Promise<T>);
    json<Local[]>(fonte("locais.json")).then(setLocais).catch(() => setErro("Falta locais.json. Rode build_places.py."));
    Promise.all([json<Seguranca>(fonte("seguranca.json")), json<{ features: { properties: Area }[] }>(fonte("delegacias.geojson"))])
      .then(([s, g]) => {
        setSeg(s);
        setPeriodo({ fim: s.meses.length - 1, tamanho: 12 });
        setAreas(new Map(g.features.map((f) => [f.properties.id, f.properties])));
      })
      .catch(() => setErro("Falta seguranca.json. Rode build_safety.py."));
  }, []);
  useEffect(() => {
    const json = <T,>(u: string) => fetch(u).then((r) => r.json() as Promise<T>);
    Promise.all([json<Alagamentos>(fonte("alagamentos.json")), json<{ features: { properties: Subprefeitura }[] }>(fonte("subprefeituras.geojson")), json<Suscetibilidade>(fonte("suscetibilidade.geojson"))])
      .then(([al, g, s]) => {
        setAlag(al);
        setSubs(g.features.map((f) => f.properties));
        setSusc(s);
      })
      .catch(() => setErro("Faltam os dados de alagamento. Rode build_environment.py."));
  }, []);
  useEffect(() => {
    if (data) loadBase(data).then(setBase).catch((e: Error) => setErro(e.message));
  }, [data]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setGaveta(null);
      setSoMapa(false);
      setEscolhendo(false);
    };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, []);

  const chave = (p: Place) => `${p.lng},${p.lat}`;
  // caminhos a pé de cada lugar aberto, calculados uma vez
  useEffect(() => {
    if (!pois) return;
    for (const p of places) {
      if (chave(p) in entornos) continue;
      calcularEntorno(pois, [p.lng, p.lat])
        .catch(() => null)
        .then((e) => setEntornos((old) => ({ ...old, [chave(p)]: e })));
    }
  }, [places, pois]);

  const pick = useCallback((lng: number, lat: number, endereco: Resultado | null = null) => {
    if (!data) return;
    if (escolhendo) {
      const indice = destinos.length + 1;
      setDestinos((d) => [...d, { nome: endereco ? rotulo(endereco) : `Destino ${indice}`, ponto: [lng, lat] }]);
      setEscolhendo(false);
      if (!endereco) {
        void enderecos.reversa(lng, lat).then((r) => {
          if (r) setDestinos((d) => d.map((x) => (x.ponto[0] === lng && x.ponto[1] === lat ? { ...x, nome: rotulo(r) } : x)));
        }).catch(() => undefined);
      }
      return;
    }
    const place: Place = { ...describe(data, lng, lat), endereco: endereco ? rotulo(endereco) : null, confianca: classificar(endereco) };
    if (!endereco) {
      void enderecos.reversa(lng, lat).then((r) => {
        if (r) setPlaces((old) => old.map((p) => (p.lng === lng && p.lat === lat ? { ...p, endereco: `Perto de ${rotulo(r)}` } : p)));
      }).catch(() => undefined);
    }
    setGaveta("lugar");
    setGuia(false);
    setInicio(false);
    setDetalhes(false);
    // na comparação os lugares se acumulam, até quatro
    setPlaces((old) => (comparing && old.length ? [...old.slice(0, 3), place] : [place]));
  }, [data, comparing, escolhendo, destinos.length]);

  const abriuLink = useRef(false);
  useEffect(() => {
    const s = doLink(location.hash);
    if (!s || abriuLink.current || !data) return;
    abriuLink.current = true;
    setPlaces([{ ...describe(data, s.lng, s.lat), endereco: s.nome }]);
    setGaveta("lugar");
    setGuia(false);
  }, [data]);

  const celulasDestino = useMemo(
    () => (base ? destinos.map((d) => celulaDe(base, ...d.ponto)) : []),
    [base, destinos],
  );
  useEffect(() => gravarPrefs(prefs), [prefs]);
  // áreas cujo centro cai em inundação mapeada, calculadas uma vez
  const alagaveis = useMemo(
    () => new Set(base && susc ? base.celulas.filter((c) => riscosNoPonto(susc, c.lng, c.lat).some((x) => x.tipo === "inundacao")).map((c) => c.h3) : []),
    [base, susc],
  );
  const resultados = useMemo(
    () => (base ? descobrir(base, pesos, maximo, celulasDestino).filter((r) => atende(r.lugar, prefs, alagaveis.has(r.h3))) : []),
    [base, pesos, maximo, celulasDestino, prefs, alagaveis],
  );
  // oito áreas bem separadas, para dar escolhas de verdade
  const melhores = useMemo(() => espalhar(sugestoes(resultados, 80), 1800, 8), [resultados]);
  const firme = useMemo(() => firmeza(resultados, melhores, pesos, maximo), [resultados, melhores, pesos, maximo]);
  const vendoLugar = gaveta === "lugar" && places.length > 0;
  // cinco classes de mesmo tamanho: o mapa sempre diferencia, sem fingir notas absolutas
  const notas = useMemo(() => {
    if (modo !== "morar" || !mostrarAreas || vendoLugar || !resultados.length) return null;
    const ordem = resultados.map((r) => r.nota).sort((a, b) => a - b);
    const cortes = [0.2, 0.4, 0.6, 0.8].map((q) => Math.round(ordem[Math.floor(ordem.length * q)]));
    cortes.forEach((c, i) => i && (cortes[i] = Math.max(c, cortes[i - 1] + 1)));
    return { valores: new Map(resultados.map((r) => [r.h3, r.nota])), cortes };
  }, [modo, mostrarAreas, vendoLugar, resultados]);
  const marcadas = useMemo(
    () => (modo === "morar" && !vendoLugar && !familia
      ? melhores.map((m) => ({ h3: m.h3, lng: m.lng, lat: m.lat, nota: m.nota, nome: m.estacao, motivos: motivos(m.lugar, pesos) }))
      : null),
    [modo, vendoLugar, familia, melhores, pesos],
  );

  const mapaSeguranca = useMemo(() => {
    if (modo !== "seguranca" || !seg) return null;
    const valores = new Map<string, number>();
    for (const [id, area] of areas) {
      const t = totalizar(seg, id, categoriasCrime, periodo);
      if (t.fora.length === categoriasCrime.length) continue;
      const v = medida === "total" ? t.atual : medida === "taxa" ? taxa(t.atual, area.moradores) : variacao(t.atual, t.anterior);
      if (v !== null) valores.set(id, v);
    }
    const limites = medida === "variacao" ? [-15, -5, 5, 15] : cortes([...valores.values()]);
    return { valores, cortes: limites, cores: medida === "variacao" ? coresVariacao : coresTotal, selecionadas };
  }, [modo, seg, areas, categoriasCrime, periodo, medida, selecionadas, theme]);

  const abertos = useMemo(() => (vendoLugar ? places : []), [vendoLugar, places]);
  const foco = comparing || !vendoLugar || !detalhes ? null : places[0];
  const entornoFoco = foco ? entornos[chave(foco)] : undefined;
  const maximoRelogio = camada === "pe" ? 15 : 60;
  const [minuto, rever] = useMinuto(foco ? `${chave(foco)}-${camada}-${entornoFoco ? 1 : 0}` : "", maximoRelogio);
  const alcance = useMemo(() => {
    if (!base?.tempos || !foco || camada !== "transporte") return null;
    const origem = celulaDe(base, foco.lng, foco.lat);
    return new Map(base.celulas.flatMap((c) => {
      const m = minutosEntre(base, origem, c.h3);
      return m === null ? [] : [[c.h3, m] as const];
    }));
  }, [base, foco, camada]);
  const pontos = useMemo(() => destinos.map((d) => d.ponto), [destinos]);
  const centro = vendoLugar && !comparing && places[0] ? places[0] : null;
  const noRaio = useMemo(
    () => (centro && raioLigado ? dentroDoRaio(locais, [centro.lng, centro.lat], raioM) : []),
    [locais, centro?.lng, centro?.lat, raioM, raioLigado],
  );
  const raio = useMemo(
    () => (centro && raioLigado && detalhes
      ? { centro: [centro.lng, centro.lat] as [number, number], metros: raioM, locais: noRaio.filter((n) => !ocultos.has(n.local[0])) }
      : null),
    [centro?.lng, centro?.lat, raioLigado, raioM, noRaio, ocultos, detalhes],
  );
  const mapaAmbiente = useMemo(() => {
    if (modo !== "ambiente") return null;
    const valores = subs.map((s) => s.anos[anoAlag] ?? 0);
    return { camadas: camadasRisco, ano: anoAlag, cortes: cortes(valores) };
  }, [modo, camadasRisco, anoAlag, subs]);
  // só baixa os preços quando o modo é aberto
  useEffect(() => {
    if ((modo !== "imoveis" && modo !== "morar" && !places.length && !hospedando) || precos) return;
    const json = <T,>(u: string) => fetch(u).then((r) => r.json() as Promise<T>);
    Promise.all([json<{ cidade: Serie; ultimo: string }>(fonte("imoveis.json")), json<{ features: { properties: Distrito }[] }>(fonte("distritos.geojson"))])
      .then(([p, g]) => {
        setPrecos(p);
        setDistritos(g.features.map((f) => f.properties));
      })
      .catch(() => setErro("Faltam os dados de imóveis. Rode build_realestate.py."));
  }, [modo, precos, places.length]);
  const mapaImoveis = useMemo(() => {
    if (modo !== "imoveis") return null;
    // cortes fixos sobre todos os anos: a animação mostra mudança real, não reclassificação
    const todos = distritos.flatMap((d) => (animando ? Object.keys(d.anos) : [anoVenda]).map((a) => valor(d.anos, a, metrica)))
      .filter((v): v is number => v !== null);
    const valores = distritos.flatMap((d) => {
      const v = valor(d.anos, anoVenda, metrica);
      return v === null ? [] : [{ id: d.id, v, centro: d.centro, rotulo: `${d.nome}|${metrica === "vendas" ? texto(v, metrica) : `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`}` }];
    });
    return { valores, cortes: cortes(todos), selecionados: escolhidos };
  }, [modo, distritos, anoVenda, metrica, escolhidos, animando]);
  // limites para dizer em que área e distrito o endereço está
  useEffect(() => {
    if ((!places.length && modo !== "morar" && !hospedando) || poligonos) return;
    const json = (u: string) => fetch(u).then((r) => r.json() as Promise<{ features: Feicao[] }>);
    Promise.all([json(fonte("delegacias.geojson")), json(fonte("distritos.geojson"))])
      .then(([d, i]) => setPoligonos({ delegacias: d.features, distritos: i.features }))
      .catch(() => setErro("Faltam os limites. Rode build_safety.py e build_realestate.py."));
  }, [places.length, poligonos, modo, hospedando]);
  const trocarModo = (m: Modo) => {
    // temas são da cidade inteira: sai do zoom de rua
    if (m === "imoveis" || m === "seguranca" || m === "ambiente" || m === "mobilidade") setRestaurar((v) => v + 1);
    setModo(m);
    setLocalFoco(null);
    setGaveta(m === "seguranca" ? "seguranca" : m === "ambiente" ? "ambiente" : m === "imoveis" ? "imoveis" : null);
    if (m === "servicos") setVisiveis(new Set(["mercado", "farmacia", "saude", "escola"]));
    if (m === "explorar" || m === "morar" || m === "seguranca" || m === "ambiente" || m === "imoveis") setVisiveis(new Set());
    if (m === "mobilidade") {
      setTrilhos(true);
      setCamada("transporte");
    }
  };

  const lugarSalvo: Salvo | null = places[0] ? { nome: titulo(places[0]), lng: places[0].lng, lat: places[0].lat } : null;
  const estaSalvo = !!lugarSalvo && salvos.some((s) => s.lat === lugarSalvo.lat && s.lng === lugarSalvo.lng);
  const resumirLugar = (aberto: Place): Item[] => {
    if (!base || !seg) return [];
    const ent = entornos[chave(aberto)];
    const minutos = (tipo: string) => (ent === undefined ? undefined : (ent?.proximos.find((x) => x.tipo === tipo)?.minutos ?? null));
    const dp = poligonos && contendo(poligonos.delegacias, aberto.lng, aberto.lat);
    const distrito = poligonos && contendo(poligonos.distritos, aberto.lng, aberto.lat);
    const total = dp ? totalizar(seg, dp.id, ["furto", "roubo"], { fim: seg.meses.length - 1, tamanho: 12 }) : null;
    const venda = distrito?.anos?.["2025"];
    const cidade = precos?.cidade["2025"]?.[1];
    return resumir({
      limite: prefs.minutos,
      semRuas: arquivoUnico(),
      mercado: minutos("mercado"), farmacia: minutos("farmacia"),
      estacao: { nome: aberto.near[0].station.properties.nome, metros: aberto.near[0].metros },
      destinos: destinos.map((d) => ({ nome: d.nome, minutos: minutosEntre(base, celulaDe(base, aberto.lng, aberto.lat), celulaDe(base, ...d.ponto)) })),
      riscos: susc ? riscosNoPonto(susc, aberto.lng, aberto.lat).map((r) => ({ tipo: nomesRisco[r.tipo], classe: r.classe })) : null,
      posicaoIncerta: aberto.confianca?.nivel === "baixa",
      bordaInundacao: !!susc && !!aberto.confianca?.raio && Array.from({ length: 12 }, (_, k) => {
        const ang = (k / 12) * 2 * Math.PI;
        const m = aberto.confianca!.raio!;
        return riscosNoPonto(susc, aberto.lng + (Math.cos(ang) * m) / (111_320 * Math.cos((aberto.lat * Math.PI) / 180)), aberto.lat + (Math.sin(ang) * m) / 111_320)
          .some((x) => x.tipo === "inundacao");
      }).some(Boolean),
      celula: aberto.cell ? { furto: aberto.cell.furto ?? null, roubo: aberto.cell.roubo ?? null } : null,
      seguranca: dp && total ? { area: dp.nome, atual: total.atual, variacao: variacao(total.atual, total.anterior) } : null,
      venda: venda && distrito && cidade ? { distrito: distrito.nome, m2: venda[1], cidade, ano: "2025" } : null,
    });
  };
  const aberto = places[0];
  const itens = aberto ? resumirLugar(aberto) : [];
  const meios = (p: Place): Meio[] => {
    const ent = entornos[chave(p)];
    const [estacao] = p.near;
    // até a entrada mais próxima, quando o OSM tem entradas da estação; senão, até o ponto da parada
    const portas = entradas[estacao.station.properties.nome] ?? [];
    const ate = (pt: [number, number]) => ent?.aPe(pt) ?? null;
    const porta = portas.map((e) => ate(e.ponto)).filter((v): v is number => v !== null).sort((x, y) => x - y)[0];
    const pe = porta ?? ate(estacao.station.geometry.coordinates as [number, number]);
    const ponto = Math.min(...locais.filter((l) => l[0] === "onibus").map((l) => metros([p.lng, p.lat], [l[1], l[2]])));
    return [
      { id: "pe", nome: "A pé até o metrô", valor: pe != null ? `${Math.max(1, Math.round(pe / 72))} min` : "sem dado", nota: pe != null ? (porta !== undefined ? "até a entrada" : "até o ponto da estação") : arquivoUnico() ? "só no site completo" : "sem caminho mapeado" },
      { id: "onibus", nome: "Ponto de ônibus", valor: ponto < 3000 ? `${Math.round(ponto / 10) * 10} m` : "sem dado", nota: "em linha reta" },
      { id: "metro", nome: "Metrô ou trem", valor: `${p.linhas.length} ${p.linhas.length === 1 ? "linha" : "linhas"}`, nota: estacao.station.properties.nome },
      { id: "carro", nome: "De carro", valor: "sem dado", nota: "ainda não calculamos" },
    ];
  };

  if (erro) return <p className="boot" role="alert">{erro}</p>;
  if (!data || !base) return <p className="boot">Desenhando a cidade</p>;

  const wide = innerWidth > 860;
  const padding = wide
    ? { left: gaveta ? 504 : 124, right: 90, top: 90, bottom: 60 }
    : { left: 0, right: 0, top: 150, bottom: gaveta ? Math.round(innerHeight * 0.5) : 140 };
  const alternar = (g: Gaveta) => setGaveta((old) => (old === g ? null : g));
  const quebras = familia ? data.meta.quebras[familia] : [];
  const t = themes[theme];
  const linhasUnicas = [...new Map(
    data.stations.features.flatMap((s) => JSON.parse(s.properties.linhas) as { id: string; cor: string }[])
      .map((l) => [numeroDa(l.id), l]),
  ).values()].sort((a, b) => Number(numeroDa(a.id)) - Number(numeroDa(b.id)));
  const faixasNota = notas
    ? [`as 20% que mais combinam (${notas.cortes[3]}+)`, "acima da média", "na média", "abaixo da média", "as 20% que menos combinam"]
    : [];

  return (
    <main className={soMapa ? "so-mapa" : ""} data-vista={modo === "morar" && !vendoLugar ? vista : undefined} data-tema={theme} data-tematico={modo === "seguranca" || modo === "ambiente" || modo === "imoveis" || undefined}>
      <MapView
        data={data} theme={theme} familia={modo === "seguranca" ? null : familia} trilhos={trilhos} pois={pois} visiveis={visiveis}
        places={abertos} destinos={pontos} notas={notas} alcance={alcance}
        entorno={foco && camada === "pe" ? (entornoFoco ?? null) : null}
        seguranca={mapaSeguranca} raio={raio} foco={localFoco} aPe={entornoFoco?.aPe ?? null} opacidade={opacidade} restaurar={restaurar}
        imoveis={mapaImoveis} tematico={modo === "seguranca" || modo === "ambiente" || modo === "imoveis" || modo === "morar"}
        fluxo={false}
        onDistrito={(id) => { setEscolhidos((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old.slice(-2), id])); setGaveta("imoveis"); }}
        pontos={icones3d} stay={mapaStay} sugestoes={mapaStay ? null : marcadas} destaque={destaque} onDestaque={setDestaque}
        onMover={(tipo, i, lng, lat) => {
          if (tipo === "destino") {
            setDestinos((old) => old.map((d, k) => (k === i ? { nome: `Destino ${i + 1}`, ponto: [lng, lat] } : d)));
          } else if (data) {
            setPlaces((old) => old.map((p, k) => (k === i ? { ...describe(data, lng, lat), endereco: null, confianca: classificar(null) } : p)));
          }
          void enderecos.reversa(lng, lat).then((r) => {
            if (!r) return;
            if (tipo === "destino") setDestinos((old) => old.map((d) => (d.ponto[0] === lng && d.ponto[1] === lat ? { ...d, nome: rotulo(r) } : d)));
            else setPlaces((old) => old.map((p) => (p.lng === lng && p.lat === lat ? { ...p, endereco: `Perto de ${rotulo(r)}` } : p)));
          }).catch(() => undefined);
        }}
        ambiente={mapaAmbiente} onSubprefeitura={(id) => { setSub((old) => (old === id ? null : id)); setGaveta("ambiente"); }}
        onArea={(id) => {
          setSelecionadas((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old.slice(-2), id]));
          setGaveta("seguranca");
        }}
        minuto={minuto} padding={padding} onPick={pick}
      />

      <header className="topo">
        <h1 className="logo"><button type="button" onClick={() => { setInicio(true); setGaveta(null); }}><span aria-hidden />urbóptica</button></h1>
        <Busca data={data} onEscolher={pick} />
      <nav className="modos" aria-label="O que fazer">
        <button type="button" aria-pressed={hospedando} aria-haspopup="dialog" onClick={() => { setInicio(false); setDadosAbertos(false); trocarModo("explorar"); setHospedando(true); }}><span aria-hidden>{icones.cama}</span>Hospedar</button>
        <button type="button" aria-pressed={modo === "morar" && gaveta !== "lugar"} onClick={() => { setInicio(false); setHospedando(false); trocarModo("morar"); }}><span aria-hidden>{icones.casa}</span>Onde morar</button>
        <button type="button" aria-pressed={gaveta === "lugar"} onClick={() => {
          setInicio(false);
          if (places.length) setGaveta("lugar");
          else document.getElementById("busca")?.focus();
        }}><span aria-hidden>{icones.alfinete}</span>Endereço</button>
        <button type="button" aria-pressed={modo !== "morar" && gaveta !== "lugar" && !inicio && !hospedando} onClick={() => { setInicio(false); setHospedando(false); trocarModo("explorar"); }}><span aria-hidden>{icones.mapa}</span>Explorar</button>
        <button type="button" aria-pressed={dadosAbertos} aria-haspopup="dialog" onClick={() => setDadosAbertos(true)}><span aria-hidden>{icones.grafico}</span>Dados</button>
      </nav>
        <nav aria-label="Páginas">
          <button type="button" className="ajuda" aria-haspopup="dialog" onClick={() => setTutorial(true)}>Como funciona</button>
          <button type="button" aria-expanded={gaveta === "estilo"} onClick={() => alternar("estilo")}><Icon name="sliders" /><span>Aparência</span></button>
          <button type="button" aria-expanded={gaveta === "fontes"} onClick={() => alternar("fontes")}><Icon name="info" /><span>Fontes</span></button>
          <button type="button" aria-haspopup="dialog" onClick={() => setProjeto(true)}><Icon name="shield" /><span>Projeto</span></button>
          <button type="button" onClick={() => setSoMapa((v) => !v)}><Icon name={soMapa ? "eye" : "eyeOff"} /><span>{soMapa ? "Mostrar" : "Só mapa"}</span></button>
        </nav>
      </header>

      {modo !== "morar" && gaveta !== "lugar" && !inicio && !hospedando && (
        <nav className="temas" aria-label="Assunto no mapa">
          {modos.filter(([id]) => id !== "morar").map(([id, nome, dica]) => (
            <button key={id} type="button" aria-pressed={modo === id} title={dica} onClick={() => trocarModo(id)}>{id === "mobilidade" && <span aria-hidden>{desenhos.metro}</span>}{id === "explorar" ? "Mapa" : nome}</button>
          ))}
          <button type="button" aria-expanded={gaveta === "camadas"} onClick={() => alternar("camadas")}>Camadas</button>
        </nav>
      )}


      {modo === "morar" && gaveta !== "lugar" && (
      <section className="frase" aria-label="O que você procura">
        <p>
          Quero morar a até{" "}
          <select aria-label="Tempo máximo" value={maximo} disabled={!destinos.length} onChange={(e) => setMaximo(Number(e.target.value))}>
            {[15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
          </select>{" "}
          de
        </p>
        <div className="palavras">
          {destinos.map((d, i) => (
            <button key={i} type="button" className="palavra" aria-pressed="true" aria-label={`Remover ${d.nome}`}
              onClick={() => setDestinos((old) => old.filter((_, j) => j !== i))}>
              {i + 1}. {d.nome} ✕
            </button>
          ))}
          {destinos.length < 3 && (
            <button type="button" className="palavra" aria-pressed={escolhendo} disabled={!base.tempos} onClick={() => setEscolhendo((v) => !v)}>
              {escolhendo ? "clique no mapa ou busque" : destinos.length ? "+ outro destino" : "marcar meu destino"}
            </button>
          )}
          <span>perto de</span>
          {frase.map(([k, texto]) => (
            <button key={k} type="button" className="palavra" aria-pressed={pesos[k] > 0}
              onClick={() => setPesos({ ...pesos, [k]: pesos[k] ? 0 : 2 })}>{texto}</button>
          ))}
          <button type="button" className="ajustar" aria-expanded={gaveta === "pesos"} onClick={() => alternar("pesos")}>Ajustar pesos e aluguel</button>
        </div>
        <button type="button" className="mais" aria-expanded={exigindo} onClick={() => setExigindo((v) => !v)}>
          Não pode faltar{prefs.precisa.length + Number(prefs.foraDeInundacao) > 0 && <b>{prefs.precisa.length + Number(prefs.foraDeInundacao)}</b>}
        </button>
        {exigindo && (
        <div className="palavras obrigatorio">
          <span>Elimine o que não tiver, a até</span>
          <select aria-label="Caminhada máxima" value={prefs.minutos} onChange={(e) => setPrefs({ ...prefs, minutos: Number(e.target.value) })}>
            {[5, 10, 15, 20].map((m) => <option key={m} value={m}>{m} min a pé</option>)}
          </select>
          {(Object.keys(exigencias) as Exigencia[]).map((x) => (
            <button key={x} type="button" className="palavra" aria-pressed={prefs.precisa.includes(x)}
              onClick={() => setPrefs({ ...prefs, precisa: prefs.precisa.includes(x) ? prefs.precisa.filter((y) => y !== x) : [...prefs.precisa, x] })}>{exigencias[x]}</button>
          ))}
          <button type="button" className="palavra" aria-pressed={prefs.foraDeInundacao}
            onClick={() => setPrefs({ ...prefs, foraDeInundacao: !prefs.foraDeInundacao })}>fora de inundação mapeada</button>
          <button type="button" className="palavra" aria-pressed={pesos.registros > 0}
            onClick={() => setPesos({ ...pesos, registros: pesos.registros ? 0 : 2 })}>preferir menos ocorrências</button>
        </div>
        )}
      </section>
      )}

      {inicio && (
        <Inicio salvos={salvos}
          onHospedar={() => { setInicio(false); trocarModo("explorar"); setHospedando(true); }}
          onMorar={() => { setInicio(false); trocarModo("morar"); setPerguntando(true); }}
          onEndereco={() => { setInicio(false); document.getElementById("busca")?.focus(); }}
          onTutorial={() => setTutorial(true)}
          onExplorar={() => { setInicio(false); trocarModo("explorar"); }}
          onAbrir={(sv) => pick(sv.lng, sv.lat, { rua: sv.nome, bairro: "", cep: "", numero: null, lng: sv.lng, lat: sv.lat, precisao: "exato" })} />
      )}

      {gaveta && (
        <aside className="gaveta" key={gaveta} data-altura={altura} data-larga={gaveta === "lugar" && comparing} aria-label="Detalhes">
          <button type="button" className="alca" aria-label="Mudar a altura do painel"
            onClick={() => setAltura((h) => (h === "meia" ? "alta" : h === "alta" ? "baixa" : "meia"))} />
          <button type="button" className="fechar" aria-label="Fechar" onClick={() => setGaveta(null)}><Icon name="x" /></button>
          {gaveta === "pesos" && (
            <Descobrir base={base} pesos={pesos} temDestino={destinos.length > 0} sugeridas={melhores} firmeza={firme}
              onPesos={setPesos} onAbrir={(d) => pick(d.lng, d.lat)} />
          )}
          {gaveta === "lugar" && places.length > 0 && (
            <>
              <div className="acoes">
                <button type="button" aria-pressed={comparing} onClick={() => {
                  if (comparing) setPlaces((p) => p.slice(0, 1));
                  setComparing(!comparing);
                }}>{comparing ? "Sair da comparação" : "Comparar com outros lugares"}</button>
              </div>
              {comparing && places.length < 4 && (
                <p className="aviso">Clique no mapa ou busque outro endereço. {places.length} de 4 lugares.</p>
              )}
              {!comparing && !detalhes && lugarSalvo && (
                <Resumo lugar={lugarSalvo} confianca={places[0]?.confianca} onPdf={() => {
                  const tela = document.querySelector<HTMLCanvasElement>(".map canvas");
                  try {
                    // posição do marcador do endereço sobre a imagem, em fração da tela do mapa
                    const q = tela?.getBoundingClientRect();
                    const m = document.querySelector(".alvo")?.getBoundingClientRect();
                    setFotoMapa(tela && q ? {
                      imagem: tela.toDataURL("image/jpeg", 0.85),
                      x: m ? (m.left + m.width / 2 - q.left) / q.width : 0.5,
                      y: m ? (m.top + m.height / 2 - q.top) / q.height : 0.5,
                    } : null);
                  } catch {
                    setFotoMapa(null);
                  }
                  // espera o relatório desenhar com a imagem antes de abrir a impressão
                  setTimeout(() => window.print(), 300);
                }} onTrabalho={() => setPerguntando(true)} meios={meios(places[0])} itens={itens} salvo={estaSalvo} onDetalhes={() => setDetalhes(true)}
                  onSalvar={() => {
                    const lista = estaSalvo ? salvos.filter((s) => !(s.lat === lugarSalvo.lat && s.lng === lugarSalvo.lng)) : [lugarSalvo, ...salvos];
                    setSalvos(lista);
                    gravarSalvos(lista);
                  }} />
              )}
              {!comparing && detalhes && <button type="button" className="voltar" onClick={() => setDetalhes(false)}>← Voltar ao resumo</button>}
              {!comparing && detalhes && susc && places[0] && (
                <p className="leitura">
                  {(() => {
                    const r = riscosNoPonto(susc, places[0].lng, places[0].lat);
                    return r.length
                      ? `Atenção: este ponto está em área com suscetibilidade a ${r.map((x) => `${nomesRisco[x.tipo]} (${x.classe.toLowerCase()}, SGB ${x.ano})`).join(" e ")}.`
                      : "Este ponto está fora das áreas de suscetibilidade mapeadas pelo SGB. Isso não garante que não alague.";
                  })()}
                </p>
              )}
              {!comparing && detalhes && raioLigado && (
                <PainelRaio raio={raioM} dentro={noRaio} ocultos={ocultos} onRaio={setRaioM} onOcultos={setOcultos} onAbrir={setLocalFoco} />
              )}
              {comparing ? (
                <Comparar nomes={places.map(titulo)} itens={places.map(resumirLugar)}
                  onRemover={(k) => setPlaces((old) => old.filter((_, x) => x !== k))} />
              ) : detalhes && (
                <Dossie place={places[0]} meta={data.meta} base={base} familia={familia} entorno={entornos[chave(places[0])]}
                  destinos={destinos} camada={camada} minuto={minuto} onCamada={setCamada} onRever={rever} />
              )}
            </>
          )}
          {gaveta === "seguranca" && seg && (
            <PainelSeguranca dados={seg} areas={areas} categorias={categoriasCrime} periodo={periodo} medida={medida}
              selecionadas={selecionadas} onCategorias={setCategoriasCrime} onPeriodo={setPeriodo} onMedida={setMedida}
              onLimpar={() => setSelecionadas([])} />
          )}
          {gaveta === "imoveis" && precos && (
            <PainelImoveis cidade={precos.cidade} ultimo={precos.ultimo} distritos={distritos} ano={anoVenda} metrica={metrica}
              selecionados={escolhidos} onAno={setAnoVenda} tocando={animando} onTocando={setAnimando} onMetrica={setMetrica} onLimpar={() => setEscolhidos([])} />
          )}
          {gaveta === "ambiente" && alag && (
            <PainelAmbiente dados={alag} ano={anoAlag} camadas={camadasRisco} area={subs.find((s) => s.id === sub) ?? null}
              onAno={setAnoAlag} onCamadas={setCamadasRisco} />
          )}
          {gaveta === "camadas" && (
            <article>
              <h2>Camadas</h2>
              <p className="sub">Ligue só o que quiser ver.</p>
              <h3>Lugares no mapa</h3>
              <div className="palavras">
                {listaCategorias.map((tipo) => (
                  <button key={tipo} type="button" className="palavra" aria-pressed={visiveis.has(tipo)} onClick={() => setVisiveis((old) => {
                    const next = new Set(old);
                    if (!next.delete(tipo)) next.add(tipo);
                    return next;
                  })}>{categorias[tipo].nome}</button>
                ))}
              </div>
              <label className="faixa"><span>Ocorrências em hexágonos (4 tipos)</span>
                <select value={familia ?? ""} onChange={(e) => setFamilia((e.target.value || null) as Familia | null)}>
                  <option value="">Não mostrar</option>
                  {listaFamilias.map((f) => <option key={f} value={f}>{familias[f]}</option>)}
                </select>
              </label>
              <label className="chave"><input type="checkbox" checked={trilhos} onChange={(e) => setTrilhos(e.target.checked)} /> Metrô e trem</label>
              <label className="chave"><input type="checkbox" checked={raioLigado} onChange={(e) => setRaioLigado(e.target.checked)} /> Raio de proximidade no lugar aberto</label>
              <label className="faixa"><span>Opacidade das áreas coloridas <b>{Math.round(opacidade * 100)}%</b></span>
                <input type="range" min={0.2} max={1} step={0.1} value={opacidade} onChange={(e) => setOpacidade(Number(e.target.value))} />
              </label>
              <button type="button" className="acao" onClick={() => {
                trocarModo("explorar"); setTrilhos(true); setFamilia(null); setPlaces([]); setComparing(false); setSelecionadas([]);
                setOpacidade(1); setRaioM(500); setRaioLigado(true); setOcultos(new Set(["onibus"])); setRestaurar((v) => v + 1);
              }}>Restaurar a visão inicial</button>
              <h3>Palavras usadas aqui</h3>
              <dl className="glossario">
                <dt>Hexágonos</dt><dd>A cidade dividida em pequenas áreas iguais de cerca de 0,7 km², para comparar.</dd>
                <dt>Até onde se chega</dt><dd>Os lugares alcançáveis em um tempo, seguindo ruas ou o transporte público (em mapas, "isócrona").</dd>
                <dt>Linha reta</dt><dd>Distância direta, como no raio. A pé o caminho costuma ser maior.</dd>
                <dt>Área de delegacia</dt><dd>Território atendido por um distrito policial (circunscrição).</dd>
                <dt>Números no mapa</dt><dd>No modo Onde morar: a ordem das áreas que mais combinam com o que você pediu. Não indica segurança.</dd>
              </dl>
            </article>
          )}
          {gaveta === "estilo" && (
            <article>
              <h2>Aparência e acessibilidade</h2>
              {([["texto", "Texto maior"], ["contraste", "Alto contraste"], ["parado", "Parar animações"]] as const).map(([k, nome]) => (
                <label key={k} className="chave"><input type="checkbox" checked={acesso[k]} onChange={(e) => setAcesso({ ...acesso, [k]: e.target.checked })} /> {nome}</label>
              ))}
              <p className="sub">Os marcadores de lugar podem ser arrastados, ou movidos com as setas do teclado.</p>
              <h3>Mapa</h3>
              <div className="estilos">
                {(Object.keys(themes) as ThemeId[]).map((id) => (
                  <button key={id} type="button" aria-pressed={theme === id} onClick={() => setTheme(id)}>
                    <i style={{ background: `linear-gradient(135deg, ${themes[id].land} 55%, ${themes[id].nota[4]} 55%)` }} />{themes[id].nome}
                  </button>
                ))}
              </div>
            </article>
          )}
          {gaveta === "fontes" && (
            <article>
              <h2>Fontes e limites</h2>
              {camadas.map((c) => (
                <details key={c.nome} className="camada">
                  <summary>{c.nome} <small>licença {c.licenca}</small></summary>
                  <dl>
                    <dt>Origem</dt><dd>{c.origem}</dd>
                    <dt>Atualização</dt><dd>{c.atualizacao}</dd>
                    <dt>Cobertura</dt><dd>{c.cobertura}</dd>
                    <dt>Qualidade</dt><dd>{c.qualidade}</dd>
                    <dt>Limitações</dt><dd>{c.limites}</dd>
                  </dl>
                </details>
              ))}
              <p className="aviso">Estudo interno. Não publicar: várias fontes sem licença confirmada.</p>
            </article>
          )}
        </aside>
      )}

      {modo === "imoveis" && mapaImoveis && (
        <Legenda titulo={`${metricas[metrica].nome}, ${anoVenda}`} cores={coresTotal}
          limites={mapaImoveis.cortes.map((v) => (metrica === "vendas" ? v.toLocaleString("pt-BR") : `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`))}
          semDado="menos de 10 vendas"
          nota={animando ? "Durante a animação a escala é a mesma em todos os anos." : "Cinco grupos de distritos no ano escolhido."} />
      )}
      {modo === "ambiente" && mapaAmbiente && camadasRisco.historico && (
        <Legenda titulo={`Alagamentos registrados em ${anoAlag}`} cores={coresTotal} limites={mapaAmbiente.cortes.map(String)}
          nota="Pontos anotados pelo CGE em cada subprefeitura. Depende de quanto choveu e de onde se observa." />
      )}
      {modo === "ambiente" && mapaAmbiente && !camadasRisco.historico && (
        <section className="legenda" aria-label="Como ler o mapa">
          <b>Risco de água e solo</b>
          <ul>
            {camadasRisco.inundacao && (["Alta", "Média", "Baixa"] as const).map((c, i) => (
              <li key={c}><i style={{ background: inundacao(theme)[c] }} />inundação: tendência {c.toLowerCase()}</li>
            ))}
            {camadasRisco.enxurrada && <li><i style={{ background: "#00a38f" }} />suscetível a enxurrada</li>}
            {camadasRisco.corrida && <li><i style={{ background: "#c2620e" }} />suscetível a corrida de massa</li>}
            {camadasRisco.setores && <li><i className="hachurado alerta" />setor de risco mapeado</li>}
          </ul>
          <p className="sub">Sem cor não quer dizer sem risco. SGB e CGE.</p>
        </section>
      )}

      {modo === "seguranca" && mapaSeguranca && (
        <Legenda titulo={medida === "total" ? "Registros no período" : medida === "taxa" ? "Registros por 100 mil moradores" : "Mudança sobre o ano anterior"}
          cores={mapaSeguranca.cores}
          limites={mapaSeguranca.cortes.map((v) => (medida === "variacao" ? `${v > 0 ? "+" : ""}${v}%` : v >= 1000 ? `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : v.toLocaleString("pt-BR")))}
          extremos={medida === "variacao" ? ["caiu", "subiu"] : undefined}
          semDado="sem dado ou sem área"
          nota={`Mais registros não significa, sozinho, mais risco. SSP-SP${seg ? `, até ${String(seg.meses.at(-1)![1]).padStart(2, "0")}/${seg.meses.at(-1)![0]}` : ""}.`} />
      )}

      {(notas || familia) && modo !== "seguranca" && !vendoLugar && (
        <section className="legenda" aria-label="Como ler o mapa">
          {familia ? (
            <>
              <b>{familias[familia]}: registros em 12 meses</b>
              <ul>
                {t.ramp.slice(0, quebras.length + 1).map((cor, i) => (
                  <li key={cor}><i style={{ background: cor }} />{i === 0 ? `5 a ${quebras[0] - 1}` : i === quebras.length ? `${quebras[i - 1]} ou mais` : `${quebras[i - 1]} a ${quebras[i] - 1}`}</li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <b>Quanto mais alto e claro, mais combina com você</b>
              <ul>{faixasNota.map((texto, i) => <li key={texto}><i style={{ background: t.nota[4 - i] }} />{texto}</li>)}</ul>
            </>
          )}
          {trilhos && (
            <ul className="chaves" aria-label="Linhas">
              {linhasUnicas.map((l) => (
                <li key={l.id} title={nomeDa(l.id)} aria-label={nomeDa(l.id)} style={{ background: l.cor, color: tintaSobre(l.cor) }}>{numeroDa(l.id)}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {modo === "morar" && !vendoLugar && !familia && (
        <section className="trajeto" aria-label="Áreas que mais combinam">
          <h2>
            {melhores.length ? `${melhores.length} áreas que combinam, da primeira à última` : "Nenhuma área cumpre tudo"}
            <label><input type="checkbox" checked={mostrarAreas} onChange={(e) => setMostrarAreas(e.target.checked)} /> pintar a cidade inteira</label>
          </h2>
          {melhores.length ? (
            <ol key={melhores.map((m) => m.h3).join()}>
              {melhores.map((m, i) => {
                const distrito = poligonos && contendo(poligonos.distritos, m.lng, m.lat);
                const m2 = distrito?.anos?.["2025"]?.[1];
                return (
                  <li key={m.h3} data-ativo={destaque === m.h3} style={{ animationDelay: `${i * 70}ms` }}>
                    <button type="button" onMouseEnter={() => setDestaque(m.h3)} onMouseLeave={() => setDestaque(null)} onClick={() => pick(m.lng, m.lat)}>
                      <b>{i + 1}</b>
                      <span>{distrito?.nome ?? m.estacao}<small>perto de {m.estacao}</small></span>
                      <ul>{motivos(m.lugar, pesos, 3).map((x) => <li key={x}>{x}</li>)}</ul>
                      <small>{m2 ? `vendas: R$ ${m2.toLocaleString("pt-BR")} por m²` : "sem preço de venda"}</small>
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : <p className="sub">Tire uma exigência, aumente a caminhada ou o tempo até o destino.</p>}
        </section>
      )}

      {guia && !inicio && !gaveta && !hospedando && modo === "explorar" && (
        <section className="guia" role="note">
          <h2>Como usar</h2>
          <ol>
            <li>Escolha lá em cima o que quer explorar.</li>
            <li>Clique no mapa ou busque um endereço para ver o que há em volta.</li>
            <li>Em Onde morar, diga o que importa e veja as áreas que combinam.</li>
          </ol>
          <button type="button" onClick={() => setGuia(false)}>Entendi</button>
        </section>
      )}

      {familia && modo !== "seguranca" && !vendoLugar && <Dock meta={data.meta} familia={familia} />}
      {perguntando && data && (
        <Perguntas data={data} prefs={prefs} onPrefs={setPrefs} maximo={maximo} onMaximo={setMaximo}
          destino={destinos[0]?.nome ?? null}
          onDestino={(lng, lat, nome) => setDestinos((old) => [{ nome, ponto: [lng, lat] }, ...old.slice(1)])}
          onSemDestino={() => setDestinos((old) => old.slice(1))}
          menosOcorrencias={pesos.registros > 0} onMenosOcorrencias={(v) => setPesos({ ...pesos, registros: v ? 2 : 0 })}
          onClose={() => setPerguntando(false)} />
      )}
      {modo === "morar" && !vendoLugar && (
        <button type="button" className="vista" onClick={() => setVista((v) => (v === "lista" ? "mapa" : "lista"))}>
          {vista === "lista" ? "Ver o mapa" : "Ver a lista"}
        </button>
      )}
      {dadosAbertos && seg && data && base && <PainelDados data={data} base={base} onEstacao={(lng, lat, nome) => { setDadosAbertos(false); trocarModo("explorar"); pick(lng, lat, { rua: nome, bairro: "", cep: "", numero: null, lng, lat, precisao: "exato" }); }} onMes={(i) => {
        setDadosAbertos(false);
        trocarModo("seguranca");
        setPeriodo({ fim: i, tamanho: 1 });
      }} seg={seg} areas={areas} alag={alag} onClose={() => setDadosAbertos(false)} />}
      {hospedando && data && base && (
        <Hospedar onMapa={setMapaStay} data={data} base={base} alagaveis={alagaveis} onClose={() => setHospedando(false)}
          bairro={(lng, lat) => (poligonos ? contendo(poligonos.distritos, lng, lat)?.nome : undefined)}
          onVerNoMapa={(lng, lat, nome) => {
            setHospedando(false);
            setModo("explorar");
            pick(lng, lat, { rua: nome, bairro: "", cep: "", numero: null, lng, lat, precisao: "exato" });
          }} />
      )}
      {mapaStay && (
        <ul className="legenda-stay" aria-label="Legenda do mapa">
          <li><span className="m-regiao">1</span> região recomendada e tempo médio</li>
          <li><span className="m-parada">lugar</span> o que você quer visitar</li>
          <li><i className="m-hotel" /> hospedagem da região escolhida</li>
        </ul>
      )}
      {!inicio && !soMapa && !hospedando && !dadosAbertos && <NoMapa ligadas={icones3d} onMudar={setIcones3d} />}
      {aberto && seg && (
        <Relatorio nome={titulo(aberto)} place={aberto} itens={itens} entorno={entornos[chave(aberto)]} mapa={fotoMapa}
          distrito={(() => { const d = poligonos && contendo(poligonos.distritos, aberto.lng, aberto.lat); return d?.anos ? { nome: d.nome, anos: d.anos } : null; })()}
          cidade={precos?.cidade ?? null}
          periodo={`${String(seg.meses.at(-12)![1]).padStart(2, "0")}/${seg.meses.at(-12)![0]} a ${String(seg.meses.at(-1)![1]).padStart(2, "0")}/${seg.meses.at(-1)![0]}`} />
      )}
      {tutorial && (
        <Tutorial onClose={() => setTutorial(false)} onCena={(cena) => {
          setSoMapa(false);
          setComparing(false);
          setGuia(false);
          setInicio(false);
          if (cena === "inicio") { setInicio(true); setGaveta(null); }
          if (cena === "morar") { trocarModo("morar"); setExigindo(true); setVista("lista"); }
          if (cena === "explorar") trocarModo("explorar");
          if (cena === "endereco") {
            // exemplo fixo, junto à estação Ana Rosa, se nada estiver aberto
            if (places.length) { setGaveta("lugar"); setDetalhes(false); }
            else pick(-46.6383, -23.5815);
            setAltura("alta");
          }
        }} />
      )}
      {projeto && <Projeto onClose={() => setProjeto(false)} />}
    </main>
  );
}
