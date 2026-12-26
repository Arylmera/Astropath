import type { Allegiance } from './Allegiance'

/** A chapter that is not one of the first legions: it has an archive record, but no summary and no page of its own. */
export interface Chapter {
  id: string
  name: string
  battleCry: string
  primarch: string
  founding: string
  allegiance: Allegiance
}
