import { useCallback, useEffect, useState } from "react";
import { describe, familias, loadData, type Dados, type Familia, type Place } from "./data";
import { Comparacao, Dossie, titulo } from "./Dossie";
import { MapView } from "./MapView";
import { themes, type ThemeId } from "./themes";

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function App() {
  const [data, setData] = useState<Dados | null>(null);
  const [erro, setErro] = useState("");
  const [theme, setTheme] = useState<ThemeId>("carta");
  const [familia, setFamilia] = useState<Familia | null>(null);
  const [trilhos, setTrilhos] = useState(true);
  const [places, setPlaces] = useState<Place[]>([]);
  const [comparing, setComparing] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    loadData().then(setData).catch((e: Error) => setErro(e.message));
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const pick = useCallback((lng: number, lat: number) => {
    if (!data) return;
    const place = describe(data, lng, lat);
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
  const t = themes[theme];
  const quebras = familia ? data.meta.quebras[familia] : [];
  const faixa = (i: number) =>
    i === 0 ? `5 a ${quebras[0] - 1}` : i === quebras.length ? `${quebras[i - 1]} ou mais` : `${quebras[i - 1]} a ${quebras[i] - 1}`;

  return (
    <main>
      <MapView data={data} theme={theme} familia={familia} trilhos={trilhos} places={places} onPick={pick} />

      <aside className="folha">
        <header>
          <p className="marca">Habitat</p>
          <p className="interno">Estudo visual interno. Não publicar: há fontes sem licença confirmada.</p>
        </header>

        <form role="search" onSubmit={(e) => { e.preventDefault(); if (found.length) choose(0); }}>
          <label htmlFor="busca">Buscar estação</label>
          <input id="busca" type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ex.: Santana" autoComplete="off" />
          {found.length > 0 && (
            <ul className="achados">
              {found.map((s, i) => (
                <li key={i}><button type="button" onClick={() => choose(i)}>{s.properties.nome}</button></li>
              ))}
            </ul>
          )}
          {query.length > 1 && !found.length && <p className="quiet">Nenhuma estação com esse nome.</p>}
        </form>

        {places.length === 0 && (
          <p className="convite">Clique em qualquer ponto do mapa, ou busque uma estação, para ler o lugar.</p>
        )}
        {places.length > 0 && (
          <div className="acoes">
            {comparing && places.length < 2 && <p>Escolha o segundo lugar. O primeiro fica perto de {titulo(places[0])}.</p>}
            {comparing ? (
              <button type="button" onClick={() => { setComparing(false); setPlaces((p) => p.slice(0, 1)); }}>Sair da comparação</button>
            ) : (
              <button type="button" onClick={() => setComparing(true)}>Comparar com outro lugar</button>
            )}
          </div>
        )}
        {places.length === 2 ? <Comparacao places={places} /> : places[0] && <Dossie place={places[0]} meta={data.meta} />}
      </aside>

      <fieldset className="estilos">
        <legend className="sr">Direção visual</legend>
        {(Object.keys(themes) as ThemeId[]).map((id) => (
          <label key={id}>
            <input type="radio" name="estilo" checked={theme === id} onChange={() => setTheme(id)} />
            <span>{themes[id].nome}</span>
          </label>
        ))}
      </fieldset>

      <section className="legenda" aria-label="Camadas e legenda">
        <label className="linha">
          <input type="checkbox" checked={trilhos} onChange={(e) => setTrilhos(e.target.checked)} /> Metrô e CPTM
        </label>
        <label htmlFor="familia">Ocorrências</label>
        <select id="familia" value={familia ?? ""} onChange={(e) => setFamilia((e.target.value || null) as Familia | null)}>
          <option value="">Ocultas</option>
          {(Object.keys(familias) as Familia[]).map((f) => <option key={f} value={f}>{familias[f]}</option>)}
        </select>
        {familia && (
          <>
            <ol className="escala">
              {t.ramp.slice(0, quebras.length + 1).map((color, i) => (
                <li key={color}><span style={{ background: color }} aria-hidden />{faixa(i)}</li>
              ))}
            </ol>
            <p className="quiet">Registros em 12 meses por hexágono. Sem cor: menos de 5. Tracejado: precisão baixa.</p>
          </>
        )}
      </section>
    </main>
  );
}
