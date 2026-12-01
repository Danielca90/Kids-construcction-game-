import { chromium, serve, open, chk, summary } from './lib.mjs'
const OUT = process.env.OUT || 'e2e/out'
import { mkdirSync } from 'fs'; mkdirSync(OUT, { recursive: true })
const srv = await serve(), browser = await chromium.launch()
for (const vp of ['ipad', 'iphone']) {
  const { page, errs, ctx } = await open(browser, srv.url, vp)
  // bienvenida
  await page.getByRole('button', { name: '5', exact: true }).tap(); await page.getByText('Siguiente ▶').tap()
  await page.getByText('Armar modelos').tap(); await page.getByText('Siguiente ▶').tap()
  await page.getByText('▶ Jugar sin clave').tap(); await page.waitForTimeout(300)
  chk(vp + ' home after welcome', await page.locator('#diffs button').count() === 7)
  await page.screenshot({ path: `${OUT}/${vp}_home.png` })
  await page.locator('#diffs button[data-n="1"]').tap(); await page.waitForTimeout(300)
  await page.screenshot({ path: `${OUT}/${vp}_menu.png` })
  await page.locator('.card').first().tap(); await page.waitForTimeout(1200)
  await page.screenshot({ path: `${OUT}/${vp}_game.png` })
  // armar tocando siempre la ficha correcta (la que tiene .next o la que coincide con la silueta)
  for (let i = 0; i < 40; i++) {
    if (await page.getByRole('dialog', { name: '¡Lo construiste!' }).count()) break
    const t = page.locator('#root .tile.next:not(:disabled)')
    if (!await t.count()) { if (await page.getByLabel('Mostrar pista').isDisabled()) { await page.waitForTimeout(300); continue } await page.getByLabel('Mostrar pista').tap(); await page.waitForTimeout(150); continue }
    await t.first().tap(); await page.waitForTimeout(900)
  }
  await page.waitForTimeout(1500)
  chk(vp + ' won first model', await page.getByRole('dialog', { name: '¡Lo construiste!' }).count() === 1)
  await page.screenshot({ path: `${OUT}/${vp}_win.png` })
  chk(vp + ' coins paid', (await page.evaluate(() => JSON.parse(localStorage.getItem('fichitas_v1')).coins)) >= 3)
  chk(vp + ' no errors', !errs.length, errs.slice(0, 3))
  await ctx.close()
}
await browser.close(); srv.stop()
process.exit(summary('smoke'))
