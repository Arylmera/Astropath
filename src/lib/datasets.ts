import sororitasIndex from '../assets/sororitas/index.json'

type RawEntry = {
  id: string
  title: string
  page: string
  source: string
  icon?: string | null
  matriarch?: string | null
  epithet?: string | null
  dogma?: string | null
  glass?: [string, string, string] | null
  category?: string | null
}

export type Entry = RawEntry & {
  badge: string
  subtitle: string
  portrait: string | null
}

const sororitasModules = import.meta.glob<RawEntry>(
  '../assets/sororitas/*.json',
  { eager: true, import: 'default' },
)

const portraitUrls = import.meta.glob<string>(
  '../assets/sororitas/*/portrait.{jpg,jpeg,png,webp,gif,svg}',
  { eager: true, query: '?url', import: 'default' },
)

const portraitById = new Map<string, string>(
  Object.entries(portraitUrls).flatMap(([path, url]) => {
    const m = path.match(/\/sororitas\/([^/]+)\/portrait\./)
    return m ? [[m[1], url] as const] : []
  }),
)

function initials(title: string): string {
  const words = title
    .replace(/^(The|Saint|Order of|Sisters of the|Sisters of|Adeptus|Adepta)\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
  if (!words.length) return '—'
  return (words[0][0] + (words[1]?.[0] ?? '')).toUpperCase()
}

const byId = new Map<string, RawEntry>()
for (const [path, mod] of Object.entries(sororitasModules)) {
  if (path.endsWith('/index.json')) continue
  byId.set(mod.id, mod)
}

/** Every Sororitas record, in index order: orders, saints, ranks and sisterhoods. */
export const sororitasEntries: Entry[] = sororitasIndex.order
  .map((id) => byId.get(id))
  .filter((e): e is RawEntry => Boolean(e))
  .map((e) => ({
    ...e,
    badge: initials(e.title),
    subtitle: e.category ?? 'Adepta Sororitas',
    portrait: portraitById.get(e.id) ?? null,
  }))
