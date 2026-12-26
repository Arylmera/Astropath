import { defineConfig } from '@playwright/test'

const url = 'http://127.0.0.1:4174'

// Layout tests on the built app, in the Chrome that is installed on the machine.
export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.mjs',
  outputDir: 'node_modules/.cache/playwright',
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: url, channel: 'chrome', contextOptions: { reducedMotion: 'reduce' } },
  webServer: {
    command: 'npx vite build --logLevel error && npx vite preview --host 127.0.0.1 --port 4174 --strictPort',
    url,
  },
})
