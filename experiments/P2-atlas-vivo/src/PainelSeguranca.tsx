import { Calor } from "./Calor";
import { Grafico } from "./Grafico";
import { BlocoCelulares } from "./BlocoCelulares";
import { Numero } from "./Numero";
import { useState } from "react";
import { mes } from "./data";
import { serieSomada, taxa, totalizar, variacao, type Periodo, type Seguranca } from "./seguranca";

export interface Area { id: string; nome: string; moradores: number | null }
export type Medida = "total" | "taxa" | "variacao";

interface Props {
  dados: Seguranca;
  areas: Map<string, Area>;
  categorias: string[];
  periodo: Periodo;
  medida: Medida;
  selecionadas: string[];
  onCategorias: (c: string[]) => void;
  onPeriodo: (p: Periodo) => void;
  onMedida: (m: Medida) => void;
  onLimpar: () => void;
}

const n = (v: number) => v.toLocaleString("pt-BR");
const pct = (v: number | null) =>
  v === null ? "sem comparação" : `${v > 0 ? "▲ +" : v < 0 ? "▼ " : ""}${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const FAIXAS = ["0h–6h", "6h–12h", "12h–18h", "18h–24h", "sem hora"];

function Barras({ rotulos, valores, titulo }: { rotulos: string[]; valores: number[]; titulo: string }) {
  const max = Math.max(...valores, 1);
  const total = valores.reduce((a, b) => a + b, 0) || 1;
  return (
    <figure className="grafico">
      <figcaption>{titulo}</figcaption>
      <ul className="horizontais">
        {rotulos.map((r, i) => (
          <li key={r}>
            <span>{r}</span>
            <i style={{ width: `${(valores[i] / max) * 100}%` }} />
            <em>{Math.round((valores[i] / total) * 100)}%</em>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export function PainelSeguranca(p: Props) {
  const { dados, categorias, periodo, selecionadas } = p;
  const [cheia, setCheia] = useState(false);
  const alvos = selecionadas.length ? selecionadas : [null];
  const totais = alvos.map((a) => totalizar(dados, a, categorias, periodo));
  const principal = totais[0];
  const serie = serieSomada(dados, alvos[0], categorias);
  const anosDaSerie = [...new Set(dados.meses.map(([a]) => a))];
  const soma = (campo: "dias" | "faixas", tamanho: number) =>
    categorias.reduce((acc, c) => {
      const v = dados.cidade[c]?.[campo];
      return v ? acc.map((x, i) => x + v[i]) : acc;
    }, new Array<number>(tamanho).fill(0));
  const dias = soma("dias", 7);
  const faixas = soma("faixas", 5);
  const nomeDa = (a: string | null) => (a === null ? "Cidade inteira" : (p.areas.get(a)?.nome ?? a));
  const fora = [...new Set(totais.flatMap((t) => t.fora))].map((c) => dados.categorias[c].nome.toLowerCase());
  const maxCat = Math.max(...Object.keys(dados.categorias).map((c) => totalizar(dados, alvos[0], [c], periodo).atual), 1);

  return (
    <article className={cheia ? "painel-cheio" : ""}>
      <div className="destaque">
        <p>Segurança pública</p>
        <h2>{nomeDa(alvos[0])}</h2>
        <strong><Numero valor={principal.atual} /></strong>
        <small>
          registros de {periodo.tamanho > 1 && `${mes(dados.meses[periodo.fim - periodo.tamanho + 1])} a `}{mes(dados.meses[periodo.fim])} ·{" "}
          {pct(variacao(principal.atual, principal.anterior))} sobre o ano anterior
        </small>
      </div>
      <p className="leitura">
        {(() => {
          const v = variacao(principal.atual, principal.anterior);
          const maior = categorias.map((c) => [dados.categorias[c].nome.toLowerCase(), totalizar(dados, alvos[0], [c], periodo).atual] as const)
            .sort((a, b) => b[1] - a[1])[0];
          const onde = alvos[0] === null ? "Na cidade" : "Nesta área";
          const mudou = v === null ? "não há base para comparar com o ano anterior" : Math.abs(v) < 5 ? "ficaram praticamente estáveis" : `${v > 0 ? "subiram" : "caíram"} ${Math.abs(v).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%`;
          return `${onde}, os registros escolhidos ${mudou}. A categoria que mais pesa é ${maior[0]} (${n(maior[1])}).`;
        })()}
      </p>
      <button type="button" className="expandir" aria-pressed={cheia} onClick={() => setCheia(!cheia)}>
        {cheia ? "Voltar ao mapa" : "Tela inteira"}
      </button>
      <p className="sub">
        {selecionadas.length ? "Clique em outra área do mapa para comparar (até 3)." : "Clique numa área do mapa para ver os números dela."}
        {selecionadas.length > 0 && <button type="button" className="ajustar" onClick={p.onLimpar}>Ver a cidade</button>}
      </p>

      <details className="recolhe" open={cheia || undefined}>
        <summary>Mudar período e cor do mapa</summary>
      <div className="filtros">
        <label>Período
          <select value={periodo.tamanho} onChange={(e) => p.onPeriodo({ ...periodo, tamanho: Number(e.target.value) })}>
            {[1, 3, 6, 12].filter((t) => t <= periodo.fim + 1).map((t) => <option key={t} value={t}>{t} {t === 1 ? "mês" : "meses"}</option>)}
          </select>
        </label>
        <label>Até
          <select value={periodo.fim} onChange={(e) => p.onPeriodo({ ...periodo, fim: Number(e.target.value) })}>
            {dados.meses.map((m, i) => (i >= periodo.tamanho - 1 ? <option key={i} value={i}>{mes(m)}</option> : null))}
          </select>
        </label>
        <label>Cor no mapa
          <select value={p.medida} onChange={(e) => p.onMedida(e.target.value as Medida)}>
            <option value="total">Total de registros</option>
            <option value="taxa">Por 100 mil moradores</option>
            <option value="variacao">Alta ou queda</option>
          </select>
        </label>
      </div>

      </details>

      {selecionadas.length > 0 && (
        <table>
          <thead><tr><th scope="col">Área</th><th scope="col">Registros</th><th scope="col">Por 100 mil</th><th scope="col">Variação</th></tr></thead>
          <tbody>
            {[...selecionadas, null].map((a) => {
              const t = totalizar(dados, a, categorias, periodo);
              const tx = a === null ? null : taxa(t.atual, p.areas.get(a)?.moradores ?? null);
              return (
                <tr key={a ?? "cidade"}>
                  <th scope="row">{nomeDa(a)}</th>
                  <td>{n(t.atual)}</td>
                  <td>{a === null ? "—" : tx === null ? "poucos moradores" : n(Math.round(tx))}</td>
                  <td>{pct(variacao(t.atual, t.anterior))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {selecionadas.length > 0 && (
        <p className="sub">Taxa por morador: quem só passa pela área não conta no divisor, então bairros de trabalho e comércio parecem piores.</p>
      )}

      <details className="recolhe" open={cheia || undefined}>
        <summary>Ver categorias, meses e horários</summary>
      <div className="graficos">
        <figure className="grafico">
          <figcaption>Categorias (clique para ligar e desligar)</figcaption>
          <ul className="categorias">
            {Object.entries(dados.categorias).sort(([a], [b]) => totalizar(dados, alvos[0], [b], periodo).atual - totalizar(dados, alvos[0], [a], periodo).atual).map(([id, c]) => {
              const t = totalizar(dados, alvos[0], [id], periodo);
              const ligada = categorias.includes(id);
              return (
                <li key={id}>
                  <button type="button" aria-pressed={ligada} onClick={() => {
                    const novas = ligada ? categorias.filter((x) => x !== id) : [...categorias, id];
                    if (novas.length) p.onCategorias(novas);
                  }}>
                    <span>{c.nome}</span>
                    <i style={{ width: `${(t.atual / maxCat) * 100}%` }} />
                    <em>{t.fora.length ? "omitido" : n(t.atual)}</em>
                  </button>
                </li>
              );
            })}
          </ul>
        </figure>

        <Grafico titulo="Mês a mês, comparado ao ano anterior" tipo="linhas" rotulos={MESES_CURTOS} marcado={dados.meses.at(-1)![1] - 1}
          series={anosDaSerie.slice(-2).reverse().map((ano, k) => ({
            nome: String(ano), apoio: k > 0,
            valores: MESES_CURTOS.map((_, m) => {
              const i = dados.meses.findIndex(([a, b]) => a === ano && b === m + 1);
              return i < 0 ? null : serie[i];
            }),
          }))} />

        <Grafico titulo="Por dia da semana (cidade, 12 meses)" tipo="colunas" rotulos={DIAS} series={[{ nome: "Registros", valores: dias }]} marcado={dias.indexOf(Math.max(...dias))} />
        <Barras titulo="Horário (cidade, 12 meses)" rotulos={FAIXAS} valores={faixas} />
      </div>

      </details>

      <details className="recolhe" open={cheia || undefined}>
        <summary>Mapa de calor: categoria por mês</summary>
        <p className="sub">Cidade inteira. Clique num mês: o mapa mostra só aquele mês. A cor compara os meses de cada linha.</p>
        <Calor seg={dados} marcado={periodo.tamanho === 1 ? periodo.fim : null} onMes={(i) => p.onPeriodo(periodo.tamanho === 1 && periodo.fim === i ? { fim: dados.meses.length - 1, tamanho: 12 } : { fim: i, tamanho: 1 })} />
      </details>
      <BlocoCelulares area={alvos[0]} nome={nomeDa(alvos[0])} />

      {fora.length > 0 && <p className="aviso">Fora desta soma, por privacidade ou falta de série: {fora.join(", ")}.</p>}
      <details className="metodo">
        <summary>Como ler estes números</summary>
        <p>Cada área é a circunscrição de uma delegacia. Os números são registros de ocorrência, não vítimas, e nem todo crime é registrado.</p>
        <p>Centro, estações, estádios e shoppings recebem muita gente de fora: a taxa por morador fica inflada ali.</p>
        <p>
          {dados.semPoligono.circunscricoes} delegacias, com {dados.semPoligono.registros_pct.toLocaleString("pt-BR")}% dos
          registros, não têm área desenhada: entram no total da cidade, não no mapa.
        </p>
        <p>Dados históricos, não são ao vivo. Fonte: SSP-SP. Áreas e moradores: dadoscrimesp (CC BY-SA 4.0), Censo 2022. O celular aparece à parte, no quadro acima.</p>
      </details>
    </article>
  );
}
