// One floor's plan picture, put together from the University's map tiles
// (see loadFloorPlanSource), for reading the floor's walls (planWalls.ts).
import type { FloorPlanSource } from '../adapter'
import type { LngLat } from '../../shared/types'
import type { XY } from './frame'
import type { Raster } from './planWalls'

/** About 6 cm a pixel: the plan's wall lines are two or three pixels wide. */
const ZOOM = 21
const SIZE = 256

const tileX = (lng: number) => ((lng + 180) / 360) * 2 ** ZOOM
const tileY = (lat: number) => {
  const r = (lat * Math.PI) / 180
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** ZOOM
}

/** The plan picture of the floor at `level` that covers `points`, and where a point falls on it. */
export async function loadPlanRaster(source: FloorPlanSource, level: string, points: LngLat[], signal: AbortSignal): Promise<{ raster: Raster; toPixel: (p: LngLat) => XY }> {
  const xs = points.map(([lng]) => tileX(lng))
  const ys = points.map(([, lat]) => tileY(lat))
  const x0 = Math.floor(Math.min(...xs))
  const y0 = Math.floor(Math.min(...ys))
  const columns = Math.floor(Math.max(...xs)) - x0 + 1
  const rows = Math.floor(Math.max(...ys)) - y0 + 1
  const canvas = document.createElement('canvas')
  canvas.width = columns * SIZE
  canvas.height = rows * SIZE
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const tiles = Array.from({ length: columns * rows }, (_, i) => [x0 + (i % columns), y0 + Math.floor(i / columns)] as const)
  // A tile that does not load stays blank: the floor's walls are then checked against
  // less of its plan, and a floor that matches too little keeps its own walls.
  await Promise.all(tiles.map(async ([x, y]) => {
    const image = await loadImage(source.tile(level, ZOOM, x, y), signal).catch((error: unknown) => {
      if (signal.aborted) throw error
      return null
    })
    if (image) context.drawImage(image, (x - x0) * SIZE, (y - y0) * SIZE)
  }))
  signal.throwIfAborted()
  return {
    raster: context.getImageData(0, 0, canvas.width, canvas.height),
    toPixel: ([lng, lat]) => [(tileX(lng) - x0) * SIZE, (tileY(lat) - y0) * SIZE],
  }
}

function loadImage(url: string, signal: AbortSignal): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    // The tiles allow reading from other sites, which reading their pixels needs.
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Floor-plan tile failed to load: ${url}`))
    signal.addEventListener('abort', () => {
      image.src = ''
      reject(signal.reason)
    }, { once: true })
    image.src = url
  })
}
