import { fonte } from "./fonte";
import { useEffect, useState } from "react";

interface Dados {
  referencia: string;
  url: string;
  cidade: { m2: number; var12: number };
  bairros: { bairro: string; m2: number; var12: number }[];
}

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
// -0.0 do informe vira "0%"
const pct = (v: number) => `${v > 0 ? "+" : ""}${(v || 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

export function Aluguel() {
  const [dados, setDados] = useState<Dados | null>(null);
  const [area, setArea] = useState(40);
  const [orcamento, setOrcamento] = useState(2500);

  useEffect(() => {
    fetch(fonte("aluguel.json"))
      .then((r) => (r.ok && r.headers.get("content-type")?.includes("json") ? (r.json() as Promise<Dados>) : null))
      .then(setDados)
      .catch(() => setDados(null));
  }, []);

  if (!dados) return <p className="sub">Aluguel de referência indisponível. Rode build_rent.py.</p>;
  const linhas = [{ bairro: "Média da cidade", ...dados.cidade }, ...dados.bairros];

  return (
    <section aria-label="Aluguel de referência">
      <h3>Aluguel de referência</h3>
      <label className="faixa">
        <span>Tamanho <b>{area} m²</b></span>
        <input type="range" min={20} max={120} step={5} value={area} onChange={(e) => setArea(Number(e.target.value))} />
      </label>
      <label className="faixa">
        <span>Orçamento <b>{reais(orcamento)}</b></span>
        <input type="range" min={1000} max={10000} step={250} value={orcamento} onChange={(e) => setOrcamento(Number(e.target.value))} />
      </label>
      <table className="aluguel">
        <thead>
          <tr><th scope="col">Bairro</th><th scope="col">Por mês</th><th scope="col">12 meses</th></tr>
        </thead>
        <tbody>
          {linhas.map((l) => {
            const mensal = l.m2 * area;
            const cabe = mensal <= orcamento;
            return (
              <tr key={l.bairro} data-cabe={cabe}>
                <th scope="row">{l.bairro}</th>
                <td>{reais(mensal)}<span className="sr">{cabe ? ", cabe no orçamento" : ", acima do orçamento"}</span></td>
                <td>{pct(l.var12)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="fonte">
        Destaque: cabe no orçamento. Estimativa = preço médio por m² anunciado × tamanho, sem condomínio e IPTU; o valor
        negociado pode ser outro. <a href={dados.url} target="_blank" rel="noreferrer">Índice FipeZAP, {dados.referencia}</a>,
        apartamentos. A Fipe divulga só estes bairros, e eles ainda não entram na nota do mapa.
      </p>
    </section>
  );
}
