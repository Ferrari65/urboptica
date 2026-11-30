import { useCallback, useEffect, useMemo, useState } from "react";
import { camadas } from "./camadas";
import { categorias, Glifo, listaCategorias, type Categoria } from "./categorias";
import { describe, familias, loadData, type Dados, type Familia, type Place } from "./data";
import { Descobrir } from "./Descobrir";
import { Dock } from "./Dock";
import { Comparacao, Dossie, titulo } from "./Dossie";
import { nomeDa, numeroDa, tintaSobre } from "./linhas";
import { MapView } from "./MapView";
import { Projeto } from "./Projeto";
import { celulaDe, descobrir, loadBase, sugestoes, type Base } from "./recomendar";
import { pesosIniciais, type Pesos } from "./score";
import { faixasNota, themes, type ThemeId } from "./themes";
import { Icon } from "./ui";
import { vizinhanca, type Pois } from "./vizinhanca";

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const listaFamilias = Object.keys(familias) as Familia[];
type Gaveta = "pesos" | "lugar" | "fontes" | "estilo" | null;

/** critérios que aparecem como palavras da frase */
const frase = [
  ["trilho", "metrô ou trem"], ["mercado", "mercado"], ["farmacia", "farmácia"], ["saude", "saúde"],
  ["escola", "escola"], ["parque", "parque"], ["academia", "academia"],
] as const;

