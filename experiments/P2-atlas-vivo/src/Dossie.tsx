import { distancia, familias, mes, type Familia, type Linha, type Meta, type Place } from "./data";

export const titulo = (p: Place) => p.near[0].station.properties.nome;

function Linhas({ json }: { json: string }) {
  return (
    <ul className="linhas">
      {(JSON.parse(json) as Linha[]).map((l) => (
        <li key={l.id}>
          <span className="cor" style={{ background: l.cor }} aria-hidden />
          <span>{l.id}</span>
          <span className="quiet">
            a cada {l.min === l.max ? l.min : `${l.min} a ${l.max}`} min, das {l.de} às {l.ate}
            {l.id.startsWith("METRÔ17") && " (horário diverge de outras fontes)"}
          </span>
        </li>
      ))}
    </ul>
  );
}

const count = (p: Place, f: Familia) =>
  p.cell ? (p.cell[f]?.toLocaleString("pt-BR") ?? "menos de 5") : "sem registro mapeado";

const lista = Object.keys(familias) as Familia[];

export function Dossie({ place, meta }: { place: Place; meta: Meta }) {
  const [first, ...rest] = place.near;
  return (
    <article>
      <h1>Perto de {titulo(place)}</h1>
      <p className="lead">
        {first.metros < 30
          ? "O ponto escolhido é a própria estação."
          : `A estação mais próxima do ponto escolhido fica a ${distancia(first.metros)} em linha reta. Não é o trajeto a pé.`}
      </p>

      <h2>Trilhos na estação mais próxima</h2>
      <Linhas json={first.station.properties.linhas} />
      <ul className="outras">
        {rest.map((r, i) => (
          <li key={i}>Também: {r.station.properties.nome}, a {distancia(r.metros)}</li>
        ))}
      </ul>
      <p className="fonte">GTFS da SPTrans de {meta.gtfs}. Intervalos programados.</p>

      <h2>Ocorrências registradas na área</h2>
      <dl>
        {lista.map((f) => (
          <div key={f}><dt>{familias[f]}</dt><dd>{count(place, f)}</dd></div>
        ))}
      </dl>
      {place.cell?.baixa_precisao && (
        <p className="aviso">Precisão baixa: boa parte destes registros se concentra em poucos pontos.</p>
      )}
      <p className="fonte">
        SSP-SP, {mes(meta.inicio)} a {mes(meta.fim)}, hexágono de cerca de 0,7 km². Registros sem coordenada ficam de fora.
        Ocorrência não é vítima, há subnotificação, e o número não diz se um lugar é seguro.
      </p>

      <h2>Ainda não calculado</h2>
      <p className="quiet">Tempo até o trabalho, serviços em 15 minutos e preço de imóveis.</p>
    </article>
  );
}

export function Comparacao({ places }: { places: Place[] }) {
  return (
    <article>
      <h1>Dois lugares</h1>
      <table>
        <thead>
          <tr>
            <th scope="col"><span className="sr">Indicador</span></th>
            {places.map((p, i) => <th scope="col" key={i}>Perto de {titulo(p)}</th>)}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Estação mais próxima</th>
            {places.map((p, i) => <td key={i}>{p.near[0].metros < 30 ? "no local" : distancia(p.near[0].metros)}</td>)}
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
