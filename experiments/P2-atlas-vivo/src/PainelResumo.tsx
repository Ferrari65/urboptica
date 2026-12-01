import { useState } from "react";
import { paraLink, type Salvo } from "./guardar";
import { conclusao } from "./conclusao";
import { rotuloConfianca } from "./confianca";
import { grupos, type Item } from "./resumo";
import { Transporte, type Meio } from "./Transporte";

const rotulo = { bom: "A favor", atencao: "Atenção", neutro: "Informação", semdado: "Sem dado" } as const;
const sinal = { bom: "✓", atencao: "!", neutro: "i", semdado: "?" } as const;

interface Props {
  lugar: Salvo;
  itens: Item[];
  meios: Meio[];
  salvo: boolean;
  onSalvar: () => void;
  onDetalhes: () => void;
  onTrabalho: () => void;
  onPdf: () => void;
  confianca?: import("./confianca").Confianca;
}

export function Resumo({ lugar, meios, itens, salvo, onSalvar, onDetalhes, onTrabalho, onPdf, confianca }: Props) {
  const [aviso, setAviso] = useState("");
  const compartilhar = () => {
    const link = paraLink(location.href.split("#")[0], lugar);
    navigator.clipboard.writeText(link).then(() => setAviso("Link copiado. Ele funciona neste computador enquanto o site for local."))
      .catch(() => setAviso(link));
  };
  const contagem = (t: Item["tom"]) => itens.filter((i) => i.tom === t).length;
  return (
    <section className="resumo" aria-label="Resumo do endereço">
      <h2>{lugar.nome}</h2>
      {confianca && (
        <p className="confianca" data-nivel={confianca.nivel}>
          <b>{rotuloConfianca[confianca.nivel]}{confianca.raio ? `, ±${confianca.raio} m` : ""}</b>
          <span>{confianca.texto}</span>
        </p>
      )}
      <p className="conclusao">{conclusao(itens)}</p>
      <p className="placar">
        <span data-tom="bom">{contagem("bom")} a favor</span>
        <span data-tom="atencao">{contagem("atencao")} {contagem("atencao") === 1 ? "pede" : "pedem"} atenção</span>
        <span data-tom="semdado">{contagem("semdado")} sem dado</span>
      </p>
      {itens.some((i) => i.id.startsWith("destino")) ? (
        <ul className="viagem">
          {itens.filter((i) => i.id.startsWith("destino")).map((i) => (
            <li key={i.id} data-tom={i.tom}><strong>{i.curto}</strong><span>{i.rotulo.replace("Até ", "até ")}, de transporte público</span></li>
          ))}
        </ul>
      ) : <button type="button" className="trabalho" onClick={onTrabalho}>Informe onde trabalha para ver o tempo de viagem</button>}
      <Transporte meios={meios} />
      {grupos.map((g) => (
        <section key={g} className="grupo">
          <h3>{g}</h3>
          <ul>
            {itens.filter((i) => i.grupo === g).map((i, k) => (
              <li key={i.id} data-tom={i.tom} style={{ animationDelay: `${k * 55}ms` }}>
                <b aria-hidden>{sinal[i.tom]}</b>
                <div>
                  <p><span className="sr">{rotulo[i.tom]}: </span>{i.frase}</p>
                  {i.detalhe && <small>{i.detalhe}</small>}
                  {i.data && <small className="quando">{i.data}</small>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <div className="botoes">
        <button type="button" className="primario" onClick={onDetalhes}>Ver no mapa os detalhes</button>
        <button type="button" aria-pressed={salvo} onClick={onSalvar}>{salvo ? "★ Salvo" : "☆ Salvar"}</button>
        <button type="button" onClick={compartilhar}>Compartilhar</button>
        <button type="button" onClick={onPdf}>Gerar PDF</button>
      </div>
      {aviso && <p className="sub" role="status">{aviso}</p>}
      <p className="fonte">
        Ainda não analisamos aluguel, vegetação, calor, ar, barulho nem obras. Estudo local: há fontes sem licença confirmada.
        Gerado em {new Date().toLocaleDateString("pt-BR")}.
      </p>
    </section>
  );
}
