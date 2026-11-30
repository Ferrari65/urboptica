/** Passeio guiado: leva a tela até cada parte, destaca e explica. */
import { useEffect, useRef, useState } from "react";

export type Cena = "inicio" | "morar" | "endereco" | "explorar";

interface Passo { cena: Cena; alvo: string; titulo: string; texto: string }

const passos: Passo[] = [
  { cena: "inicio", alvo: ".modos", titulo: "Três caminhos", texto: "Onde morar sugere áreas. Endereço explica um lugar. Explorar mostra a cidade por assunto." },
  { cena: "morar", alvo: ".frase > .palavras", titulo: "Diga o que importa", texto: "Ligue e desligue o que você quer por perto. Marque seu trabalho para limitar o tempo de transporte." },
  { cena: "morar", alvo: ".obrigatorio", titulo: "O que não pode faltar", texto: "O que for ligado aqui elimina da lista a área que não cumprir." },
  { cena: "morar", alvo: ".trajeto", titulo: "As áreas sugeridas", texto: "Cada cartão diz o porquê. A ordem mostra o quanto combina com o pedido, não se o lugar é bom ou seguro." },
  { cena: "endereco", alvo: ".placar", titulo: "Resumo de um endereço", texto: "Este é um exemplo. Você pode buscar qualquer rua no alto ou clicar no mapa." },
  { cena: "endereco", alvo: ".grupo:nth-of-type(3)", titulo: "Como ler", texto: "✓ cumpre o que você pediu, ! pede atenção, i informa e ? é falta de dado. Sem dado não significa sem risco." },
  { cena: "endereco", alvo: ".acoes", titulo: "Compare", texto: "Junte até quatro endereços lado a lado. As linhas realçadas mostram onde eles diferem." },
  { cena: "endereco", alvo: ".botoes", titulo: "Guarde e divida", texto: "Salve neste navegador, copie um link ou gere um PDF." },
  { cena: "explorar", alvo: ".temas", titulo: "Explore por assunto", texto: "Segurança, preços, transporte e alagamento. A legenda no canto diz o que cada cor significa." },
  { cena: "explorar", alvo: ".busca", titulo: "Pronto", texto: "Comece buscando um endereço. Antes de decidir, visite o lugar: dados não mostram barulho, calçada nem o imóvel." },
];

interface Caixa { x: number; y: number; w: number; h: number }

export function Tutorial({ onCena, onClose }: { onCena: (c: Cena) => void; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [caixa, setCaixa] = useState<Caixa | null>(null);
  const cartao = useRef<HTMLDivElement>(null);
  const passo = passos[i];
  const fim = i === passos.length - 1;

  useEffect(() => onCena(passo.cena), [passo.cena]);

  // o alvo pode surgir depois (dados carregando) ou se mover: confere até assentar
  useEffect(() => {
    setCaixa(null);
    let rolou = false;
    const medir = () => {
      const el = document.querySelector<HTMLElement>(passo.alvo);
      if (!el) return setCaixa(null);
      if (!rolou) {
        el.scrollIntoView({ block: "nearest", inline: "nearest" });
        rolou = true;
      }
      const r = el.getBoundingClientRect();
      setCaixa((a) => (a && a.x === r.x && a.y === r.y && a.w === r.width && a.h === r.height ? a : { x: r.x, y: r.y, w: r.width, h: r.height }));
    };
    medir();
    const t = setInterval(medir, 200);
    return () => clearInterval(t);
  }, [i]);

  useEffect(() => {
    cartao.current?.querySelector<HTMLButtonElement>(".proximo")?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [i]);

  // o cartão fica abaixo do alvo, acima, ou ao lado, onde couber
  const largura = Math.min(340, innerWidth - 24);
  let estilo: React.CSSProperties = { left: (innerWidth - largura) / 2, bottom: 24, width: largura };
  if (caixa) {
    const x = Math.max(12, Math.min(caixa.x, innerWidth - largura - 12));
    if (caixa.y + caixa.h + 220 < innerHeight) estilo = { left: x, top: caixa.y + caixa.h + 14, width: largura };
    else if (caixa.y > 240) estilo = { left: x, bottom: innerHeight - caixa.y + 14, width: largura };
    else if (caixa.x + caixa.w + largura + 24 < innerWidth) estilo = { left: caixa.x + caixa.w + 14, top: caixa.y, width: largura };
  }

  return (
    <div className="passeio">
      {caixa
        ? <div className="foco" style={{ left: caixa.x - 6, top: caixa.y - 6, width: caixa.w + 12, height: caixa.h + 12 }} />
        : <div className="veu" />}
      <div ref={cartao} className="explica" style={estilo} role="dialog" aria-labelledby="passeio-titulo" aria-describedby="passeio-texto">
        <p className="sub">Passo {i + 1} de {passos.length}</p>
        <h2 id="passeio-titulo">{passo.titulo}</h2>
        <p id="passeio-texto">{passo.texto}</p>
        <div>
          <button type="button" onClick={onClose}>Sair</button>
          <button type="button" disabled={!i} onClick={() => setI(i - 1)}>Voltar</button>
          <button type="button" className="proximo" onClick={() => (fim ? onClose() : setI(i + 1))}>{fim ? "Concluir" : "Próximo"}</button>
        </div>
      </div>
    </div>
  );
}
