/** Escala em degraus: as cores lado a lado e o limite escrito entre elas. */
import { useArrastar } from "./arrastar";

export function Legenda({ titulo, cores, limites, semDado, nota, extremos = ["menos", "mais"] }: {
  titulo: string;
  cores: string[];
  /** valores que separam as classes: um a menos que as cores */
  limites: string[];
  semDado?: string;
  nota: string;
  extremos?: [string, string];
}) {
  const { caixa, alca } = useArrastar("legenda");
  return (
    <section ref={caixa} className="legenda escala" aria-label="Como ler o mapa">
      <span className="alca-mover" aria-hidden {...alca} />
      <b>{titulo}</b>
      <div className="degraus" aria-hidden>
        {cores.map((c, i) => <i key={i} style={{ background: c, animationDelay: `${i * 70}ms` }} />)}
      </div>
      <div className="marcas" aria-hidden>{limites.map((v, i) => <span key={i} style={{ left: `${((i + 1) / cores.length) * 100}%` }}>{v}</span>)}</div>
      <div className="extremos" aria-hidden><span>{extremos[0]}</span><span>{extremos[1]}</span></div>
      <ol className="sr">
        {cores.map((_, i) => (
          <li key={i}>{i === 0 ? `menos de ${limites[0]}` : i === cores.length - 1 ? `${limites[i - 1]} ou mais` : `de ${limites[i - 1]} até menos de ${limites[i]}`}</li>
        ))}
      </ol>
      {semDado && <p className="semdado"><i className="hachurado" />{semDado}</p>}
      <details className="nota" open={innerWidth > 860 || undefined}>
        <summary>Como ler</summary>
        <p className="sub">{nota}</p>
      </details>
    </section>
  );
}
