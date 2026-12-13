// The satellite tiles a zoom out from the campus passes through (#161), fetched
// ahead while the browser is idle, so the earth comes in whole instead of a
// square at a time. They keep in the browser's cache for a few days.

/** A map tile: zoom, column and row (Web Mercator, as the tile URLs count them). */
export type Tile = { z: number; x: number; y: number }

/** The tile at a point and zoom. */
export function tileAt([lng, lat]: [number, number], z: number): Tile {
  const n = 2 ** z
  const r = (lat * Math.PI) / 180
  const x = Math.floor(((lng + 180) / 360) * n)
  const y = Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)
  return { z, x: Math.min(n - 1, Math.max(0, x)), y: Math.min(n - 1, Math.max(0, y)) }
}

/** Where a point lies in tile units at a zoom: the tile's column and row, with the fraction across it. */
function tileFraction([lng, lat]: [number, number], z: number): [number, number] {
  const n = 2 ** z
  const r = (lat * Math.PI) / 180
  return [((lng + 180) / 360) * n, ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n]
}

/**
 * The tiles within a tile of a point, at each zoom from `from` to `to`: those
 * the screen covers as the map zooms out past it.
 */
export function tilesOnTheWayOut(point: [number, number], from: number, to: number): Tile[] {
  const tiles: Tile[] = []
  for (let z = from; z <= to; z++) {
    const n = 2 ** z
    const [fx, fy] = tileFraction(point, z)
    for (let x = Math.floor(fx - 1); x <= Math.floor(fx + 1); x++) {
      for (let y = Math.floor(fy - 1); y <= Math.floor(fy + 1); y++) {
        // Columns wrap round the world; rows stop at the poles.
        if (y >= 0 && y < n) tiles.push({ z, x: ((x % n) + n) % n, y })
      }
    }
  }
  return [...new Map(tiles.map((t) => [`${t.z}/${t.x}/${t.y}`, t])).values()]
}

/** A tile's address from a `{z}/{x}/{y}` template. */
export const tileUrl = (template: string, { z, x, y }: Tile) => template.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y))

/**
 * Fetches the tiles into the browser's cache when it is idle, one after
 * another, at low priority; not where the student has asked to save data.
 */
export function prefetchTiles(urls: string[]) {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (connection?.saveData) return
  // Safari has no idle callback; a short wait stands in for it.
  const later = (next: () => void) => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(next) : setTimeout(next, 200))
  const fetchNext = (i: number) => {
    if (i >= urls.length) return
    // A tile that fails is only not cached: the map asks for it again when it needs it.
    fetch(urls[i], { priority: 'low', mode: 'cors' } as RequestInit).catch(() => {}).finally(() => later(() => fetchNext(i + 1)))
  }
  later(() => fetchNext(0))
}
