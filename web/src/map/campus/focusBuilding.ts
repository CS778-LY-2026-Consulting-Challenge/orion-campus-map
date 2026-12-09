import maplibregl from 'maplibre-gl'
import type { CampusBuilding } from '../adapter'

/** Locate a search result in the map space left by its information card. */
export function focusCampusBuilding(map: maplibregl.Map, building: CampusBuilding) {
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
  const gap = 20
  const padding = {
    top: header ? header.bottom - viewport.top + gap : gap,
    left: sidebar ? sidebar.right - viewport.left + gap : gap,
    bottom: navigation ? viewport.bottom - navigation.top + gap : gap,
    right: gap,
  }
  if (card) {
    const beside = viewport.right - padding.right - card.right - gap
    const above = card.top - viewport.top - padding.top - gap
    if (beside * (viewport.height - padding.top - padding.bottom) >= above * (viewport.width - padding.left - padding.right)) {
      padding.left = card.right - viewport.left + gap
    } else padding.bottom = viewport.bottom - card.top + gap
  }
  const bounds = new maplibregl.LngLatBounds()
  const points = building.shape.flat(2)
  for (const point of points.length ? points : [building.point]) bounds.extend(point)
  map.fitBounds(bounds, { padding, maxZoom: 18, bearing: 0, pitch: 0, duration: 600 })
}