export function App() {
  const [data, setData] = useState<Dados | null>(null);
  const [base, setBase] = useState<Base | null>(null);
  const [pois, setPois] = useState<Pois | null>(null);
  const [erro, setErro] = useState("");
  const [theme, setTheme] = useState<ThemeId>("sinal");
  const [familia, setFamilia] = useState<Familia | null>(null);
  const [trilhos, setTrilhos] = useState(true);
  const [visiveis, setVisiveis] = useState<Set<Categoria>>(new Set());
  const [pesos, setPesos] = useState<Pesos>(pesosIniciais);
  const [maximo, setMaximo] = useState(45);
  const [trabalho, setTrabalho] = useState<[number, number] | null>(null);
  const [escolhendo, setEscolhendo] = useState(false);
  const [places, setPlaces] = useState<Place[]>([]);
  const [comparing, setComparing] = useState(false);
  const [gaveta, setGaveta] = useState<Gaveta>(null);
  const [query, setQuery] = useState("");
  const [guia, setGuia] = useState(true);
  const [soMapa, setSoMapa] = useState(false);
  const [projeto, setProjeto] = useState(false);

  useEffect(() => {
    loadData().then(setData).catch((e: Error) => setErro(e.message));
    fetch("/gen/pois.geojson").then((r) => r.json() as Promise<Pois>).then(setPois)
      .catch(() => setErro("Falta pois.geojson. Rode build_services.py."));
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

  const pick = useCallback((lng: number, lat: number) => {
    if (!data) return;
    if (escolhendo) {
      setTrabalho([lng, lat]);
      setEscolhendo(false);
      return;
    }
    const place = describe(data, lng, lat);
    setGaveta("lugar");
    setGuia(false);
    // em comparação, o primeiro lugar fica e o segundo é trocado
    setPlaces((old) => (comparing && old.length ? [old[0], place] : [place]));
  }, [data, comparing, escolhendo]);

  const destino = base && trabalho ? celulaDe(base, trabalho[0], trabalho[1]) : null;
  const resultados = useMemo(() => (base ? descobrir(base, pesos, maximo, destino) : []), [base, pesos, maximo, destino]);
  const vendoLugar = gaveta === "lugar" && places.length > 0;
  const notas = useMemo(
    () => (vendoLugar || familia ? null : new Map(resultados.map((r) => [r.h3, r.nota]))),
    [vendoLugar, familia, resultados],
  );
  const abertos = useMemo(() => (vendoLugar ? places : []), [vendoLugar, places]);
  const ultimo = abertos.at(-1);
  const proximos = useMemo(() => (pois && ultimo ? vizinhanca(pois, [ultimo.lng, ultimo.lat]) : []), [pois, ultimo]);

  if (erro) return <p className="boot" role="alert">{erro}</p>;
  if (!data || !base) return <p className="boot">Desenhando a cidade</p>;

  const found = query.length > 1
    ? data.stations.features.filter((s) => plain(s.properties.nome).includes(plain(query))).slice(0, 6)
    : [];
  const choose = (index: number) => {
    const [lng, lat] = found[index].geometry.coordinates;
    pick(lng, lat);
    setQuery("");
  };
  const wide = innerWidth > 860;
  const padding = wide
    ? { left: gaveta ? 420 : 40, right: 90, top: 150, bottom: 170 }
    : { left: 0, right: 0, top: 150, bottom: gaveta ? Math.round(innerHeight * 0.5) : 140 };
  const alternar = (g: Gaveta) => setGaveta((old) => (old === g ? null : g));
  const melhores = sugestoes(resultados, 8);
  const quebras = familia ? data.meta.quebras[familia] : [];
  const t = themes[theme];
  const linhasUnicas = [...new Map(
    data.stations.features.flatMap((s) => JSON.parse(s.properties.linhas) as { id: string; cor: string }[])
      .map((l) => [numeroDa(l.id), l]),
  ).values()].sort((a, b) => Number(numeroDa(a.id)) - Number(numeroDa(b.id)));

  return (
    <main className={soMapa ? "so-mapa" : ""} data-tema={theme}>
      <MapView
        data={data} theme={theme} familia={familia} trilhos={trilhos} numeros places={abertos} notas={notas}
        trabalho={trabalho} pois={pois} visiveis={visiveis} proximos={proximos} padding={padding} onPick={pick}
      />

      <header className="topo">
        <h1 className="logo"><span aria-hidden />habitat</h1>
        <form className="busca" role="search" onSubmit={(e) => { e.preventDefault(); if (found.length) choose(0); }}>
          <label className="sr" htmlFor="busca">Buscar estação</label>
          <input id="busca" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar estação, ex.: República" autoComplete="off" />
          {query.length > 1 && (
            <ul className="achados">
              {found.map((s, i) => <li key={i}><button type="button" onClick={() => choose(i)}>{s.properties.nome}</button></li>)}
              {!found.length && <li className="sub">Nenhuma estação com esse nome.</li>}
            </ul>
          )}
        </form>
        <nav aria-label="Páginas">
          <button type="button" aria-expanded={gaveta === "estilo"} onClick={() => alternar("estilo")}><Icon name="sliders" /><span>Aparência</span></button>
          <button type="button" aria-expanded={gaveta === "fontes"} onClick={() => alternar("fontes")}><Icon name="info" /><span>Fontes</span></button>
          <button type="button" aria-haspopup="dialog" onClick={() => setProjeto(true)}><Icon name="shield" /><span>Projeto</span></button>
          <button type="button" onClick={() => setSoMapa((v) => !v)}><Icon name={soMapa ? "eye" : "eyeOff"} /><span>{soMapa ? "Mostrar" : "Só mapa"}</span></button>
        </nav>
      </header>

      <section className="frase" aria-label="O que você procura">
        <p>
          Quero morar a até{" "}
          <select aria-label="Tempo máximo" value={maximo} disabled={!destino || !base.tempos} onChange={(e) => setMaximo(Number(e.target.value))}>
            {[15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
          </select>{" "}
          de{" "}
          <button type="button" className="palavra" aria-pressed={escolhendo || !!trabalho} disabled={!base.tempos} onClick={() => setEscolhendo((v) => !v)}>
            {!base.tempos ? "meu trabalho (calculando)" : escolhendo ? "clique no mapa" : trabalho ? "meu trabalho ✓" : "marcar meu trabalho"}
          </button>
          , perto de
        </p>
        <div className="palavras">
          {frase.map(([k, texto]) => (
            <button key={k} type="button" className="palavra" aria-pressed={pesos[k] > 0}
              onClick={() => setPesos({ ...pesos, [k]: pesos[k] ? 0 : 2 })}>
              {texto}
            </button>
          ))}
          <button type="button" className="ajustar" aria-expanded={gaveta === "pesos"} onClick={() => alternar("pesos")}>
            Ajustar pesos e aluguel
          </button>
        </div>
      </section>

      <div className="marcadores" role="group" aria-label="Mostrar no mapa">
        <p>No mapa</p>
        <button type="button" aria-pressed={trilhos} onClick={() => setTrilhos((v) => !v)}>
          <span className="glifo trem" aria-hidden>M</span><span>Metrô e trem</span>
        </button>
        {listaCategorias.map((tipo) => (
          <button key={tipo} type="button" aria-pressed={visiveis.has(tipo)} onClick={() => setVisiveis((old) => {
            const next = new Set(old);
            if (!next.delete(tipo)) next.add(tipo);
            return next;
          })}>
            <Glifo tipo={tipo} /><span>{categorias[tipo].nome}</span>
          </button>
        ))}
        <label>
          <span className="sr">Ocorrências no mapa</span>
          <select value={familia ?? ""} onChange={(e) => setFamilia((e.target.value || null) as Familia | null)}>
            <option value="">Ocorrências: não</option>
            {listaFamilias.map((f) => <option key={f} value={f}>{familias[f]}</option>)}
          </select>
        </label>
      </div>

      {gaveta && (
        <aside className="gaveta" key={gaveta} aria-label="Detalhes">
          <button type="button" className="fechar" aria-label="Fechar" onClick={() => setGaveta(null)}><Icon name="x" /></button>
          {gaveta === "pesos" && (
            <Descobrir
              base={base} pesos={pesos} maximo={maximo} trabalho={destino} escolhendo={escolhendo} resultados={resultados}
              onPesos={setPesos} onMaximo={setMaximo} onEscolher={() => setEscolhendo((v) => !v)}
              onAbrir={(d) => pick(d.lng, d.lat)}
            />
          )}
          {gaveta === "lugar" && places.length > 0 && (
            <>
              <div className="acoes">
                <button type="button" aria-pressed={comparing} onClick={() => {
                  if (comparing) setPlaces((p) => p.slice(0, 1));
                  setComparing(!comparing);
                }}>{comparing ? "Sair da comparação" : "Comparar com outro lugar"}</button>
              </div>
              {comparing && places.length < 2 && <p className="aviso">Clique no mapa para escolher o lugar B. O lugar A fica perto de {titulo(places[0])}.</p>}
              {places.length === 2 ? <Comparacao places={places} /> : <Dossie place={places[0]} meta={data.meta} familia={familia} proximos={proximos} />}
            </>
          )}
          {gaveta === "estilo" && (
            <article>
              <h2>Aparência do mapa</h2>
              <div className="estilos">
                {(Object.keys(themes) as ThemeId[]).map((id) => (
                  <button key={id} type="button" aria-pressed={theme === id} onClick={() => setTheme(id)}>
                    <i style={{ background: `linear-gradient(135deg, ${themes[id].land} 55%, ${themes[id].water} 55%)` }} />{themes[id].nome}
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

      <section className="legenda" aria-label="Como ler o mapa">
        {familia ? (
          <>
            <b>{familias[familia]}: registros em 12 meses</b>
            <ul>
              {t.ramp.slice(0, quebras.length + 1).map((cor, i) => (
                <li key={cor}><i style={{ background: cor }} />{i === 0 ? `5 a ${quebras[0] - 1}` : i === quebras.length ? `${quebras[i - 1]} ou mais` : `${quebras[i - 1]} a ${quebras[i] - 1}`}</li>
              ))}
              <li><i />menos de 5</li>
            </ul>
          </>
        ) : vendoLugar ? (
          <>
            <b>Em volta do ponto</b>
            <p>Os anéis marcam 400 e 800 m em linha reta. Cada traço colorido vai até o mais próximo de um tipo. A pé o caminho é maior.</p>
          </>
        ) : (
          <>
            <b>Cor: quanto a área combina com você</b>
            <ul>{faixasNota.map(([, cor, texto]) => <li key={cor}><i style={{ background: cor }} />{texto}</li>)}</ul>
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

      {!vendoLugar && !familia && (
        <section className="trajeto" aria-label="Áreas que mais combinam">
          <h2>Combinam mais com você</h2>
          {melhores.length ? (
            <ol key={melhores.map((m) => m.h3).join()}>
              {melhores.map((m, i) => (
                <li key={m.h3} style={{ animationDelay: `${i * 70}ms` }}>
                  <button type="button" onClick={() => pick(m.lng, m.lat)}>
                    <b>{m.nota}</b>
                    <span>{m.estacao}</span>
                    {m.lugar.minutos !== null && <small>{m.lugar.minutos} min</small>}
                  </button>
                </li>
              ))}
            </ol>
          ) : <p className="sub">Nada atende. Aumente o tempo ou escolha outra palavra na frase.</p>}
        </section>
      )}

      {guia && (
        <section className="guia" role="note">
          <h2>Como usar</h2>
          <ol>
            <li>Complete a frase lá em cima com o que importa para você.</li>
            <li>O mapa pinta de verde escuro onde mais combina.</li>
            <li>Clique em um ponto para ver o que há em volta.</li>
          </ol>
          <button type="button" onClick={() => setGuia(false)}>Entendi</button>
        </section>
      )}

      {familia && <Dock meta={data.meta} familia={familia} />}
      {projeto && <Projeto onClose={() => setProjeto(false)} />}
    </main>
  );
}
