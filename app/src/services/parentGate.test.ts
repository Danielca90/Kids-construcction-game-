import { describe, it, expect, beforeEach } from 'vitest'
import { useSave, defaults, getSave } from '../store/save'
import { checkEntry, setCode, lockedFor, lockDuration, newChallenge } from './parentGate'

describe('puerta de papás', () => {
  beforeEach(() => useSave.setState({ save: defaults() }))
  it('sin clave pide la multiplicación', async () => {
    const ch = newChallenge()
    expect(await checkEntry('0', ch)).toBe(false)
    expect(await checkEntry(ch.answer, ch)).toBe(true)
    expect(getSave().parent.fails).toBe(0)
  })
  it('con clave propia guarda solo la huella y la acepta', async () => {
    await setCode('2580')
    expect(getSave().parent.codeHash).toMatch(/^[0-9a-f]{64}$/)
    expect(JSON.stringify(getSave())).not.toContain('2580')
    expect(await checkEntry('2580', newChallenge())).toBe(true)
  })
  it('5 errores bloquean 30 s, y el siguiente bloqueo dura el doble hasta 15 min', async () => {
    await setCode('2580')
    for (let i = 0; i < 5; i++) await checkEntry('1111', newChallenge())
    expect(lockedFor()).toBeGreaterThan(29_000)
    expect(await checkEntry('2580', newChallenge())).toBe(false)       // bloqueado aunque la clave sea buena
    expect(lockDuration(10)).toBe(60_000); expect(lockDuration(200)).toBe(15 * 60_000)
  })
})
