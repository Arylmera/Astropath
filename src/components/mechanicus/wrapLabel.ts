/** Splits a label into at most `maxLines` lines of about `maxChars`; "…" ends a label that is longer. */
export function wrapLabel(text: string, maxChars: number, maxLines: number): string[] {
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const last = lines.at(-1)
    if (last !== undefined && `${last} ${word}`.length <= maxChars) lines[lines.length - 1] = `${last} ${word}`
    else if (lines.length === maxLines) return [...lines.slice(0, -1), `${last}…`]
    else lines.push(word)
  }
  return lines
}
