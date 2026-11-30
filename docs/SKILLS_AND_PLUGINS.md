# HABITAT: skills, plugins e MCPs (30/11/2026)

## Usadas nesta rodada
- `engenharia-de-projetos`: porte e fluxo da tarefa.
- `geospatial-intelligence`: critérios de CRS, qualidade e limitações dos dados.
- `advanced-design-intelligence`: critérios de design.
- Busca web e chamadas HTTP reais. Nenhum subagente. Nada foi instalado.

## Instaladas e úteis nas próximas fases
`impeccable` (crítica e polimento), `frontend-design` (direção visual), `taste-skill` (landing page), `ui-ux-pro-max` (consulta), `dataviz`, `superpowers`, `code-review`, `engenharia-de-performance`, `geo-mcp-servers`. Plugins: Playwright (teste visual), Context7 e Figma (ambos pedem autenticação).

## Candidatas, não instaladas (precisam da sua autorização)

| Recurso | Para quê | Verificado | Recomendação |
|---|---|---|---|
| [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | GSAP oficial | MIT, push 29/07/2026 | Instalar quando começar a landing |
| [maplibre/maplibre-agent-skills](https://github.com/maplibre/maplibre-agent-skills) | MapLibre oficial | MIT, push 30/11/2026 | Instalar na fundação |
| [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills) | Three.js (comunidade) | MIT, push 19/10/2026 | Não agora; sem Three.js no MVP |

Verifiquei apenas licença, atividade e origem. O conteúdo e os scripts de cada skill precisam ser revisados antes da instalação.

## MCPs
Indispensável agora: Playwright. Desejável: Context7. Figma só se houver design no Figma. Servidor MCP de PostGIS: avaliar quando o banco existir, somente leitura.

## Bibliotecas (versões no npm em 30/11/2026)
maplibre-gl 6.20.0 (BSD-3), @deck.gl/core 9.4.2 (MIT), pmtiles 4.5.0, h3-js 4.5.0, react 19.3.1, vite 8.4.0, next 16.4.6, motion 14.14.0, three 0.187.0, gsap 3.15.1 (licença própria "no charge", não é MIT).

## Instaladas em 30/11/2026 (escopo do projeto)

Esta seção substitui a situação "não instaladas" da tabela acima para MapLibre e GSAP.

| Plugin | Commit revisado e instalado | Licença | Finalidade | Custo permanente estimado |
|---|---|---|---|---|
| `maplibre-agent-skills@maplibre` | `22b8348` | ver `LICENSE.md` do repositório | Mapa, PMTiles, estilos, migração v6 (V06, V07, P2) | ~1.747 tokens por sessão |
| `gsap-skills@gsap-skills` | `aed9cfd` | MIT | Motion da landing page | ~1.135 tokens por sessão |

- Revisão: skills em Markdown (e um `llms.txt`), sem hooks, agentes ou servidores MCP; busca por comandos de risco e Unicode oculto sem achados nos plugins instalados.
- Configuração em `.claude/settings.json`. Atualizações do marketplace podem trazer conteúdo não revisado.
- GSAP só será usado na landing; até lá o plugin pode ser desativado para economizar contexto.
- Cópia de segurança da configuração global: `~/.claude/settings.json.bak-habitat-20261130`.

## Revisão concluída (30/11/2026)

Um subagente leu na íntegra os 10 `SKILL.md` do plugin MapLibre, os 8 do GSAP e o `llms.txt`. Licenças: MIT nos dois repositórios (o do MapLibre traz `NOTICE` citando a Mapbox). Não achou exfiltração, mudança de configuração nem texto oculto. O relatório não foi reconferido linha a linha.

**GSAP está desativado** até a landing page.

Cuidados ao usar:
- MapLibre: rodapés pedem abrir issue no repositório, e `maplibre-skill-authoring` pede enviar material da sessão. Não fazer sem autorização.
- MapLibre: sugere `npm install` e CDN com versão flutuante; fixar versões. Tiles públicos do OSM e Nominatim têm políticas de uso nem sempre citadas.
- GSAP: erros apontados em `gsap-scrolltrigger` (exemplo com `Max` indefinido; ordem de `refreshPriority` invertida), `gsap-plugins` (nomes e padrões de API) e `gsap-frameworks` (tipo duplicado). Conferir na documentação oficial.
