/**
 * Linhas para evolução, colunas para contagens. Eixo em zero, grade discreta, valor ao apontar
 * (mouse, toque ou setas), legenda com duas séries ou mais e tabela sempre disponível.
 */
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { curto, marcas } from "./eixo";

export interface Serie { nome: string; valores: (number | null)[]; apoio?: boolean }

interface Props {
  titulo: string;
  tipo: "linhas" | "colunas";
  rotulos: string[];
  series: Serie[];
  /** posição destacada, como o ano escolhido */
  marcado?: number;
  onEscolher?: (i: number) => void;
  /** última posição incompleta: desenhada vazada */
  parcial?: number;
  referencia?: { valor: number; nome: string };
  formato?: (v: number) => string;
  /** desenho mais largo, para cartões que ocupam a linha toda */
  largo?: boolean;
}

const M = { e: 46, d: 12, t: 12, b: 24 };

export function Grafico({ titulo, tipo, rotulos, series, marcado, onEscolher, parcial, referencia, formato = (v) => v.toLocaleString("pt-BR"), largo = false }: Props) {
  const L = largo ? 900 : 340;
  const A = largo ? 220 : 170;
  const [sobre, setSobre] = useState<number | null>(null);
  const n = rotulos.length;
  const eixo = marcas(Math.max(referencia?.valor ?? 0, ...series.flatMap((s) => s.valores.map((v) => v ?? 0))));
  const topo = eixo[eixo.length - 1];
  const largura = L - M.e - M.d;
  const passo = largura / n;
  const x = (i: number) => M.e + passo * (i + 0.5);
  const y = (v: number) => M.t + (A - M.t - M.b) * (1 - v / topo);
  const foco = sobre ?? marcado ?? n - 1;
  const cada = Math.ceil(n / (largo ? 14 : 7));

  const apontar = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((((e.clientX - r.left) / r.width) * L - M.e) / passo);
    setSobre(i >= 0 && i < n ? i : null);
  };
  const teclar = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") setSobre(Math.max(0, foco - 1));
    else if (e.key === "ArrowRight") setSobre(Math.min(n - 1, foco + 1));
    else if (e.key === "Enter" && onEscolher) onEscolher(foco);
    else return;
    e.preventDefault();
  };
  const leitura = `${rotulos[foco]}: ${series.map((s) => `${series.length > 1 ? `${s.nome} ` : ""}${s.valores[foco] === null || s.valores[foco] === undefined ? "sem dado" : formato(s.valores[foco]!)}`).join("; ")}`;

  return (
    <figure className="grafico2">
      <figcaption>{titulo}</figcaption>
      {series.length > 1 && (
        <ul className="chaves-grafico">
          {series.map((s) => <li key={s.nome}><i className={s.apoio ? "apoio" : ""} />{s.nome}</li>)}
        </ul>
      )}
      <p className="lendo" aria-live="polite">{leitura}{parcial === foco ? " (incompleto)" : ""}</p>
      <svg viewBox={`0 0 ${L} ${A}`} tabIndex={0} role="img" aria-label={`${titulo}. Use as setas para percorrer.`}
        onPointerMove={apontar} onPointerDown={apontar} onPointerLeave={() => setSobre(null)} onKeyDown={teclar}
        onClick={() => sobre !== null && onEscolher?.(sobre)}>
        {eixo.map((v) => (
          <g key={v}>
            <line className="grade" x1={M.e} x2={L - M.d} y1={y(v)} y2={y(v)} />
            <text className="marca-y" x={M.e - 6} y={y(v) + 3.5}>{curto(v)}</text>
          </g>
        ))}
        <rect className="faixa-foco" x={x(foco) - passo / 2} y={M.t} width={passo} height={A - M.t - M.b} />
        {tipo === "colunas" && series[0].valores.map((v, i) => v !== null && (
          <rect key={i} className={`coluna${i === foco ? " ativa" : ""}${i === parcial ? " parcial" : ""}`}
            x={x(i) - Math.min(20, passo - 2) / 2} y={y(v)} width={Math.min(20, passo - 2)} height={Math.max(0, A - M.b - y(v))} rx={2.5}
            style={{ animationDelay: `${i * 18}ms` }} />
        ))}
        {tipo === "linhas" && series.map((s) => {
          let caneta = false;
          const d = s.valores.map((v, i) => {
            if (v === null || v === undefined) {
              caneta = false;
              return "";
            }
            const trecho = `${caneta ? "L" : "M"}${x(i)} ${y(v)}`;
            caneta = true;
            return trecho;
          }).join("");
          const atual = s.valores[foco];
          return (
            <g key={s.nome} className={s.apoio ? "serie apoio" : "serie"}>
              <path d={d} pathLength={1} />
              {atual !== null && atual !== undefined && <circle className={foco === parcial ? "parcial" : ""} cx={x(foco)} cy={y(atual)} r={4.5} />}
            </g>
          );
        })}
        {referencia && (
          <g className="referencia">
            <line x1={M.e} x2={L - M.d} y1={y(referencia.valor)} y2={y(referencia.valor)} />
            <text x={L - M.d} y={y(referencia.valor) - 4}>{referencia.nome}</text>
          </g>
        )}
        {rotulos.map((r, i) => (i % cada === 0 ? <text key={i} className="marca-x" x={x(i)} y={A - 7}>{r}</text> : null))}
      </svg>
      <details className="tabela-grafico">
        <summary>Ver os números</summary>
        <table>
          <thead><tr><th scope="col">Período</th>{series.map((s) => <th key={s.nome} scope="col">{s.nome}</th>)}</tr></thead>
          <tbody>
            {rotulos.map((r, i) => (
              <tr key={i}><th scope="row">{r}</th>{series.map((s) => <td key={s.nome}>{s.valores[i] === null || s.valores[i] === undefined ? "—" : formato(s.valores[i]!)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
