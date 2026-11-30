"""Remove o campo opcional shape_dist_traveled, inconsistente no feed da SPTrans.

Uso: python fix_shapes.py entrada.zip saida.zip
Nenhuma outra coluna ou arquivo é alterado.
"""
import csv
import io
import sys
import zipfile

FIELD = "shape_dist_traveled"


def strip_field(data: bytes) -> bytes:
    rows = csv.reader(io.StringIO(data.decode("utf-8-sig"), newline=""))
    head = next(rows)
    if FIELD not in head:
        return data
    drop = head.index(FIELD)
    out = io.StringIO(newline="")
    writer = csv.writer(out, lineterminator="\n", quoting=csv.QUOTE_ALL)
    writer.writerow(head[:drop] + head[drop + 1:])
    writer.writerows(r[:drop] + r[drop + 1:] for r in rows)
    return out.getvalue().encode("utf-8")


def main(source: str, target: str) -> None:
    with zipfile.ZipFile(source) as src, zipfile.ZipFile(target, "x", zipfile.ZIP_DEFLATED) as dst:
        for name in src.namelist():
            data = src.read(name)
            dst.writestr(name, strip_field(data) if name in ("shapes.txt", "stop_times.txt") else data)


if __name__ == "__main__":
    main(*sys.argv[1:3])
