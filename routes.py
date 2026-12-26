"""Build the offline map snapshot using DuckDB and synthetic Parquet tracks."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import duckdb

TRACKS = {
    "A": [(70,110),(290,110),(290,300),(510,300)],
    "B": [(120,430),(120,230),(450,230),(450,80)]
}
STREETS = [
    ("Lime",155,45,155,185), ("Oak",55,205,255,205),
    ("River",330,340,585,340), ("Hill",480,65,620,65),
    ("Gate",380,170,380,420), ("Quay",180,470,510,470)
]

def build():
    with TemporaryDirectory(dir=Path(__file__).parent) as tmp, duckdb.connect() as db:
        path = (Path(tmp) / "positions.parquet").as_posix()
        db.execute("CREATE TABLE fixes(unit VARCHAR, minute INT, x INT, y INT)")
        db.executemany("INSERT INTO fixes VALUES (?,?,?,?)", [
            (unit, i*5, x, y) for unit, pts in TRACKS.items()
            for i,(x,y) in reversed(list(enumerate(pts)))])
        db.table("fixes").write_parquet(path)
        db.read_parquet(path).create_view("positions")
        db.execute("CREATE TABLE roads(street VARCHAR, x1 INT, y1 INT, x2 INT, y2 INT)")
        db.executemany("INSERT INTO roads VALUES (?,?,?,?,?)", STREETS)
        # For horizontal or vertical segments, the bounding box is the segment.
        # Minimum separation is the hypotenuse of the two interval gaps.
        db.execute("""
        CREATE VIEW proximity AS
        WITH segments AS (
          SELECT unit, x, y, lead(x) OVER w AS x_next, lead(y) OVER w AS y_next
          FROM positions WINDOW w AS (PARTITION BY unit ORDER BY minute)
        )
        SELECT unit, street, min(sqrt(
          pow(greatest(0, x1-greatest(x,x_next), least(x,x_next)-x2),2) +
          pow(greatest(0, y1-greatest(y,y_next), least(y,y_next)-y2),2)
        )) AS metres
        FROM segments CROSS JOIN roads WHERE x_next IS NOT NULL
        GROUP BY unit, street
        """)
        output = {"streets": STREETS, "tracks": {}}
        for unit in TRACKS:
            points = db.execute("SELECT x,y FROM positions WHERE unit=? ORDER BY minute",[unit]).fetchall()
            assert all(x==a or y==b for (x,y),(a,b) in zip(points,points[1:]))
            gaps = db.execute("SELECT street,metres FROM proximity WHERE unit=? ORDER BY metres, street",[unit]).fetchall()
            output["tracks"][unit] = {"points":points, "gaps":gaps}
        return output

if __name__ == "__main__":
    result = build()
    assert dict(result["tracks"]["A"]["gaps"])["Oak"] == 35
    assert dict(result["tracks"]["B"]["gaps"])["Hill"] > 30
    Path(__file__).with_name("tracks.js").write_text(
        "const routes = " + json.dumps(result) + "\n", encoding="utf-8")

