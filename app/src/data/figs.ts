// lista de modelos: los del juego + los de papá (cambia cuando papá guarda o borra uno)
import { useMemo } from 'react'
import { FIGURES, customFigure, type Figure } from './figures'
import { useSave } from '../store/save'

export function useFigs(): Figure[] {
  const custom = useSave(s => s.save.custom)
  return useMemo(() => FIGURES.concat(custom.filter(c => c.pieces.length).map(customFigure)), [custom])
}
export function allFigs(custom: { id: string; name: string; emo: string; pieces: { k: string; c: string; x: number; y: number }[] }[]) {
  return FIGURES.concat(custom.filter(c => c.pieces.length).map(customFigure))
}
