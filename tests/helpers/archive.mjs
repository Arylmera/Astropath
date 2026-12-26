import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const ASSETS = join(import.meta.dirname, '../../src/assets')

export const readAsset = (path) => readFileSync(join(ASSETS, path), 'utf8')

const readJson = (path) => JSON.parse(readAsset(path))

/** The records of one archive as they are on disk, in index order. */
export function readArchive(folder) {
  const file = folder === 'primarchs' ? (id) => `${id}/data.json` : (id) => `${id}.json`
  const records = readJson(`${folder}/index.json`).order.map((id) => readJson(`${folder}/${file(id)}`))
  if (records.length === 0) throw new Error(`No record on disk for ${folder}`)
  return records
}

export const ids = (records) => records.map((record) => record.id)
