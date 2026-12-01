import { chromium, serve, open, chk, summary } from './lib.mjs'
const OUT = process.env.OUT || 'e2e/out'
const srv = await serve(4179), browser = await chromium.launch()
const pieces = p => p.evaluate(() => JSON.parse(localStorage.getItem('fichitas_v1') || '{}').free || [])
for (const vp of ['ipad', 'iphone']) {
  const { page, errs, ctx } = await open(browser, srv.url, vp, { onboarded: true })
  await page.getByText('🎨 Modo libre').tap(); await page.waitForTimeout(700)
  chk(vp + ' quick palette 6 colors 4 shapes', await page.locator('.sw').count() === 6 && await page.locator('.tile').count() === 4)
  const st = await page.locator('section[aria-label="Tablero libre"]').boundingBox()
  // tocar abajo al centro 3 veces: se apilan
  const L = await page.evaluate(() => { const r = document.querySelector('section[aria-label="Tablero libre"]').getBoundingClientRect(); return { w: r.width, h: r.height } })
  const c = Math.max(10, Math.min(L.w * 0.94 / 14, (L.h - 30) * 0.94 / (30 * 0.4))), plateH = Math.max(8, Math.min(c * 0.5, 30)), H = 30 * 0.4 * c
  const bottom = st.y + Math.max(4, (st.height - H - plateH) / 2) + H          // base del tablero en la pantalla
  for (let i = 0; i < 3; i++) { await page.touchscreen.tap(st.x + st.width / 2, bottom - (0.6 + 1.2 * i) * c); await page.waitForTimeout(400) }
  let P = await pieces(page)
  chk(vp + ' three taps stack', P.length === 3 && new Set(P.map(p => p.y)).size === 3, P)
  // arrastrar una ficha desde la bandeja al tablero (a la izquierda)
  const t = await page.locator('.tile[data-k="b4"]').boundingBox(), cdp = await ctx.newCDPSession(page)
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] })
  const x0 = t.x + t.width / 2, y0 = t.y + t.height / 2, x1 = st.x + st.width * 0.2, y1 = st.y + st.height - 20
  await touch('touchStart', x0, y0); for (let i = 1; i <= 12; i++) { await touch('touchMove', x0 + (x1 - x0) * i / 12, y0 + (y1 - y0) * i / 12); await page.waitForTimeout(16) }
  await touch('touchEnd'); await page.waitForTimeout(400)
  P = await pieces(page)
  chk(vp + ' drag from tray places b4', P.length === 4 && P[3].k === 'b4', P)
  await page.screenshot({ path: `${OUT}/${vp}_free.png` })
  await page.getByLabel('Deshacer').tap(); await page.waitForTimeout(450)
  chk(vp + ' undo', (await pieces(page)).length === 3, await pieces(page))
  await page.getByLabel('Borrar todo').tap(); await page.getByText('Sí, borrar').tap(); await page.waitForTimeout(450)
  chk(vp + ' clear', (await pieces(page)).length === 0)
  await page.getByLabel('Deshacer').tap(); await page.waitForTimeout(450)
  chk(vp + ' undo clear', (await pieces(page)).length === 3)
  await page.getByText('➕ Más piezas y colores').tap(); await page.waitForTimeout(450)
  chk(vp + ' full palette', await page.locator('.tile').count() === 29, await page.locator('.tile').count())
  await page.reload(); await page.waitForTimeout(500); await page.getByText('🎨 Modo libre').tap(); await page.waitForTimeout(500)
  chk(vp + ' persists + undo after reload', (await pieces(page)).length === 3 && await page.getByLabel('Deshacer').isEnabled())
  chk(vp + ' no errors', !errs.length, errs.slice(0, 3))
  await ctx.close()
}
await browser.close(); srv.stop(); process.exit(summary('free'))
