import { useCallback, useEffect, useMemo, useState } from "react";
import { camadas } from "./camadas";
import { describe, familias, loadData, mes, type Dados, type Familia, type Place } from "./data";
import { celulaDe, descobrir, loadBase, type Base } from "./recomendar";
import { Descobrir } from "./Descobrir";
import { Dock } from "./Dock";
import { Comparacao, Dossie, titulo } from "./Dossie";
import { MapView } from "./MapView";
import { Projeto } from "./Projeto";
import { pesosIniciais, type Pesos } from "./score";
import { themes, type ThemeId } from "./themes";
import { Icon, Marca, Spark } from "./ui";

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const lista = Object.keys(familias) as Familia[];
const curto: Record<Familia, string> = { furto: "Furto", roubo: "Roubo", furto_veiculo: "Veículo", lesao: "Lesão" };
type Folha = "camadas" | "estilo" | "fontes" | null;

export function App() {
  const [data, setData] = useState<Dados | null>(null);
  const [erro, setErro] = useState("");
  const [theme, setTheme] = useState<ThemeId>("noite");
  const [familia, setFamilia] = useState<Familia | null>("roubo");
  const [trilhos, setTrilhos] = useState(true);
  const [numeros, setNumeros] = useState(true);
  const [places, setPlaces] = useState<Place[]>([]);
  const [comparing, setComparing] = useState(false);
  const [query, setQuery] = useState("");
  const [folha, setFolha] = useState<Folha>(null);
  const [painel, setPainel] = useState(true);
  const [serie, setSerie] = useState(true);
  const [soMapa, setSoMapa] = useState(false);
  const [projeto, setProjeto] = useState(false);
  const [modo, setModo] = useState<"entender" | "descobrir">("descobrir");
  const [base, setBase] = useState<Base | null>(null);
  const [pesos, setPesos] = useState<Pesos>(pesosIniciais);
  const [maximo, setMaximo] = useState(45);
  const [trabalho, setTrabalho] = useState<[number, number] | null>(null);
  const [escolhendo, setEscolhendo] = useState(false);

  useEffect(() => {
    if (data) loadBase(data).then(setBase).catch((e: Error) => setErro(e.message));
  }, [data]);
  const destino = base && trabalho ? celulaDe(base, trabalho[0], trabalho[1]) : null;
  const resultados = useMemo(
    () => (base ? descobrir(base, pesos, maximo, destino) : []),
    [base, pesos, maximo, destino],
  );
  const notas = useMemo(
    () => (modo === "descobrir" ? new Map(resultados.map((r) => [r.h3, r.nota])) : null),
    [modo, resultados],
  );

  useEffect(() => {
    loadData().then(setData).catch((e: Error) => setErro(e.message));
  }, []);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setFolha(null);
      setSoMapa(false);
    };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, []);

  const pick = useCallback((lng: number, lat: number) => {
    if (!data) return;
    if (escolhendo) {
      setTrabalho([lng, lat]);
      setEscolhendo(false);
      return;
    }
    setModo("entender");
    const place = describe(data, lng, lat);
    setPainel(true);
    setFolha(null);
    // em comparação, o primeiro lugar fica e o segundo é trocado
    setPlaces((old) => (comparing && old.length ? [old[0], place] : [place]));
  }, [data, comparing, escolhendo]);

  if (erro) return <p className="boot" role="alert">{erro}</p>;
  if (!data) return <p className="boot">Carregando dados</p>;

  const found = query.length > 1
    ? data.stations.features.filter((s) => plain(s.properties.nome).includes(plain(query))).slice(0, 6)
    : [];
  const choose = (index: number) => {
    const [lng, lat] = found[index].geometry.coordinates;
    pick(lng, lat);
    setQuery("");
  };
  const destaque = familia ?? "roubo";
  const doze = data.meta.serie[destaque].slice(-12).map((s) => s[2]);
  const total = doze.reduce((a, b) => a + b, 0);
  const t = themes[theme];
  const quebras = familia ? data.meta.quebras[familia] : [];
  const faixa = (i: number) =>
    i === 0 ? `5 a ${quebras[0] - 1}` : i === quebras.length ? `${quebras[i - 1]} ou mais` : `${quebras[i - 1]} a ${quebras[i] - 1}`;
  const descobrindo = modo === "descobrir" && base !== null;
  const aberto = painel && (descobrindo || places.length > 0);
  const wide = innerWidth > 860;
  const padding = wide
    ? { left: 110, right: aberto ? 410 : 60, top: 140, bottom: serie ? 170 : 60 }
    : { left: 0, right: 0, top: 120, bottom: aberto ? Math.round(innerHeight * 0.45) : 80 };
  const toggleFolha = (f: Folha) => setFolha((old) => (old === f ? null : f));

  return (
    <main className={`${soMapa ? "so-mapa" : ""} ${aberto ? "com-painel" : ""}`}>
      <MapView data={data} theme={theme} familia={modo === "descobrir" ? null : familia} trilhos={trilhos} numeros={numeros} places={places} notas={notas} trabalho={trabalho} padding={padding} onPick={pick} />

      <header className="topo vidro">
        <div className="marca">
          <Marca />
          <span>
            <h1>Habitat</h1>
            <small>Inteligência territorial de São Paulo</small>
          </span>
        </div>
        <div className="kpi">
          <span>
            <strong>{total.toLocaleString("pt-BR")}</strong>
            <small>{familias[destaque].toLowerCase()} em 12 meses</small>
          </span>
          <Spark values={doze} />
        </div>
        <form className="busca" role="search" onSubmit={(e) => { e.preventDefault(); if (found.length) choose(0); }}>
          <label className="sr" htmlFor="busca">Buscar estação</label>
          <input id="busca" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar estação, ex.: República" autoComplete="off" />
          {query.length > 1 && (
            <ul className="achados vidro">
              {found.map((s, i) => (
                <li key={i}><button type="button" onClick={() => choose(i)}>{s.properties.nome}</button></li>
              ))}
              {!found.length && <li className="sub">Nenhuma estação com esse nome.</li>}
            </ul>
          )}
        </form>
        <div className="meta">
          <span><strong>{mes(data.meta.inicio)} a {mes(data.meta.fim)}</strong><small>período</small></span>
          <span><strong>{data.stations.features.length}</strong><small>paradas de trilho</small></span>
        </div>
      </header>

      <nav className="trilho vidro" aria-label="Ferramentas">
        <button type="button" aria-pressed={descobrindo && painel} onClick={() => { setModo("descobrir"); setPainel(true); setComparing(false); }}>
          <Icon name="scan" />Descobrir
        </button>
        <button type="button" aria-pressed={modo === "entender" && aberto} disabled={!places.length} onClick={() => { setModo("entender"); setPainel(true); }}>
          <Icon name="map" />Dossiê
        </button>
        <button type="button" aria-pressed={comparing} disabled={!places.length} onClick={() => {
          if (comparing) setPlaces((p) => p.slice(0, 1));
          setComparing(!comparing);
          setModo("entender");
          setPainel(true);
        }}>
          <Icon name="eye" />Comparar
        </button>
        <button type="button" aria-expanded={folha === "camadas"} onClick={() => toggleFolha("camadas")}><Icon name="layers" />Camadas</button>
        <button type="button" aria-expanded={folha === "estilo"} onClick={() => toggleFolha("estilo")}><Icon name="sliders" />Estilo</button>
        <button type="button" aria-pressed={serie} onClick={() => setSerie((v) => !v)}><Icon name="chart" />Série</button>
        <button type="button" aria-expanded={folha === "fontes"} onClick={() => toggleFolha("fontes")}><Icon name="info" />Fontes</button>
        <button type="button" aria-haspopup="dialog" onClick={() => setProjeto(true)}><Icon name="shield" />Projeto</button>
        <button type="button" onClick={() => setSoMapa((v) => !v)}><Icon name={soMapa ? "eye" : "eyeOff"} />{soMapa ? "Mostrar" : "Só mapa"}</button>
      </nav>

      <div className="temas vidro" role="group" aria-label="Indicador no mapa" hidden={descobrindo}>
        {lista.map((f) => (
          <button key={f} type="button" aria-pressed={familia === f} onClick={() => setFamilia(f)}>{curto[f]}</button>
        ))}
        <button type="button" aria-pressed={familia === null} onClick={() => setFamilia(null)}>Nenhum</button>
      </div>

      {folha && (
        <section className="folha vidro" aria-label={folha}>
          <button type="button" className="fechar" aria-label="Fechar" onClick={() => setFolha(null)}><Icon name="x" /></button>
          {folha === "camadas" && (
            <>
              <h2>Camadas</h2>
              <label><input type="checkbox" checked={trilhos} onChange={(e) => setTrilhos(e.target.checked)} /> Metrô e CPTM</label>
              <label><input type="checkbox" checked={numeros} onChange={(e) => setNumeros(e.target.checked)} /> Números nos hexágonos (aproxime)</label>
            </>
          )}
          {folha === "estilo" && (
            <>
              <h2>Estilo do mapa</h2>
              <div className="estilos">
                {(Object.keys(themes) as ThemeId[]).map((id) => (
                  <button key={id} type="button" aria-pressed={theme === id} onClick={() => setTheme(id)}>
                    <i style={{ background: `linear-gradient(135deg, ${themes[id].land} 55%, ${themes[id].water} 55%)` }} />
                    {themes[id].nome}
                  </button>
                ))}
              </div>
            </>
          )}
          {folha === "fontes" && (
            <>
              <h2>Fontes e limites</h2>
              {camadas.map((c) => (
                <details key={c.nome} className="camada">
                  <summary>{c.nome}<span data-ok={c.licenca !== "pendente"}>licença {c.licenca === "pendente" ? "pendente" : "ODbL"}</span></summary>
                  <dl>
                    <dt>Origem</dt><dd>{c.origem}</dd>
                    <dt>Atualização</dt><dd>{c.atualizacao}</dd>
                    <dt>Cobertura</dt><dd>{c.cobertura}</dd>
                    <dt>Qualidade</dt><dd>{c.qualidade}</dd>
                    <dt>Limitações</dt><dd>{c.limites}</dd>
                    <dt>Licença</dt><dd>{c.licenca}</dd>
                  </dl>
                </details>
              ))}
              <p className="aviso">Estudo interno. Não publicar: SSP-SP, SPTrans e IBGE ainda sem licença confirmada.</p>
            </>
          )}
        </section>
      )}

      {projeto && <Projeto onClose={() => setProjeto(false)} />}

      {aberto && (
        <aside className="painel vidro" aria-label="Dossiê do lugar">
          <button type="button" className="fechar" aria-label="Fechar painel" onClick={() => setPainel(false)}><Icon name="x" /></button>
          {descobrindo ? (
            <Descobrir
              base={base} pesos={pesos} maximo={maximo} trabalho={destino} escolhendo={escolhendo} resultados={resultados}
              onPesos={setPesos} onMaximo={setMaximo} onEscolher={() => setEscolhendo((v) => !v)}
              onAbrir={(d) => { setComparing(false); setModo("entender"); setPlaces([describe(data, d.lng, d.lat)]); }}
            />
          ) : (
            <>
              {comparing && places.length < 2 && <p className="dica-comparar">Escolha o lugar B no mapa. O lugar A é {titulo(places[0])}.</p>}
              {places.length === 2 ? <Comparacao places={places} /> : <Dossie place={places[0]} meta={data.meta} familia={familia} />}
            </>
          )}
        </aside>
      )}

      {!places.length && !aberto && <p className="convite vidro">Clique em um ponto ou em uma estação para abrir o dossiê.</p>}

      {descobrindo && (
        <section className="legenda vidro" aria-label="Legenda da nota">
          <b>Combina com você</b>
          <ol>
            {[["#e9f27a", "82 a 100"], ["#58c48f", "70 a 81"], ["#2f8f9d", "55 a 69"], ["#3f5a8a", "40 a 54"], ["#2b3358", "abaixo de 40"]].map(([cor, texto]) => (
              <li key={texto}><span style={{ background: cor }} aria-hidden />{texto}</li>
            ))}
            <li><span className="vazio" aria-hidden />fora do tempo ou sem dado</li>
          </ol>
        </section>
      )}

      {familia && modo !== "descobrir" && (
        <details className="legenda vidro" open={wide}>
          <summary>Legenda: {familias[familia].toLowerCase()}</summary>
          <ol>
            {t.ramp.slice(0, quebras.length + 1).map((color, i) => (
              <li key={color}><span style={{ background: color }} aria-hidden />{faixa(i)}</li>
            ))}
            <li><span className="vazio" aria-hidden />menos de 5</li>
            <li><span className="tracejado" aria-hidden />precisão baixa</li>
          </ol>
        </details>
      )}

      {serie && familia && modo !== "descobrir" && <Dock meta={data.meta} familia={familia} />}
    </main>
  );
}
