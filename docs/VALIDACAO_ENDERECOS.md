# Validação de endereços (01/12/2026)

Validação dos resultados mostrados ao usuário, conferidos contra os arquivos originais e fontes externas, não só por testes de código. Scripts em `experiments/P2-atlas-vivo/auditoria/`.

## 1. Endereço de referência: Rua Pedro Madureira, 415 (Jardim São Paulo)

Coordenada pelo CNEFE: −23,49380, −46,61806 (precisão "exato", pelo número da casa).

| Item | Na tela | Conferência | Resultado |
|---|---|---|---|
| Preço do m², Santana, 2025 | R$ 4.543 (1.669 vendas) | CSV do ITBI SP; conferência externa da pessoa responsável | Confere |
| Mediana da cidade | R$ 4.852, diferença −6% | mesmo CSV | Confere |
| Horário do metrô | "04h00 às 23h59" | Metrô: estação aberta das 4h40 à 00h18 | **Errado, corrigido** |
| Intervalo do trem | "1 a 15 min" | GTFS: 60 s literais no arquivo | Valor do arquivo, aproximado; agora rotulado assim |
| Furto / roubo / furto de veículo / lesão dolosa | 98 / 44 / 146 / 13 | recontagem no CSV da SSP | Confere, sem boletim repetido |
| "Sem área de delegacia" no PDF | sem dado | ponto dentro do 9º DP (Carandiru), sem limite desenhado | Explicado e corrigido (seção 4) |
| Escola "sem nome" | sem nome | OSM: `official_name` = Escola Estadual Professor Antonio Lisboa | **Erro de extração, corrigido** |
| Inundação | fora das áreas mapeadas | camada original do SGB | Confere |
| Estação a 140 m | linha reta 143 m, pelas ruas 142 m | ver seção 6 | Plausível; mede até o ponto da parada, não até o acesso |

## 2. Horários e GTFS

**Causa do erro.** O GTFS da SPTrans modela o metrô com `frequencies.txt`: cada viagem tem uma janela de partida **no terminal** (04:00 a 23:59) e um intervalo. A tela mostrava essa janela como se fosse o horário da estação.

**Recálculo pelo GTFS** (`auditoria/gtfs_estacao.py`): na Jardim São Paulo, sentido Tucuruvi, primeira passagem 04:37 e última 00:32; sentido Jabaquara, 04:03 e 23:58. O sentido Jabaquara passaria antes da abertura oficial (4h40), o que mostra que a grade do GTFS é uma aproximação, não o horário de operação.

**Calendário.** O único serviço do metrô é `USD`, todos os dias, de 01/10/2023 a 01/06/2027. Não há serviço especial de fim de semana, de feriado nem da madrugada de sábado (24 horas, experimental até janeiro de 2027, segundo o Metrô).

**Após a meia-noite.** O arquivo não usa horários acima de 24:00 para o metrô; a janela termina às 23:59.

**Intervalos.** São os valores literais do arquivo, em segundos: Linhas 1 e 2 com 60, 120, 180, 300 e 900; Linha 15 sempre 900 (15 min). Não há arredondamento nosso. O valor de 1 minuto é baixa precisão do arquivo.

**Correção.** Tabela oficial de abertura e fechamento por estação (Linhas 1, 2, 3 e 15), transcrita de https://www.metro.sp.gov.br/sua-viagem/horarios/ em 01/12/2026 (`data/raw/metro/`, SHA-256 `406c0961…b8945e7`). As estações dessas linhas no GTFS acham o horário oficial (teste automático `tests/horarios.test.ts`). Linhas 4, 5, 6, 17 e CPTM: a tela diz "consulte a operadora", porque a página não as traz. O intervalo continua aparecendo, rotulado como aproximado da grade.

## 3. Ocorrências (SSP)

Recontagem independente no CSV consolidado da SSP (`data/derived/ssp_capital.csv`, arquivos de 26/11/2026), por célula H3 de resolução 8 (cerca de 0,74 km²), naturezas `FURTO - OUTROS`, `ROUBO - OUTROS`, `FURTO DE VEÍCULO` e `LESÃO CORPORAL DOLOSA`.

