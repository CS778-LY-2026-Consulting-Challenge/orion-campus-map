import { useCallback } from 'react'

/** Keep a task's actions above the mobile keyboard while only its content scrolls. */
export function useSheetViewport() {
  return useCallback((sheet: HTMLElement | null) => {
    const viewport = window.visualViewport
    if (!sheet || !viewport) return
    return observeSheetViewport(sheet, viewport, window)
  }, [])
}

/** Safari can pan the visual viewport as well as shrink it while an input is focused. */
export function observeSheetViewport(sheet: HTMLElement, viewport: VisualViewport, host: Window) {
  const document = sheet.ownerDocument
  let restingHeight = Math.max(host.innerHeight, document.documentElement.clientHeight)
  let keyboardOpen = false
  let scheduled = 0
  const update = () => {
    const active = document.activeElement
    const editing = active !== null && sheet.contains(active) && active.matches('input:not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]')
    const layoutHeight = Math.max(host.innerHeight, document.documentElement.clientHeight)
    if (!editing && !keyboardOpen) restingHeight = layoutHeight
    keyboardOpen = (editing || keyboardOpen) && Math.max(restingHeight, layoutHeight) - viewport.height * viewport.scale > 100
    sheet.classList.toggle('is-keyboard-open', keyboardOpen)
    sheet.style.setProperty('--facility-viewport-height', `${viewport.height}px`)
    sheet.style.setProperty('--facility-viewport-top', `${keyboardOpen ? viewport.offsetTop : 0}px`)
    sheet.style.setProperty('--facility-viewport-gap', viewport.height < 500 ? '24px' : '140px')

    // Scroll the form body only. scrollIntoView can pan the entire page again on iOS.
    const content = editing && active.closest<HTMLElement>('.place-sheet-scroll')
    if (keyboardOpen && content) {
      const input = active.getBoundingClientRect(), visible = content.getBoundingClientRect()
      if (input.top < visible.top + 8) content.scrollTop += input.top - visible.top - 8
      else if (input.bottom > visible.bottom - 8) content.scrollTop += input.bottom - visible.bottom + 8
    }
  }
  const schedule = () => {
    host.cancelAnimationFrame(scheduled)
    scheduled = host.requestAnimationFrame(update)
  }
  update()
  viewport.addEventListener('resize', schedule)
  viewport.addEventListener('scroll', schedule)
  host.addEventListener('resize', schedule)
  host.addEventListener('scroll', schedule)
  sheet.addEventListener('focusin', schedule)
  sheet.addEventListener('focusout', schedule)
  return () => {
    host.cancelAnimationFrame(scheduled)
    viewport.removeEventListener('resize', schedule)
    viewport.removeEventListener('scroll', schedule)
    host.removeEventListener('resize', schedule)
    host.removeEventListener('scroll', schedule)
    sheet.removeEventListener('focusin', schedule)
    sheet.removeEventListener('focusout', schedule)
  }
}
