/** Caixa que se move pela alça; posição guardada; duplo clique na alça volta ao lugar. */
import { useEffect, useRef, type PointerEvent as PE } from "react";

export function useArrastar(chave: string) {
  const caixa = useRef<HTMLElement>(null);
  useEffect(() => {
    try {
      const salvo = JSON.parse(localStorage.getItem(`urbo.pos.${chave}`) ?? "null") as [number, number] | null;
      if (salvo && caixa.current) caixa.current.style.translate = `${salvo[0]}px ${salvo[1]}px`;
    } catch {
      // sem posição salva
    }
  }, []);
  const alca = {
    onPointerDown: (e: PE<HTMLElement>) => {
      if (e.button !== 0 || !caixa.current || innerWidth <= 860) return;
      const el = caixa.current;
      const [x0, y0] = (el.style.translate || "0px 0px").split(" ").map(parseFloat);
      const inicio = [e.clientX, e.clientY];
      let moveu = false;
      const mover = (ev: PointerEvent) => {
        const dx = x0 + ev.clientX - inicio[0];
        const dy = y0 + ev.clientY - inicio[1];
        if (!moveu && Math.hypot(ev.clientX - inicio[0], ev.clientY - inicio[1]) < 4) return;
        moveu = true;
        el.style.translate = `${dx}px ${dy}px`;
      };
      const soltar = () => {
        removeEventListener("pointermove", mover);
        removeEventListener("pointerup", soltar);
        if (!moveu) return;
        // não deixa a caixa sair da tela
        const r = el.getBoundingClientRect();
        const [x, y] = el.style.translate.split(" ").map(parseFloat);
        const fx = x - Math.min(0, r.left) - Math.max(0, r.right - innerWidth);
        const fy = y - Math.min(0, r.top) - Math.max(0, r.bottom - innerHeight);
        el.style.translate = `${fx}px ${fy}px`;
        try {
          localStorage.setItem(`urbo.pos.${chave}`, JSON.stringify([fx, fy]));
        } catch {
          // navegação privada
        }
      };
      addEventListener("pointermove", mover);
      addEventListener("pointerup", soltar);
    },
    onDoubleClick: () => {
      if (caixa.current) caixa.current.style.translate = "";
      try {
        localStorage.removeItem(`urbo.pos.${chave}`);
      } catch {
        // navegação privada
      }
    },
    title: "Arraste para mover. Duplo clique volta ao lugar.",
  };
  return { caixa, alca };
}
