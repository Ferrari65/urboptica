/** Número que conta até o valor, para a mudança ser percebida. Parado se a pessoa pedir. */
import { useEffect, useRef, useState } from "react";
import { parado } from "./fonte";

export function Numero({ valor, prefixo = "" }: { valor: number; prefixo?: string }) {
  const [atual, setAtual] = useState(valor);
  const anterior = useRef(0);
  useEffect(() => {
    const de = anterior.current;
    anterior.current = valor;
    if (parado()) return setAtual(valor);
    let quadro = 0;
    const inicio = performance.now();
    const passo = (agora: number) => {
      const t = Math.min(1, (agora - inicio) / 600);
      setAtual(Math.round(de + (valor - de) * (1 - (1 - t) ** 3)));
      if (t < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [valor]);
  // leitores de tela recebem só o valor final
  return (
    <>
      <span aria-hidden>{prefixo}{atual.toLocaleString("pt-BR")}</span>
      <span className="sr">{prefixo}{valor.toLocaleString("pt-BR")}</span>
    </>
  );
}
