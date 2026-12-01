# Licenças das fontes (V01)

Leitura em 30/11/2026. Não é parecer jurídico. Páginas lidas por ferramenta automatizada; citações devem ser conferidas na origem antes de qualquer uso comercial.

**Classes:** *permitida* (texto claro autoriza o uso pretendido); *condicionada* (autoriza com obrigações); *pendente* (sem texto suficiente: não entra no produto). Testes técnicos internos não são incorporação.

| Fonte | Classe | Evidência | Obrigações ou lacunas |
|---|---|---|---|
| OpenStreetMap / Geofabrik | Condicionada | ODbL. "You are free to copy, distribute, transmit and adapt our data, as long as you credit OpenStreetMap" ([copyright](https://www.openstreetmap.org/copyright)) | Atribuição; bases derivadas sob ODbL |
| Urbis (`distritos-municipais`, `zoneamento`) | Condicionada | `license_id: CC BY-SA 4.0` no CKAN; [resumo da licença](https://creativecommons.org/licenses/by-sa/4.0/) permite uso comercial | Atribuição e ShareAlike. O registro traz `isopen: false` (inconsistência). Conferir cada conjunto |
| MapBiomas | Condicionada | "de uso público, aberto e gratuito mediante referência", com link "CC BY 4.0" ([uso de dados](https://brasil.mapbiomas.org/uso-de-dados/)) | Atribuição. Destino do link da licença não conferido |
| SPTrans (GTFS, Olho Vivo) | **Pendente** | Cadastro de desenvolvedor: dados "gratuitos" e "não poderão ser alugados, sub-licenciados ou vendidos" ([condições](https://www.sptrans.com.br/desenvolvedores/cadastro-desenvolvedores/registro-desenvolvedores-pf/)) | Nada sobre armazenar, exibir ou derivar. O download funcionou sem login, mas isso não é licença. Restrição pode afetar monetização |
| SSP-SP | **Pendente** | Nenhuma licença nas páginas lidas. O portal estadual cita o [Decreto 68.769/2024](https://dadosabertos.sp.gov.br/about) (licença aberta), sem prova de que cubra esta base. PDF `Dados_Abertos.pdf` não lido (sem leitor de PDF) | Texto do decreto não obtido. Termo de responsabilidade citado para acesso ao histórico |
| IBGE (malhas, Censo, CNEFE) | **Pendente** | FTP: "Todos os arquivos aqui disponíveis são públicos." `www.ibge.gov.br` devolveu 403. A [Overture](https://docs.overturemaps.org/attribution/) declara CC0 para dados do IBGE, o que não é termo do IBGE | Buscar termo na biblioteca do IBGE ou pedir confirmação |
| ITBI (Prefeitura) | **Pendente** | Nenhum termo na página | Decreto municipal de dados abertos não obtido |
| CNES e INEP | **Pendente, com risco** | Rodapé dos portais: "Atribuição-SemDerivações 3.0" | Se valer para os dados, impede derivados. Verificar licença específica do conjunto |
| Overture | **Pendente** | Licença varia por tema; só a exigência de atribuição foi lida literalmente | Ler licença por tema |
| dadoscrimesp | Condicionada | CC BY-SA 4.0 no repositório | Só conferência |
| FipeZAP (locação) | **Pendente** | A página da Fipe traz só "© 2026 Todos os direitos reservados à Fipe" ([índice](https://www.fipe.org.br/pt-br/indices/fipezap/)) | Pedir autorização a fipezap@fipe.org.br. Uso só local; valores fora do Git |
| ITBI agregado (itbisp/itbi-sp-dados) | Condicionada | CC BY 4.0 declarada no repositório; `LICENSE` incluído | Atribuição. O projeto cruza também com o GeoSampa (não usamos o GeoSampa diretamente) |
| ITBI, dado de origem (Fazenda) | Condicionada, **a confirmar** | [pracadata](https://huggingface.co/datasets/pracadata/brazil-itbi) relata resposta por LAI (protocolo 103469, 29/10/2026): Lei municipal 17.901/2023 e Decreto 63.463/2024, com atribuição | Relato de terceiro: conferir a lei e, se possível, a resposta |
| crisp-dm-iptu-itbi-sp | Não usar | Sem licença; contém cadastro e matrícula de imóveis | Privacidade |
| Termômetro (anúncios) | Proibida no produto | Origem declarada QuintoAndar | Não usar |

## Contexto legal geral

- [Decreto federal 8.777/2016](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/decreto/d8777.htm), art. 4º: bases federais publicadas "são de livre utilização". Pode amparar IBGE, CNES e INEP, que são federais; isso é interpretação minha e precisa de confirmação jurídica, inclusive pelo conflito com o rodapé "SemDerivações".
- [Lei 14.129/2021](https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14129.htm), art. 29: livre utilização, observada a LGPD. Sua aplicação a Estado e Município depende de adoção por norma própria, não verificada.

## Resultado do V01: **reprovado por enquanto**

O critério exigia nenhuma fonte do MVP pendente. SSP-SP, SPTrans e IBGE estão pendentes. Efeito: segurança e mobilidade podem ser prototipadas, mas **não publicadas**.

## Para você enviar (pedidos via Lei de Acesso à Informação, Lei 12.527/2011)

**À SSP-SP (Fala.SP):**
> Solicito informar a licença ou os termos de uso da base "SPDadosCriminais" publicada no portal de transparência. Pergunto se é permitido armazenar, agregar, exibir em plataforma pública, redistribuir dados derivados e utilizá-los em serviço com finalidade comercial, e qual atribuição é exigida. Pergunto também se o Decreto estadual 68.769/2024 se aplica a essa base, como são definidas as coordenadas (inclusive valores padrão ou aproximados) e se há dicionário de dados e registro de mudanças de metodologia.

**À SPTrans (e-SIC municipal):**
> Solicito informar os termos de uso do arquivo GTFS e da API Olho Vivo. Pergunto se é permitido armazenar histórico, calcular indicadores derivados, exibi-los em plataforma pública e incluí-los em serviço que tenha planos pagos, sem venda dos dados em si. Informem a atribuição exigida.

**À Fipe (fipezap@fipe.org.br):**
> Solicito informar se é permitido armazenar e exibir, em plataforma pública com atribuição, os preços médios de locação por cidade e bairro divulgados nos informes do Índice FipeZAP, inclusive em serviço com planos pagos, e quais as condições.

**Ao IBGE (canal de atendimento):**
> Solicito informar a licença aplicável ao CNEFE do Censo 2022, às malhas territoriais e aos agregados por setor, incluindo redistribuição e uso comercial de produtos derivados.

## Hospedagem e fotos (01/12/2026)

| Fonte | Uso | Condição |
|---|---|---|
| OpenStreetMap | Hospedagem, restaurantes, pontos do roteiro | ODbL, atribuição |
| Wikimedia Commons (API) | Fotos consultadas ao vivo | Licença por foto, mostrada com autor e data. A consulta envia coordenadas arredondadas da região ao serviço |
| Open-Meteo (ERA5, CAMS) | Chuva e PM2,5 mensais | CC BY 4.0; API gratuita só para uso não comercial |
| OSM amenity=police | Unidades policiais no mapa | ODbL |
