import assert from 'node:assert/strict'
import { after, before, it } from 'node:test'
import { renderNav, startModuleLoader } from './helpers/app.mjs'

let loader, activatable, App
before(async () => {
  loader = await startModuleLoader()
  activatable = (await loader.load('/src/lib/activatable.ts')).activatable
  App = (await loader.load('/src/App.tsx')).default
})
after(() => loader.close())

function press(key) {
  const calls = { opened: 0, defaultPrevented: false }
  activatable(() => { calls.opened++ }).onKeyDown({ key, preventDefault: () => { calls.defaultPrevented = true } })
  return calls
}

it('opens on Enter and Space, without the scroll of Space', () => {
  for (const key of ['Enter', ' ']) assert.deepEqual(press(key), { opened: 1, defaultPrevented: true })
})

it('leaves every other key to the browser', () => {
  for (const key of ['Tab', 'Escape', 'a']) assert.deepEqual(press(key), { opened: 0, defaultPrevented: false })
})

it('lets the keyboard reach the Emperor and the way home', () => {
  const targets = [...renderNav(App, 'galaxy').matchAll(/<\w+ [^>]*role="button"[^>]*>/g)].map((m) => m[0])
  for (const label of ['The Emperor of Mankind', 'Astropath home']) {
    const target = targets.find((tag) => tag.includes(`aria-label="${label}"`))
    assert.match(target ?? '', /tabindex="0"/, label)
  }
})
