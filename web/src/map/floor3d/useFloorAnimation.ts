import type maplibregl from 'maplibre-gl'
import { useEffect, useRef, type RefObject } from 'react'
import { LAYERS, SLAB } from './scene'
import { floorPoses, type FloorPose } from './stack'
import { EDGE, heights } from './buildingStyle'
import { PALETTE } from './palette'

type Options = {
  map: maplibregl.Map | null
  count: number
  focus: number | null
  inside: boolean
  flat: boolean
  reduced: boolean
  poses: RefObject<FloorPose[]>
  roof: RefObject<number>
}

export function useFloorAnimation({ map, count, focus, inside, flat, reduced, poses, roof }: Options) {
  const floorRaf = useRef(0)
  useEffect(() => {
    if (!map) return
    const goal = floorPoses(count, focus, inside, flat)
    const roofGoal = focus === null ? 1 : 0
    const ease = (from: number, to: number, snap: number) => (reduced || Math.abs(to - from) < snap ? to : from + (to - from) * 0.18)
    const apply = (f: number) => {
      const { o, a } = poses.current[f]
      const on = f === focus
      const h = heights(o)
      for (const layer of LAYERS) {
        const id = `${layer}-${f}`
        map.setPaintProperty(id, 'fill-extrusion-base', h['fill-extrusion-base'])
        map.setPaintProperty(id, 'fill-extrusion-height', h['fill-extrusion-height'])
        map.setLayoutProperty(id, 'visibility', a > 0.01 ? 'visible' : 'none')
      }
      map.setPaintProperty(`footprint-${f}`, 'fill-extrusion-base', o + SLAB + 0.09)
      map.setPaintProperty(`footprint-${f}`, 'fill-extrusion-height', o + SLAB + 0.10)
      map.setLayoutProperty(`footprint-${f}`, 'visibility', a > 0.01 ? 'visible' : 'none')
      map.setPaintProperty(`footprint-${f}`, 'fill-extrusion-opacity', a)
      // Inside a floor (#112): floors above are faint outlines with no glass; floors below stay as glass.
      const above = inside && focus !== null && f > focus
      map.setPaintProperty(`solid-${f}`, 'fill-extrusion-opacity', above ? a * 0.4 : a)
      map.setPaintProperty(`facade-${f}`, 'fill-extrusion-opacity', on ? (inside ? 0.12 : 0.22) : above ? 0 : a * 0.5)
      map.setPaintProperty(`edge-${f}`, 'fill-extrusion-opacity', on ? a : Math.min(0.5, a * 3.5))
      map.setPaintProperty(`edge-${f}`, 'fill-extrusion-color', on ? PALETTE.edgeCurrent : EDGE)
    }
    const step = () => {
      let moving = false
      poses.current.forEach((pose, f) => {
        const o = ease(pose.o, goal[f].o, 0.02)
        const a = ease(pose.a, goal[f].a, 0.005)
        if (o !== pose.o || a !== pose.a) moving = true
        poses.current[f] = { o, a }
        apply(f)
      })
      const r = ease(roof.current, roofGoal, 0.01)
      if (r !== roof.current) moving = true
      roof.current = r
      // A glass roof: the top floor shows through it (--building-glass-opacity).
      map.setPaintProperty('roof', 'fill-extrusion-opacity', r * 0.75)
      map.setLayoutProperty('roof', 'visibility', r > 0.01 ? 'visible' : 'none')
      if (moving) floorRaf.current = requestAnimationFrame(step)
    }
    cancelAnimationFrame(floorRaf.current)
    step()
    return () => cancelAnimationFrame(floorRaf.current)
  }, [map, count, focus, inside, flat, reduced, poses, roof])

}
