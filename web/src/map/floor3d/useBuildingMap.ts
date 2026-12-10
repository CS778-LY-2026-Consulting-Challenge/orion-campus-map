// The 3D view's MapLibre map, with the building drawn by a three.js diorama
// (diorama/Diorama.ts) in a custom layer. MapLibre keeps the camera, the
// gestures and the screen maths the labels, picking and room framing use.
import maplibregl from 'maplibre-gl'
import { useEffect, useState, type RefObject } from 'react'
import type { Building } from '../../shared/types'
import type { Frame } from './frame'
import type { Scene } from './scene'
import { STYLE } from './buildingStyle'
import { Diorama } from './diorama/Diorama'
import { OVERVIEW } from './diorama/layout'

export function useBuildingMap(container: RefObject<HTMLDivElement | null>, frame: Frame, scene: Scene, building: Pick<Building, 'name' | 'code'>) {
  const [state, setState] = useState<{ map: maplibregl.Map; diorama: Diorama } | 'failed' | null>(null)
  const count = scene.outlines.length
  const { name, code } = building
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
      canvasContextAttributes: { antialias: true },
      // Phones with 3x screens draw 2.25 times the pixels for little visible gain.
      pixelRatio: Math.min(window.devicePixelRatio, 2),
      // The handlers in buildingInteractions.ts pan and orbit on the raised building plane,
      // the wheel zooms towards what is under the pointer, and two fingers tilt, or pan,
      // zoom and turn, around the fingers (#275).
      dragPan: false,
      touchZoomRotate: false,
      touchPitch: false,
      dragRotate: false,
      keyboard: false,
      doubleClickZoom: false,
      boxZoom: false,
      scrollZoom: false,
    })
    m.on('load', () => {
      m.setCenterClampedToGround(false)
      // The building, its island and the weather, drawn by three.js with the map's camera.
      // three.js needs WebGL2; where MapLibre fell back to WebGL1, adding the layer throws,
      // and the view says the building could not be loaded rather than waiting for ever.
      try {
        const diorama = new Diorama({ scene, frame, count, name, code })
        m.addLayer(diorama.layer())
        setState({ map: m, diorama })
      } catch (error) {
        console.error(error)
        setState('failed')
      }
    })
    return () => {
      m.remove()
      setState(null)
    }
  }, [container, frame, scene, count, name, code])

  if (state === 'failed') return { map: null, diorama: null, failed: true }
  return { map: state?.map ?? null, diorama: state?.diorama ?? null, failed: false }
}
