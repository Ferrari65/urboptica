import { arquivoUnico, fonte } from "./fonte";
import { useEffect, useId, useState } from "react";
import { criarBusca, type Ler, type Resultado } from "./busca";
import type { Dados } from "./data";

const cache = new Map<string, Promise<unknown>>();
const ler = ((caminho: string) => {
  if (!cache.has(caminho)) {
    cache.set(caminho, fetch(fonte(`enderecos/${caminho}`))
      .then((r) => (r.ok && r.headers.get("content-type")?.includes("json") ? r.json() : null)));
  }
  return cache.get(caminho)!;
}) as Ler;

export const enderecos = criarBusca(ler);

const minusculas = new Set(["De", "Da", "Do", "Das", "Dos", "E"]);
export const titulado = (texto: string) =>
  texto.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())
    .split(" ").map((p, i) => (i && minusculas.has(p) ? p.toLowerCase() : p)).join(" ");

export const rotulo = (r: Resultado) => `${titulado(r.rua)}${r.numero === null ? "" : `, ${r.numero}`}`;

const aviso = (r: Resultado) =>
  r.ambiguo ? "confira o bairro: há outra rua igual"
    : r.precisao === "aproximado" ? "número não encontrado: posição estimada, pode errar por centenas de metros"
      : r.precisao === "rua" ? "meio da rua, sem número" : "";

interface Item { titulo: string; detalhe: string; lng: number; lat: number; endereco: Resultado | null }
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function Busca({ data, onEscolher, id: campo = "busca" }: { data: Dados; id?: string; onEscolher: (lng: number, lat: number, endereco: Resultado | null) => void }) {
  const [texto, setTexto] = useState("");
  const [itens, setItens] = useState<Item[]>([]);
  const [estado, setEstado] = useState<"parado" | "buscando" | "falhou">("parado");
  const [ativo, setAtivo] = useState(0);
  const id = useId();

  useEffect(() => {
    if (texto.trim().length < 3) {
      setItens([]);
      setEstado("parado");
      return;
    }
    let atual = true;
    setEstado("buscando");
    const espera = setTimeout(() => {
      const estacoes: Item[] = data.stations.features
        .filter((s) => plain(s.properties.nome).includes(plain(texto.trim())))
        .slice(0, arquivoUnico() ? 8 : 2)
        .map((s) => ({ titulo: s.properties.nome, detalhe: "estação", lng: s.geometry.coordinates[0], lat: s.geometry.coordinates[1], endereco: null }));
      if (arquivoUnico()) {
        setItens(estacoes);
        setAtivo(0);
        setEstado("parado");
        return;
      }
      enderecos.buscar(texto, 6)
        .then((lista) => {
          if (!atual) return;
          setItens([...lista.map((r) => ({
            titulo: rotulo(r),
            detalhe: [titulado(r.bairro), r.cep && `CEP ${r.cep.slice(0, 5)}-${r.cep.slice(5)}`, aviso(r)].filter(Boolean).join(", "),
            lng: r.lng, lat: r.lat, endereco: r,
          })), ...estacoes]);
          setAtivo(0);
          setEstado("parado");
        })
        .catch(() => atual && setEstado("falhou"));
    }, 180);
    return () => {
      atual = false;
      clearTimeout(espera);
    };
  }, [texto, data]);

  const escolher = (item: Item) => {
    onEscolher(item.lng, item.lat, item.endereco);
    setTexto("");
  };
  const aberta = texto.trim().length >= 3;

  return (
    <form className="busca" role="search" onSubmit={(e) => { e.preventDefault(); if (itens[ativo]) escolher(itens[ativo]); }}>
      <label className="sr" htmlFor={campo}>{arquivoUnico() ? "Buscar estação" : "Buscar endereço, CEP ou estação"}</label>
      <input
        id={campo} type="search" value={texto} autoComplete="off" placeholder={arquivoUnico() ? "Estação de metrô ou trem" : "Rua e número, CEP ou estação"}
        role="combobox" aria-expanded={aberta} aria-controls={id} aria-activedescendant={itens[ativo] ? `${id}-${ativo}` : undefined}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setAtivo((a) => Math.min(a + 1, itens.length - 1));
          else if (e.key === "ArrowUp") setAtivo((a) => Math.max(a - 1, 0));
          else if (e.key === "Escape") setTexto("");
          else return;
          e.preventDefault();
        }}
      />
      {aberta && (
        <ul className="achados" id={id} role="listbox">
          {itens.map((item, i) => (
            <li key={i} id={`${id}-${i}`} role="option" aria-selected={i === ativo}>
              <button type="button" tabIndex={-1} onMouseEnter={() => setAtivo(i)} onClick={() => escolher(item)}>
                <b>{item.titulo}</b><small>{item.detalhe}</small>
              </button>
            </li>
          ))}
          {!itens.length && (
            <li className="sub" role="status">
              {estado === "buscando" ? "Procurando" : estado === "falhou" ? "Busca indisponível. Rode build_index.py." : arquivoUnico() ? "Este arquivo busca só estações. Para outro lugar, clique no mapa." : "Nada encontrado. Confira o nome da rua."}
            </li>
          )}
        </ul>
      )}
    </form>
  );
}
