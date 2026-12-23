type Point = [number, number]
export type Route = { points: Point[]; length: number }
export function router({ nodes, edges }: { nodes: Point[]; edges: Point[] }) {
  const graph = nodes.map(() => new Map<number, number>())
  for (const [a, b] of edges) {
    if (!nodes[a] || !nodes[b]) throw Error('Неизвестный узел')
    const w = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1])
    if (!Number.isFinite(w) || w <= 0) throw Error('Некорректное ребро')
    graph[a].set(b, w)
    graph[b].set(a, w)
  }
  return (starts: number[], ends: number[]): Route | null => {
    const distances = nodes.map(() => Infinity)
    const prev = nodes.map(() => -1)
    const open = new Set(starts.filter((i) => nodes[i]))
    for (const i of open) distances[i] = 0
    while (open.size) {
      let i = -1
      for (const j of open) if (i < 0 || distances[j] < distances[i]) i = j
      open.delete(i)
      if (ends.includes(i)) {
        const points: Point[] = []
        for (let j = i; j !== -1; j = prev[j]) points.push(nodes[j])
        return { points: points.reverse(), length: distances[i] }
      }
      for (const [j, w] of graph[i]) {
        if (distances[i] + w >= distances[j]) continue
        distances[j] = distances[i] + w
        prev[j] = i
        open.add(j)
      }
    }
    return null
  }
}