- **Período:** 11/2025 a 10/2026 pelo **mês estatístico** da SSP (`ANO_ESTATISTICA`, `MES_ESTATISTICA`), não pela data do fato.
- **Duplicidade:** 0 boletins repetidos (chave ano + número + delegacia) nos 33 endereços. Um mesmo boletim pode aparecer em duas naturezas e, então, conta nas duas.
- **Coordenadas:** só entram registros com coordenada dentro do município. Na célula do endereço de referência, 14 furtos caem num único ponto (−23,49207, −46,61641, junto à estação) e 12 furtos de veículo em outro. São coordenadas repetidas, provavelmente de referência, o que reduz a precisão local.
- **Supressão:** contagens de 1 a 4 aparecem como "menos de 5".
- **Resultado:** em 33 de 33 endereços, os números da tela são iguais à recontagem.

## 4. "Sem área de delegacia" no PDF e ocorrências na tela

São dois métodos diferentes:

1. **Por área de delegacia** (resumo e painel de Segurança): soma os boletins pela delegacia responsável e permite a série mensal e a variação anual. Depende do limite da área, que vem do projeto dadoscrimesp. Oito delegacias não têm limite desenhado, entre elas o **9º DP (Carandiru)**, que atende o endereço de referência.
2. **Por hexágono** (detalhes e mapa): conta os boletins pela coordenada informada, numa célula de cerca de 0,7 km², sem depender da delegacia.

O resumo dizia apenas "sem área de delegacia" e ignorava o segundo método. **Correção:** sem área de delegacia, o resumo e o PDF mostram a contagem em volta ("142 furtos e roubos registrados em volta, em 12 meses") e explicam o método. Na amostra, 2 de 33 endereços caem em delegacia sem limite.

## 5. Estabelecimentos

Os locais vêm do OpenStreetMap (extrato de 29/11/2026). A pessoa responsável confirmou externamente a Drogaria São Paulo, a Prevent Senior e o Parque Domingos Luís. A situação atual (aberto ou fechado) **não pode ser confirmada pelos dados**: o OSM não traz data de verificação na maioria dos pontos, e não houve visita.

**Escola sem nome:** é a **Escola Estadual Professor Antonio Lisboa** (Rua Professor Fábio Fanucchi, 425; e-mail da Secretaria da Educação no próprio cadastro do OSM). O objeto tem `official_name` e `short_name`, mas não `name`. **Erro sistemático:** os extratores só liam `name`. Agora leem `name`, depois `short_name`, depois `official_name`, nos quatro extratores (serviços, lugares, hospedagem e polícia).

## 6. Coordenada, distâncias e acessos

- **Geocodificação**, comparada com 32 endereços com número no OpenStreetMap, sorteados um por subprefeitura (referência independente do CNEFE): erro mediano de **14 m**, percentil 90 de **160 m** e máximo de **3.047 m**.
- **"Exato" que não é exato:** 3 de 24 (Av. do Café, 33: 105 m; Rua Benedito Jacinto Mendes, 77: 130 m; Rua Padre João Manuel, 1163: 160 m). O OSM também pode errar; o par só mostra discordância.
- **"Aproximado" pode errar muito:** Av. Nova Cantareira, 200 caiu a 3 km (no Tremembé); Av. Nordestina, 5834 e Estrada Ecoturística de Parelheiros, 5252, a cerca de 1 km. **Correção:** o aviso na busca passou a dizer "número não encontrado: posição estimada, pode errar por centenas de metros".
- **Distância até a estação:** é medida até o ponto da parada no GTFS, não até a entrada. Em estações no meio de avenidas ou do leito ferroviário (Artur Alvim, Pirituba), o caminho pelas ruas sai muito maior ou não é encontrado em 2 km. Os acessos reais (`railway=subway_entrance` do OSM) ainda não são usados.
- **Caminhada:** 4,3 km/h (72 m/min), conferida como coerente pela pessoa responsável.

## 7. Inundação (SGB)

