/**
 * Gera dist/urboptica.html: o site inteiro num arquivo. Rodar após `vite build`.
 * Ficam de fora ruas (caminhos a pé) e endereços, que somam quase 200 MB.
 * O mapa de fundo continua vindo da internet. Contém dados com licença pendente: não distribuir.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const assets = readdirSync("dist/assets");
const ler = (f) => readFileSync(`dist/assets/${f}`, "utf8");
const worker = assets.find((f) => f.includes("worker"));
const app = assets.filter((f) => f.endsWith(".js") && f !== worker);
const css = assets.filter((f) => f.endsWith(".css"));
if (!worker || app.length !== 1) throw new Error(`esperava um pacote e um worker, achei: ${assets.join(", ")}`);

const arquivos = Object.fromEntries(readdirSync("public/gen")
  .filter((f) => statSync(`public/gen/${f}`).isFile())
  .map((f) => [f, readFileSync(`public/gen/${f}`)]));
arquivos["__worker"] = Buffer.from(ler(worker));
const pacote = Object.fromEntries(Object.entries(arquivos).map(([n, b]) => [n, gzipSync(b, { level: 9 }).toString("base64")]));

// "</script" dentro do código fecharia a etiqueta antes da hora
const seguro = (s) => s.replaceAll("</script", "<\\/script");
const fontes = readFileSync("dist/index.html", "utf8").match(/<link[^>]+fonts\.(googleapis|gstatic)[^>]+>/g) ?? [];

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>urbóptica</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='10' fill='none' stroke='%230d0d0d' stroke-width='6'/%3E%3C/svg%3E" />
${fontes.join("\n")}
<style>${css.map(ler).join("\n")}</style>
</head>
<body>
<div id="root"><p style="padding:24px;font-family:system-ui">Abrindo a urbóptica…</p></div>
<script type="application/json" id="dados">${JSON.stringify(pacote)}</script>
<script type="text/plain" id="app">${seguro(ler(app[0]))}</script>
<script type="module">
const dados = JSON.parse(document.getElementById("dados").textContent);
const abrir = async (b64) => {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
};
const tipo = (n) => n === "__worker" ? "text/javascript" : n.endsWith(".bin") ? "application/octet-stream" : "application/json";
const urls = {};
const comoData = (blob) => new Promise((ok) => {
  const leitor = new FileReader();
  leitor.onload = () => ok(leitor.result);
  leitor.readAsDataURL(blob);
});
for (const [nome, b64] of Object.entries(dados)) {
  const blob = new Blob([await abrir(b64)], { type: tipo(nome) });
  urls[nome] = nome === "__worker" ? URL.createObjectURL(blob) : await comoData(blob);
}
globalThis.__urbo = { arquivos: urls, worker: urls.__worker };
const s = document.createElement("script");
s.type = "module";
s.textContent = document.getElementById("app").textContent;
document.body.append(s);
</script>
</body>
</html>
`;
writeFileSync("dist/urboptica.html", html);
console.log(`dist/urboptica.html: ${(Buffer.byteLength(html) / 1e6).toFixed(1)} MB, ${Object.keys(pacote).length} arquivos embutidos`);
