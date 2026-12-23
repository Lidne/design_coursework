import test from 'node:test'
import assert from 'node:assert/strict'
import { router } from '../src/components/campus-map/routing.ts'
import data from '../src/components/campus-map/campus.json' with { type: 'json' }

const route = router({
  nodes: [
    [0, 0],
    [1, 3],
    [2, 0],
    [1, 0],
    [8, 8],
  ],
  edges: [
    [0, 1],
    [1, 2],
    [0, 3],
    [3, 2],
  ],
})
test('shorter alternative', () =>
  assert.deepEqual(route([0], [2]), {
    points: [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
    length: 2,
  }))
test('multiple doors', () => assert.equal(route([0, 3], [2]).length, 1))
test('same node', () => assert.equal(route([2], [2]).length, 0))
test('disconnected and missing nodes', () => {
  for (const ids of [[4], [], [9]]) assert.equal(route(ids, [0]), null)
})
test('invalid graph', () => assert.throws(() => router({ nodes: [[0, 0]], edges: [[0, 1]] })))
const walk = router(data)
const tunnelNodes = new Set(data.tunnelNodes.map((i) => data.nodes[i]))
const permitted = router({ nodes: data.nodes, edges: [...data.edges, ...data.passEdges] })
const doors = (label) => data.places.find((p) => p.label === label).access
const dorm = data.places.find((p) => p.name === 'Общежитие №5')
test('training Su-27 has a clear display area and a walkable approach', () => {
  const jet = data.places.find((p) => p.id === 'campus/su-27')
  assert.deepEqual(jet.p, [24.64, 333.95])
  assert.ok(data.trees.every(([x, z]) => Math.hypot(x - jet.p[0], z - jet.p[1]) > 21))
  assert.ok(walk(doors('А'), jet.access)?.length > 0)
  assert.ok(permitted(doors('А'), jet.passAccess)?.length > 0)
})
test('tram tracks, platforms and stops are present and reachable', () => {
  const stops = data.places.filter((p) => p.kind === 'Трамвай')
  assert.equal(stops.length, 4)
  assert.ok(data.trams.length >= 20)
  assert.ok(data.tramPlatforms.length >= 8)
  assert.equal(data.busPlatforms.length, data.places.filter((p) => p.kind === 'Транспорт').length)
  for (const s of stops) {
    assert.ok(walk(doors('А'), s.access)?.length > 0, s.name)
    assert.ok(permitted(doors('А'), s.passAccess)?.length > 0, s.name)
  }
  const len = data.places.find((p) => p.id === 'node/11853966898')
  const panf = data.places.find((p) => p.id === 'node/752509859')
  assert.ok(len && walk(doors('А'), len.access)?.length > 0 && permitted(doors('А'), len.passAccess)?.length > 0)
  assert.ok(panf && walk(doors('А'), panf.access)?.length > 0 && permitted(doors('А'), panf.passAccess)?.length > 0)
})
test('real campus graph', () => {
  const path = walk(doors('24А'), doors('А'))
  assert.ok(path?.length > 300)
  assert.ok(walk(dorm.access, doors('А')).points.some((p) => tunnelNodes.has(p)))
  assert.ok(walk(doors('ДК'), doors('А'))?.length > 50)
  assert.equal(Math.round(path.length), 621)
})
test('every building pair has a nonzero walk in each mode', () => {
  const buildings = data.buildings.map((b) => data.places.find((p) => p.id === b.id))
  for (const [i, a] of buildings.entries()) {
    assert.ok(a?.access.length && a.passAccess.length)
    for (const b of buildings.slice(0, i)) {
      assert.ok(walk(a.access, b.access)?.length > 0, a.name + ' / ' + b.name)
      assert.ok(permitted(a.passAccess, b.passAccess)?.length > 0, a.name + ' / ' + b.name)
    }
  }
})
test('dormitory 5 uses the underground level and stops at the gate', () => {
  const dest = dorm
  assert.equal(dest.addr, 'Ул. Панфилова, д. 20')
  assert.equal(data.buildings.find((b) => b.id === dest.b).parts.length, 6)
  assert.ok(!data.places.some((p) => p.label === '6'))
  const route = walk(doors('5'), dest.access)
  assert.deepEqual(route.points.at(-1), [247.17, 605.26])
  assert.equal(dest.gap, 27)
  assert.ok(route.points.filter((p) => tunnelNodes.has(p)).length >= 2)
  const groundOnly = router({
    ...data,
    edges: data.edges.filter(([a, b]) => !tunnelNodes.has(data.nodes[a]) && !tunnelNodes.has(data.nodes[b])),
  })
  assert.equal(groundOnly(doors('5'), dest.access), null)
})
test('private paths require explicit permission', () => {
  const a = data.places.find((p) => p.label === 'ГАК'),
    b = data.places.find((p) => p.label === '3')
  assert.equal(walk(a.passAccess, b.passAccess), null)
  assert.ok(permitted(a.passAccess, b.passAccess).length < walk(a.access, b.access).length)
})
test('valid references', () => {
  const ids = new Set(data.buildings.map((b) => b.id))
  assert.equal(new Set(data.places.map((p) => p.id)).size, data.places.length)
  for (const p of data.places) {
    assert.ok(!p.b || ids.has(p.b))
    assert.ok(p.access.every((i) => data.nodes[i]))
  }
})
test('every public route follows graph edges in both directions', () => {
  const connected = new Set(data.edges.flatMap(([a, b]) => [a + ':' + b, b + ':' + a]))
  const index = new Map(data.nodes.map((p, i) => [p, i]))
  for (const a of data.places.filter((p) => p.access.length)) {
    for (const b of data.places.filter((p) => p.access.length)) {
      const path = walk(a.access, b.access)
      if (!path) continue
      const back = walk(b.access, a.access)
      assert.ok(Math.abs(path.length - back.length) < 1e-6)
      for (let i = 1; i < path.points.length; i++) {
        assert.ok(connected.has(index.get(path.points[i - 1]) + ':' + index.get(path.points[i])))
      }
    }
  }
})

test('POIs share their host entrance, stations and unverified entrances are excluded', () => {
  const cafe = data.places.find((p) => p.id === 'node/825997423')
  assert.equal(cafe.b, 'way/752847311')
  assert.deepEqual(cafe.access, doors('ДК'))
  assert.ok(walk(cafe.access, doors('А')).length > 0)
  assert.ok(!data.places.some((p) => p.id === 'node/826366260'))
  assert.ok(data.places.filter((p) => p.direction).every((p) => !p.access.length))
})