- **Interseção:** em 33 de 33 endereços, o resultado da camada da tela é o mesmo da camada original do SGB, sem simplificação. Dois endereços estão fora da área, mas a menos de 50 m dela (Estrada Ecoturística de Parelheiros, 5252; Av. Nova Cantareira, 200). Com erro de geocodificação, a resposta pode mudar: um alerta de borda seria mais honesto.
- **O ano 2019:** é o atributo `ano` da camada na base do SGB. O mapeamento foi executado pelo **IPT em 2014** (`execucao` = "IPT (2014)", projeto "Cartas de Suscetibilidade a Movimentos Gravitacionais de Massa e Inundações"), por modelagem validada em campo. Não é data de evento nem de levantamento recente. **Correção:** a tela passou a dizer "carta IPT de 2014, base SGB".

## 8. Amostra de 33 endereços

Um endereço com número do OSM sorteado em cada uma das 32 subprefeituras (semente 20261201), mais o endereço de referência. Ocorrências na ordem furto / roubo / furto de veículo / lesão dolosa. ✓ = tela igual à conferência no arquivo original.

| Subprefeitura | Endereço | Precisão | Erro vs OSM | Delegacia | Inundação (tela = SGB) | Ocorrências (tela = SSP) | Estação, reta / ruas | Horário oficial |
|---|---|---|---|---|---|---|---|---|
| Aricanduva / Formosa / Carrão | Rua Rêgo Barros, 1104 | exato | 5 m | 41º DP – Vila Rica | fora ✓ | 128/74/42/15 ✓ | Vila União, 3945 m / > 2 km ou sem rua | 4h40 à 00h00 |
| Butantã | Rua Edgar Machado Sant'ana, 217 | exato | 7 m | 51º DP – Butantã | fora ✓ | 140/67/15/13 ✓ | São Paulo - Morumbi, 1871 m / > 2 km ou sem rua | sem tabela |
| Campo Limpo | Avenida Carlos Lacerda, 3019 | aproximado | 25 m | 47º DP – Capão Redondo | fora ✓ | 184/174/26/29 ✓ | Capão Redondo, 825 m / 955 m | sem tabela |
| Capela Do Socorro | Avenida Dona Belmira Marin, 705 | exato | 20 m | 85º DP – Jardim Mirna | fora ✓ | 205/128/18/28 ✓ | Grajaú, 367 m / 472 m | sem tabela |
| Casa Verde / Limão / Cachoeirinha | Avenida Deputado Emílio Carlos, 1834 | exato | 8 m | 40º DP – Vila Santa Maria | fora ✓ | 87/39/13/13 ✓ | João Paulo I, 1607 m / > 2 km ou sem rua | sem tabela |
| Cidade Ademar | Avenida Cupecê, 5310 | exato | 24 m | 98º DP – Jardim Míriam | fora ✓ | 209/95/27/28 ✓ | Jabaquara, 3830 m / > 2 km ou sem rua | 4h40 à 00h06 |
| Cidade Tiradentes | Rua do Pai Nosso, 47 | exato | 11 m | 54º DP – Cidade Tiradentes | fora ✓ | 52/45/15/28 ✓ | Antônio Gianetti Neto, 2965 m / > 2 km ou sem rua | sem tabela |
| Ermelino Matarazzo | Rua Sonho Gaúcho, 113 | exato | 9 m | 64º DP – Cidade A. E. Carvalho | fora ✓ | 111/27/15/28 ✓ | Artur Alvim, 1670 m / > 2 km ou sem rua | 4h40 à 00h21 |
| Freguesia / Brasilândia | Rua Balsa, 682 | exato | 41 m | 28º DP – Freguesia do Ó | Alta ✓ | 158/52/39/19 ✓ | Freguesia Do Ó, 811 m / 1073 m | sem tabela |
| Guaianases | Avenida Nordestina, 5834 | aproximado | 1052 m ⚠ | 67º DP – Jardim Robru | fora ✓ | 106/66/13/28 ✓ | José Bonifácio, 2473 m / > 2 km ou sem rua | sem tabela |
| Ipiranga | Rua Cirino Faro, 70 | exato | 28 m | 16º DP – Vila Clementino | fora ✓ | 159/80/95/17 ✓ | Alto Do Ipiranga, 842 m / 1098 m | 4h40 à 00h13 |
| Itaim Paulista | Avenida dos Ipês, 514 | aproximado | 16 m | 59º DP – Jardim Noêmia | fora ✓ | 57/39/15/25 ✓ | Jardim Helena - Vila Mara, 1412 m / 1691 m | sem tabela |
| Itaquera | Rua São Teodoro, 1198 | exato | 1 m | 53º DP – Parque do Carmo | fora ✓ | 102/74/59/21 ✓ | Dom Bosco, 1654 m / 1873 m | sem tabela |
| Jabaquara | Avenida do Café, 33 | exato | 105 m ⚠ | 35º DP – Jabaquara | fora ✓ | 287/122/83/19 ✓ | Conceição, 106 m / 203 m | 4h40 à 00h08 |
| Jaçanã / Tremembé | Avenida Edú Chaves, 412 | aproximado | 18 m | 73º DP – Jaçanã | Baixa ✓ | 115/30/19/26 ✓ | Tucuruvi, 3306 m / > 2 km ou sem rua | 4h40 à 00h14 |
| Lapa | Rua Aliança Liberal, 37 | exato | 11 m | 91º DP – Ceagesp | fora ✓ | 211/45/35/6 ✓ | Domingos De Moraes, 446 m / 585 m | sem tabela |
| M'Boi Mirim | Rua Nova Providência, 489 | aproximado | 9 m | **sem área** | fora ✓ | 69/75/9/25 ✓ | Capão Redondo, 4731 m / > 2 km ou sem rua | sem tabela |
| Mooca | Avenida Rangel Pestana, 1350 | exato | 22 m | 12º DP – Pari | Média ✓ | 832/215/45/44 ✓ | Brás, 529 m / 1104 m | sem tabela; sem tabela; sem tabela |
| Parelheiros | Estrada Ecoturistica de Parelheiros, 5252 | aproximado | 1057 m ⚠ | 25º DP – Parelheiros | fora (a menos de 50 m: Baixa) ✓ | 7/6/<5/<5 ✓ | Varginha, 6495 m / > 2 km ou sem rua | sem tabela |
| Penha | Rua Padre Tomás de Vilanova, 66 | exato | 13 m | 65º DP – Artur Alvim | fora ✓ | 109/42/51/23 ✓ | Artur Alvim, 913 m / > 2 km ou sem rua | 4h40 à 00h21 |
| Perus / Anhanguera | Rua Dedalion, 327 | exato | 6 m | 46º DP – Perus | fora ✓ | 129/67/<5/9 ✓ | Perus, 1738 m / > 2 km ou sem rua | sem tabela |
| Pinheiros | Rua Padre João Manuel, 1163 | exato | 160 m ⚠ | 78º DP – Jardins | fora ✓ | 683/141/21/30 ✓ | Oscar Freire, 800 m / 853 m | sem tabela |
| Pirituba / Jaraguá | Rua Rosalio José da Conceição, 423 | exato | 10 m | 87º DP – Vila Pereira Barreto | fora ✓ | 61/36/29/8 ✓ | Pirituba, 825 m / 1695 m | sem tabela |
| Santana / Tucuruvi | Avenida Nova Cantareira, 200 | aproximado | 3047 m ⚠ | 20º DP – Água Fria | fora (a menos de 50 m: Média) ✓ | 15/<5/<5/<5 ✓ | Tucuruvi, 2420 m / > 2 km ou sem rua | 4h40 à 00h14 |
| Santo Amaro | Rua Marituba, 363 | exato | 2 m | 11º DP – Santo Amaro | fora ✓ | 174/70/7/12 ✓ | Washington Luís, 1393 m / 1739 m | sem tabela |
| Sapopemba | Rua Benedito Jacinto Mendes, 77 | exato | 130 m ⚠ | 41º DP – Vila Rica | fora ✓ | 87/54/38/24 ✓ | Vila União, 510 m / 762 m | 4h40 à 00h00 |
| São Mateus | Avenida Mateo Bei, 1252 | exato | 13 m | 49º DP – São Mateus | fora ✓ | 104/45/62/27 ✓ | Fazenda Da Juta, 1976 m / > 2 km ou sem rua | 4h40 à 00h00 |
| São Miguel | Rua Dona Amélia de Leuchtemberg, 299 | exato | 8 m | 32º DP – Itaquera | fora ✓ | 70/42/21/22 ✓ | José Bonifácio, 2455 m / > 2 km ou sem rua | sem tabela |
| Sé | Rua Marconi, 125 | exato | 10 m | 3º DP – Campos Elíseos | fora ✓ | 3353/969/17/194 ✓ | República, 274 m / 360 m | 4h40 à 00h25; sem tabela |
| Vila Maria / Vila Guilherme | Rua Silva Guimarães, 691 | aproximado | 9 m | 39º DP – Vila Gustavo | fora ✓ | 57/13/25/9 ✓ | Parada Inglesa, 1399 m / 1847 m | 4h40 à 00h16 |
| Vila Mariana | Travessa Eleru, 7 | exato | 14 m | 16º DP – Vila Clementino | fora ✓ | 217/96/92/19 ✓ | Praça Da Árvore, 466 m / 665 m | 4h40 à 00h14 |
| Vila Prudente | Rua Orfanato, 363 | exato | 18 m | 56º DP – Vila Alpina | fora ✓ | 225/107/83/23 ✓ | Vila Prudente, 494 m / 675 m | 4h40 à 00h00; 4h40 à 00h07 |
| Santana / Tucuruvi (pedido) | Rua Pedro Madureira, 415 | exato | — | **sem área** | fora ✓ | 98/44/146/13 ✓ | Jardim São Paulo-ayrton Senna, 143 m / 142 m | 4h40 à 00h18 |

