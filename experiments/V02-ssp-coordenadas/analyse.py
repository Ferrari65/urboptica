"""Qualidade das coordenadas e investigação de pontos repetidos (V02).

Uso: python analyse.py <ssp_capital.csv> <municipio.geojson> <extrato.osm.pbf> <extensoes_duckdb> <saida_dir>
Nada é corrigido, deslocado ou removido: cada registro só recebe marcações.
Saídas são agregadas; nenhum registro individual é exportado.
"""
import json
import pathlib
import sys

import duckdb
import h3

CSV, BOUNDARY, PBF, EXT, OUT = sys.argv[1:6]
out = pathlib.Path(OUT)
out.mkdir(parents=True, exist_ok=True)
con = duckdb.connect(config={"extension_directory": EXT})
con.execute("load spatial")
report = {}


def q(name, sql):
    cur = con.execute(sql)
    cols = [d[0] for d in cur.description]
    rows = [dict(zip(cols, r)) for r in cur.fetchall()]
    report[name] = rows
    print(f"## {name}")
    for r in rows[:60]:
        print("  ", " | ".join(str(v) for v in r.values()))


con.execute(f"create table raw as select * from read_csv('{CSV}', all_varchar=true, header=true)")
con.execute(f"create table city as select st_union_agg(geom) g from st_read('{BOUNDARY}')")
con.execute("""
create table r as
select row_number() over () id, ANO_ESTATISTICA::int ano, try_cast(MES_ESTATISTICA as int) mes,
  NATUREZA_APURADA nat, DESCR_TIPOLOCAL tipolocal,
  upper(strip_accents(trim(coalesce(LOGRADOURO,'')))) rua, trim(coalesce(NUMERO_LOGRADOURO,'')) numero,
  upper(strip_accents(trim(coalesce(NOME_DELEGACIA_CIRCUNSCRICAO,'')))) circ,
  try_cast(replace(LATITUDE, ',', '.') as double) lat, try_cast(replace(LONGITUDE, ',', '.') as double) lon,
  coalesce(HORA_OCORRENCIA_BO,'') not in ('', 'NULL') tem_hora
from raw""")
con.execute("""
create table pts as
with d as (select distinct lat, lon from r where lat between -90 and -1 and lon between -180 and -1)
select lat, lon, st_contains((select g from city), st_point(lon, lat)) dentro from d""")
con.execute("""
create table c as
select r.*, case when r.lat is null or r.lon is null then 'ausente'
                 when r.lat = 0 or r.lon = 0 then 'zero'
                 when p.dentro then 'no_municipio'
                 when p.dentro is false then 'fora_do_municipio'
                 else 'invalida' end situacao
from r left join pts p using (lat, lon)""")

q("registros_por_ano", "select ano, count(*) n, min(mes) mes_min, max(mes) mes_max from c group by 1 order by 1")
q("situacao_por_ano", """select ano, situacao, count(*) n,
   round(100.0*count(*)/sum(count(*)) over (partition by ano),1) pct from c group by 1,2 order by 1,2""")
q("hora_preenchida_por_ano", "select ano, round(100.0*avg(tem_hora::int),1) pct from c group by 1 order by 1")
con.execute("""create table fam as select *, case
  when nat like 'FURTO - OUTROS%' then 'furto_outros' when nat like 'ROUBO - OUTROS%' then 'roubo_outros'
  when nat like 'FURTO DE VE%' then 'furto_veiculo' when nat like 'ROUBO DE VE%' then 'roubo_veiculo'
  when nat like 'ROUBO DE CARGA%' then 'roubo_carga' when nat = 'HOMICÍDIO DOLOSO' then 'homicidio_doloso'
  when nat like 'LATROC%' then 'latrocinio' when nat like 'TENTATIVA DE HOMIC%' then 'tentativa_homicidio'
  when nat like 'ESTUPRO%' then 'estupro' when nat like 'LESÃO CORPORAL DOLOSA%' then 'lesao_dolosa'
  end familia from c""")
q("matriz_tipo_ano", """select familia, ano, count(*) n,
   round(100.0*avg((situacao='no_municipio')::int),1) pct_no_municipio
   from fam where familia is not null group by 1,2 order by 1,2""")

# Pontos repetidos
con.execute("""create table p as
select lat, lon, count(*) n, count(distinct ano) anos, count(distinct rua) ruas,
  max_by(rua, freq_rua) rua_modal, max(freq_rua)*1.0/count(*) share_rua,
  count(distinct numero) numeros, count(distinct circ) circs, mode(tipolocal) tipo_modal,
  avg((tipolocal ilike '%via p%blica%')::int) share_via,
  (length(split_part(lat::varchar,'.',2)) <= 3 or length(split_part(lon::varchar,'.',2)) <= 3) baixa_precisao
from (select *, count(*) over (partition by lat, lon, rua) freq_rua from c where situacao='no_municipio')
group by lat, lon""")
q("concentracao", """select count(*) pontos, sum(n) registros,
  count(*) filter (where n>=50) pontos_50mais, sum(n) filter (where n>=50) registros_50mais,
  count(*) filter (where n>=200) pontos_200mais, sum(n) filter (where n>=200) registros_200mais from p""")

