export type MarkerBox = { id: string; x: number; y: number; halfWidth: number; halfHeight: number }

/** Keep every facility independent, nudging colliding screen labels without changing map coordinates. */
export function layoutMarkers(markers: MarkerBox[]): MarkerBox[] {
  const placed: MarkerBox[] = []
  for (const marker of markers) {
    const free = (point: MarkerBox) => placed.every((other) => Math.abs(point.x - other.x) >= point.halfWidth + other.halfWidth + 8 || Math.abs(point.y - other.y) >= point.halfHeight + other.halfHeight + 8)
    let point = { ...marker }
    for (let ring = 1; !free(point); ring++) {
      const candidates = [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]
        .map(([dx, dy]) => ({ ...marker, x: marker.x + dx * ring * (2 * marker.halfWidth + 8), y: marker.y + dy * ring * (2 * marker.halfHeight + 8) }))
      point = candidates.find(free) ?? candidates[0]
    }
    placed.push(point)
  }
  return placed
}
