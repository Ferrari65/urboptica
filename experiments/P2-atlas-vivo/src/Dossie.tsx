import { horarioOficial } from "./horarios";
import { categorias, Glifo } from "./categorias";
import { distancia, familias, mes, type Familia, type Meta, type Place } from "./data";
import type { Entorno } from "./entorno";
import { nomeDa, numeroDa, tintaSobre } from "./linhas";
import { minutosEntre, celulaDe, type Base } from "./recomendar";

export const titulo = (p: Place) => p.endereco ?? `Perto de ${p.near[0].station.properties.nome}`;

const lista = Object.keys(familias) as Familia[];
const count = (p: Place, f: Familia) => (p.cell ? (p.cell[f]?.toLocaleString("pt-BR") ?? "< 5") : "sem dado");

export interface Destino { nome: string; ponto: [number, number] }
export type Camada = "pe" | "transporte";

function tempos(base: Base, p: Place, d: Destino): string {
  const m = minutosEntre(base, celulaDe(base, p.lng, p.lat), celulaDe(base, ...d.ponto));
  return m === null ? "mais de 60 min" : `${m} min`;
}

interface Props {
  place: Place;
  meta: Meta;
  base: Base;
  familia: Familia | null;
  entorno: Entorno | null | undefined;
  destinos: Destino[];
  camada: Camada;
  minuto: number;
  onCamada: (c: Camada) => void;
  onRever: () => void;
}

export function Dossie({ place, meta, base, familia, entorno, destinos, camada, minuto, onCamada, onRever }: Props) {
  const [first] = place.near;
  const maximo = camada === "pe" ? 15 : 60;
  return (
    <article>
      <div className="destaque">
        <p>{place.endereco ? "Endereço" : "Lugar"}</p>
        <h2>{titulo(place)}</h2>
        <small>Estação {first.station.properties.nome} a {distancia(first.metros)} em linha reta</small>
      </div>

      <details className="bloco" open>
        <summary>Até onde se chega</summary>
      <div className="alternar" role="group" aria-label="Modo de deslocamento">
        <button type="button" aria-pressed={camada === "pe"} onClick={() => onCamada("pe")}>A pé</button>
        <button type="button" aria-pressed={camada === "transporte"} disabled={!base.tempos} onClick={() => onCamada("transporte")}>
          Transporte público
        </button>
      </div>
      <div className="relogio">
        <strong>{Math.min(minuto, maximo)}</strong><span>min</span>
        <i style={{ width: `${(Math.min(minuto, maximo) / maximo) * 100}%` }} />
        <button type="button" onClick={onRever}>Rever</button>
      </div>
      <ul className="escala-tempo">
        {(camada === "pe"
          ? [["#0d0d0d", "até 5 min"], ["#ff4f00", "6 a 10"], ["#ffb38a", "11 a 15"]]
          : [["#0d0d0d", "até 15 min"], ["#ff4f00", "16 a 30"], ["#9a9e97", "31 a 45"], ["#cfd2cb", "46 a 60"]]
        ).map(([cor, texto]) => <li key={texto}><i style={{ background: cor }} />{texto}</li>)}
      </ul>

      </details>

      {destinos.length > 0 && (
        <>
          <h3>Até seus destinos</h3>
          <ul className="destinos-lista">
            {destinos.map((d, i) => (
              <li key={i}><span className="numero">{i + 1}</span><span>{d.nome}</span><em>{tempos(base, place, d)}</em></li>
            ))}
          </ul>
          <p className="fonte">Transporte público, horários programados, saída às 8h. Calculado entre áreas de 0,7 km².</p>
        </>
      )}

      <details className="bloco">
        <summary>A pé daqui</summary>
      {entorno === undefined && <p className="sub" role="status">Calculando caminhos pelas ruas</p>}
      {entorno === null && <p className="aviso">Não há rua mapeada junto deste ponto. Isso não quer dizer que não há serviços.</p>}
      {entorno && (
        <ul className="entorno">
          {entorno.proximos.map((p, i) => (
            <li key={p.tipo} style={{ animationDelay: `${i * 90}ms` }}>
              <Glifo tipo={p.tipo} />
              <span>
                <b>{p.nome || categorias[p.tipo].um}</b>
                <small>{categorias[p.tipo].um}, {p.perto} a até 1,2 km</small>
              </span>
              <em>{p.minutos} min<small>{distancia(p.metros)}</small></em>
            </li>
          ))}
        </ul>
      )}
      {entorno && entorno.proximos.length < 6 && (
        <p className="sub">Tipos que faltam não têm registro alcançável no mapa. Podem existir.</p>
      )}
      <p className="fonte">Caminho pela rede de ruas do OpenStreetMap a 4,3 km/h. Não considera ladeira, calçada ou travessia.</p>

      </details>

      <details className="bloco">
        <summary>Metrô e trem</summary>
      <ul className="linhas">
        {place.linhas.map((l) => (
          <li key={l.id}>
            <span className="selo" style={{ background: l.cor, color: tintaSobre(l.cor) }}>{numeroDa(l.id)}</span>
            <span>
              <b>{nomeDa(l.id)}</b>
              <small>
                {horarioOficial(l.id, first.station.properties.nome)
                  ? `estação aberta ${horarioOficial(l.id, first.station.properties.nome)} (Metrô). `
                  : "horário da estação: consulte a operadora. "}
                Intervalo na grade do GTFS: {l.min === l.max ? l.min : `${l.min} a ${l.max}`} min, valor aproximado.
              </small>
            </span>
          </li>
        ))}
      </ul>

      </details>

      <details className="bloco">
        <summary>Ocorrências registradas</summary>
      <dl className="bento">
        {lista.map((f) => (
          <div key={f} data-ativo={f === familia}><dt>{familias[f]}</dt><dd>{count(place, f)}</dd></div>
        ))}
      </dl>
      {place.cell?.baixa_precisao && <p className="aviso">Precisão baixa: boa parte destes registros se concentra em poucos pontos.</p>}
      <p className="fonte">
        SSP-SP, {mes(meta.inicio)} a {mes(meta.fim)}, área de cerca de 0,7 km². Registros sem coordenada ficam de fora.
        Ocorrência não é vítima, há subnotificação, e o número não diz se um lugar é seguro.
      </p>
      </details>
    </article>
  );
}

