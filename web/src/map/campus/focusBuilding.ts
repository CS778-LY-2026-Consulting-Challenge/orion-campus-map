import maplibregl from 'maplibre-gl'
import type { LngLat } from '../../shared/types'
import type { CampusBuilding } from '../adapter'

/** Locate a search result in the map space left by its information card. */
export function focusCampusBuilding(map: maplibregl.Map, building: CampusBuilding) {
  const points = building.shape.flat(2)
  fitInView(map, points.length ? points : [building.point], 18)
}

/** Fits points in the map space left by the search, the panel or card, and the navigation. */
export function fitInView(map: maplibregl.Map, points: LngLat[], maxZoom: number) {
  const container = map.getContainer()
  const viewport = container.getBoundingClientRect()
  const shell = container.closest('.app-shell')
  const box = (selector: string) => {
    const rect = shell?.querySelector(selector)?.getBoundingClientRect()
    return rect && rect.width > 0 && rect.height > 0 ? rect : null
  }
  const header = box('.app-explore-header')
  const card = box('.app-building-panel')
  const sidebar = box('.app-desktop-sidebar')
  const navigation = box('.app-mobile-nav')
  // The zoom buttons, at the top right of the map.
  const controls = box('.maplibregl-ctrl-top-right')
  const gap = 20
  const padding = {
    top: header ? header.bottom - viewport.top + gap : gap,
    left: sidebar ? sidebar.right - viewport.left + gap : gap,
    bottom: navigation ? viewport.bottom - navigation.top + gap : gap,
    right: controls ? viewport.right - controls.left + gap : gap,
  }
  if (card) {
    const beside = viewport.right - padding.right - card.right - gap
    const above = card.top - viewport.top - padding.top - gap
    if (beside * (viewport.height - padding.top - padding.bottom) >= above * (viewport.width - padding.left - padding.right)) {
      padding.left = card.right - viewport.left + gap
    } else padding.bottom = viewport.bottom - card.top + gap
  }
  const bounds = new maplibregl.LngLatBounds()
  for (const point of points) bounds.extend(point)
  map.fitBounds(bounds, { padding, maxZoom, bearing: 0, pitch: 0, duration: 600 })
}
