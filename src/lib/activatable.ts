import type { KeyboardEvent } from 'react'

/**
 * Props that make a non-button element (a card, an SVG node) act like a button:
 * focusable, announced as one, and opened by click, Enter or Space.
 */
export function activatable(onActivate: () => void) {
  return {
    role: 'button',
    tabIndex: 0,
    onClick: onActivate,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault() // Space would also scroll the page.
      onActivate()
    },
  }
}
