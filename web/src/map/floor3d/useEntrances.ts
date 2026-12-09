// A building's entrances and where they lead (see loadEntrances), for the floors' labels.
import { useEffect, useState } from 'react'
import { loadEntrances, type FloorEntrance } from '../adapter'
import { DETAILED_BUILDINGS } from './usePlanWalls'

export function useEntrances(code: string): FloorEntrance[] {
  const [found, setFound] = useState<{ code: string; entrances: FloorEntrance[] } | null>(null)
  useEffect(() => {
    if (!DETAILED_BUILDINGS.has(code)) return
    const controller = new AbortController()
    loadEntrances(code, controller.signal).then(
      (entrances) => setFound({ code, entrances }),
      // The floors show without entrance labels.
      (error: unknown) => { if (!controller.signal.aborted) console.warn('The entrances could not be found', error) },
    )
    return () => controller.abort()
  }, [code])
  return found?.code === code ? found.entrances : []
}