## 9. Correções feitas

1. Horário das estações pela tabela oficial do Metrô; intervalo do GTFS rotulado como aproximado.
2. Resumo e PDF usam a contagem em volta quando o ponto cai em delegacia sem limite desenhado.
3. Nomes do OSM: `short_name` e `official_name` quando falta `name`.
4. Rótulo da inundação: carta do IPT de 2014, base do SGB.
5. Aviso mais claro para posição aproximada.
6. Dossiê em PDF refeito: mapa do entorno com o endereço marcado, resumo, mobilidade com horário oficial, caminhada, ocorrências, preço com gráfico de 2016 a 2025, fontes e método. Duas páginas A4 sem página vazia, testado em dois endereços.

## 10. Confiabilidade atual (avaliação)

| Dado | Confiança | Por quê |
|---|---|---|
| Preço de venda (ITBI) | Alta | Confere com o CSV de origem; limite: preço declarado e área do IPTU |
| Ocorrências por hexágono | Média-alta | Contagem exata; coordenadas repetidas e mês estatístico reduzem a precisão local |
| Ocorrências por delegacia | Média | 8 delegacias sem limite |
| Inundação | Média | Carta de 2014, escala regional; borda sensível ao erro de geocodificação |
| Endereço | Média | Mediana de 14 m, mas cauda longa nos "aproximados" e alguns falsos "exatos" |
| Comércio e serviços | Média-baixa | OSM colaborativo, sem data de verificação; ausência não prova ausência |
| Horário do metrô | Alta nas Linhas 1, 2, 3 e 15 | Tabela oficial; demais linhas sem fonte |
| Intervalo dos trens | Baixa | GTFS com valores grosseiros para o metrô |

