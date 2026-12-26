/**
 * The records of a JSON glob import, in the order of the archive's `index.json`.
 * An id without a file is skipped; so is a file that the index does not list.
 */
export function inIndexOrder<T extends { id: string }>(
  modules: Record<string, T>,
  order: string[],
): T[] {
  const byId = new Map(Object.values(modules).map(record => [record.id, record]))
  return order.flatMap(id => byId.get(id) ?? [])
}
