// utilidades para pruebas de punta a punta (Playwright ya viene instalado en la máquina)
import { createRequire } from 'module'
import { spawn } from 'child_process'
const require = createRequire(import.meta.url)
export const { chromium, devices } = require('playwright')
export const VP = {
  ipad: { viewport: { width: 1080, height: 810 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  iphone: { viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 },
  iphonel: { viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 },
}
export async function serve(port = 4178) {
  const p = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore' })
  for (let i = 0; i < 50; i++) { try { await fetch(`http://localhost:${port}/`); return { url: `http://localhost:${port}/`, stop: () => p.kill() } } catch { await new Promise(r => setTimeout(r, 200)) } }
  throw new Error('no arrancó el servidor')
}
export async function open(browser, url, vp, saveData) {
  const ctx = await browser.newContext(VP[vp])
  if (saveData) await ctx.addInitScript(s => { if (!localStorage.getItem('fichitas_v1')) localStorage.setItem('fichitas_v1', s) }, JSON.stringify(saveData))
  const page = await ctx.newPage(), errs = []
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message))
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()) })
  await page.goto(url); await page.waitForTimeout(400)
  return { ctx, page, errs }
}
let pass = 0, fail = 0
export function chk(name, ok, info) { if (ok) pass++; else { fail++; console.log('FAIL', name, info === undefined ? '' : JSON.stringify(info)) } }
export const summary = tag => { console.log(`SUMMARY ${tag} ${pass} pass ${fail} fail`); return fail }
