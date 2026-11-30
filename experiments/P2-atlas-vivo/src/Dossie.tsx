import { categorias, Glifo } from "./categorias";
import { distancia, familias, mes, type Familia, type Meta, type Place } from "./data";
import { nomeDa, numeroDa, tintaSobre } from "./linhas";
import type { Proximo } from "./vizinhanca";

export const titulo = (p: Place) => p.endereco ?? `Perto de ${p.near[0].station.properties.nome}`;

const lista = Object.keys(familias) as Familia[];
const count = (p: Place, f: Familia) =>
  p.cell ? (p.cell[f]?.toLocaleString("pt-BR") ?? "< 5") : "sem dado";

export function Dossie({ place, meta, familia, proximos }: { place: Place; meta: Meta; familia: Familia | null; proximos: Proximo[] }) {
  const [first, ...rest] = place.near;
  const aPe = first.metros < 30;
  return (
    <article>
      <div className="destaque">
        <p>{place.endereco ? "Endereço" : "Lugar"}</p>
        <h2>{titulo(place)}</h2>
        <strong>{aPe ? "Na estação" : distancia(first.metros)}</strong>
        <small>{aPe ? `sobre a estação ${first.station.properties.nome}` : `até a estação ${first.station.properties.nome}, em linha reta`}</small>
      </div>

      <h3>Trilhos</h3>
      <ul className="linhas">
        {place.linhas.map((l) => (
          <li key={l.id}>
            <span className="selo" style={{ background: l.cor, color: tintaSobre(l.cor) }}>{numeroDa(l.id)}</span>
            <span>
              <b>{nomeDa(l.id)}</b>
              <small>
                a cada {l.min === l.max ? l.min : `${l.min} a ${l.max}`} min, das {l.de} às {l.ate}
                {l.id.startsWith("METRÔ17") && " (horário diverge de outras fontes)"}
              </small>
            </span>
          </li>
        ))}
      </ul>
      <p className="sub">
        {rest.map((r) => `${r.station.properties.nome} a ${distancia(r.metros)}`).join(", ")}
      </p>

      <h3>O que há em volta</h3>
      <ul className="entorno">
        {proximos.map((p, i) => (
          <li key={p.tipo} style={{ animationDelay: `${i * 90}ms` }}>
            <Glifo tipo={p.tipo} />
            <span>
              <b>{p.nome || categorias[p.tipo].um}</b>
              <small>{categorias[p.tipo].um} · {p.ate800} a até 800 m</small>
            </span>
            <em>{distancia(p.metros)}</em>
          </li>
        ))}
      </ul>
      <p className="fonte">OpenStreetMap, distâncias em linha reta. O mapa colaborativo pode estar incompleto.</p>

      <h3>Ocorrências registradas</h3>
      <dl className="bento">
        {lista.map((f) => (
          <div key={f} data-ativo={f === familia}>
            <dt>{familias[f]}</dt>
            <dd>{count(place, f)}</dd>
          </div>
        ))}
      </dl>
      {place.cell?.baixa_precisao && (
        <p className="aviso">Precisão baixa: boa parte destes registros se concentra em poucos pontos.</p>
      )}
      <p className="fonte">
        SSP-SP, {mes(meta.inicio)} a {mes(meta.fim)}, hexágono de cerca de 0,7 km². Registros sem coordenada ficam de
        fora. Ocorrência não é vítima, há subnotificação, e o número não diz se um lugar é seguro.
      </p>
      <p className="fonte">Trilhos: GTFS da SPTrans de {meta.gtfs}, intervalos programados.</p>
      <p className="fonte">Ainda não calculado: tempo até o trabalho, serviços em 15 minutos e preço de imóveis.</p>
    </article>
  );
}

export function Comparacao({ places }: { places: Place[] }) {
  return (
    <article>
      <div className="duo">
        {places.map((p, i) => (
          <div key={i}>
            <span className="letra">{"AB"[i]}</span>
            <h2>{titulo(p)}</h2>
          </div>
        ))}
      </div>
      <table>
        <tbody>
          <tr>
            <th scope="row">Até a estação</th>
            {places.map((p, i) => <td key={i}>{p.near[0].metros < 30 ? "no local" : distancia(p.near[0].metros)}</td>)}
          </tr>
          <tr>
            <th scope="row">Linhas na estação</th>
            {places.map((p, i) => <td key={i}>{p.linhas.length}</td>)}
          </tr>
          {lista.map((f) => (
            <tr key={f}>
              <th scope="row">{familias[f]}</th>
              {places.map((p, i) => <td key={i}>{count(p, f)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fonte">
        Contagens de 12 meses na SSP-SP. Áreas com mais circulação de pessoas tendem a registrar mais. Não é um ranking.
      </p>
    </article>
  );
}
