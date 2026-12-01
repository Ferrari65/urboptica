/** Onde se hospedar: roteiro, regiões ordenadas com foto, matriz de tempos e o porquê de cada uma. */
import { entender } from "./viagem.ts";
import { useEffect, useMemo, useState } from "react";
import { Busca, rotulo } from "./CampoBusca";
import type { Dados } from "./data";
import { entorno, type Entorno } from "./entorno";
import type { Pois } from "./vizinhanca";
import { fonte } from "./fonte";
import { Capa, Galeria } from "./Fotos";
import { metros } from "./geo.ts";
import { celulaDe, minutosEntre, type Base } from "./recomendar";
import { codificar, decodificar, gravarRoteiro, incluir, lerRoteiro, type Parada } from "./roteiro.ts";
import { classificar, criteriosStay, estabilidadeStay, fronteira, pesosStay, type Candidata, type CriterioStay, type PesosStay } from "./stay.ts";

export interface MapaStay {
  regioes: { id: string; ponto: [number, number]; ordem: number; media: number | null }[];
  paradas: Parada[];
  hoteis: { nome: string; tipo: string; ponto: [number, number] }[];
  foco: string | null;
  onRegiao: (id: string) => void;
}
interface Arquivo { hoteis: [string, string, number, number, string][]; comida: [number, number][]; roteiro: Parada[] }
interface Props {
  data: Dados;
  base: Base;
  alagaveis: Set<string>;
  bairro: (lng: number, lat: number) => string | undefined;
  onVerNoMapa: (lng: number, lat: number, nome: string) => void;
  onClose: () => void;
  /** null quando o mapa não está à vista */
  onMapa: (m: MapaStay | null) => void;
}

const CORES: Record<CriterioStay, string> = { acesso: "#0d0d0d", pior: "#ff4f00", hoteis: "#2f63a8", comida: "#3f8a50", registros: "#9a9e97" };
/** classes fixas de tempo, iguais em toda a matriz */
const classe = (m: number | null) => (m === null ? "fora" : m <= 15 ? "a" : m <= 30 ? "b" : m <= 45 ? "c" : "d");

