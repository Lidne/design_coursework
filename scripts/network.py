"""Prepare two pedestrian networks. Only split existing OSM segments at approach points."""

from collections import defaultdict
from itertools import pairwise

from shapely import LineString, Point, STRtree, distance, union_all
from shapely.ops import nearest_points

# Footways and stairs of the Panfilova underpass, including both lift lobbies.
TUNNEL = {338555203, 338555182, 338555184, 338555186}
STAIRS = {338555176, 338555178, 338555180}
LOBBIES = {338555192, 1584839467}
LIFTS = {3456603163, 3456603153}
# Reviewed MAI ways only. Never enable other private courtyards with a campus pass.
CAMPUS = {
    75450597,
    75451058,
    75459185,
    110084628,
    110085321,
    110085323,
    110085324,
    110085325,
    110360990,
    110360992,
    110361005,
    110361006,
    110361147,
    110361148,
    110361181,
    110361182,
    110361183,
    110361184,
    110361186,
    110361187,
    110361188,
    149729127,
    585445411,
    585445412,
    585445414,
    585445415,
    585445416,
    647841649,
    648235374,
    648235378,
    648235380,
    648235382,
    752847318,
    39397650,
    39397654,
    39398127,
    43217422,
    43217433,
    43217586,
    69875802,
    69875803,
    69875805,
    69875811,
    110360987,
    110360988,
    110361009,
    110361011,
    648235375,
    648235384,
    759236847,
    1575475355,
    1575475356,
    1575475357,
}
CHECKPOINTS = {75449423, 110098411, 1252066339, 752847313, 110360992, 149729127}
TURNSTILES = {7034604094, 7034604127, 1260492300}
GATE_NODES = {890855703, 1260492297, 1260492306}
BRIDGE = {157617258, 157617263, 484971186, 484971187}


def allowed(t, permit=False, indoor=False):
    return (
        t.get("foot", t.get("access", "yes"))
        in (["yes", "designated", "permissive"] + (["private"] if permit else []))
        and t.get("locked") != "yes"
        and (indoor or t.get("indoor") != "yes")
        and not any("conditional" in k for k in t)
        and not t.get("oneway:foot")
        and t.get("entrance") not in ["exit", "service", "emergency", "no"]
        and (
            not t.get("barrier")
            or t.get("access") == "yes"
            or t["barrier"] == "bollard"
            or (permit and t["barrier"] == "turnstile")
        )
    )


