import csv
import json
import math
import random
from pathlib import Path

from network import BRIDGE, allowed, build_network
from shapely import (
    LineString,
    Point,
    Polygon,
    get_parts,
    maximum_inscribed_circle,
    transform,
    union_all,
)
from shapely.geometry import shape

root = Path(__file__).resolve().parents[1]
src = root / "docs/references/surroundings"
out = root / "src/components/campus-map"
catalog = {
    r["osm_id"]: r
    for r in csv.DictReader((src / "index.tsv").open(encoding="utf8"), delimiter="\t")
}
raw = json.loads((src / "raw.json").read_text("utf8"))["elements"]
nodes = {e["id"]: e for e in raw if e["type"] == "node"}
ways = {"way/" + str(e["id"]): e for e in raw if e["type"] == "way"}


def local(lon, lat):
    x, z = (lon - 37.502489) * 62700, (55.811713 - lat) * 111350
    a = math.radians(65)
    return x * math.cos(a) + z * math.sin(a), z * math.cos(a) - x * math.sin(a)


def xy(i):
    return local(nodes[i]["lon"], nodes[i]["lat"])


def load(layer):
    for f in json.loads((src / (layer + ".geojson")).read_text("utf8"))["features"]:
        yield (
            f["id"],
            f["properties"],
            transform(shape(f["geometry"]), local, interleaved=False),
        )


border = (
    Polygon(
        [
            (-355, -93),
            (319, -93),
            (527, 32),
            (487, 146),
            (305, 332),
            (330, 717),
            (242, 778),
            (95, 753),
            (-95, 705),
            (-183, 562),
            (-381, 431),
            (-377, 243),
        ]
    )
    .buffer(-45)
    .buffer(45, quad_segs=6)
)
buildings = {
    i: (t, g)
    for i, t, g in load("buildings")
    if border.contains(g) and g.area > 30 and t["building"] != "roof"
}

# The smaller outline is also contained in the larger dormitory footprint.
if "way/28943866" in buildings and "way/28943867" in buildings:
    assert (
        buildings["way/28943866"][1].difference(buildings["way/28943867"][1]).area < 1
    )
    del buildings["way/28943866"]
parts = list(load("parts"))
entrances = list(load("entrances"))
paths = list(load("paths"))
roads = list(load("roads"))
barriers = list(load("barriers"))
crossings = {int(i[5:]) for i, t, g in load("crossings") if i.startswith("node/")}


def point(p):
    return [round(float(x), 2) for x in p]


def line(g):
    return [point(p) for p in g.coords]


def rings(g):
    return [line(r)[:-1] for r in [g.exterior, *g.interiors]]


def polygons(g):
    return [p for p in get_parts(g) if p.geom_type == "Polygon" and p.area > 1]


solid = union_all([g for t, g in buildings.values()]).buffer(-0.02)
data = {
    "attribution": "© OpenStreetMap contributors, ODbL 1.0",
    "border": rings(border)[0],
    "buildings": [],
    "places": [],
    "paths": [],
    "roads": [],
    "grass": [],
    "trees": [],
    "crossings": [],
    "doors": [],
    "nodes": [],
    "edges": [],
}


def address(t):
    return ", ".join(filter(None, [t.get("addr:street"), t.get("addr:housenumber")]))


def place(i, name, kind, p, b="", label="", alias="", desc="", addr=""):
    data["places"].append(
        {
            "id": i,
            "name": name,
            "kind": kind,
            "p": point(p),
            "b": b,
            "label": label,
            "alias": alias,
            "desc": desc,
            "access": [],
            "entrances": doors.get(b, []),
            "addr": addr or (address(buildings[b][0]) if b else ""),
        }
    )


def height(t, default):
    return round(
        float(t["height"].split()[0])
        if t.get("height")
        else float(t["building:levels"]) * 3.4
        if t.get("building:levels")
        else default,
        1,
    )


