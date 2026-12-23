import raw from './campus.json'
export type Point = [number, number]
export type Place = {
  id: string
  name: string
  kind: string
  p: Point
  b: string
  label: string
  alias: string
  desc: string
  addr: string
  access: number[]
  passAccess?: number[]
  gap?: number
  passGap?: number
  direction?: Point
}
type Building = { id: string; tier: number; parts: [number, Point[][]][] }
export const data = raw as unknown as {
  buildings: Building[]
  places: Place[]
  border: Point[]
  trees: [number, number, number][]
  grass: Point[][][]
  paths: [number, Point[]][]
  roads: [number, Point[]][]
  trams: Point[][]
  tramPlatforms: Point[][]
  busPlatforms: Point[][]
  crossings: number[][]
  doors: number[][]
  nodes: Point[]
  edges: Point[]
  passEdges: Point[]
  bridge: Point[]
  stairs: [Point, Point][]
  lifts: Point[]
  subway: Point[]
  tunnelNodes: number[]
}
export const heights = new Map(data.buildings.map((b) => [b.id, Math.max(...b.parts.map((p) => p[0]))]))
export const reduced = matchMedia('(prefers-reduced-motion: reduce)')
export const places = data.places
export const byId = new Map(places.map((p) => [p.id, p]))
export const aircraft = byId.get('campus/su-27')!
