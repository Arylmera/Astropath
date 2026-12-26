export const THEMES = ['void', 'archive', 'cathedral', 'codex'] as const
export type Theme = typeof THEMES[number]
