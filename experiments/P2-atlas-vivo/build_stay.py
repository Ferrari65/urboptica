"""Hospedagem, atrações e comida do OpenStreetMap (ODbL), para o modo "Onde se hospedar".

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/build_stay.py
Só entra o que está no mapa colaborativo, com nome. Não há preço, avaliação nem disponibilidade.
Os pontos do roteiro são achados pelo nome no próprio OSM, nunca digitados à mão.
"""
import json
import pathlib

import duckdb
import h3

PBF = "data/derived/v04/rmsp.osm.pbf"
OUT = pathlib.Path("experiments/P2-atlas-vivo/public/gen")
HOSPEDAGEM = {"hotel": "Hotel", "hostel": "Hostel", "guest_house": "Pousada", "apartment": "Apartamento", "motel": "Motel"}
# rótulo mostrado -> nome exato no OSM (o primeiro que existir)
ROTEIRO = {
    "MASP": ["Museu de Arte de São Paulo Assis Chateaubriand", "Museu de Arte de São Paulo", "MASP"],
    "Parque Ibirapuera": ["Parque Ibirapuera"],
    "Liberdade": ["Praça da Liberdade", "Praça da Liberdade-Japão", "Japão-Liberdade"],
    "Pinacoteca": ["Pinacoteca do Estado de São Paulo", "Pinacoteca de São Paulo", "Pinacoteca Luz"],
    "Mercado Municipal": ["Mercado Municipal Paulistano", "Mercado Municipal de São Paulo"],
    "Beco do Batman": ["Beco do Batman"],
    "Museu do Ipiranga": ["Museu do Ipiranga", "Museu Paulista"],
    "Theatro Municipal": ["Theatro Municipal de São Paulo", "Teatro Municipal de São Paulo", "Theatro Municipal"],
    "Museu do Futebol": ["Museu do Futebol"],
    "Aeroporto de Congonhas": ["Aeroporto de Congonhas", "Aeroporto de São Paulo/Congonhas", "Aeroporto de São Paulo/Congonhas - Deputado Freitas Nobre"],
}

con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")
caixa = "lat between -24.02 and -23.34 and lon between -46.85 and -46.35"
filtro = """(tags['tourism'] in ('hotel','hostel','guest_house','apartment','motel','attraction','museum','gallery')
  or tags['amenity'] in ('restaurant','cafe','bar','theatre','arts_centre','marketplace')
  or tags['leisure']='park' or tags['aeroway']='aerodrome' or tags['place']='square')"""
linhas = con.execute(f"""
with n as (select id, lat, lon, tags from st_readosm('{PBF}') where kind='node' and {caixa}),
w as (select id, tags, unnest(refs) node_id from st_readosm('{PBF}') where kind='way' and tags is not null and {filtro})
select tags['tourism'], tags['amenity'], coalesce(tags['name'], tags['short_name'], tags['official_name']), tags['website'], lat, lon from n where tags is not null and {filtro}
union all
select any_value(w.tags['tourism']), any_value(w.tags['amenity']), any_value(coalesce(w.tags['name'], w.tags['short_name'], w.tags['official_name'])), any_value(w.tags['website']),
  avg(n.lat), avg(n.lon) from w join n on n.id = w.node_id group by w.id""").fetchall()

cidade = json.loads(pathlib.Path("data/raw/ref/municipio_3550308.geojson").read_text(encoding="utf-8"))
geometria = cidade["features"][0]["geometry"] if cidade["type"] == "FeatureCollection" else cidade["geometry"]
dentro = set(h3.geo_to_cells(geometria, 8))

hoteis, comida, por_nome = [], [], {}
for turismo, amenidade, nome, site, lat, lon in linhas:
    if h3.latlng_to_cell(lat, lon, 8) not in dentro:
        continue
    ponto = [round(lon, 5), round(lat, 5)]
    if nome:
        por_nome.setdefault(nome.casefold(), ponto)
    if turismo in HOSPEDAGEM and nome:
        hoteis.append([nome, HOSPEDAGEM[turismo], *ponto, site if site and site.startswith("http") else ""])
    elif amenidade in ("restaurant", "cafe", "bar"):
        comida.append(ponto)

roteiro, faltam = [], []
for rotulo, nomes in ROTEIRO.items():
    ponto = next((por_nome[n.casefold()] for n in nomes if n.casefold() in por_nome), None)
    if ponto:
        roteiro.append({"nome": rotulo, "ponto": ponto})
    else:
        faltam.append(rotulo)

(OUT / "hospedagem.json").write_text(json.dumps({"hoteis": hoteis, "comida": comida, "roteiro": roteiro},
                                                ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
tipos = {t: sum(h[1] == t for h in hoteis) for t in HOSPEDAGEM.values()}
print("hospedagem", len(hoteis), tipos, "| comida", len(comida), "| roteiro", len(roteiro), "sem nome no mapa:", faltam)