# Referências do OSM
bbox = "lat between -24.01 and -23.35 and lon between -46.83 and -46.36"
if PBF == "-":  # sem extrato OSM: só delegacias (dadoscrimesp) e estações de trilhos (GTFS)
    con.execute("""create table poi as
      select 'policia' classe, latitude::double lat, longitude::double lon
      from read_csv('data/raw/ref/dc_delegacias.csv', all_varchar=true)
      union all
      select distinct 'estacao', s.stop_lat::double, s.stop_lon::double
      from read_csv('data/derived/gtfs_unzip/stops.txt', all_varchar=true) s
      join read_csv('data/derived/gtfs_unzip/stop_times.txt', all_varchar=true) t using (stop_id)
      join read_csv('data/derived/gtfs_unzip/trips.txt', all_varchar=true) v using (trip_id)
      join read_csv('data/derived/gtfs_unzip/routes.txt', all_varchar=true) r using (route_id)
      where r.route_type in ('1', '2')""")
else:
    con.execute(f"create table nodes as select id, lat, lon, tags from st_readosm('{PBF}') where kind='node' and {bbox}")
    con.execute(f"create table ways as select id, refs, tags from st_readosm('{PBF}') where kind='way' and tags is not null")
    classify = """case
      when tags['amenity']='police' then 'policia'
      when tags['railway'] in ('station','subway_entrance') or tags['station']='subway' then 'estacao'
      when tags['amenity']='bus_station' then 'terminal'
      when tags['amenity']='hospital' then 'hospital'
      when tags['shop']='mall' then 'shopping' end"""
    con.execute(f"""create table poi as
    select {classify} classe, lat, lon from nodes where tags is not null and ({classify}) is not null
    union all
    select classe, avg(n.lat), avg(n.lon) from
      (select id, {classify} classe, unnest(refs) ref from ways where ({classify}) is not null) w
      join nodes n on n.id = w.ref group by w.id, classe""")
q("referencias", "select classe, count(*) n from poi group by 1 order by 1")

con.execute("""create table top as select row_number() over (order by n desc, lat, lon) pos, * from p
  order by n desc, lat, lon limit 500""")
# distância em metros por aproximação equirretangular, suficiente para raios de 150 m
con.execute("""create table near as
select t.pos, poi.classe,
  min(sqrt(pow((t.lat-poi.lat)*111320,2) + pow((t.lon-poi.lon)*111320*cos(radians(t.lat)),2))) d
from top t join poi on abs(t.lat-poi.lat)<0.002 and abs(t.lon-poi.lon)<0.002 group by 1,2""")
con.execute("""create table expl as
select t.*, case
  when baixa_precisao then 'baixa_precisao'
  when ruas >= 5 and share_rua < 0.5 then 'muitas_ruas_no_mesmo_ponto'
  when exists(select 1 from near x where x.pos=t.pos and x.classe='policia' and d<=60) then 'junto_de_policia'
  when exists(select 1 from near x where x.pos=t.pos and x.classe in ('estacao','terminal') and d<=150) then 'junto_de_estacao_ou_terminal'
  when exists(select 1 from near x where x.pos=t.pos and x.classe in ('shopping','hospital') and d<=150) then 'junto_de_shopping_ou_hospital'
  when numeros >= 20 then 'muitos_numeros_no_mesmo_ponto'
  when share_rua >= 0.8 then 'mesmo_logradouro_sem_poi'
  else 'sem_explicacao' end categoria
from top t""")
q("top500_categorias", """select categoria, count(*) pontos, sum(n) registros, round(median(share_via),2) mediana_via_publica,
   round(median(ruas),0) mediana_ruas, round(median(share_rua),2) mediana_share_rua, round(median(circs),0) mediana_circ
   from expl group by 1 order by pontos desc""")
q("top15", """select pos, n, anos, ruas, round(share_rua,2) share_rua, rua_modal, numeros, tipo_modal, categoria
   from expl order by pos limit 15""")

# Sensibilidade à unidade e ao empilhamento (H3 res 8 e 9, 12 meses mais recentes)
rows = con.execute("""select f.lat, f.lon, f.familia, (e.pos is not null) topo from fam f
  left join expl e on e.lat=f.lat and e.lon=f.lon
  where f.situacao='no_municipio' and f.familia is not null
    and (f.ano*12+f.mes) > (select max(ano*12+mes)-12 from c)""").fetchall()
h3_report = []
for res in (8, 9):
    cells = {}
    for lat, lon, fam, top in rows:
        key = (fam, h3.latlng_to_cell(lat, lon, res))
        total, stacked = cells.get(key, (0, 0))
        cells[key] = (total + 1, stacked + bool(top))
    for fam in sorted({k[0] for k in cells}):
        values = [v for k, v in cells.items() if k[0] == fam]
        n = len(values)
        h3_report.append({
            "res": res, "familia": fam, "celulas_com_registro": n,
            "pct_celulas_abaixo_de_5": round(100 * sum(t < 5 for t, _ in values) / n, 1),
            "celulas_dominadas_por_ponto_top500": sum(t >= 20 and s / t >= 0.5 for t, s in values),
            "celulas_com_20_ou_mais": sum(t >= 20 for t, _ in values),
        })
report["h3_ultimos_12_meses"] = h3_report
print("## h3_ultimos_12_meses")
for r in h3_report:
    print("  ", " | ".join(str(v) for v in r.values()))

(out / "v02_resultados.json").write_text(json.dumps(report, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
