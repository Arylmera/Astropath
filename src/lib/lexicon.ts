import type { Allegiance } from '@/data/types'

export const allegianceClass = (a: Allegiance): 'loyal' | 'traitor' =>
  a === 'Loyalist' ? 'loyal' : 'traitor'

export const formatFileId = (id: string): string =>
  id.toUpperCase().replace(/-/g, '‑')

/** "The Emperor" reads as "Emperor" inside a sentence. */
export const withoutArticle = (name: string): string => name.replace(/^The\s+/, '')

/** One or two letters that stand for a name, without the words that many names share. */
export function initials(title: string): string {
  const words = title
    .replace(/^(The|Saint|Order of|Sisters of the|Sisters of|Adeptus|Adepta)\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
  if (!words.length) return '—'
  return (words[0][0] + (words[1]?.[0] ?? '')).toUpperCase()
}
