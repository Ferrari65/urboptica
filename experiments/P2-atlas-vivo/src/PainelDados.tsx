/** Tela de dados: a cidade em números, sem o mapa disputando espaço. */
import { Calor } from "./Calor";
import type { Dados } from "./data";
import { Mobilidade } from "./Mobilidade";
import { Qualidade } from "./Qualidade";
import type { Base } from "./recomendar";
import { useEffect, useState } from "react";
import type { Alagamentos } from "./PainelAmbiente";
import { porAno, type Celulares } from "./celulares";
import { fonte } from "./fonte";
import { Grafico } from "./Grafico";
import type { Distrito, Serie } from "./imoveis";
import type { Area } from "./PainelSeguranca";
import { serieSomada, taxa, totalizar, variacao, type Seguranca } from "./seguranca";

type Aba = "qualidade" | "mobilidade" | "seguranca" | "imoveis" | "alagamento" | "ar";
interface Props { seg: Seguranca; areas: Map<string, Area>; alag: Alagamentos | null; onClose: () => void; onMes: (i: number) => void; data: Dados; base: Base; onEstacao: (lng: number, lat: number, nome: string) => void }

const n = (v: number) => v.toLocaleString("pt-BR");
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const reais = (v: number) => `R$ ${n(v)}`;

function Kpi({ rotulo, valor, delta, nota }: { rotulo: string; valor: string; delta?: number | null; nota: string }) {
  return (
    <li className="kpi">
      <span>{rotulo}</span>
      <strong>{valor}</strong>
      {delta !== undefined && delta !== null && (
        <em data-sobe={delta > 0}>{delta > 0 ? "▲" : "▼"} {Math.abs(delta).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</em>
      )}
      <small>{nota}</small>
    </li>
  );
}

interface Linha { nome: string; valor: number; delta: number | null; extra: string }

/** ranking com barra na própria linha, busca e ordenação */
function Ranking({ titulo, coluna, extra, linhas, formato = n }: { titulo: string; coluna: string; extra: string; linhas: Linha[]; formato?: (v: number) => string }) {
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<"valor" | "delta" | "nome">("valor");
  const [todas, setTodas] = useState(false);
  const maximo = Math.max(...linhas.map((l) => l.valor), 1);
  const filtradas = linhas
    .filter((l) => l.nome.toLowerCase().includes(busca.toLowerCase()))
    .sort((a, b) => (ordem === "nome" ? a.nome.localeCompare(b.nome) : ordem === "delta" ? (b.delta ?? -Infinity) - (a.delta ?? -Infinity) : b.valor - a.valor));
  const visiveis = todas || busca ? filtradas : filtradas.slice(0, 12);
  const cabecalho = (id: typeof ordem, texto: string) => (
    <th scope="col" aria-sort={ordem === id ? (id === "nome" ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => setOrdem(id)}>{texto}{ordem === id ? " ↓" : ""}</button>
    </th>
  );
  return (
    <section className="cartao-dados largo">
      <header>
        <h3>{titulo}</h3>
        <input type="search" placeholder="Filtrar pelo nome" aria-label="Filtrar pelo nome" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </header>
      <div className="rolagem">
        <table className="ranking">
          <thead>
            <tr>{cabecalho("nome", "Área")}{cabecalho("valor", coluna)}<th scope="col"><span className="sr">Proporção</span></th>{cabecalho("delta", "Variação")}<th scope="col">{extra}</th></tr>
          </thead>
          <tbody>
            {visiveis.map((l) => (
              <tr key={l.nome}>
                <th scope="row">{l.nome}</th>
                <td>{formato(l.valor)}</td>
                <td className="barra"><i style={{ width: `${(l.valor / maximo) * 100}%` }} /></td>
                <td data-sobe={(l.delta ?? 0) > 0}>{l.delta === null ? "—" : `${l.delta > 0 ? "+" : ""}${l.delta.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}</td>
                <td>{l.extra}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!busca && filtradas.length > 12 && <button type="button" className="mais-linhas" onClick={() => setTodas(!todas)}>{todas ? "Mostrar só as 12 primeiras" : `Mostrar as ${filtradas.length}`}</button>}
    </section>
  );
}

export function PainelDados({ seg, areas, alag, onClose, onMes, data, base, onEstacao }: Props) {
  const [aba, setAba] = useState<Aba>("mobilidade");
  const [precos, setPrecos] = useState<{ cidade: Serie; ultimo: string } | null>(null);
  const [distritos, setDistritos] = useState<Distrito[]>([]);
  const [cel, setCel] = useState<Celulares | null>(null);
  const [clima, setClima] = useState<{ ate: string; chuva_mm: Record<string, number>; pm25: Record<string, number> } | null>(null);
  useEffect(() => {
    const json = <T,>(f: string) => fetch(fonte(f)).then((r) => r.json() as Promise<T>);
    json<{ cidade: Serie; ultimo: string }>("imoveis.json").then(setPrecos).catch(() => undefined);
    json<{ features: { properties: Distrito }[] }>("distritos.geojson").then((g) => setDistritos(g.features.map((f) => f.properties))).catch(() => undefined);
    json<Celulares>("celulares.json").then(setCel).catch(() => undefined);
    json<{ ate: string; chuva_mm: Record<string, number>; pm25: Record<string, number> }>("clima.json").then(setClima).catch(() => undefined);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, []);

  const periodo = { fim: seg.meses.length - 1, tamanho: 12 };
  const ate = `${MESES[seg.meses.at(-1)![1] - 1]}/${seg.meses.at(-1)![0]}`;
  const anos = [...new Set(seg.meses.map(([a]) => a))].slice(-2);
  const porMes = (categorias: string[]) => {
    const serie = serieSomada(seg, null, categorias);
    return [...anos].reverse().map((ano, k) => ({
      nome: String(ano), apoio: k > 0,
      valores: MESES.map((_, m) => {
        const i = seg.meses.findIndex(([a, b]) => a === ano && b === m + 1);
        return i < 0 ? null : serie[i];
      }),
    }));
  };
  const celulares = cel ? porAno(cel, null) : null;
  const ano = "2025";
  const venda = precos?.cidade[ano];
  const antes = precos?.cidade[String(Number(ano) - 1)];

  return (
    <div className="dados" role="dialog" aria-modal="true" aria-label="Painel de dados">
      <header className="dados-topo">
        <h2>Dados da cidade</h2>
        <nav aria-label="Assunto">
          {([["mobilidade", "Mobilidade"], ["seguranca", "Segurança"], ["imoveis", "Imóveis"], ["alagamento", "Chuva e alagamento"], ["ar", "Ar"], ["qualidade", "Qualidade"]] as const).map(([id, nome]) => (
            <button key={id} type="button" aria-pressed={aba === id} onClick={() => setAba(id)}>{nome}</button>
          ))}
        </nav>
        <button type="button" className="voltar-mapa" onClick={onClose} autoFocus>Voltar ao mapa</button>
      </header>

      {aba === "qualidade" && <Qualidade />}
      {aba === "mobilidade" && <Mobilidade data={data} base={base} onEstacao={onEstacao} />}

      {aba === "seguranca" && (
        <div className="grade" key={aba}>
          <ul className="kpis">
            {[["furto", "Furtos"], ["roubo", "Roubos"], ["furto_veiculo", "Furtos de veículo"], ["roubo_veiculo", "Roubos de veículo"]].map(([c, nome]) => {
              const t = totalizar(seg, null, [c], periodo);
              return <Kpi key={c} rotulo={nome} valor={n(t.atual)} delta={variacao(t.atual, t.anterior)} nota={`12 meses até ${ate}`} />;
            })}
          </ul>
          <section className="cartao-dados"><Grafico titulo="Furtos por mês" tipo="linhas" rotulos={MESES} series={porMes(["furto"])} marcado={seg.meses.at(-1)![1] - 1} /></section>
          <section className="cartao-dados"><Grafico titulo="Roubos por mês" tipo="linhas" rotulos={MESES} series={porMes(["roubo"])} marcado={seg.meses.at(-1)![1] - 1} /></section>
          {celulares && (
            <>
              <section className="cartao-dados"><Grafico titulo="Celulares roubados (boletins; 2026 até outubro)" tipo="colunas" rotulos={celulares.map((a) => String(a.ano))} parcial={celulares.length - 1} series={[{ nome: "Roubos", valores: celulares.map((a) => a.roubo) }]} /></section>
              <section className="cartao-dados"><Grafico titulo="Celulares furtados (boletins; 2026 até outubro)" tipo="colunas" rotulos={celulares.map((a) => String(a.ano))} parcial={celulares.length - 1} series={[{ nome: "Furtos", valores: celulares.map((a) => a.furto) }]} /></section>
            </>
          )}
          <section className="cartao-dados largo">
            <h3>Quando cada tipo de ocorrência pesa mais</h3>
            <p className="sub">Últimos 12 meses, cidade inteira. Clique num mês para ver o mapa daquele mês. A cor compara os meses de cada linha.</p>
            <Calor seg={seg} marcado={null} onMes={onMes} />
          </section>
          <Ranking titulo={`Furtos e roubos por área de delegacia, 12 meses até ${ate}`} coluna="Registros" extra="Por 100 mil moradores"
            linhas={[...areas].map(([id, a]) => {
              const t = totalizar(seg, id, ["furto", "roubo"], periodo);
              const tx = taxa(t.atual, a.moradores);
              return { nome: a.nome, valor: t.atual, delta: variacao(t.atual, t.anterior), extra: tx === null ? "poucos moradores" : n(Math.round(tx)) };
            })} />
          <p className="ressalva">Registros não são vítimas, e áreas com muita circulação registram mais. A ordem da tabela não é ranking de segurança.</p>
        </div>
      )}

      {aba === "imoveis" && precos && venda && (
        <div className="grade" key={aba}>
          <ul className="kpis">
            <Kpi rotulo="Preço mediano do m²" valor={reais(venda[1])} delta={antes ? ((venda[1] - antes[1]) / antes[1]) * 100 : null} nota={`vendas de ${ano}`} />
            <Kpi rotulo="Imóveis vendidos" valor={n(venda[0])} delta={antes ? ((venda[0] - antes[0]) / antes[0]) * 100 : null} nota={`residenciais em ${ano}`} />
            <Kpi rotulo="Valor mediano da venda" valor={reais(venda[3])} delta={antes ? ((venda[3] - antes[3]) / antes[3]) * 100 : null} nota="valor declarado" />
            <Kpi rotulo="m² corrigido pela inflação" valor={reais(venda[2])} delta={antes ? ((venda[2] - antes[2]) / antes[2]) * 100 : null} nota="comparável entre anos" />
          </ul>
          {([["Preço do m², valor da época e corrigido", 1, 2], ["Imóveis vendidos por ano", 0, null]] as const).map(([titulo, a, b]) => {
            const lista = Object.keys(precos.cidade).sort();
            return (
              <section key={titulo} className="cartao-dados">
                <Grafico titulo={titulo} tipo={b === null ? "colunas" : "linhas"} rotulos={lista} parcial={lista.length - 1} marcado={lista.indexOf(ano)}
                  formato={b === null ? n : reais}
                  series={[{ nome: b === null ? "Vendas" : "Da época", valores: lista.map((x) => precos.cidade[x][a]) },
                    ...(b === null ? [] : [{ nome: "Corrigido", apoio: true, valores: lista.map((x) => precos.cidade[x][b]) }])]} />
              </section>
            );
          })}
          <Ranking titulo={`Preço do m² por distrito, ${ano}`} coluna="R$ por m²" extra="Vendas" formato={reais}
            linhas={distritos.flatMap((d) => {
              const v = d.anos[ano];
              const a = d.anos[String(Number(ano) - 1)];
              return v ? [{ nome: d.nome, valor: v[1], delta: a ? ((v[1] - a[1]) / a[1]) * 100 : null, extra: n(v[0]) }] : [];
            })} />
          <p className="ressalva">Preço declarado na compra (ITBI), não é anúncio nem aluguel. Distrito com menos de 10 vendas fica fora. Fonte: itbisp.com, CC BY 4.0.</p>
        </div>
      )}

      {aba === "alagamento" && alag && (() => {
        const lista = Object.keys(alag.anos);
        const fechado = lista.filter((a) => a !== alag.ultimo.slice(0, 4));
        const media = Math.round(fechado.reduce((s, a) => s + alag.anos[a], 0) / fechado.length);
        const atual = fechado.at(-1)!;
        return (
          <div className="grade" key={aba}>
            <ul className="kpis">
              <Kpi rotulo={`Registros em ${atual}`} valor={n(alag.anos[atual])} nota="último ano completo" />
              <Kpi rotulo="Média anual" valor={n(media)} nota={`${fechado[0]} a ${atual}`} />
              <Kpi rotulo={`Registros em ${lista.at(-1)}`} valor={n(alag.anos[lista.at(-1)!])} nota="ano incompleto" />
              <Kpi rotulo="Setores de risco" valor={n(alag.setores)} nota="mapeados em campo" />
            </ul>
            <section className="cartao-dados largo">
              <Grafico largo titulo="Pontos de alagamento por ano" tipo="colunas" rotulos={lista} series={[{ nome: "Registros", valores: lista.map((a) => alag.anos[a]) }]}
                parcial={lista.length - 1} referencia={{ valor: media, nome: `média ${n(media)}` }} marcado={lista.indexOf(atual)} />
            </section>
            {clima && ["2025", "2026"].map((a) => (
              <section key={a} className="cartao-dados">
                <Grafico titulo={`Chuva estimada por mês, ${a} (mm)`} tipo="colunas" rotulos={MESES}
                  series={[{ nome: "mm", valores: MESES.map((_, i) => clima.chuva_mm[`${a}-${String(i + 1).padStart(2, "0")}`] ?? null) }]}
                  parcial={a === clima.ate.slice(0, 4) ? Number(clima.ate.slice(5, 7)) - 1 : undefined}
                  marcado={a === clima.ate.slice(0, 4) ? Number(clima.ate.slice(5, 7)) - 1 : 0} />
              </section>
            ))}
            {clima && <p className="ressalva">Chuva: reanálise ERA5 via Open-Meteo (CC BY 4.0), estimativa de modelo para o centro da cidade até {clima.ate.split("-").reverse().join("/")}. Não é leitura de pluviômetro.</p>}
            <p className="ressalva">CGE. Depende de quanto choveu e de onde se observa. Rua sem registro não está livre de alagamento.</p>
          </div>
        );
      })()}

      {aba === "ar" && clima && (() => {
        const meses = Object.keys(clima.pm25);
        const ultimos = meses.slice(-12);
        const media = ultimos.reduce((x, m) => x + clima.pm25[m], 0) / ultimos.length;
        const anos = [...new Set(meses.map((m) => m.slice(0, 4)))].slice(-2).reverse();
        return (
          <div className="grade" key={aba}>
            <ul className="kpis">
              <Kpi rotulo="PM2,5 médio, 12 meses" valor={`${media.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} µg/m³`} nota="estimativa de modelo" />
              <Kpi rotulo="Referência anual da OMS" valor="5 µg/m³" nota="diretriz de 2021" />
            </ul>
            <section className="cartao-dados largo">
              <Grafico largo titulo="Partículas finas (PM2,5) por mês, µg/m³" tipo="linhas" rotulos={MESES}
                series={anos.map((a, k) => ({ nome: a, apoio: k > 0, valores: MESES.map((_, i) => clima.pm25[`${a}-${String(i + 1).padStart(2, "0")}`] ?? null) }))}
                marcado={Number(clima.ate.slice(5, 7)) - 1} referencia={{ valor: 5, nome: "OMS 5" }} />
            </section>
            <p className="ressalva">Modelo atmosférico CAMS via Open-Meteo (CC BY 4.0), um ponto no centro: não mostra diferença entre bairros e não é medição da CETESB.</p>
          </div>
        );
      })()}
    </div>
  );
}