## 11. Sugestões de método

- Medir a caminhada até as entradas reais das estações (`railway=subway_entrance`).
- Para posição "aproximada", mostrar um raio de incerteza no mapa e não afirmar "dentro" ou "fora" de inundação quando a borda estiver dentro desse raio.
- Usar a data do fato além do mês estatístico, e marcar no mapa as coordenadas repetidas.
- Buscar o limite das 8 delegacias sem área (pedido por LAI à SSP).
- Repetir esta auditoria a cada atualização de dados, guardando a tabela.
- Conferir os horários das Linhas 4 e 5 (Motiva), 6 (LinhaUni) e da CPTM nas páginas das operadoras.


---

# Segunda rodada: 398 endereços e confiança calibrada (01/12/2026)

## 12. Amostra

`auditoria/amostra300.py`: endereços com número do OpenStreetMap, 10 por subprefeitura (320), mais 40 a até cerca de 400 m de estação e 40 a até 100 m de borda de área de inundação. Semente 20261201.

**Independência.** Foram excluídos os endereços do OSM com origem declarada IBGE, CNEFE ou prefeitura, para não comparar o CNEFE com ele mesmo. A grande maioria (117 mil) não declara origem: não dá para garantir que nenhum foi copiado de base oficial. A medida é de **discordância entre duas fontes**, não de erro absoluto. Não usei Nominatim, Pelias nem Overture: os dois primeiros enviariam os endereços a um serviço externo (Nominatim) ou exigiriam instalar um servidor (Pelias); o Overture exige baixar dezenas de GB. Fica como próximo passo, com autorização.

