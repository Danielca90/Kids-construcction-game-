// juega TODOS los modelos de principio a fin tocando siempre la ficha correcta, y revisa puntos, sobres y monedas
import { chromium, serve, open, chk, summary } from './lib.mjs'
const vp = process.argv[2] || 'ipad'
const srv = await serve(4183), browser = await chromium.launch()
const { page, errs, ctx } = await open(browser, srv.url, vp, { onboarded: true, unlockAll: true })
await page.evaluate(() => window.__engine.setSpeed(25))
const levels = [1, 2, 3, 4, 5, 6, 7, 'rescate']
let models = 0, bags = 0
for (const lv of levels) {
  if (lv === 'rescate') await page.getByText('🚨 Rescate').tap(); else await page.locator(`#diffs button[data-n="${lv}"]`).tap()
  await page.waitForTimeout(250)
  const n = await page.locator('.card').count()
  for (let i = 0; i < n; i++) {
    await page.locator('.card').nth(i).tap(); await page.waitForTimeout(500)
    const id = await page.evaluate(() => window.__game.id), coins0 = await page.evaluate(() => JSON.parse(localStorage.getItem('fichitas_v1')).coins)
    let taps = 0, guard = 0, ok = true, why = ''
    while (guard++ < 4000) {
      if (await page.getByRole('dialog', { name: '¡Lo construiste!' }).count()) break
      const bag = page.getByRole('button', { name: /^Abrir sobre/ })
      if (await bag.count()) { await bag.dispatchEvent('pointerdown'); bags++; await page.waitForTimeout(520); continue }
      const g = await page.evaluate(() => window.__game)
      if (!g.next || g.busy) { await page.waitForTimeout(40); continue }
      const tile = page.locator(`.tile[data-k="${g.next}"]:not(:disabled)`)
      if (!await tile.count()) { ok = false; why = `sin ficha ${g.next} en ${g.placed}/${g.N}`; break }
      await tile.first().click(); taps++
      for (let k = 0; k < 60; k++) { const p = await page.evaluate(() => window.__game.placed); if (p > g.placed) break; await page.waitForTimeout(15) }
    }
    const g = await page.evaluate(() => window.__game)
    const coins1 = await page.evaluate(() => JSON.parse(localStorage.getItem('fichitas_v1')).coins)
    if (ok && taps !== g.N) { ok = false; why = `toques ${taps} de ${g.N}` }
    let exp = 0; for (let s = 1; s <= g.N; s++) exp += 10 * (s >= 10 ? 4 : s >= 6 ? 3 : s >= 3 ? 2 : 1)
    if (ok && coins1 - coins0 !== Math.max(3, g.N) + Math.floor(exp / 50)) { ok = false; why = `monedas +${coins1 - coins0}` }
    chk(`${vp} ${id} (${g.N})`, ok, why); models++
    await page.getByRole('button', { name: 'Modelos' }).last().click(); await page.waitForTimeout(250)
  }
  await page.getByLabel('Inicio').tap(); await page.waitForTimeout(250)
}
console.log(`modelos jugados: ${models}, sobres abiertos: ${bags}`)
chk(vp + ' no errors', !errs.length, errs.slice(0, 3))
await ctx.close(); await browser.close(); srv.stop(); process.exit(summary('playall ' + vp))
