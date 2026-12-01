import type { Salvo } from "./guardar";

interface Props {
  salvos: Salvo[];
  onHospedar: () => void;
  onMorar: () => void;
  onEndereco: () => void;
  onExplorar: () => void;
  onTutorial: () => void;
  onAbrir: (s: Salvo) => void;
}

export function Inicio({ salvos, onHospedar, onMorar, onEndereco, onExplorar, onAbrir, onTutorial }: Props) {
  return (
    <section className="inicio" aria-labelledby="inicio-titulo">
      <h2 id="inicio-titulo">O que você quer saber sobre São Paulo?</h2>
      <p>Transporte, comércio, preços, alagamentos e ocorrências de São Paulo, por endereço.</p>
      <button type="button" onClick={onHospedar}><b>Onde me hospedar</b><span>Diga o que quer visitar e compare regiões.</span></button>
      <button type="button" onClick={onMorar}><b>Procurar onde morar</b><span>Escolha o que precisa ter perto e veja oito áreas.</span></button>
      <button type="button" onClick={onEndereco}><b>Conhecer um endereço</b><span>Transporte, comércio, água, ocorrências e preço.</span></button>
      <button type="button" onClick={onExplorar}><b>Explorar o mapa</b><span>Veja a cidade por assunto.</span></button>
      <button type="button" className="ensina" onClick={onTutorial}>Ver como funciona</button>
      {salvos.length > 0 && (
        <>
          <h3>Endereços salvos</h3>
          <ul>{salvos.map((s) => <li key={`${s.lat}${s.lng}`}><button type="button" onClick={() => onAbrir(s)}>★ {s.nome}</button></li>)}</ul>
        </>
      )}
    </section>
  );
}