export function Hospedar({ data, base, alagaveis, bairro, onVerNoMapa, onClose, onMapa }: Props) {
  const [arq, setArq] = useState<Arquivo | null>(null);
  const [falhou, setFalhou] = useState(false);
  // link compartilhado vale mais que o salvo; sem nenhum, começa com três exemplos
  const [paradas, setParadas] = useState<Parada[] | null>(() => {
    const doLink = decodificar(location.hash);
    return doLink.length ? doLink : lerRoteiro();
  });
  const [noMapa, setNoMapa] = useState(false);
  const [aviso, setAviso] = useState("");
  const [frase, setFrase] = useState("");
  const [entendido, setEntendido] = useState("");
  const [pesos, setPesos] = useState<PesosStay>(pesosStay);
  const [foraDeInundacao, setFora] = useState(false);
  const [maximo, setMaximo] = useState(45);
  const [aberta, setAberta] = useState<string | null>(null);

  useEffect(() => {
    fetch(fonte("hospedagem.json")).then((r) => r.json() as Promise<Arquivo>).then(setArq).catch(() => setFalhou(true));
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, []);

  // uma candidata por estação de metrô ou trem: é de onde quem visita se desloca
  const regioes = useMemo(() => {
    if (!arq) return [];
    const vistas = new Set<string>();
    return data.stations.features.flatMap((s) => {
      const nome = s.properties.nome;
      if (vistas.has(nome)) return [];
      vistas.add(nome);
      const ponto = s.geometry.coordinates as [number, number];
      const celula = base.porH3.get(celulaDe(base, ...ponto));
      if (!celula || metros(ponto, [celula.lng, celula.lat]) > 900) return [];
      const perto = (p: [number, number]) => Math.abs(p[1] - ponto[1]) < 0.008 && metros(ponto, p) <= 800;
      return [{
        id: nome, nome, ponto, h3: celula.h3,
        hoteis: arq.hoteis.filter((h) => perto([h[2], h[3]])).length,
        comida: arq.comida.filter(perto).length,
        posicaoRegistros: celula.lugar.posicaoRegistros,
        inundacao: alagaveis.has(celula.h3),
      }];
    });
  }, [arq, data, base, alagaveis]);

  useEffect(() => {
    if (arq && paradas === null) setParadas(arq.roteiro.filter((p) => ["MASP", "Parque Ibirapuera", "Liberdade"].includes(p.nome)));
  }, [arq, paradas]);
  useEffect(() => {
    if (paradas) gravarRoteiro(paradas);
  }, [paradas]);
  const lista = useMemo(() => paradas ?? [], [paradas]);
  const alternar = (p: Parada) => setParadas(lista.some((x) => x.nome === p.nome) ? lista.filter((x) => x.nome !== p.nome) : incluir(lista, p));
  const candidatas: Candidata[] = useMemo(() => {
    const destinos = lista.map((p) => celulaDe(base, ...p.ponto));
    return regioes.map((r) => ({ ...r, tempos: destinos.map((d) => minutosEntre(base, r.h3, d)) }));
  }, [regioes, lista, base]);
  const filtros = { foraDeInundacao, soComHospedagem: true, maximo };
  const todas = useMemo(() => classificar(candidatas, pesos, filtros), [candidatas, pesos, foraDeInundacao, maximo]);
  const melhores = todas.slice(0, 8);
  const firmeza = useMemo(() => estabilidadeStay(candidatas, pesos, filtros), [candidatas, pesos, foraDeInundacao, maximo]);
  const foco = melhores.find((r) => r.id === aberta) ?? melhores[0];

  useEffect(() => {
    if (!noMapa || !arq) return onMapa(null);
    onMapa({
      regioes: melhores.map((r, i) => ({ id: r.id, ponto: r.ponto, ordem: i + 1, media: r.media })),
      paradas: lista,
      hoteis: foco ? arq.hoteis.filter((x) => metros(foco.ponto, [x[2], x[3]]) <= 800).slice(0, 30).map((x) => ({ nome: x[0], tipo: x[1], ponto: [x[2], x[3]] })) : [],
      foco: foco?.id ?? null,
      onRegiao: setAberta,
    });
  }, [noMapa, arq, melhores.map((r) => r.id).join(), foco?.id, lista]);
  useEffect(() => () => onMapa(null), []);

  const pedir = () => {
    if (!arq || !frase.trim()) return;
    setEntendido("Lendo o pedido no modelo deste computador. Pode levar um minuto.");
    entender(frase, arq.roteiro.map((p) => p.nome))
      .then((pedido) => {
        if (!pedido) return setEntendido("Não consegui entender. Escolha os lugares abaixo.");
        if (pedido.lugares.length) setParadas(arq.roteiro.filter((p) => pedido.lugares.includes(p.nome)));
        setPesos(pedido.pesos);
        setFora(pedido.foraDeInundacao);
        setEntendido(`Entendi: ${pedido.lugares.join(", ") || "nenhum lugar da lista"}${pedido.pesos.registros ? "; preferir menos furtos" : ""}${pedido.foraDeInundacao ? "; fora de inundação" : ""}.${pedido.ignorados.length ? ` Não conheço: ${pedido.ignorados.join(", ")}.` : ""} Confira abaixo.`);
      })
      .catch(() => setEntendido("O modelo local (Ollama) não respondeu. Escolha os lugares abaixo."));
  };
  const compartilhar = () => {
    const link = `${location.href.split("#")[0]}#${codificar(lista)}`;
    navigator.clipboard.writeText(link).then(() => setAviso("Link copiado. Funciona onde este site estiver rodando.")).catch(() => setAviso(link));
  };

  // caminhada pela rede de ruas, só para as regiões à vista; calculada uma vez por região
  const [aPe, setAPe] = useState<Record<string, Entorno | null>>({});
  useEffect(() => {
    let vale = true;
    void (async () => {
      const pois = (await fetch(fonte("pois.geojson")).then((r) => r.json())) as Pois;
      for (const r of melhores) {
        if (r.id in aPe) continue;
        const e = await entorno(pois, r.ponto).catch(() => null);
        if (!vale) return;
        setAPe((v) => ({ ...v, [r.id]: e }));
      }
    })().catch(() => undefined);
    return () => {
      vale = false;
    };
  }, [melhores.map((r) => r.id).join()]);
  const caminhando = (regiao: string, ponto: [number, number]) => {
    const m = aPe[regiao]?.aPe(ponto);
    return m == null ? null : Math.max(1, Math.round(m / 72));
  };

  const dispersao = todas.filter((r) => r.media !== null).map((r) => ({ id: r.id, x: r.media!, y: r.hoteis }));
  const eficientes = fronteira(dispersao);
  const maxX = Math.max(...dispersao.map((p) => p.x), 1);
  const maxY = Math.max(...dispersao.map((p) => p.y), 1);
  // rótulo só onde não encosta em outro
  const rotulados: { x: number; y: number }[] = [];
  const comRotulo = new Set(dispersao
    .filter((p) => eficientes.has(p.id) || p.id === foco?.id)
    .sort((a, b) => Number(b.id === foco?.id) - Number(a.id === foco?.id))
    .filter((p) => {
      const q = { x: (p.x / maxX) * 560, y: (p.y / maxY) * 240 };
      if (rotulados.some((r) => Math.abs(r.x - q.x) < 80 && Math.abs(r.y - q.y) < 14)) return false;
      rotulados.push(q);
      return true;
    }).map((p) => p.id));

  return (
    <div className={`dados stay${noMapa ? " ao-lado" : ""}`} role="dialog" aria-label="Onde se hospedar">
      <header className="dados-topo">
        <h2>Onde se hospedar</h2>
        <button type="button" className="voltar-mapa" aria-pressed={noMapa} onClick={() => setNoMapa((v) => !v)}>{noMapa ? "Ver em tela cheia" : "Ver lista e mapa"}</button>
        <button type="button" className="sair" onClick={onClose}>Fechar</button>
      </header>
      {falhou && <p role="alert">Faltam os dados de hospedagem. Rode build_stay.py.</p>}
      {!arq && !falhou && <p role="status">Carregando</p>}
      {arq && (
        <div className="stay-corpo">
          <aside className="stay-roteiro">
            <h3>Conte sua viagem</h3>
            <textarea className="frase-viagem" rows={3} value={frase} onChange={(e) => setFrase(e.target.value)} aria-label="Descreva sua viagem"
              placeholder="Quero ver o MASP e a Liberdade, gosto de restaurantes e prefiro menos furtos." />
            <div className="botoes"><button type="button" disabled={!frase.trim()} onClick={pedir}>Preencher para mim</button></div>
            {entendido && <p className="sub" role="status">{entendido}</p>}
            <h3>O que você quer visitar?</h3>
            <div className="escolhas">
              {[...arq.roteiro, ...lista.filter((p) => !arq.roteiro.some((x) => x.nome === p.nome))].map((p) => (
                <button key={p.nome} type="button" aria-pressed={lista.some((x) => x.nome === p.nome)} onClick={() => alternar(p)}>{p.nome}</button>
              ))}
            </div>
            <Busca data={data} id="busca-roteiro" onEscolher={(lng, lat, r) => setParadas(incluir(lista, { nome: r ? rotulo(r) : data.stations.features.find((f) => f.geometry.coordinates[0] === lng && f.geometry.coordinates[1] === lat)?.properties.nome ?? "Meu lugar", ponto: [lng, lat] }))} />
            <p className="sub">{lista.length} de 8 lugares. Busque para incluir outro.</p>
            <div className="botoes"><button type="button" disabled={!lista.length} onClick={compartilhar}>Copiar link do roteiro</button></div>
            {aviso && <p className="sub" role="status">{aviso}</p>}
            <label className="faixa"><span>Viagem mais longa aceitável <b>{maximo} min</b></span>
              <input type="range" min={20} max={60} step={5} value={maximo} onChange={(e) => setMaximo(Number(e.target.value))} />
            </label>
            <h3>O que pesa para você</h3>
            {(Object.keys(criteriosStay) as CriterioStay[]).map((k) => (
              <label key={k} className="faixa peso"><span><i style={{ background: CORES[k] }} />{criteriosStay[k]} <b>{pesos[k] || "não conta"}</b></span>
                <input type="range" min={0} max={5} value={pesos[k]} onChange={(e) => setPesos({ ...pesos, [k]: Number(e.target.value) })} />
              </label>
            ))}
            <label className="chave"><input type="checkbox" checked={foraDeInundacao} onChange={(e) => setFora(e.target.checked)} /> Só fora de área de inundação mapeada</label>
            <p className="fonte">Datas, preço e disponibilidade não entram: não há fonte autorizada de diárias integrada.</p>
          </aside>

          <main className="stay-lista" aria-label="Regiões recomendadas">
            {!melhores.length && <p className="aviso">Nenhuma região cumpre os filtros.</p>}
            <ol>
              {melhores.map((r, i) => (
                <li key={r.id} data-aberta={foco?.id === r.id} style={{ animationDelay: `${i * 60}ms` }} onMouseEnter={() => noMapa && setAberta(r.id)} onFocus={() => noMapa && setAberta(r.id)}>
                  <Capa ponto={r.ponto} nome={r.nome} />
                  <div>
                    <p className="posicao">{i + 1}ª opção{bairro(...r.ponto) ? `, em ${bairro(...r.ponto)}` : ""}</p>
                    <h3>Perto da estação {r.nome}</h3>
                    <p>
                      {r.media === null ? "Escolha lugares para calcular o tempo. " : `Em média ${Math.round(r.media)} min até o roteiro. `}
                      {r.alcancados < r.tempos.length && `${r.tempos.length - r.alcancados} lugar a mais de 1 hora. `}
                      {r.hoteis} {r.hoteis === 1 ? "hospedagem" : "hospedagens"} e {r.comida} restaurantes ou cafés a até 800 m.
                    </p>
                    <div className="parcelas" role="img" aria-label={`Nota ${Math.round(r.nota)} de 100`}>
                      {(Object.keys(r.parcelas) as CriterioStay[]).map((k) => (
                        <i key={k} style={{ width: `${r.parcelas[k]}%`, background: CORES[k] }} title={`${criteriosStay[k]}: ${Math.round(r.parcelas[k]!)} pontos`} />
                      ))}
                    </div>
                    <p className="sub">
                      Nota {Math.round(r.nota)} de 100. {(firmeza.get(r.id) ?? 0) >= 0.8 ? "A posição muda pouco se você mexer nos pesos." : "A posição depende bastante dos pesos escolhidos."}
                      {r.inundacao && " Está em área com tendência a inundar."}{r.confianca < 1 && " Falta dado em parte dos critérios."}
                    </p>
                    <div className="acoes">
                      <button type="button" aria-expanded={foco?.id === r.id} onClick={() => setAberta(r.id)}>Fotos e hospedagens</button>
                      <button type="button" onClick={() => onVerNoMapa(r.ponto[0], r.ponto[1], `Região da estação ${r.nome}`)}>Ver no mapa</button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </main>

          {lista.length > 0 && melhores.length > 0 && (
            <section className="cartao-dados stay-largo">
              <h3>Quanto tempo de cada região até cada lugar</h3>
              <p className="sub">Número grande: transporte público, saída às 8h, horários programados. Embaixo: a pé pelas ruas, quando dá até 2 km. A cor segue o transporte.</p>
              <div className="rolagem">
                <table className="matriz">
                  <thead><tr><th scope="col">Região</th>{lista.map((p) => <th key={p.nome} scope="col">{p.nome}</th>)}<th scope="col">Média</th></tr></thead>
                  <tbody>
                    {melhores.map((r) => (
                      <tr key={r.id} data-aberta={foco?.id === r.id} onClick={() => setAberta(r.id)}>
                        <th scope="row">{r.nome}</th>
                        {r.tempos.map((m, k) => {
                          const pe = caminhando(r.id, lista[k].ponto);
                          return (
                            <td key={k} data-c={classe(m)}>
                              {m === null ? "+60" : m < 5 ? "<5" : m}
                              {pe !== null && <small>{pe} a pé</small>}
                            </td>
                          );
                        })}
                        <td className="media">{Math.round(r.media!)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="escala-matriz"><li data-c="a">até 15</li><li data-c="b">16 a 30</li><li data-c="c">31 a 45</li><li data-c="d">46 a 60</li><li data-c="fora">mais de 60</li></ul>
            </section>
          )}

          {dispersao.length > 0 && (
            <section className="cartao-dados stay-largo">
              <h3>Perto do roteiro ou com mais hospedagem?</h3>
              <p className="sub">Cada ponto é uma região. Os destacados não perdem nos dois critérios ao mesmo tempo para nenhuma outra.</p>
              <svg className="dispersao" viewBox="0 0 640 300" role="img" aria-label="Tempo médio contra número de hospedagens">
                {[0, 0.5, 1].map((f) => <g key={f}><line x1={46} x2={628} y1={260 - 240 * f} y2={260 - 240 * f} /><text x={40} y={264 - 240 * f} textAnchor="end">{Math.round(maxY * f)}</text></g>)}
                {[0, 0.5, 1].map((f) => <text key={f} x={46 + 560 * f} y={278} textAnchor="middle">{Math.round(maxX * f)} min</text>)}
                <text x={337} y={296} textAnchor="middle">tempo médio até o roteiro</text>
                <text x={8} y={12}>hospedagens a até 800 m</text>
                {dispersao.map((p) => {
                  const bom = eficientes.has(p.id);
                  return (
                    <g key={p.id} className={`${bom ? "bom" : ""}${foco?.id === p.id ? " foco" : ""}`} style={{ transform: `translate(${46 + (p.x / maxX) * 560}px, ${260 - (p.y / maxY) * 240}px)` }} onClick={() => setAberta(p.id)}>
                      <circle r={foco?.id === p.id ? 8 : bom ? 5.5 : 3.5}><title>{`${p.id}: ${Math.round(p.x)} min, ${p.y} hospedagens`}</title></circle>
                      {comRotulo.has(p.id) && <text x={9} y={-6}>{p.id}</text>}
                    </g>
                  );
                })}
              </svg>
            </section>
          )}

          {foco && (
            <section className="cartao-dados stay-largo">
              <h3>Perto da estação {foco.nome}</h3>
              <Galeria ponto={foco.ponto} nome={foco.nome} />
              <h4>Hospedagens no OpenStreetMap, a até 800 m</h4>
              <ul className="hoteis">
                {arq.hoteis
                  .map((h) => ({ h, d: metros(foco.ponto, [h[2], h[3]]) }))
                  .filter((x) => x.d <= 800)
                  .sort((a, b) => a.d - b.d)
                  .slice(0, 12)
                  .map(({ h, d }) => (
                    <li key={`${h[0]}${h[2]}`}>
                      <b>{h[4] ? <a href={h[4]} target="_blank" rel="noreferrer">{h[0]}</a> : h[0]}</b>
                      <small>{h[1]}, {Math.round(d / 10) * 10} m em linha reta</small>
                    </li>
                  ))}
              </ul>
              <p className="fonte">Lista do mapa colaborativo: pode faltar lugar ou haver lugar fechado. Sem preço, avaliação ou vaga. Não é recomendação do estabelecimento.</p>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
