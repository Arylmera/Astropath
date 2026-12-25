import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

/** Loads source modules through the project's own Vite config (aliases, globs, JSX). */
export async function startModuleLoader() {
  const server = await createServer({
    appType: 'custom',
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  })
  return {
    load: (path) => server.ssrLoadModule(path),
    close: () => server.close(),
  }
}

/** Renders the whole app as a visitor with this localStorage would first see it. */
export function renderApp(App, storage = {}) {
  globalThis.localStorage = { getItem: (key) => storage[key] ?? null }
  try {
    return renderToStaticMarkup(createElement(App))
  } finally {
    delete globalThis.localStorage
  }
}

export function renderNav(App, view, id = null, storage = {}) {
  return renderApp(App, { 'astropath.nav': JSON.stringify({ view, id }), ...storage })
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
