/**
 * Pedido em linguagem natural: o modelo local só traduz a frase em escolhas de uma lista fechada.
 * Ele não calcula, não recomenda e não escreve número que apareça como dado. Tudo é validado aqui.
 */
import { pesosStay, type PesosStay } from "./stay.ts";

export interface Pedido { lugares: string[]; pesos: PesosStay; foraDeInundacao: boolean; ignorados: string[] }

const sim = (v: unknown) => v === true || v === "true";

export function interpretar(resposta: string, conhecidos: string[]): Pedido | null {
  let j: Record<string, unknown>;
  try {
    j = JSON.parse(resposta) as Record<string, unknown>;
  } catch {
    return null;
  }
  const citados = Array.isArray(j.lugares) ? j.lugares.filter((x): x is string => typeof x === "string") : [];
  const lugares = conhecidos.filter((c) => citados.some((x) => x.toLowerCase() === c.toLowerCase()));
  return {
    lugares,
    ignorados: citados.filter((x) => !conhecidos.some((c) => c.toLowerCase() === x.toLowerCase())),
    pesos: { ...pesosStay, registros: sim(j.menos_furtos) ? 3 : 0, comida: sim(j.gosta_de_restaurantes) ? 3 : pesosStay.comida },
    foraDeInundacao: sim(j.evitar_alagamento),
  };
}

export async function entender(frase: string, conhecidos: string[], endereco = "http://127.0.0.1:11434"): Promise<Pedido | null> {
  const modelos = (await fetch(`${endereco}/api/tags`).then((r) => r.json())) as { models: { name: string }[] };
  const modelo = modelos.models[0]?.name;
  if (!modelo) throw new Error("sem modelo");
  const r = await fetch(`${endereco}/api/generate`, {
    method: "POST",
    body: JSON.stringify({
      model: modelo, stream: false, format: "json", options: { temperature: 0 },
      prompt: `Extraia do pedido de um turista um JSON com as chaves "lugares" (lista, apenas nomes desta lista, escritos igual: ${conhecidos.join("; ")}), `
        + `"menos_furtos" (true ou false), "gosta_de_restaurantes" (true ou false), "evitar_alagamento" (true ou false). `
        + `Não invente. Responda só o JSON.\nPedido: ${frase.slice(0, 600)}`,
    }),
  });
  return interpretar(((await r.json()) as { response: string }).response, conhecidos);
}
