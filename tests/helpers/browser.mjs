import { readFileSync } from 'node:fs'

// The smallest DOM that React's client renderer accepts. It holds a tree, takes
// events and has no layout, no styles and no HTML parsing. Use it for what
// markup alone cannot show: clicks, effects and state.

const ROOT = new URL('../../', import.meta.url)

class FakeNode {
  constructor(document, nodeType, nodeName) {
    Object.assign(this, { ownerDocument: document, nodeType, nodeName, parentNode: null, childNodes: [], listeners: [] })
  }
  get firstChild() { return this.childNodes[0] ?? null }
  get lastChild() { return this.childNodes.at(-1) ?? null }
  get nextSibling() { return this.parentNode?.childNodes[this.parentNode.childNodes.indexOf(this) + 1] ?? null }
  insertBefore(child, before) {
    child.parentNode?.removeChild(child)
    const at = before ? this.childNodes.indexOf(before) : this.childNodes.length
    this.childNodes.splice(at, 0, child)
    child.parentNode = this
    return child
  }
  appendChild(child) { return this.insertBefore(child, null) }
  removeChild(child) {
    this.childNodes.splice(this.childNodes.indexOf(child), 1)
    child.parentNode = null
    return child
  }
  get textContent() { return this.nodeType === 3 ? this.nodeValue : this.childNodes.map((n) => n.textContent).join('') }
  set textContent(text) {
    for (const child of [...this.childNodes]) this.removeChild(child)
    if (text) this.appendChild(this.ownerDocument.createTextNode(text))
  }
  addEventListener(type, listener, options) {
    this.listeners.push({ type, listener, capture: options === true || options?.capture === true })
  }
  removeEventListener() {}
}

class FakeElement extends FakeNode {
  constructor(document, tag, namespaceURI) {
    super(document, 1, tag)
    Object.assign(this, { tagName: tag, namespaceURI, attributes: {}, style: { setProperty() {} } })
  }
  setAttribute(name, value) { this.attributes[name] = String(value) }
  getAttribute(name) { return this.attributes[name] ?? null }
  removeAttribute(name) { delete this.attributes[name] }
}

function createDocument() {
  const document = new FakeNode(null, 9, '#document')
  const html = 'http://www.w3.org/1999/xhtml'
  document.createElementNS = (ns, tag) => new FakeElement(document, tag, ns)
  document.createElement = (tag) => document.createElementNS(html, tag)
  document.createTextNode = (text) => Object.assign(new FakeNode(document, 3, '#text'), { nodeValue: text })
  document.documentElement = document.appendChild(document.createElement('html'))
  document.body = document.documentElement.appendChild(document.createElement('body'))
  document.activeElement = document.body
  return document
}

function descendants(node) {
  return node.childNodes.flatMap((child) => [child, ...descendants(child)]).filter((n) => n.nodeType === 1)
}

const classesOf = (element) => (element.getAttribute('class') ?? '').split(' ')

/**
 * Mounts the app for a visitor with this localStorage. `fetches` lists the
 * requested URLs; `respond` may replace the answer, which is the file on disk.
 */
export async function openApp(App, storage = {}, respond = (url) => new Response(readFileSync(new URL(`.${url}`, ROOT)))) {
  const document = createDocument()
  const session = { storage: { ...storage }, fetches: [], scrolls: 0, document }
  globalThis.document = document
  globalThis.window = Object.assign(globalThis, {
    HTMLIFrameElement: class {},
    IS_REACT_ACT_ENVIRONMENT: true,
    addEventListener() {},
    removeEventListener() {},
    scrollTo: () => { session.scrolls++ },
    localStorage: {
      getItem: (key) => session.storage[key] ?? null,
      setItem: (key, value) => { session.storage[key] = value },
    },
    fetch: async (url) => { session.fetches.push(url); return respond(url) },
  })
  document.defaultView = globalThis.window

  // React looks for a DOM when it loads, so it is imported only now.
  const { act, createElement } = await import('react')
  const { createRoot } = await import('react-dom/client')
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  await act(async () => root.render(createElement(App)))

  /** Sends one event to `target` through the listeners React put on the container. */
  async function send(type, target, init = {}) {
    const event = { type, target, bubbles: true, button: 0, timeStamp: 0, preventDefault() {}, stopPropagation() {}, ...init }
    await act(async () => {
      for (const capture of [true, false]) {
        for (const l of container.listeners) if (l.type === type && l.capture === capture) l.listener(event)
      }
    })
  }

  return Object.assign(session, {
    all: (className) => descendants(container).filter((el) => classesOf(el).includes(className)),
    byId: (id) => descendants(container).find((el) => el.getAttribute('id') === id),
    text: () => container.textContent,
    nav: () => JSON.parse(session.storage['astropath.nav']),
    click: (target) => send('click', target),
    hover: (target) => send('mouseover', target, { relatedTarget: null }),
    close: () => act(async () => root.unmount()),
  })
}
