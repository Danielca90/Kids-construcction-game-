import { describe, it, expect } from 'vitest'
import { FIGURES, customFigure } from '../data/figures'
import { key } from '../data/pieces'
import { defaults, sanitize } from '../store/save'
import * as G from './guided'

describe('modelos', () => {
  it('se arman todos, ordenados por cantidad de fichas', () => {
    expect(FIGURES.length).toBeGreaterThan(30)
    for (let i = 1; i < FIGURES.length; i++) expect(FIGURES[i].steps.length).toBeGreaterThanOrEqual(FIGURES[i - 1].steps.length)
    for (const F of FIGURES) { expect(F.steps.length).toBeGreaterThan(0); expect(Math.min(...F.steps.map(s => s.x))).toBe(0); expect(F.bags[0]).toBe(0) }
  })
  it('los modelos grandes vienen en sobres de 10 a 25 fichas', () => {
    for (const F of FIGURES.filter(F => F.steps.length > 50)) {
      expect(F.bags.length).toBeGreaterThan(1)
      for (let b = 0; b < F.bags.length; b++) { const n = G.bagEnd(F, b) - F.bags[b]; expect(n).toBeGreaterThanOrEqual(8); expect(n).toBeLessThanOrEqual(25) }
    }
  })
})

describe('juego guiado', () => {
  it('juega un modelo entero acertando siempre y paga lo justo', () => {
    for (const F of FIGURES) {
      const st = G.newState(F); let opened = 0, expScore = 0, streak = 0
      while (!G.isDone(F, st)) {
        if (G.waitingBag(F, st)) { G.openBag(F, st, G.curBag(F, st)); opened++; continue }
        G.ensureMini(F, st)
        const k = key(F.steps[st.placed])
        expect(st.order).toContain(k)
        expect(G.remaining(F, st, k)).toBeGreaterThan(0)
        const r = G.tapTile(F, st, k, 0); expect(r.kind).toBe('right')
        G.place(F, st); streak++; expScore += 10 * G.multOf(streak)
      }
      expect(st.score).toBe(expScore)
      expect(opened).toBe(G.hasBags(F) ? F.bags.length : 0)
      const s = defaults(), w = G.payWin(s, F, st)
      expect(w.earned).toBe(Math.max(3, F.steps.length) + Math.floor(expScore / 50))
      expect(s.stars[F.id]).toBe(1)
    }
  })
  it('equivocarse resta 15, corta la racha y bloquea cada vez más (salvo en nivel 1)', () => {
    const F = FIGURES.find(F => F.lvl >= 2 && !F.set)!, st = G.newState(F)
    st.score = 40; st.streak = 4
    const wrongK = st.order.find(k => k !== key(F.steps[0])) || 'zz'
    const r = G.tapTile(F, st, wrongK, 0)
    expect(r).toMatchObject({ kind: 'wrong', guided: false, lost: 15, lockMs: 1500 })
    expect(st.streak).toBe(0); expect(st.score).toBe(25)
    expect(G.tapTile(F, st, wrongK, 2)).toMatchObject({ lockMs: 5000 })
    const F1 = FIGURES.find(F => G.isGuidedLevel(F))!, s1 = G.newState(F1)
    expect(G.tapTile(F1, s1, 'zz', 0)).toMatchObject({ kind: 'wrong', guided: true, lockMs: 0 })
  })
  it('desde el nivel 4 trae fichas de más que no son del modelo', () => {
    const F = FIGURES.find(F => F.lvl >= 4)!, st = G.newState(F), need = new Set(F.steps.map(key))
    expect(st.extra.length).toBeGreaterThan(0)
    for (const e of st.extra) expect(need.has(key(e))).toBe(false)
  })
  it('un avance guardado de otra versión del modelo no se usa', () => {
    const F = FIGURES[5], st = G.newState(F); st.placed = 2; st.sig = 'otro'
    expect(G.resumeOrNew(F, st).placed).toBe(0)
  })
  it('los modelos de papá se arman igual', () => {
    const F = customFigure({ id: 'c1', name: 'Mío', emo: '🚗', pieces: [{ k: 'b2', c: 'r', x: 3, y: 0 }, { k: 'b2', c: 'y', x: 3, y: 3 }] })
    expect(F.steps[0].x).toBe(0); expect(F.lvl).toBe(1); expect(F.custom).toBe(true)
  })
})

describe('guardado', () => {
  it('descarta lo dañado sin romper el resto', () => {
    const s = sanitize({ coins: -5, stars: { torre: 2, malo: 'x' }, free: [{ k: 'b2', c: 'r', x: 1, y: 0 }, { k: 'nada', c: 'r', x: 0, y: 0 }, { k: 'b2', c: 'zz', x: 0, y: 0 }],
      lvlOwned: [1, 2, 99], parent: { codeHash: 'no-es-hash', age: 50 }, custom: [{ name: '<b>', pieces: [] }] })
    expect(s.coins).toBe(0); expect(s.stars).toEqual({ torre: 2 }); expect(s.free).toHaveLength(1)
    expect(s.lvlOwned).toEqual([1, 2]); expect(s.parent.codeHash).toBeNull(); expect(s.parent.age).toBeNull(); expect(s.custom).toHaveLength(0)
  })
  it('una copia vieja sin niveles comprados abre los que ya tenían estrellas', () => {
    const F2 = FIGURES.find(F => F.lvl === 2 && !F.set)!
    expect(sanitize({ stars: { [F2.id]: 1 } }).lvlOwned).toEqual(expect.arrayContaining([1, 2, 3]))
  })
  it('basura total da un guardado nuevo', () => { expect(sanitize('hola').coins).toBe(0); expect(sanitize(null).lvlOwned).toEqual([1]) })
})
