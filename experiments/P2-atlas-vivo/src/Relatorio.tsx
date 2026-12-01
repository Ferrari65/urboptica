/**
 * Dossiê do endereço para impressão e PDF. Só aparece na impressão; na tela continua o resumo.
 * Tudo vem dos mesmos dados da tela, com fonte e data ao lado de cada bloco.
 */
import { categorias } from "./categorias";
import { conclusao } from "./conclusao";
import { rotuloConfianca } from "./confianca";
import type { CellProps, Place } from "./data";
import type { Entorno } from "./entorno";
import { FONTE_HORARIOS, horarioOficial } from "./horarios";
import { nomeDa, numeroDa, tintaSobre } from "./linhas";
import { grupos, type Item } from "./resumo";

interface Props {
  nome: string;
  place: Place;
  itens: Item[];
  entorno: Entorno | null | undefined;
  distrito: { nome: string; anos: Record<string, number[]> } | null;
  cidade: Record<string, number[]> | null;
  mapa: { imagem: string; x: number; y: number } | null;
  periodo: string;
}

const n = (v: number) => v.toLocaleString("pt-BR");
const sinal = { bom: "✓", atencao: "!", neutro: "i", semdado: "?" } as const;

/** linha do preço do m² do distrito contra a cidade, 2016 a 2025, em SVG simples */
function Precos({ distrito, cidade }: { distrito: Record<string, number[]>; cidade: Record<string, number[]> | null }) {
  const anos = Array.from({ length: 10 }, (_, i) => String(2016 + i));
  const d = anos.map((a) => distrito[a]?.[1] ?? null);
  const c = anos.map((a) => cidade?.[a]?.[1] ?? null);
  const max = Math.max(...[...d, ...c].filter((v): v is number => v !== null), 1) * 1.1;
  const x = (i: number) => 40 + (i / (anos.length - 1)) * 300;
  const y = (v: number) => 110 - (v / max) * 100;
  const linha = (s: (number | null)[]) => s.map((v, i) => (v === null ? "" : `${i && s[i - 1] !== null ? "L" : "M"}${x(i)} ${y(v)}`)).join("");
  return (
    <svg viewBox="0 0 360 130" className="rel-grafico" role="img" aria-label="Preço do m² do distrito e da cidade, 2016 a 2025">
      {[0, 0.5, 1].map((f) => <g key={f}><line x1={40} x2={340} y1={y(max * f / 1.1)} y2={y(max * f / 1.1)} /><text x={36} y={y(max * f / 1.1) + 3} textAnchor="end">{n(Math.round((max * f) / 1.1 / 100) * 100)}</text></g>)}
      <path d={linha(c)} className="cidade" />
      <path d={linha(d)} className="distrito" />
      {anos.map((a, i) => (i % 3 === 0 || i === anos.length - 1 ? <text key={a} x={x(i)} y={126} textAnchor="middle">{a}</text> : null))}
    </svg>
  );
}