Resultado: 398 endereços, 3 sem resultado (0,8%), 395 comparados.

## 13. O que causava os erros grandes

1. **Número ausente no cadastro:** o buscador pegava o número mais próximo do mesmo lado da rua, mesmo que fosse 3.000 números adiante (Av. Sapopemba, 5905 caiu a 11 km).
2. **Ruas homônimas:** entre ruas de mesmo nome, ganhava a primeira, não a que tinha número perto do pedido (Rua São Bento, 286, na Sé, caiu no Jardim Ângela, a 26 km).
3. **Nome parecido:** "Rua Peroba" achava "Rua Peroba Rosa", a 50 km.

**Correções no buscador** (`src/busca.ts`, com testes): interpolação entre os dois vizinhos quando estão a menos de 1,5 km um do outro; entre homônimas, preferência pela que tem número mais próximo; aviso quando o nome achado tem palavras que a busca não tinha.

## 14. Classes de confiança calibradas

Classe definida antes de olhar os erros: **exato** (número no cadastro, nível CNEFE até 4), **vizinho** (estimado a até 20 números), **incerto** (mais de 20 números, nome que não bate ou homônimo). Raio = percentil 90 do erro, calculado na metade par da amostra e conferido na metade ímpar.

| Classe | n | Mediana | 9 em 10 até | Máximo | Raio usado | Na metade de conferência, dentro do raio |
|---|---|---|---|---|---|---|
| Exato | 303 | 11 m | 48 m | 7.767 m | **50 m** | 91% |
| Vizinho | 57 | 17 m | 133 m | 14.950 m | **180 m** | 94% |
| Incerto | 35 | 56 m | 1.073 m | 50.070 m | **sem raio**: pedir confirmação | — |

Antes das correções, a classe "aproximado" tinha 9 em 10 até 1.973 m; depois, os "vizinhos" ficam em 133 m.

**Na tela:** selo de confiança no resumo e no PDF; círculo tracejado e hachurado com o raio em volta do marcador; posição incerta com marcador tracejado, aviso para arrastar e sem afirmação sobre inundação; ao arrastar, a posição vira "escolhida no mapa" e tudo é recalculado. Perto de borda (a área de inundação passa dentro do raio), o resumo diz "na borda de uma área com tendência a inundação" em vez de "fora".

**Limites:** o raio é circular e da cidade inteira; não há raio por região. Um homônimo sem nome parcial (Rua dos Ciclames, 15 km) ainda passa como "vizinho".

## 15. Entradas de estação

221 entradas do OSM (`railway=subway_entrance`, `train_station_entrance`) ligadas a 77 das 189 estações; 49 marcadas acessíveis. Nessas, a caminhada vai até a entrada mais próxima; nas demais, até o ponto da parada, e a tela diz qual. A Jardim São Paulo não tem entrada mapeada.

## 16. Quadro de qualidade

Aba **Qualidade** na tela Dados: o que foi conferido, aproximado ou incompleto, com como foi conferido e o limite principal; histogramas do erro de posição por classe. Não há porcentagem de confiança agregada: não existe método defensável para somar fontes tão diferentes num só número.

## 17. O que não foi feito nesta rodada

- Status operacional em tempo real (Direto dos Trens respondeu 401; ARTESP e Trilhos Agora não investigados); posição de ônibus segue dependendo da chave Olho Vivo.
- Cruzamento de estabelecimentos com Overture, CNES e Receita Federal.
- Mapas de inundação mais recentes, drenagem, impermeabilização e temperatura de superfície.
- Data do fato nas ocorrências e mapa das coordenadas repetidas.