manual = json.loads((root / "scripts/campus.json").read_text("utf8"))
dorm = manual["dorm5"]
wings = dorm["wings"]
dorm_id = "campus/dorm-5"
dorm_parts = []
doors = {}
for i, (t, g) in buildings.items():
    row = catalog[i]
    label = row["label"]
    name = row["name"] or t.get("loc_name", "")
    kind = t["building"]
    entries = [
        (int(n[5:]), p)
        for n, v, p in entrances
        if n.startswith("node/") and g.boundary.distance(p) < 0.001 and allowed(v)
    ]
    doors[i] = [n for n, p in entries]
    anchor = maximum_inscribed_circle(g, tolerance=0.3).coords[0]
    if i in wings:
        tier = 1
    elif label or (kind == "university" and name) or i in manual["numbers"]:
        label = label or manual["numbers"].get(i, "")
        title = manual["names"].get(label, "Корпус " + label if label else name)
        place(
            i,
            title,
            "Корпуса",
            anchor,
            i,
            label,
            name + " " + manual["aliases"].get(label, ""),
            manual["descriptions"].get(label, "Здание на территории МАИ."),
        )
        tier = 2
    elif kind == "dormitory":
        place(
            i,
            "Общежитие " + (name or "· " + address(t)),
            "Общежития",
            anchor,
            i,
            "",
            name,
            "Жилой корпус студгородка. Принадлежность вузу не уточнена.",
        )
        tier = 1
    elif i in ["way/585445407", "way/68047486", "way/93268203"]:
        place(
            i,
            name or "Спортивный центр",
            "Спорт" if kind == "sports_centre" else "Поесть",
            anchor,
            i,
            "",
            "",
            "Спортивное здание" if not name else "Питание на территории кампуса",
        )
        tier = 1
    else:
        tier = 0
        category = {
            "apartments": "Жилой дом",
            "university": "Здание университета",
            "school": "Школа",
            "kindergarten": "Детский сад",
            "garage": "Гараж",
            "garages": "Гаражи",
            "retail": "Торговое здание",
        }.get(kind, "Здание")
        title = name or (
            category + " · " + (address(t) or str(len(data["buildings"]) + 1))
        )
        place(i, title, "Здания", anchor, i, desc=category)
    h = height(
        t,
        manual["heights"].get(
            label, 12 if kind == "university" else 8 if g.area > 200 else 4
        ),
    )
    pieces = []
    remaining = g
    for _, v, q in sorted(parts, key=lambda r: -height(r[1], h)):
        if not g.contains(q.representative_point()):
            continue
        pieces.extend(
            [height(v, h), rings(p.simplify(0.25))]
            for p in polygons(remaining.intersection(q))
        )
        remaining = remaining.difference(q)
    pieces.extend([h, rings(p.simplify(0.35))] for p in polygons(remaining))
    if pieces:
        if i in wings:
            dorm_parts.extend(pieces)
        else:
            data["buildings"].append({"id": i, "tier": tier, "parts": pieces})
        if tier:
            for n, p in entries:
                boundary = max(polygons(g), key=lambda r: r.area).exterior
                d = boundary.project(p)
                u, v = [
                    boundary.interpolate((d + k) % boundary.length) for k in [-1, 1]
                ]
                data["doors"].append(
                    [*point(p.coords[0]), round(math.atan2(v.y - u.y, v.x - u.x), 3)]
                )

# Keep each wing's roof height, but share picking, search and routing.
footprint = union_all([buildings.pop(i)[1] for i in wings])
buildings[dorm_id] = ({"building": "dormitory"}, footprint)
doors[dorm_id] = [n for i in wings for n in doors[i]]
data["buildings"].append({"id": dorm_id, "tier": 1, "parts": dorm_parts})
highest = max(dorm_parts, key=lambda part: part[0])[1]
place(
    dorm_id,
    dorm["name"],
    "Общежития",
    maximum_inscribed_circle(Polygon(highest[0], highest[1:]), tolerance=0.3).coords[0],
    dorm_id,
    alias="общежитие 5 общага 5 Панфилова 20",
    desc="Жилой комплекс студгородка МАИ.",
    addr=dorm["address"],
)

for i, t, g in load("poi"):
    if (
        i not in catalog
        or not i.startswith("node/")
        or not border.buffer(-10).contains(g)
        or not t.get("name")
        or i == "node/826366260"
    ):
        continue
    c = catalog[i]["category"]
    group = manual["categories"].get(c)
    if not group:
        continue
    if group == "Транспорт" and any(p["name"] == t["name"] for p in data["places"]):
        continue
    host = next((j for j, (_, h) in buildings.items() if h.covers(g)), "")
    if not host and any(
        h.contains(g) and not border.contains(h) for _, _, h in load("buildings")
    ):
        continue
    place(
        i,
        t["name"],
        group,
        g.coords[0],
        host,
        "",
        manual["types"][c],
        manual["types"][c],
        addr=address(t),
    )
