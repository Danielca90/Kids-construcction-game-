// minijuegos: Personajes, Trazos y Mundo
import { chromium, serve, open, chk, summary } from './lib.mjs'
const OUT = process.env.OUT || 'e2e/out'
const srv = await serve(4180), browser = await chromium.launch()
const S = p => p.evaluate(() => JSON.parse(localStorage.getItem('fichitas_v1') || '{}'))
for (const vp of ['ipad', 'iphone']) {
  const { page, errs, ctx } = await open(browser, srv.url, vp, { onboarded: true, coins: 5 })
  // ---- Personajes: tocar una pieza de cada pestaña ----
  await page.getByText('🧸 Personajes').tap(); await page.waitForTimeout(400)
  for (const tab of ['Cabeza', 'Cuerpo', 'Brazos', 'Piernas']) {
    await page.getByRole('tab', { name: new RegExp(tab) }).tap(); await page.waitForTimeout(120)
    await page.locator('aside .tile').first().tap(); await page.waitForTimeout(250)
  }
  await page.waitForTimeout(600)
  const ch = (await S(page)).char
  chk(vp + ' puppet built', ch && ch.head && ch.body && ch.arms && ch.legs, ch)
  chk(vp + ' puppet drawn with limbs', await page.locator('section[aria-label="Tu personaje"] .limb').count() >= 8)
  // jalar el cordón
  const ring = await page.locator('.ringhit').boundingBox()
  if (ring) { await page.mouse.move(ring.x + ring.width / 2, ring.y + ring.height / 2); await page.mouse.down(); await page.mouse.move(ring.x + ring.width / 2, ring.y + 120, { steps: 6 }); await page.mouse.up() }
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}/${vp}_chars.png` })
  await page.getByLabel('Guardar en la galería').tap(); await page.waitForTimeout(400)
  chk(vp + ' saved to gallery', (await S(page)).chars.length === 1)
  await page.getByLabel('Inicio').tap(); await page.waitForTimeout(300)
  // ---- Trazos: seguir el arco 3 veces con el dedo ----
  await page.getByText('✏️ Trazos').tap(); await page.waitForTimeout(500)
  const box = await page.locator('section[aria-label="Hoja para trazar"]').boundingBox()
  const s = Math.min(box.width / 100, box.height / 70) * 0.94, ox = box.x + (box.width - 100 * s) / 2, oy = box.y + (box.height - 70 * s) / 2
  for (let rep = 0; rep < 3; rep++) {
    const sc = [1, 0.8, 0.9][rep], dx = [0, -6, 6][rep], dy = [0, 4, -3][rep]
    const pt = t => { const x = 20 + 60 * t, y = 58 - 46 * Math.sin(Math.PI * t); return [ox + (50 + (x - 50) * sc + dx) * s, oy + (35 + (y - 35) * sc + dy) * s] }
    let [x, y] = pt(0); await page.mouse.move(x, y); await page.mouse.down()
    for (let i = 1; i <= 60; i++) { [x, y] = pt(i / 60); await page.mouse.move(x, y) }
    await page.mouse.up(); await page.waitForTimeout(1500)
  }
  await page.waitForTimeout(800)
  const sv = await S(page)
  chk(vp + ' trace sheet done: stars + coins', sv.trace.arco === 3 && sv.coins === 7, [sv.trace, sv.coins])
  await page.screenshot({ path: `${OUT}/${vp}_trace.png` })
  await page.getByLabel('Inicio').tap(); await page.waitForTimeout(300)
  // ---- Mundo: caminar y sacar un ladrillo ----
  await page.getByText('⛏️ Mundo').tap(); await page.waitForTimeout(1200)
  const w0 = await page.evaluate(() => { const w = window.__engine.scene('world'); return { x: w.x, f: w.f, ready: w.ready } })
  chk(vp + ' world ready', w0.ready, w0)
  const st = await page.locator('section[aria-label="Mundo de bloques"]').boundingBox()
  await page.touchscreen.tap(st.x + st.width * 0.8, st.y + st.height * 0.3); await page.waitForTimeout(1800)
  const w1 = await page.evaluate(() => window.__engine.scene('world').x)
  chk(vp + ' character walked right', w1 > w0.x, [w0.x, w1])
  // sacar el ladrillo de pasto bajo los pies
  const dig = await page.evaluate(() => { const w = window.__engine.scene('world'); return { x: w.ox + (Math.round(w.x) + 0.5) * w.s, y: w.oy + (Math.round(w.f) + 1.5) * w.h, before: Object.values(w.inv).reduce((a, b) => a + b, 0) } })
  await page.touchscreen.tap(dig.x, dig.y); await page.waitForTimeout(800)
  const after = await page.evaluate(() => Object.values(window.__engine.scene('world').inv).reduce((a, b) => a + b, 0))
  chk(vp + ' dug a brick into the tray', after > dig.before, [dig.before, after])     // un cofre bajo los pies da 3
  const fell = await page.evaluate(() => { const w = window.__engine.scene('world'); return w.grid.at(Math.round(w.x), Math.round(w.f) + 1) !== '.' })
  chk(vp + ' character stands on ground after digging', fell)
  await page.screenshot({ path: `${OUT}/${vp}_world.png` })
  chk(vp + ' no errors', !errs.length, errs.slice(0, 3))
  await ctx.close()
}
await browser.close(); srv.stop(); process.exit(summary('games'))
