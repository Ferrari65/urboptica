"""Perfil do GTFS: presença de metrô/CPTM, L6/L17 e uso de frequencies.txt."""
import sys
import zipfile

import duckdb

z = zipfile.ZipFile(sys.argv[1])
tmp = sys.argv[2]
z.extractall(tmp)
con = duckdb.connect()
for t in ("routes", "trips", "stop_times", "stops", "frequencies", "calendar"):
    con.execute(f"create table {t} as select * from read_csv('{tmp}/{t}.txt', all_varchar=true)")


def show(title, sql):
    print("##", title)
    for row in con.execute(sql).fetchall():
        print("  ", row)


show("viagens com e sem frequencies",
     "select count(*) trips, count(*) filter (where trip_id in (select trip_id from frequencies)) com_freq from trips")
show("trilhos: viagens, paradas, serviço, janela, headway min/max (min)", """
 with f as (select trip_id, min(start_time) ini, max(end_time) fim,
              min(headway_secs::int)/60 hmin, max(headway_secs::int)/60 hmax from frequencies group by 1),
 s as (select trip_id, count(*) n from stop_times group by 1)
 select r.route_id, count(*), max(s.n), string_agg(distinct t.service_id, ','), min(f.ini), max(f.fim),
        min(f.hmin), max(f.hmax)
 from routes r join trips t using(route_id) join s using(trip_id) left join f using(trip_id)
 where r.route_type in ('1','2') group by 1 order by 1""")
show("paradas das linhas 6 e 17", """
 select t.trip_id, string_agg(st.stop_name, ' > ' order by s.stop_sequence::int)
 from trips t join stop_times s using(trip_id) join stops st using(stop_id)
 where t.route_id similar to 'METRÔ (L6|17A|17W)' group by 1 order by 1""")
