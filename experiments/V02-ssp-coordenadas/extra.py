"""Reconciliação, repetições por BO e sensibilidade a denominadores (V02).

Uso (na raiz do projeto): python experiments/V02-ssp-coordenadas/extra.py
Referência secundária: dadoscrimesp-dados (CC BY-SA 4.0), usada só para conferência.
"""
import json
import pathlib

import duckdb

con = duckdb.connect()
report = {}


def q(name, sql):
    cur = con.execute(sql)
    cols = [d[0] for d in cur.description]
    report[name] = [dict(zip(cols, r)) for r in cur.fetchall()]
    print("##", name)
    for r in report[name]:
        print("  ", " | ".join(str(v) for v in r.values()))


con.execute("create table c as select * from read_csv('data/derived/ssp_capital.csv', all_varchar=true)")
con.execute("create table m as select * from read_csv('data/raw/ref/dc_ocorrencias_mensais.csv.gz', all_varchar=true)")
con.execute("create table d as select * from read_csv('data/raw/ref/dc_delegacias.csv', all_varchar=true)")
cats = """('FURTO - OUTROS','ROUBO - OUTROS','FURTO DE VEÍCULO','ROUBO DE VEÍCULO',
           'LESÃO CORPORAL DOLOSA','LATROCÍNIO')"""

q("reconciliacao_anual", f"""
with micro as (select ANO_ESTATISTICA::int ano, NATUREZA_APURADA cat, count(*) n from c
               where NATUREZA_APURADA in {cats} group by 1,2),
ref as (select ano::int ano, categoria_ssp cat, sum(casos::int) n from m
        where categoria_ssp in {cats} and (ano::int in (2024,2025) or (ano::int=2026 and mes::int<=9)) group by 1,2)
select cat, ano, micro.n microdado, ref.n referencia, round(100.0*(micro.n-ref.n)/nullif(ref.n,0),2) dif_pct
from micro full join ref using (cat, ano) order by cat, ano""")

q("linhas_por_bo", """
with b as (select ANO_ESTATISTICA ano, NUM_BO, ANO_BO, NOME_DELEGACIA, NATUREZA_APURADA nat, count(*) n
           from c group by all)
select ano, sum(n) linhas, count(*) bo_natureza_distintos, sum(n)-count(*) linhas_repetidas,
       round(100.0*(sum(n)-count(*))/sum(n),2) pct from b group by 1 order by 1""")

# Denominadores: circunscrição, 12 meses até setembro de 2026
con.execute("""create table a as
with oc as (select NOME_DELEGACIA_CIRCUNSCRICAO dp,
    count(*) filter (where NATUREZA_APURADA in ('ROUBO - OUTROS','ROUBO DE VEÍCULO')) roubos,
    count(*) filter (where NATUREZA_APURADA='HOMICÍDIO DOLOSO') homic
  from c where ANO_ESTATISTICA::int*12+MES_ESTATISTICA::int between 2025*12+10 and 2026*12+9 group by 1)
select oc.*, d.moradores_censo2022::int pop from oc join d on oc.dp = d.nome_oficial_ssp""")
q("circunscricoes_casadas", "select count(*) n, sum(roubos) roubos, min(pop) pop_min, max(pop) pop_max from a")
q("roubo_contagem_vs_taxa", """
with k as (select *, rank() over (order by roubos desc) r_cont,
                     rank() over (order by roubos*1e5/pop desc) r_taxa from a)
select round(corr(r_cont, r_taxa),2) spearman_aprox,
       count(*) filter (where r_cont<=10 and r_taxa<=10) top10_em_comum,
       max(abs(r_cont-r_taxa)) maior_mudanca_de_posicao,
       count(*) filter (where abs(r_cont-r_taxa)>=20) areas_que_mudam_20_posicoes from k""")

# Bayes empírico (Marshall, 1991) para homicídio: encolhe taxas de áreas pequenas
q("homicidio_bayes_empirico", """
with g as (select sum(homic)*1.0/sum(pop) m, avg(pop) pm, count(*) k from a),
v as (select greatest(sum(a.pop*pow(a.homic*1.0/a.pop-g.m,2))/sum(a.pop) - any_value(g.m)/any_value(g.pm), 0) s2
      from a, g),
s as (select dp, pop, homic, homic*1e5/pop bruta,
       1e5*(g.m + v.s2/(v.s2+g.m/a.pop)*(a.homic*1.0/a.pop-g.m)) suavizada from a, g, v),
k as (select *, rank() over (order by bruta desc) rb, rank() over (order by suavizada desc) rs from s)
select count(*) filter (where rb<=10 and rs<=10) top10_em_comum, max(abs(rb-rs)) maior_mudanca,
       round(min(bruta),1) bruta_min, round(max(bruta),1) bruta_max,
       round(min(suavizada),1) suav_min, round(max(suavizada),1) suav_max,
       count(*) filter (where homic<5) areas_com_menos_de_5 from k""")

pathlib.Path("data/derived/v02/v02_extra.json").write_text(
    json.dumps(report, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
