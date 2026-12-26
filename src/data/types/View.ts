export const VIEWS = [
  'galaxy', 'mechanicus', 'sororitas',
  'primarch', 'legion', 'lore', 'legion-lore',
  'forge', 'mech-entry', 'mech-lore', 'forge-lore',
  'order', 'order-lore',
] as const
export type View = typeof VIEWS[number]