interface Linha { rotulo: string; valores: string[] }

export function Comparacao({ places, base, destinos, entornos, onRemover }: {
  places: Place[];
  base: Base;
  destinos: Destino[];
  entornos: (Entorno | null | undefined)[];
  onRemover: (i: number) => void;
}) {
  const linhas: Linha[] = [
    ...destinos.map((d, i) => ({ rotulo: `Até destino ${i + 1}`, valores: places.map((p) => tempos(base, p, d)) })),
    ...(["mercado", "farmacia", "saude", "escola", "parque", "academia"] as const).map((tipo) => ({
      rotulo: `${categorias[tipo].um} a pé`,
      valores: places.map((_, i) => {
        const e = entornos[i];
        if (e === undefined) return "calculando";
        const p = e?.proximos.find((x) => x.tipo === tipo);
        return p ? `${p.minutos} min` : "sem registro";
      }),
    })),
    { rotulo: "Estação, em linha reta", valores: places.map((p) => distancia(p.near[0].metros)) },
    { rotulo: "Linhas na estação", valores: places.map((p) => String(p.linhas.length)) },
    ...lista.map((f) => ({ rotulo: familias[f], valores: places.map((p) => count(p, f)) })),
  ];
  return (
    <article>
      <h2>Comparação</h2>
      <div className="rolagem">
        <table className="comparacao">
          <thead>
            <tr>
              <th scope="col"><span className="sr">Indicador</span></th>
              {places.map((p, i) => (
                <th scope="col" key={i}>
                  <span className="letra">{"ABCD"[i]}</span>
                  {titulo(p)}
                  <button type="button" onClick={() => onRemover(i)}>remover</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.rotulo}>
                <th scope="row">{l.rotulo}</th>
                {l.valores.map((v, i) => <td key={i}>{v}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fonte">
        Ocorrências em 12 meses na SSP-SP; áreas de maior circulação registram mais. Não é um ranking de segurança.
      </p>
    </article>
  );
}
