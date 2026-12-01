/** Três perguntas, uma por vez, antes de sugerir onde morar. Todas podem ser puladas. */
import { useEffect, useRef, useState } from "react";
import { Busca, rotulo } from "./CampoBusca";
import type { Dados } from "./data";
import { exigencias, type Exigencia, type Prefs } from "./prefs";

interface Props {
  data: Dados;
  prefs: Prefs;
  destino: string | null;
  onDestino: (lng: number, lat: number, nome: string) => void;
  onSemDestino: () => void;
  maximo: number;
  onMaximo: (m: number) => void;
  onPrefs: (p: Prefs) => void;
  menosOcorrencias: boolean;
  onMenosOcorrencias: (v: boolean) => void;
  onClose: () => void;
}

export function Perguntas(p: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [passo, setPasso] = useState(0);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  const alternar = (e: Exigencia) => p.onPrefs({
    ...p.prefs, precisa: p.prefs.precisa.includes(e) ? p.prefs.precisa.filter((x) => x !== e) : [...p.prefs.precisa, e],
  });
  const titulos = ["Onde você trabalha ou estuda?", "O que precisa ter perto?", "O que você não aceita?"];
  return (
    <dialog ref={ref} className="projeto perguntas-inicio" aria-labelledby="pergunta" onClose={p.onClose}>
      <p className="sub">Pergunta {passo + 1} de 3</p>
      <h2 id="pergunta">{titulos[passo]}</h2>

      {passo === 0 && (
        <>
          <p>Calculamos o tempo de transporte público até lá.</p>
          <Busca data={p.data} id="busca-trabalho" onEscolher={(lng, lat, r) => p.onDestino(lng, lat, r ? rotulo(r) : "Meu destino")} />
          {p.destino && (
            <p className="escolhido">Destino: <b>{p.destino}</b> <button type="button" className="ajustar" onClick={p.onSemDestino}>remover</button></p>
          )}
          <label className="faixa"><span>Tempo máximo de viagem <b>{p.maximo} min</b></span>
            <input type="range" min={15} max={60} step={15} value={p.maximo} onChange={(e) => p.onMaximo(Number(e.target.value))} />
          </label>
        </>
      )}

      {passo === 1 && (
        <>
          <label className="faixa"><span>Caminhando até <b>{p.prefs.minutos} min</b></span>
            <input type="range" min={5} max={20} step={5} value={p.prefs.minutos} onChange={(e) => p.onPrefs({ ...p.prefs, minutos: Number(e.target.value) })} />
          </label>
          <div className="escolhas">
            {(Object.keys(exigencias) as Exigencia[]).map((e) => (
              <button key={e} type="button" aria-pressed={p.prefs.precisa.includes(e)} onClick={() => alternar(e)}>{exigencias[e]}</button>
            ))}
          </div>
        </>
      )}

      {passo === 2 && (
        <>
          <div className="escolhas">
            <button type="button" aria-pressed={p.prefs.foraDeInundacao} onClick={() => p.onPrefs({ ...p.prefs, foraDeInundacao: !p.prefs.foraDeInundacao })}>
              Área mapeada como sujeita a inundação
            </button>
            <button type="button" aria-pressed={p.menosOcorrencias} onClick={() => p.onMenosOcorrencias(!p.menosOcorrencias)}>
              Prefiro áreas com menos ocorrências
            </button>
          </div>
          <p className="fonte">Ocorrências só mudam a ordem, não eliminam. Registro não é medida de segurança.</p>
        </>
      )}

      <div className="botoes">
        <button type="button" onClick={() => ref.current?.close()}>Pular tudo</button>
        <button type="button" disabled={!passo} onClick={() => setPasso(passo - 1)}>Voltar</button>
        <button type="button" className="proximo" onClick={() => (passo === 2 ? ref.current?.close() : setPasso(passo + 1))}>
          {passo === 2 ? "Ver sugestões" : "Próxima"}
        </button>
      </div>
    </dialog>
  );
}
