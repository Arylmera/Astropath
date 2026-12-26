import { useEffect, useSyncExternalStore } from 'react'
import { loadLore, parseLoreMarkdown, type DatasetKey, type LoreSection } from '@/lib/lore'

export type LoreDocument =
  | { status: 'loading' }
  | { status: 'ready'; sections: LoreSection[] }
  | { status: 'error'; error: string; retry: () => void }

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

function load(key: string, datasetKey: DatasetKey, id: string) {
  store(key, LOADING)
  loadLore(datasetKey, id)
    .then(text => store(key, { status: 'ready', sections: parseLoreMarkdown(text) }))
    .catch(err => store(key, { status: 'error', error: String(err), retry: () => load(key, datasetKey, id) }))
}

/**
 * The parsed record of an entry. A record is fetched once, then kept for the
 * session; a failed fetch is tried again on `retry` and on the next visit.
 */
export function useLoreDocument(datasetKey: DatasetKey, id: string): LoreDocument {
  const key = `${datasetKey}:${id}`
  const getSnapshot = () => cache.get(key) ?? LOADING
  const doc = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  useEffect(() => {
    const cached = cache.get(key)
    if (!cached || cached.status === 'error') load(key, datasetKey, id)
  }, [key, datasetKey, id])

  return doc
}
