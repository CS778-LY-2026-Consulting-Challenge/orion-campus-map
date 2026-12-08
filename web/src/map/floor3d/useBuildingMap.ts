import maplibregl from 'maplibre-gl'
import { useEffect, useState, type RefObject } from 'react'
import { TILE_ZOOM, type Frame } from './frame'
import { LAYERS, SLAB, STOREY, type Scene } from './scene'
import { BASE, type FloorPose } from './stack'
import { PALETTE } from './palette'
import { COLOUR, OVERVIEW, STYLE, heights } from './buildingStyle'

export function useBuildingMap(container: RefObject<HTMLDivElement | null>, frame: Frame, scene: Scene, poses: RefObject<FloorPose[]>) {
  const [map, setMap] = useState<maplibregl.Map | null>(null)
  const count = scene.outlines.length
  useEffect(() => {
    if (!container.current) return
    const m = new maplibregl.Map({
      container: container.current,
      style: STYLE,
      center: frame.toMap([0, 0]),
      zoom: 17,
      ...OVERVIEW,
      maxPitch: 80,
      attributionControl: false,
      // Phones with 3x screens draw 2.25 times the pixels for little visible gain.
      pixelRatio: Math.min(window.devicePixelRatio, 2),
      // The handlers below pan and orbit on the raised building plane.
      dragPan: false,
      dragRotate: false,
      keyboard: false,
      doubleClickZoom: false,
      boxZoom: false,
    })
    m.on('load', () => {
      m.setCenterClampedToGround(false)
      // Soft light: walls stay white and rooms keep their colours (#112).
      m.setLight({ anchor: 'map', color: '#ffffff', intensity: 0.15, position: [1.3, 210, 36] })
      // One source; each floor is three layers (opaque parts, outline band, glass skin).
      m.addSource('scene', { type: 'geojson', data: scene.features, maxzoom: TILE_ZOOM, promoteId: 'rid' })
      for (let f = 0; f < count; f++) {
        for (const layer of LAYERS) {
          m.addLayer({ id: `${layer}-${f}`, type: 'fill-extrusion', source: 'scene',
            filter: ['all', ['==', ['get', 'f'], f], ['==', ['get', 'layer'], layer]],
            paint: { ...heights(poses.current[f].o), 'fill-extrusion-color': COLOUR, 'fill-extrusion-vertical-gradient': false } })
        }
      }
      m.addSource('facility-footprints', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, maxzoom: TILE_ZOOM })
      for (let f = 0; f < count; f++) {
        m.addLayer({ id: `footprint-${f}`, type: 'fill-extrusion', source: 'facility-footprints', filter: ['==', ['get', 'f'], f],
          paint: { 'fill-extrusion-base': poses.current[f].o + SLAB + 0.09, 'fill-extrusion-height': poses.current[f].o + SLAB + 0.10, 'fill-extrusion-color': PALETTE.match, 'fill-extrusion-vertical-gradient': false } })
      }
      // A roof over the whole building, shown only when the floors are together.
      const roofAt = BASE + count * STOREY
      m.addLayer({ id: 'roof', type: 'fill-extrusion', source: 'scene', filter: ['all', ['==', ['get', 'f'], count - 1], ['==', ['get', 'part'], 'slab']],
        paint: { 'fill-extrusion-base': roofAt - 0.25, 'fill-extrusion-height': roofAt, 'fill-extrusion-color': PALETTE.roof, 'fill-extrusion-opacity': 1 } })
      // Zoom around the centre: MapLibre's pointer anchor is on the ground, far below the building.
      m.scrollZoom.enable({ around: 'center' })
      setMap(m)
    })
    return () => {
      m.remove()
      setMap(null)
    }
  }, [container, frame, scene, count, poses])

  return map
}
