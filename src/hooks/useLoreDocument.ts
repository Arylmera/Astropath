import { useEffect, useSyncExternalStore } from 'react'
import { loadLore, parseLoreMarkdown, type DatasetKey, type LoreSection } from '@/lib/lore'

export type LoreDocument =
  | { status: 'loading' }
  | { status: 'ready'; sections: LoreSection[] }
  | { status: 'error'; error: string }

const LOADING: LoreDocument = { status: 'loading' }
const cache = new Map<string, LoreDocument>()
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function store(key: string, doc: LoreDocument) {
  cache.set(key, doc)
  listeners.forEach(listener => listener())
}

/** The parsed record of an entry. Each record is fetched once, then kept for the session. */
export function useLoreDocument(datasetKey: DatasetKey, id: string): LoreDocument {
  const key = `${datasetKey}:${id}`
  const getSnapshot = () => cache.get(key) ?? LOADING
  const doc = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  useEffect(() => {
    if (cache.has(key)) return
    store(key, LOADING)
    loadLore(datasetKey, id)
      .then(text => store(key, { status: 'ready', sections: parseLoreMarkdown(text) }))
      .catch(err => store(key, { status: 'error', error: String(err) }))
  }, [key, datasetKey, id])

  return doc
}