def build_network(
    data, border, buildings, roads, paths, barriers, crossings, ways, nodes, xy, point
):
    walls = [
        h for _, t, h in barriers if t.get("barrier") != "kerb" and h.intersects(border)
    ]
    fences = STRtree(walls)
    streets = [
        (i, t, h)
        for i, t, h in roads
        if h.intersects(border) and t.get("layer", "0") == "0" and not t.get("tunnel")
    ]
    intersections = STRtree([h for _, _, h in streets])
    solid = union_all([g for _, g in buildings.values()]).buffer(-0.02)
    vertices = {}
    segments = []

    def vertex(n):
        if n not in vertices:
            vertices[n] = len(data["nodes"])
            data["nodes"].append(point(xy(n)))
        return vertices[n]

    for i, t, g in paths + roads:
        if not g.intersects(border) or t.get("highway") not in [
            "footway",
            "steps",
            "path",
            "pedestrian",
            "service",
            "living_street",
        ]:
            continue
        way = ways[i]["id"]
        permit = way in CAMPUS | CHECKPOINTS
        below = way in TUNNEL | STAIRS
        passage = t.get("tunnel") == "building_passage"
        if not allowed(t, permit, below or way in LOBBIES):
            continue
        if (
            not below
            and not passage
            and (t.get("tunnel") or t.get("bridge") or t.get("layer", "0") != "0")
        ):
            continue
        for a, b in pairwise(ways[i]["nodes"]):
            seg = LineString([xy(a), xy(b)])
            if not border.contains(seg) or not seg.length:
                continue
            # End the public approach at the dormitory gate. No edge beyond the gate.
            if not all(
                (way == 661158463 and a == 6189886693 and n == 10279765217)
                or allowed(
                    nodes[n].get("tags", {}),
                    permit and n in TURNSTILES,
                    below or n in LIFTS,
                )
                for n in (a, b)
            ):
                continue
            if not passage and way not in CHECKPOINTS and solid.intersects(seg):
                continue
            if not below:
                if any(
                    not any(
                        Point(xy(n)).distance(walls[k]) < 0.001
                        and (
                            (way == 661158463 and a == 6189886693 and n == 10279765217)
                            or (way in CHECKPOINTS and n in GATE_NODES | TURNSTILES)
                            or (
                                nodes[n].get("tags", {}).get("access") == "yes"
                                and nodes[n]["tags"].get("barrier")
                            )
                        )
                        for n in (a, b)
                    )
                    for k in fences.query(seg, predicate="intersects")
                ):
                    continue
                # A shared node at a driveway is part of a continuous sidewalk.
                # On public streets insist on a tagged crossing, never planar proximity.
                if any(
                    j != i
                    and not any(
                        n in ways[j]["nodes"]
                        and (
                            n in crossings
                            or r["highway"] in ("service", "living_street")
                        )
                        for n in (a, b)
                    )
                    for j, r, _ in (
                        streets[k]
                        for k in intersections.query(seg, predicate="intersects")
                    )
                ):
                    continue
            segments.append((vertex(a), vertex(b), permit, way, seg, passage))
    data["bridge"] = [
        point(xy(ways["way/" + str(w)]["nodes"][end]))
        for w, end in [(157617258, 0), (157617263, -1)]
    ]
    data["stairs"] = [
        [point(xy(n)) for n in ways["way/" + str(w)]["nodes"]] for w in sorted(STAIRS)
    ]
    data["lifts"] = [point(xy(n)) for n in sorted(LIFTS)]
    data["subway"] = [point(xy(n)) for n in ways["way/338555203"]["nodes"]]
    data["tunnelNodes"] = sorted(
        {n for a, b, _, w, _, _ in segments if w in TUNNEL for n in (a, b)}
    )
    data["passEdges"] = []
    splits = defaultdict(dict)
    for authorized in (False, True):
        adjacency = defaultdict(set)
        for a, b, private, *_ in segments:
            if private and not authorized:
                continue
            adjacency[a].add(b)
            adjacency[b].add(a)
        reached = set()
        todo = [vertex(3456603162)]
        while todo:
            v = todo.pop()
            if v not in reached:
                reached.add(v)
                todo.extend(adjacency[v] - reached)
        candidates = [
            k
            for k, (a, b, private, w, _, passage) in enumerate(segments)
            if a in reached
            and (authorized or not private)
            and w not in TUNNEL | STAIRS | CHECKPOINTS
            and not passage
        ]
        shapes = [segments[k][4] for k in candidates]
        used = {
            vertices[n]
            for p in data["places"]
            for n in p.get("entrances", [])
            if n in vertices and vertices[n] in reached
        }
        gate = vertices[10279765217]
        used.add(gate)
        key = "passAccess" if authorized else "access"
        gap = "passGap" if authorized else "gap"
        for p in data["places"]:
            if p.get("direction") or (p["b"] and p["b"] != p["id"]):
                continue
            access = [
                vertices[n]
                for n in p.get("entrances", [])
                if n in vertices and vertices[n] in reached
            ]
            if access:
                p[key] = access
                used.update(access)
                continue
            # Stop on a path. The gap to the footprint is never a walking edge.
            footprint = buildings[p["b"]][1] if p["b"] else Point(p["p"])
            if p["id"] == "campus/dorm-5":
                assert gate in reached and len(adjacency[gate]) == 1
                p[key] = [gate]
                p[gap] = round(footprint.distance(Point(data["nodes"][gate])))
                continue
            costs = distance(footprint, shapes)
            for index in costs.argsort(kind="stable"):
                k = candidates[index]
                a, b, _, _, seg, _ = segments[k]
                near = nearest_points(footprint, seg)[1]
                offset = seg.project(near)
                v = (
                    a
                    if offset < 0.05
                    else b
                    if seg.length - offset < 0.05
                    else splits[k].get(tuple(point(near.coords[0])))
                )
                if v in used and p["b"]:
                    if seg.length < 4:
                        continue
                    offset = max(2, min(seg.length - 2, offset))
                    near = seg.interpolate(offset)
                    v = splits[k].get(tuple(point(near.coords[0])))
                    if v in used:
                        continue
                if v is None:
                    coords = point(near.coords[0])
                    v = len(data["nodes"])
                    data["nodes"].append(coords)
                    splits[k][tuple(coords)] = v
                p[key] = [v]
                p[gap] = round(footprint.distance(Point(data["nodes"][v])))
                used.add(v)
                break
    for p in data["places"]:
        p.pop("entrances", None)
        if p["b"] and p["b"] != p["id"]:
            host = next(h for h in data["places"] if h["id"] == p["b"])
            for key in ["access", "passAccess", "gap", "passGap"]:
                if key in host:
                    p[key] = host[key]
    for k, (a, b, private, _, seg, _) in enumerate(segments):
        ids = [
            a,
            *sorted(
                splits[k].values(), key=lambda n: seg.project(Point(data["nodes"][n]))
            ),
            b,
        ]
        data["passEdges" if private else "edges"].extend(pairwise(ids))
