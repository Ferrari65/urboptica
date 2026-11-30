import { useCallback, useEffect, useState } from "react";
import { camadas } from "./camadas";
import { describe, familias, loadData, mes, type Dados, type Familia, type Place } from "./data";
import { Dock } from "./Dock";
import { Comparacao, Dossie, titulo } from "./Dossie";
import { MapView } from "./MapView";
import { Projeto } from "./Projeto";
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
    const place = describe(data, lng, lat);
    setPainel(true);
    setFolha(null);
    // em comparação, o primeiro lugar fica e o segundo é trocado
    setPlaces((old) => (comparing && old.length ? [old[0], place] : [place]));
  }, [data, comparing]);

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
  const aberto = painel && places.length > 0;
  const wide = innerWidth > 860;
  const padding = wide
    ? { left: 110, right: aberto ? 410 : 60, top: 140, bottom: serie ? 170 : 60 }
    : { left: 0, right: 0, top: 120, bottom: aberto ? Math.round(innerHeight * 0.45) : 80 };
  const toggleFolha = (f: Folha) => setFolha((old) => (old === f ? null : f));

  return (
    <main className={`${soMapa ? "so-mapa" : ""} ${aberto ? "com-painel" : ""}`}>
      <MapView data={data} theme={theme} familia={familia} trilhos={trilhos} numeros={numeros} places={places} padding={padding} onPick={pick} />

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
        <button type="button" aria-pressed={aberto} disabled={!places.length} onClick={() => setPainel((v) => !v)}>
          <Icon name="map" />Dossiê
        </button>
        <button type="button" aria-pressed={comparing} disabled={!places.length} onClick={() => {
          if (comparing) setPlaces((p) => p.slice(0, 1));
          setComparing(!comparing);
          setPainel(true);
        }}>
          <Icon name="scan" />Comparar
        </button>
        <button type="button" aria-expanded={folha === "camadas"} onClick={() => toggleFolha("camadas")}><Icon name="layers" />Camadas</button>
        <button type="button" aria-expanded={folha === "estilo"} onClick={() => toggleFolha("estilo")}><Icon name="sliders" />Estilo</button>
        <button type="button" aria-pressed={serie} onClick={() => setSerie((v) => !v)}><Icon name="chart" />Série</button>
        <button type="button" aria-expanded={folha === "fontes"} onClick={() => toggleFolha("fontes")}><Icon name="info" />Fontes</button>
        <button type="button" aria-haspopup="dialog" onClick={() => setProjeto(true)}><Icon name="shield" />Projeto</button>
        <button type="button" onClick={() => setSoMapa((v) => !v)}><Icon name={soMapa ? "eye" : "eyeOff"} />{soMapa ? "Mostrar" : "Só mapa"}</button>
      </nav>

      <div className="temas vidro" role="group" aria-label="Indicador no mapa">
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
          {comparing && places.length < 2 && <p className="dica-comparar">Escolha o lugar B no mapa. O lugar A é {titulo(places[0])}.</p>}
          {places.length === 2 ? <Comparacao places={places} /> : <Dossie place={places[0]} meta={data.meta} familia={familia} />}
        </aside>
      )}

      {!places.length && <p className="convite vidro">Clique em um ponto ou em uma estação para abrir o dossiê.</p>}

      {familia && (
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

      {serie && familia && <Dock meta={data.meta} familia={familia} />}
    </main>
  );
}
