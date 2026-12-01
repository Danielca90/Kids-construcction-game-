// pasa assets/icon.svg a PNG de 1024 (ícono) y al primer plano transparente del ícono adaptable de Android
import { createRequire } from 'module'; import { readFileSync } from 'fs'
const { chromium } = createRequire(import.meta.url)('playwright')
const svg = readFileSync(new URL('./icon.svg', import.meta.url), 'utf8'), b = await chromium.launch(), p = await b.newPage()
await p.setViewportSize({ width: 1024, height: 1024 }); await p.setContent(`<body style="margin:0">${svg}</body>`)
await p.locator('svg').screenshot({ path: new URL('./icon-only.png', import.meta.url).pathname })
await b.close()