export function Relatorio({ nome, place, itens, entorno, distrito, cidade, mapa, periodo }: Props) {
  const est = place.near[0];
  const cel: CellProps | null = place.cell;
  const hoje = new Date().toLocaleDateString("pt-BR");
  const v25 = distrito?.anos["2025"];
  const c25 = cidade?.["2025"];
  return (
    <article className="relatorio" aria-hidden>
      <header className="rel-topo">
        <p className="rel-marca">urbóptica · dossiê do endereço</p>
        <h1>{nome}</h1>
        <p className="rel-meta">Coordenadas {place.lat.toFixed(5)}, {place.lng.toFixed(5)} (WGS84). {place.confianca ? `${rotuloConfianca[place.confianca.nivel]}${place.confianca.raio ? ` (±${place.confianca.raio} m)` : ""}: ${place.confianca.texto} ` : ""}Gerado em {hoje}.</p>
      </header>

      <section className="rel-abertura">
        {mapa ? <div className="rel-mapa-caixa"><img src={mapa.imagem} alt="" className="rel-mapa" /><i className="rel-pino" style={{ left: `${mapa.x * 100}%`, top: `${mapa.y * 100}%` }} /></div> : <div className="rel-mapa vazio">Mapa indisponível</div>}
        <div>
          <h2>Em uma frase</h2>
          <p className="rel-conclusao">{conclusao(itens)}</p>
          <ul className="rel-placar">
            {(["bom", "atencao", "semdado"] as const).map((t) => (
              <li key={t}><b>{itens.filter((i) => i.tom === t).length}</b>{t === "bom" ? "a favor" : t === "atencao" ? "pedem atenção" : "sem dado"}</li>
            ))}
          </ul>
        </div>
      </section>

      {grupos.map((g) => (
        <section key={g} className="rel-bloco">
          <h2>{g}</h2>
          <table>
            <tbody>
              {itens.filter((i) => i.grupo === g).map((i) => (
                <tr key={i.id}>
                  <td className="rel-sinal" data-tom={i.tom}>{sinal[i.tom]}</td>
                  <td><b>{i.frase}</b>{i.detalhe && <small>{i.detalhe}</small>}</td>
                  <td className="rel-data">{i.data}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}

      <section className="rel-bloco">
        <h2>Mobilidade</h2>
        <table>
          <thead><tr><th>Linha</th><th>Estação mais próxima</th><th>Abertura e fechamento</th><th>Intervalo na grade</th></tr></thead>
          <tbody>
            {place.linhas.map((l) => (
              <tr key={l.id}>
                <td><span className="selo-mini" style={{ background: l.cor, color: tintaSobre(l.cor) }}>{numeroDa(l.id)}</span>{nomeDa(l.id)}</td>
                <td>{est.station.properties.nome}, {n(Math.round(est.metros / 10) * 10)} m em linha reta{entorno?.aPe(est.station.geometry.coordinates as [number, number]) != null ? `, ${n(Math.round(entorno.aPe(est.station.geometry.coordinates as [number, number])! / 10) * 10)} m pelas ruas` : ""}</td>
                <td>{horarioOficial(l.id, est.station.properties.nome) ?? "consulte a operadora"}</td>
                <td>{l.min === l.max ? l.min : `${l.min} a ${l.max}`} min</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="rel-nota">Abertura e fechamento: {FONTE_HORARIOS}. Intervalo: GTFS da SPTrans, valor aproximado da grade, não da operação. Distância pelas ruas até a parada mais próxima da estação, não até o acesso.</p>
      </section>

      {entorno && entorno.proximos.length > 0 && (
        <section className="rel-bloco">
          <h2>A pé daqui</h2>
          <table>
            <tbody>
              {entorno.proximos.map((p) => (
                <tr key={p.tipo}><td>{p.nome || "sem nome no mapa"}</td><td>{categorias[p.tipo].um}</td><td>{p.minutos} min, {n(Math.round(p.metros / 10) * 10)} m</td></tr>
              ))}
            </tbody>
          </table>
          <p className="rel-nota">Rede de ruas do OpenStreetMap (ODbL) a 4,3 km/h. Não considera ladeira, calçada nem travessia. A existência e o funcionamento dos locais não foram conferidos no local.</p>
        </section>
      )}

      <section className="rel-bloco">
        <h2>Ocorrências registradas em volta</h2>
        {cel ? (
          <table>
            <thead><tr><th>Furto</th><th>Roubo</th><th>Furto de veículo</th><th>Lesão corporal dolosa</th></tr></thead>
            <tbody><tr>{[cel.furto, cel.roubo, cel.furto_veiculo, cel.lesao].map((v, k) => <td key={k} className="rel-num">{v === null ? "menos de 5" : n(v)}</td>)}</tr></tbody>
          </table>
        ) : <p>Sem registros com coordenada nesta área.</p>}
        <p className="rel-nota">SSP-SP, {periodo}, por mês estatístico. Boletins com coordenada dentro de um hexágono de cerca de 0,7 km² (H3 resolução 8). Registro não é vítima, há subnotificação, e áreas com muita circulação registram mais. Não diz se o lugar é seguro.{cel?.baixa_precisao ? " Atenção: boa parte dos registros desta área cai em poucos pontos repetidos, o que indica coordenada aproximada." : ""}</p>
      </section>

      {distrito && v25 && (
        <section className="rel-bloco rel-duas">
          <div>
            <h2>Preço de venda em {distrito.nome}</h2>
            <p className="rel-grande">R$ {n(v25[1])}<small> por m², mediana de {n(v25[0])} vendas em 2025</small></p>
            {c25 && <p>Cidade: R$ {n(c25[1])} por m². Diferença: {Math.round(((v25[1] - c25[1]) / c25[1]) * 100)}%.</p>}
            <p className="rel-nota">ITBI SP (itbisp.com, CC BY 4.0): preço declarado na compra, residencial, área construída do IPTU. Não é anúncio nem aluguel.</p>
          </div>
          <div>
            <Precos distrito={distrito.anos} cidade={cidade} />
            <p className="rel-legenda"><i className="distrito" /> {distrito.nome} <i className="cidade" /> cidade</p>
          </div>
        </section>
      )}

      <section className="rel-bloco rel-fontes">
        <h2>Fontes, datas e método</h2>
        <table>
          <tbody>
            <tr><td>Endereço</td><td>CNEFE/IBGE, base de 2024; posição pelo número da casa</td></tr>
            <tr><td>Ocorrências</td><td>SSP-SP, microdados de boletins, arquivos de 26/11/2026</td></tr>
            <tr><td>Inundação</td><td>Carta de suscetibilidade do IPT (2014), na base do SGB (2019). Tendência do terreno, não previsão</td></tr>
            <tr><td>Transporte</td><td>GTFS SPTrans de 29/11/2026; horários das estações do Metrô em 01/12/2026</td></tr>
            <tr><td>Comércio e serviços</td><td>OpenStreetMap, extrato de 29/11/2026</td></tr>
            <tr><td>Preço de venda</td><td>ITBI SP, vendas até 07/09/2026</td></tr>
          </tbody>
        </table>
        <p className="rel-nota">Estudo de uso interno: há fontes com licença de redistribuição ainda não confirmada. Sem dado não significa sem risco. Visite o lugar antes de decidir.</p>
      </section>
    </article>
  );
}
