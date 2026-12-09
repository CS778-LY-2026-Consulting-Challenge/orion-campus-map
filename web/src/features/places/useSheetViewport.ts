import { useEffect, useRef } from 'react'

/** Keep a task's actions above the mobile keyboard while only its content scrolls. */
export function useSheetViewport() {
  const sheet = useRef<HTMLElement>(null)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const resize = () => {
      sheet.current?.classList.toggle('is-keyboard-open', window.innerHeight - viewport.height > 100)
      sheet.current?.style.setProperty('--facility-viewport-height', `${viewport.height}px`)
      sheet.current?.style.setProperty('--facility-viewport-gap', viewport.height < 500 ? '24px' : '140px')
      sheet.current?.style.setProperty('--facility-keyboard-inset', `${Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px`)
    }
    resize()
    viewport.addEventListener('resize', resize)
    viewport.addEventListener('scroll', resize)
    return () => {
      viewport.removeEventListener('resize', resize)
      viewport.removeEventListener('scroll', resize)
    }
  }, [])
  return sheet
}
