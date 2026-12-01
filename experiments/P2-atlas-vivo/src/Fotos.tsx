/** Fotos reais do Wikimedia Commons tiradas perto de um ponto, com data, autor e licença. */
import { useEffect, useState } from "react";
import { pontuar } from "./fotos.regras.ts";
import escolhidas from "./capas.json";

export interface Foto { url: string; pagina: string; titulo: string; autor: string; licenca: string; data: string | null; nota: number }

const cache = new Map<string, Promise<Foto[]>>();
const limpo = (html: string | undefined) => (html ? (new DOMParser().parseFromString(html, "text/html").body.textContent ?? "").trim() : "");

export function buscarFotos([lng, lat]: [number, number]): Promise<Foto[]> {
  // arredondado: pede a região, não o endereço exato
  const chave = `${lat.toFixed(3)}|${lng.toFixed(3)}`;
  if (!cache.has(chave)) {
    const p = new URLSearchParams({
      action: "query", format: "json", origin: "*", generator: "geosearch", ggscoord: chave, ggsradius: "600",
      ggsnamespace: "6", ggslimit: "40", prop: "imageinfo", iiprop: "url|extmetadata|mime", iiurlwidth: "640",
    });
    cache.set(chave, fetch(`https://commons.wikimedia.org/w/api.php?${p}`)
      .then((r) => r.json() as Promise<{ query?: { pages: Record<string, { title: string; imageinfo?: { mime: string; thumburl: string; descriptionurl: string; extmetadata: Record<string, { value: string }> }[] }> } }>)
      .then((j) => Object.values(j.query?.pages ?? {})
        .flatMap((pg): Foto[] => {
          const i = pg.imageinfo?.[0];
          const licenca = limpo(i?.extmetadata.LicenseShortName?.value);
          if (!i || i.mime !== "image/jpeg" || !licenca) return [];
          const nota = pontuar(pg.title, `${limpo(i.extmetadata.Categories?.value)} ${limpo(i.extmetadata.ImageDescription?.value)}`);
          if (nota === null) return [];
          const data = /\d{4}-\d{2}-\d{2}/.exec(limpo(i.extmetadata.DateTimeOriginal?.value))?.[0] ?? null;
          return [{
            url: i.thumburl, pagina: i.descriptionurl, titulo: pg.title.replace(/^File:|\.jpe?g$/gi, ""),
            autor: limpo(i.extmetadata.Artist?.value) || "autor não informado", licenca, data, nota,
          }];
        })
        // primeiro as que mostram o lugar; entre elas, as mais novas
        .sort((a, b) => b.nota - a.nota || (b.data ?? "").localeCompare(a.data ?? "")))
      .catch((e) => {
        cache.delete(chave);
        throw e;
      }));
  }
  return cache.get(chave)!;
}

export const quando = (f: Foto) => (f.data ? `foto de ${f.data.split("-").reverse().join("/")}` : "data não informada");

export function useFotos(ponto: [number, number] | null): Foto[] | null | undefined {
  const [fotos, setFotos] = useState<Foto[] | null | undefined>(undefined);
  useEffect(() => {
    if (!ponto) return;
    let vale = true;
    setFotos(undefined);
    buscarFotos(ponto).then((f) => vale && setFotos(f)).catch(() => vale && setFotos(null));
    return () => {
      vale = false;
    };
  }, [ponto?.[0], ponto?.[1]]);
  return fotos;
}

export function Capa({ ponto, nome }: { ponto: [number, number]; nome: string }) {
  // capa escolhida à mão quando existe; nas demais estações, a regra automática
  const manual = (escolhidas as Record<string, Foto>)[nome];
  const fotos = useFotos(manual ? null : ponto);
  const f = manual ?? fotos?.find((x) => x.nota >= 2);
  if (!f) return <div className="capa vazia">{fotos === undefined ? "Buscando fotos" : fotos === null ? "Sem conexão para fotos" : "Sem foto livre que mostre bem a região"}</div>;
  return (
    <figure className="capa">
      <img src={f.url} alt={`Foto tirada perto de ${nome}: ${f.titulo}`} loading="lazy" />
      <figcaption>{quando(f)} · {f.autor}, {f.licenca}</figcaption>
    </figure>
  );
}

export function Galeria({ ponto, nome }: { ponto: [number, number]; nome: string }) {
  const fotos = useFotos(ponto);
  if (!fotos?.length) return <p className="sub">{fotos === undefined ? "Buscando fotos" : "Não há foto livre disponível perto daqui."}</p>;
  return (
    <>
      <ul className="galeria">
        {fotos.slice(0, 6).map((f) => (
          <li key={f.url}>
            <a href={f.pagina} target="_blank" rel="noreferrer"><img src={f.url} alt={`Perto de ${nome}: ${f.titulo}`} loading="lazy" /></a>
            <small>{quando(f)} · {f.autor}, {f.licenca}</small>
          </li>
        ))}
      </ul>
      <p className="fonte">Wikimedia Commons, até 600 m. Mostra o que alguém fotografou ali, não necessariamente como o bairro está hoje.</p>
    </>
  );
}
