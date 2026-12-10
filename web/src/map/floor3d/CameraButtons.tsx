// The 3D view's tilt buttons and compass (#275): one-finger ways to do what
// two fingers do, for anyone who cannot or does not know to use two fingers.
import type maplibregl from 'maplibre-gl'
import { useEffect, useState } from 'react'
import { Icon } from '../../shared/brand'
import { MAX_PITCH } from './buildingInteractions'
import { compassTap, facesNorth, tiltBy, type Motion } from './cameraActions'

/** Tilt up and down, in the map controls row; hidden on the flat plan, which is never tilted. */
export function TiltButtons({ map, flat, motion }: { map: maplibregl.Map; flat: boolean; motion: Motion }) {
  const pitch = useMapValue(map, 'pitch', () => map.getPitch())
  if (flat) return null
  return <>
    <button type="button" className="b3d-tilt" onClick={() => tiltBy(map, 'up', motion)} disabled={pitch >= MAX_PITCH - 0.5} aria-label="Tilt up" title="Tilt up">
      <Icon name="tiltUp" size={22} />
    </button>
    <button type="button" className="b3d-tilt" onClick={() => tiltBy(map, 'down', motion)} disabled={pitch <= 0.5} aria-label="Tilt down" title="Tilt down">
      <Icon name="tiltDown" size={22} />
    </button>
  </>
}

/** The compass: its needle points north; a tap faces north, and a tap facing north resets the view. */
export function Compass({ map, reset, motion }: { map: maplibregl.Map; reset: () => void; motion: Motion }) {
  const bearing = useMapValue(map, 'rotate', () => map.getBearing())
  // Named for what a tap does next.
  const label = facesNorth(bearing) ? 'Reset view' : 'Face north'
  return (
    <button type="button" className="b3d-reset" onClick={() => compassTap(map, reset, motion)} aria-label={label} title={label}>
      <Icon name="compass" size={22} style={{ transform: `rotate(${-bearing}deg)` }} />
    </button>
  )
}

/** A camera value, updated when the map fires `event`. */
function useMapValue(map: maplibregl.Map, event: 'pitch' | 'rotate', read: () => number) {
  const [value, setValue] = useState(read)
  useEffect(() => {
    const update = () => setValue(read())
    map.on(event, update)
    return () => { map.off(event, update) }
    // `read` reads this map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, event])
  return value
}