place(
    "square",
    "Ритуальная площадь",
    "Корпуса",
    (10, 85),
    desc="Площадь между ГАК и корпусом 3.",
)
for station, entry in [(266835845, 244118412), (5202107576, 252856429)]:
    direction = xy(station)
    edge = border.exterior.intersection(LineString([(0, 0), direction]))
    place(
        "node/" + str(station),
        nodes[station]["tags"]["name"],
        "Метро",
        edge.coords[0],
        desc="За пределами макета. Ближайший к ГАК вход по данным OSM — № "
        + nodes[entry]["tags"]["ref"]
        + ". Показано направление к станции.",
    )
    data["places"][-1]["direction"] = point(direction)

for n, name in [
    (9091728585, "Дубосековская у студгородка"),
    (266097174, "Факультетский переулок"),
    (2640729586, "Дубосековская у трамвайных путей"),
    (479892754, "Дубосековская у шоссе"),
    (9091784722, "Факультетский у общежитий"),
]:
    if n in crossings:
        place(
            "node/" + str(n),
            "Переход · " + name,
            "Переходы",
            xy(n),
            desc="Пешеходный переход",
        )

place(
    "way/338555203",
    "Подземный переход",
    "Переходы",
    xy(3456603160),
    alias="Волоколамское шоссе Панфилова",
    desc="Вход со стороны кампуса. Пунктиром показан проход под Волоколамским шоссе.",
)
place(
    "way/157617263",
    "Путепровод на Ленинградском шоссе",
    "Переходы",
    xy(4777184820),
    alias="мост",
    desc="Подход со стороны кампуса. Дорога проходит над улицей Константина Царёва.",
)
aircraft = local(37.497828, 55.810245)
place(
    "campus/su-27",
    "Учебный Су-27",
    "Достопримечательности",
    aircraft,
    alias="самолёт су27 су 27 su-27 su27 истребитель",
    desc="Учебный самолёт с бортовым номером 04 на площадке у ГУК.",
)
build_network(
    data, border, buildings, roads, paths, barriers, crossings, ways, nodes, xy, point
)
clearances = []
for i, t, g in roads + paths:
    if not g.intersects(border) or t.get("tunnel"):
        continue
    walk = t["highway"] in ["path", "pedestrian", "footway", "steps"]
    width = (
        3
        if walk
        else 5
        if t["highway"] == "service"
        else max(7, int(t.get("lanes", "2")) * 3.5)
    )
    clearances.append(g.buffer(width / 2 + 4))
    if ways[i]["id"] in BRIDGE:
        continue
    for section in get_parts(g.intersection(border)):
        if section.geom_type != "LineString":
            continue
        data["paths" if walk else "roads"].append([width, line(section.simplify(0.32))])
    if not walk:
        for n in ways[i]["nodes"]:
            if n in crossings and border.contains(Point(xy(n))):
                d = g.project(Point(xy(n)))
                u, v = g.interpolate(max(0, d - 1)), g.interpolate(d + 1)
                data["crossings"].append(
                    [*point(xy(n)), width, round(math.atan2(v.y - u.y, v.x - u.x), 3)]
                )
for _, _, g in load("green"):
    for p in polygons(g.intersection(border)):
        data["grass"].append(rings(p.simplify(0.6)))

free = border.buffer(-12).difference(
    union_all(
        clearances
        + [solid.buffer(5), Polygon([(-43, 28), (68, 28), (68, 133), (-43, 133)])]
    )
)
random.seed(42)


def tree(x, y):
    if free.contains(Point(x, y)) and all(
        (x - u) ** 2 + (y - v) ** 2 > 85 for u, v, _ in data["trees"]
    ):
        data["trees"].append([round(x, 1), round(y, 1), random.randint(8, 15)])


for x in [-38, 58]:
    for y in range(40, 126, 14):
        if solid.distance(Point(x, y)) > 5 and not any(
            h.contains(Point(x, y)) for h in clearances
        ):
            data["trees"].append([x, y, 11])
for j in range(6200):
    x, y = random.uniform(-370, 480), random.uniform(-80, 760)
    tree(x, y)
    if len(data["trees"]) >= 570:
        break
# Clear the display area after generation so the remaining trees stay in place.
assert solid.distance(Point(aircraft)) > 18
data["trees"] = [t for t in data["trees"] if math.dist(t[:2], aircraft) > 21]
assert all(p["name"] and (not p["b"] or p["b"] in buildings) for p in data["places"])
assert all(
    p.get("direction") or (p["access"] and p["passAccess"]) for p in data["places"]
)
assert len({p["id"] for p in data["places"]}) == len(data["places"])
assert all(h > 0 for b in data["buildings"] for h, _ in b["parts"])
(out / "campus.json").write_text(
    json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False), "utf8"
)
print({k: len(v) for k, v in data.items()})
