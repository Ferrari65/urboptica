import { useEffect, useRef } from "react";
import { Icon } from "./ui";

/** Resumo de docs/VISAO_DO_PRODUTO.md. "Hoje" descreve só o que este protótipo mostra de verdade. */
const modulos = [
  ["Living", "Moradia, custo total, serviços próximos, áreas verdes e riscos", "serviços próximos e aluguel de referência em dez bairros"],
  ["Mobility", "Transporte público, rotas, isócronas e custo do deslocamento", "linhas, estações e intervalos programados"],
  ["Safety", "Ocorrências por tipo, território e tempo, com limites declarados", "quatro tipos em hexágonos e série mensal"],
  ["Business", "Concorrência, perfil do entorno e viabilidade de um ponto", "planejado"],
  ["Invest", "Preços anunciados e de transações, tendências com incerteza", "planejado"],
  ["Future", "Obras, futuras estações e transformação urbana", "planejado"],
];

const perguntas = [
  "Onde consigo morar pagando até R$ 2.000 e a menos de 30 minutos do trabalho?",
  "Quanto custa de fato morar neste endereço?",
  "Como evoluíram os roubos e furtos nesta região?",
  "Onde consigo viver sem carro?",
  "Que obras e estações estão previstas aqui?",
  "Como se comparam dois endereços?",
];

const premissas = [
  "Dados reais, com fonte, data de referência e limitação à vista.",
  "Nada é inventado e nenhuma coleta viola termos de uso.",
  "Nenhum lugar é chamado de seguro ou perigoso.",
  "Previsão só com dados suficientes, validação e incerteza.",
  "Funciona em celular intermediário, por teclado e com movimento reduzido.",
  "Simples e de baixo custo: cada tecnologia precisa se justificar.",
];

export function Projeto({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog ref={dialog} className="projeto vidro" aria-labelledby="projeto-titulo" onClose={onClose}>
      <button type="button" className="fechar" aria-label="Fechar" onClick={() => dialog.current?.close()}>
        <Icon name="x" />
      </button>
      <div className="destaque">
        <p>urbóptica</p>
        <h2 id="projeto-titulo">Para escolher onde morar ou se hospedar em São Paulo</h2>
        <small>
          Reunir dados de moradia, mobilidade, segurança, ambiente e cidade em respostas claras sobre um endereço.
          Começa por São Paulo.
        </small>
      </div>

      <h3>O endereço no centro</h3>
      <p>Três caminhos: <b>Descobrir</b> onde morar, <b>Entender</b> um lugar e <b>Comparar</b> lugares.</p>

      <h3>Perguntas que o produto deve responder</h3>
      <ul className="perguntas">{perguntas.map((p) => <li key={p}>{p}</li>)}</ul>

      <h3>Módulos</h3>
      <table>
        <thead>
          <tr><th scope="col">Módulo</th><th scope="col">Objetivo</th><th scope="col">Hoje no protótipo</th></tr>
        </thead>
        <tbody>
          {modulos.map(([nome, objetivo, hoje]) => (
            <tr key={nome} data-pronto={hoje !== "planejado"}>
              <th scope="row">{nome}</th><td>{objetivo}</td><td>{hoje}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Premissas</h3>
      <ul className="perguntas">{premissas.map((p) => <li key={p}>{p}</li>)}</ul>

      <p className="aviso">Estudo visual interno. Várias fontes ainda não têm licença confirmada para publicação.</p>
    </dialog>
  );
}
