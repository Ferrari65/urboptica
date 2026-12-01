/** Mobilidade: grade programada das linhas e alcance de cada estação, sem fingir tempo real. */
import { useEffect, useMemo, useState } from "react";
import type { Dados } from "./data";
import { fonte } from "./fonte";
import { metros } from "./geo.ts";
import { Grafico } from "./Grafico";
import { nomeDa, numeroDa, tintaSobre } from "./linhas";
import { celulaDe, minutosEntre, type Base } from "./recomendar";

interface Grade { fonte: string; trilho: Record<string, { cor: string; intervalo: (number | null)[] }>; onibus: { partidas_por_hora: number[]; linhas: number } }

const HORAS = Array.from({ length: 24 }, (_, h) => `${h}h`);
/** classes de espera fixas, as mesmas em toda a tabela */
const espera = (m: number | null) => (m === null ? "fora" : m <= 3 ? "a" : m <= 6 ? "b" : m <= 12 ? "c" : "d");

export function Mobilidade({ data, base, onEstacao }: { data: Dados; base: Base; onEstacao: (lng: number, lat: number, nome: string) => void }) {
  const [grade, setGrade] = useState<Grade | null>(null);
  const [limite, setLimite] = useState(30);
  useEffect(() => {
    fetch(fonte("mobilidade.json")).then((r) => r.json() as Promise<Grade>).then(setGrade).catch(() => setGrade(null));
  }, []);

  // que parte da cidade cada estação alcança em até X minutos de transporte público
  const alcance = useMemo(() => {
    if (!base.tempos) return [];
    const total = base.celulas.length;
    const vistas = new Set<string>();
    return data.stations.features.flatMap((s) => {
      const nome = s.properties.nome;
      if (vistas.has(nome)) return [];
      vistas.add(nome);
      const [lng, lat] = s.geometry.coordinates as [number, number];
      const origem = celulaDe(base, lng, lat);
      // estação fora do município não tem área de origem própria na matriz
      const c = base.porH3.get(origem)!;
      if (metros([lng, lat], [c.lng, c.lat]) > 900) return [];
      let n = 0;
      for (const c of base.celulas) {
        const m = minutosEntre(base, origem, c.h3);
        if (m !== null && m <= limite) n++;
      }
      return [{ nome, lng, lat, parte: (n / total) * 100 }];
    }).sort((a, b) => b.parte - a.parte);
  }, [data, base, limite]);

  if (!grade) return <p className="sub">Faltam os dados de mobilidade. Rode build_mobilidade.py.</p>;
  const pico = grade.onibus.partidas_por_hora[7];
  const madrugada = grade.onibus.partidas_por_hora[3];
  const linhas = Object.entries(grade.trilho);
  const melhores = alcance.slice(0, 12);
  const piores = alcance.slice(-5).reverse();

  return (
    <div className="grade">
      <ul className="kpis">
        <li className="kpi"><span>Linhas de metrô e trem</span><strong>{linhas.length}</strong><small>na grade programada</small></li>
        <li className="kpi"><span>Linhas de ônibus</span><strong>{grade.onibus.linhas.toLocaleString("pt-BR")}</strong><small>com horário em dia útil</small></li>
        <li className="kpi"><span>Partidas de ônibus às 7h</span><strong>{pico.toLocaleString("pt-BR")}</strong><small>em uma hora, cidade inteira</small></li>
        <li className="kpi"><span>Às 3h da manhã</span><strong>{madrugada.toLocaleString("pt-BR")}</strong><small>{Math.round((madrugada / pico) * 100)}% do pico</small></li>
      </ul>

      <section className="cartao-dados largo">
        <h3>De quanto em quanto tempo passa o trem, por hora do dia</h3>
        <p className="sub">Menor intervalo programado em dia útil, em minutos. Célula riscada: sem serviço naquela hora. É a grade publicada no GTFS, não o que acontece na plataforma; valores como 1 minuto na Linha 1 vêm assim do arquivo e podem não refletir a operação.</p>
        <div className="rolagem">
          <table className="calor grade-horas">
            <thead><tr><th scope="col">Linha</th>{HORAS.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>
              {linhas.map(([id, l]) => (
                <tr key={id}>
                  <th scope="row"><span className="selo-mini" style={{ background: l.cor, color: tintaSobre(l.cor) }}>{numeroDa(id)}</span>{nomeDa(id).replace(/^Linha \d+ /, "")}</th>
                  {l.intervalo.map((m, h) => <td key={h} data-c={espera(m)} title={`${nomeDa(id)}, ${h}h: ${m === null ? "sem serviço" : `a cada ${m} min`}`}>{m === null ? "" : Math.round(m)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="escala-matriz"><li data-c="a">até 3 min</li><li data-c="b">4 a 6</li><li data-c="c">7 a 12</li><li data-c="d">mais de 12</li><li data-c="fora">sem serviço</li></ul>
      </section>

      <section className="cartao-dados largo">
        <Grafico titulo="Partidas de ônibus programadas por hora, cidade inteira" tipo="colunas" rotulos={HORAS}
          series={[{ nome: "Partidas", valores: grade.onibus.partidas_por_hora }]} marcado={7} />
        <p className="sub">Soma das partidas previstas de todas as linhas. Mostra quando a rede encolhe, não quanto o ônibus atrasa.</p>
      </section>

      {alcance.length > 0 && (
        <section className="cartao-dados largo">
          <header>
            <h3>Que parte da cidade cada estação alcança</h3>
            <label className="sub">em até{" "}
              <select value={limite} onChange={(e) => setLimite(Number(e.target.value))}>{[20, 30, 45].map((m) => <option key={m} value={m}>{m} min</option>)}</select>
            </label>
          </header>
          <p className="sub">Percentual das áreas da cidade alcançáveis por transporte público, saída às 8h. Clique para ver a estação no mapa.</p>
          <ol className="alcance">
            {melhores.map((e) => (
              <li key={e.nome}>
                <button type="button" onClick={() => onEstacao(e.lng, e.lat, `Estação ${e.nome}`)}>
                  <span>{e.nome}</span><i style={{ width: `${e.parte / melhores[0].parte * 100}%` }} /><b>{e.parte.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%</b>
                </button>
              </li>
            ))}
          </ol>
          <p className="sub">Menos alcance: {piores.map((e) => `${e.nome} (${Math.round(e.parte)}%)`).join(", ")}.</p>
        </section>
      )}
      <p className="ressalva">{grade.fonte}. Não há posição de veículo em tempo real: exige a chave da API Olho Vivo da SPTrans, ainda não cadastrada.</p>
    </div>
  );
}
