import { distancia } from "./data";
import { tiposRaio, type NoRaio } from "./raio";

export const RAIOS = [250, 500, 750, 1000, 2000, 3000, 5000];

interface Props {
  raio: number;
  dentro: NoRaio[];
  ocultos: Set<string>;
  onRaio: (r: number) => void;
  onOcultos: (s: Set<string>) => void;
  onAbrir: (n: NoRaio) => void;
}

export function PainelRaio({ raio, dentro, ocultos, onRaio, onOcultos, onAbrir }: Props) {
  const contagem = new Map<string, number>();
  for (const n of dentro) contagem.set(n.local[0], (contagem.get(n.local[0]) ?? 0) + 1);
  const visiveis = dentro.filter((n) => !ocultos.has(n.local[0]));
  const max = Math.max(...contagem.values(), 1);
  return (
    <section aria-label="Raio de proximidade">
      <h3>Raio de proximidade</h3>
      <div className="raios" role="group" aria-label="Tamanho do raio">
        {RAIOS.map((r) => (
          <button key={r} type="button" aria-pressed={raio === r} onClick={() => onRaio(r)}>{r < 1000 ? `${r} m` : `${r / 1000} km`}</button>
        ))}
      </div>
      <label className="faixa">
        <span>Personalizado <b>{distancia(raio)}</b></span>
        <input type="range" min={100} max={5000} step={50} value={raio} onChange={(e) => onRaio(Number(e.target.value))} />
      </label>
      <p className="sub">
        <b>{visiveis.length.toLocaleString("pt-BR")}</b> locais em <b>linha reta</b>. O caminho a pé pelas ruas é maior:
        clique num local para ver os dois.
      </p>
      <ul className="categorias">
        {Object.entries(tiposRaio).map(([id, [nome, cor]]) => (
          <li key={id}>
            <button type="button" aria-pressed={!ocultos.has(id)} onClick={() => {
              const novo = new Set(ocultos);
              if (!novo.delete(id)) novo.add(id);
              onOcultos(novo);
            }}>
              <span><b className="bola" style={{ background: cor }} />{nome}</span>
              <i style={{ width: `${((contagem.get(id) ?? 0) / max) * 100}%`, background: cor }} />
              <em>{contagem.get(id) ?? 0}</em>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="ajustar" onClick={() => onOcultos(ocultos.size ? new Set() : new Set(Object.keys(tiposRaio)))}>
        {ocultos.size ? "Ligar todas" : "Desligar todas"}
      </button>
      <h3>Mais próximos</h3>
      <ul className="proximos">
        {visiveis.slice(0, 15).map((n, i) => (
          <li key={i}>
            <button type="button" onClick={() => onAbrir(n)}>
              <b className="bola" style={{ background: tiposRaio[n.local[0]][1] }} />
              <span>{n.local[3] || "Sem nome no mapa"}<small>{tiposRaio[n.local[0]][0]}</small></span>
              <em>{distancia(n.metros)}</em>
            </button>
          </li>
        ))}
      </ul>
      <p className="fonte">OpenStreetMap e GTFS. Zero significa nada mapeado, não necessariamente nada no local.</p>
    </section>
  );
}
