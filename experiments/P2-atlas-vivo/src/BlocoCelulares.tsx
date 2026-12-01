import { useEffect, useState } from "react";
import { porAno, type Celulares } from "./celulares";
import { fonte } from "./fonte";

const n = (v: number | null) => (v === null ? "omitido" : v.toLocaleString("pt-BR"));

export function BlocoCelulares({ area, nome }: { area: string | null; nome: string }) {
  const [dados, setDados] = useState<Celulares | null>(null);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    fetch(fonte("celulares.json")).then((r) => r.json() as Promise<Celulares>).then(setDados).catch(() => setFalhou(true));
  }, []);
  if (falhou) return <p className="sub">Dados de celulares indisponíveis. Rode build_phones.py.</p>;
  if (!dados) return null;
  const anos = porAno(dados, area);
  return (
    <section className="celulares">
      <h3>Celulares roubados e furtados</h3>
      {anos ? (
        <table>
          <caption className="sr">{nome}: boletins por ano</caption>
          <thead><tr><th scope="col">{nome}</th>{anos.map((a) => <th key={a.ano} scope="col">{a.ano === 2026 ? "2026 até out." : a.ano}</th>)}</tr></thead>
          <tbody>
            <tr><th scope="row">Roubo</th>{anos.map((a) => <td key={a.ano}>{n(a.roubo)}</td>)}</tr>
            <tr><th scope="row">Furto</th>{anos.map((a) => <td key={a.ano}>{n(a.furto)}</td>)}</tr>
          </tbody>
        </table>
      ) : <p className="sub">Sem dado para esta área. Não significa que não haja ocorrências.</p>}
      <p className="fonte">
        SSP-SP, boletins com celular entre os itens. Esses boletins também estão nos totais de furto e roubo: não some.
        2026 vai só até outubro: não compare com anos inteiros.
      </p>
    </section>
  );
}
