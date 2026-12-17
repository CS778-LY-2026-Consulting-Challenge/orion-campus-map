// A small list kept only in this browser's local storage, shared by the tabs
// of one browser (#298, #299). It is never sent to the server. Each change
// reads storage again first, so tabs add to one list. Where storage is
// blocked, or stops answering reads or writes, the list carries on in this
// page's memory from what it last had.
import { useSyncExternalStore } from 'react'
import { z } from 'zod'
import { safeStorage } from '../../shared/storage'

export function createLocalList<T>(key: string, schema: z.ZodType<T>, max: number, storage: Storage | null = safeStorage()) {
  let items: T[] = []
  let stored = storage !== null
  const listeners = new Set<() => void>()
  const tell = () => listeners.forEach((listener) => listener())

  const load = () => {
    if (!stored) return
    let text: string | null
    try { text = storage!.getItem(key) } catch { stored = false; return }
    try {
      const parsed = z.array(schema).safeParse(JSON.parse(text ?? '[]'))
      items = parsed.success ? parsed.data : []
    } catch { items = [] }
  }
  load()

  return {
    /** The items, newest first. The same array until the list changes. */
    list: () => items,
    /** Changes the list from what storage holds now, keeping at most the first `max` items. */
    update(change: (items: T[]) => T[]) {
      load()
      items = change(items).slice(0, max)
      if (stored) {
        try { storage!.setItem(key, JSON.stringify(items)) } catch { stored = false }
      }
      tell()
    },
    /** Reads storage again, after another tab changed it. */
    sync() { load(); tell() },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}

export type LocalList<T> = ReturnType<typeof createLocalList<T>>

/** One shared list per storage key, kept in step with other tabs. */
export function sharedLocalList<T>(key: string, schema: z.ZodType<T>, max: number): () => LocalList<T> {
  let list: LocalList<T> | null = null
  return () => {
    if (!list) {
      const made = createLocalList(key, schema, max)
      list = made
      if (typeof window !== 'undefined') window.addEventListener('storage', (event) => { if (event.key === key) made.sync() })
    }
    return list
  }
}

/** The items of a list, updated when any tab changes it. */
export function useLocalList<T>(list: LocalList<T>): T[] {
  return useSyncExternalStore(list.subscribe, list.list, list.list)
}
