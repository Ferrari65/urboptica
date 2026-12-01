/** Caixa recolhível para pôr e tirar pontos do mapa. */
import { useState } from "react";
import { useArrastar } from "./arrastar";
import { pontos3d, tipos3d, type Tipo3d } from "./mapa3d";

export function NoMapa({ ligadas, onMudar }: { ligadas: Set<Tipo3d>; onMudar: (s: Set<Tipo3d>) => void }) {
  const { caixa, alca } = useArrastar("nomapa");
  const [aberta, setAberta] = useState(() => innerWidth > 860);
  const alternar = (t: Tipo3d) => {
    const novo = new Set(ligadas);
    if (!novo.delete(t)) novo.add(t);
    onMudar(novo);
  };
  return (
    <section ref={caixa} className="nomapa" aria-label="Pontos no mapa">
      <span className="alca-mover" aria-hidden {...alca} />
      <button type="button" className="nomapa-titulo" aria-expanded={aberta} onClick={() => setAberta(!aberta)}>
        No mapa <b>{ligadas.size}</b><span aria-hidden>{aberta ? "–" : "+"}</span>
      </button>
      {aberta && (
        <>
          <ul>
            {tipos3d.map((t) => (
              <li key={t}>
                <label>
                  <i style={{ background: pontos3d[t].cor }} />
                  <span>{pontos3d[t].nome}{pontos3d[t].zoom > 12 && <small>aparecem ao aproximar</small>}</span>
                  <input type="checkbox" role="switch" checked={ligadas.has(t)} onChange={() => alternar(t)} />
                </label>
              </li>
            ))}
          </ul>
          <p>OpenStreetMap e SPTrans. Pode faltar ou sobrar ponto.</p>
        </>
      )}
    </section>
  );
}
