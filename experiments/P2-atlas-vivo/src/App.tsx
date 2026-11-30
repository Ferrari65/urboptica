import { useCallback, useEffect, useMemo, useState } from "react";
import { Busca, enderecos, rotulo } from "./CampoBusca";
import type { Resultado } from "./busca";
import { camadas } from "./camadas";
import { categorias, Glifo, listaCategorias, type Categoria } from "./categorias";
import { describe, familias, loadData, type Dados, type Familia, type Place } from "./data";
import { Descobrir } from "./Descobrir";
import { Dock } from "./Dock";
import { Comparacao, Dossie, titulo, type Camada, type Destino } from "./Dossie";
import { entorno as calcularEntorno, type Entorno } from "./entorno";
import { nomeDa, numeroDa, tintaSobre } from "./linhas";
import { MapView } from "./MapView";
import { Projeto } from "./Projeto";
import { celulaDe, descobrir, firmeza, loadBase, minutosEntre, sugestoes, type Base } from "./recomendar";
import { pesosIniciais, type Pesos } from "./score";
import { themes, type ThemeId } from "./themes";
import { Icon } from "./ui";
import type { Pois } from "./vizinhanca";

const listaFamilias = Object.keys(familias) as Familia[];
type Gaveta = "pesos" | "lugar" | "fontes" | "estilo" | null;

const frase = [
  ["trilho", "metrô ou trem"], ["mercado", "mercado"], ["farmacia", "farmácia"], ["saude", "saúde"],
  ["escola", "escola"], ["parque", "parque"], ["academia", "academia"],
] as const;

const reduzido = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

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

export function App() {
  const [data, setData] = useState<Dados | null>(null);
  const [base, setBase] = useState<Base | null>(null);
  const [pois, setPois] = useState<Pois | null>(null);
  const [erro, setErro] = useState("");
  const [theme, setTheme] = useState<ThemeId>("pulso");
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
    const place: Place = { ...describe(data, lng, lat), endereco: endereco ? rotulo(endereco) : null };
    if (!endereco) {
      void enderecos.reversa(lng, lat).then((r) => {
        if (r) setPlaces((old) => old.map((p) => (p.lng === lng && p.lat === lat ? { ...p, endereco: `Perto de ${rotulo(r)}` } : p)));
      }).catch(() => undefined);
    }
    setGaveta("lugar");
    setGuia(false);
    // na comparação os lugares se acumulam, até quatro
    setPlaces((old) => (comparing && old.length ? [...old.slice(0, 3), place] : [place]));
  }, [data, comparing, escolhendo, destinos.length]);

  const celulasDestino = useMemo(
    () => (base ? destinos.map((d) => celulaDe(base, ...d.ponto)) : []),
    [base, destinos],
  );
  const resultados = useMemo(
    () => (base ? descobrir(base, pesos, maximo, celulasDestino) : []),
    [base, pesos, maximo, celulasDestino],
  );
  const melhores = useMemo(() => sugestoes(resultados), [resultados]);
  const firme = useMemo(() => firmeza(resultados, melhores, pesos, maximo), [resultados, melhores, pesos, maximo]);
  const vendoLugar = gaveta === "lugar" && places.length > 0;
  // cinco classes de mesmo tamanho: o mapa sempre diferencia, sem fingir notas absolutas
  const notas = useMemo(() => {
    if (vendoLugar || familia || !resultados.length) return null;
    const ordem = resultados.map((r) => r.nota).sort((a, b) => a - b);
    const cortes = [0.2, 0.4, 0.6, 0.8].map((q) => Math.round(ordem[Math.floor(ordem.length * q)]));
    cortes.forEach((c, i) => i && (cortes[i] = Math.max(c, cortes[i - 1] + 1)));
    return { valores: new Map(resultados.map((r) => [r.h3, r.nota])), cortes };
  }, [vendoLugar, familia, resultados]);

  const abertos = useMemo(() => (vendoLugar ? places : []), [vendoLugar, places]);
  const foco = comparing || !vendoLugar ? null : places[0];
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

  if (erro) return <p className="boot" role="alert">{erro}</p>;
  if (!data || !base) return <p className="boot">Desenhando a cidade</p>;

  const wide = innerWidth > 860;
  const padding = wide
    ? { left: gaveta ? 420 : 40, right: 90, top: 150, bottom: 60 }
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
    <main className={soMapa ? "so-mapa" : ""} data-tema={theme}>
      <MapView
        data={data} theme={theme} familia={familia} trilhos={trilhos} pois={pois} visiveis={visiveis}
        places={abertos} destinos={pontos} notas={notas} alcance={alcance}
        entorno={foco && camada === "pe" ? (entornoFoco ?? null) : null}
        minuto={minuto} padding={padding} onPick={pick}
      />

      <header className="topo">
        <h1 className="logo"><span aria-hidden />habitat</h1>
        <Busca data={data} onEscolher={pick} />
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
        <aside className="gaveta" key={gaveta} data-larga={gaveta === "lugar" && comparing} aria-label="Detalhes">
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
              {comparing ? (
                <Comparacao places={places} base={base} destinos={destinos} entornos={places.map((p) => entornos[chave(p)])}
                  onRemover={(i) => setPlaces((old) => old.filter((_, j) => j !== i))} />
              ) : (
                <Dossie place={places[0]} meta={data.meta} base={base} familia={familia} entorno={entornos[chave(places[0])]}
                  destinos={destinos} camada={camada} minuto={minuto} onCamada={setCamada} onRever={rever} />
              )}
            </>
          )}
          {gaveta === "estilo" && (
            <article>
              <h2>Aparência do mapa</h2>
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

      {!vendoLugar && (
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

      {!vendoLugar && !familia && (
        <section className="trajeto" aria-label="Áreas que mais combinam">
          <h2>Combinam mais com você</h2>
          {melhores.length ? (
            <ol key={melhores.map((m) => m.h3).join()}>
              {melhores.map((m, i) => (
                <li key={m.h3} style={{ animationDelay: `${i * 70}ms` }}>
                  <button type="button" onClick={() => pick(m.lng, m.lat)} title={`${titulo({ ...describe(data, m.lng, m.lat) })}`}>
                    <b>{Math.round(m.nota)}</b>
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
            <li>Complete a frase com seus destinos e o que importa.</li>
            <li>As colunas mais altas e claras são as que mais combinam.</li>
            <li>Clique numa área para ver até onde se chega a pé e de transporte.</li>
          </ol>
          <button type="button" onClick={() => setGuia(false)}>Entendi</button>
        </section>
      )}

      {familia && !vendoLugar && <Dock meta={data.meta} familia={familia} />}
      {projeto && <Projeto onClose={() => setProjeto(false)} />}
    </main>
  );
}
