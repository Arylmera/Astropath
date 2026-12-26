import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import App from '@/App'

/** Renders the whole app as a visitor with this localStorage would first see it. */
export function renderApp(storage = {}) {
  globalThis.localStorage = { getItem: (key) => storage[key] ?? null }
  try {
    return renderToStaticMarkup(createElement(App))
  } finally {
    delete globalThis.localStorage
  }
}

export function renderNav(view, id = null, storage = {}) {
  return renderApp({ 'astropath.nav': JSON.stringify({ view, id }), ...storage })
}

/** Visible text: tags removed, entities decoded, whitespace collapsed. */
export function textOf(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}
