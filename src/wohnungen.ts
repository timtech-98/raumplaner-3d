import * as beispiel from './beispielwohnung'
import type { Doc } from './types'

/** Original-Grundriss als Bild-Unterlage im 2D-Plan (Position und Größe in cm) */
export interface Underlay {
  src: string
  x: number
  y: number
  w: number
  h: number
}

/**
 * Eine Wohnung mit festem Grundriss. Die Einrichtung (Möbel, Farben, Varianten, eigene Möbel)
 * wird pro Wohnung im Browser gespeichert.
 * Neue Wohnung: Grundriss als Modul anlegen (wie beispielwohnung.ts) und hier eintragen.
 */
export interface Wohnung {
  /** Kennung, nur a–z, 0–9 und Bindestrich */
  id: string
  name: string
  /** kurzer Zusatz unter dem Namen */
  info?: string
  initialDoc: () => Doc
  underlay?: Underlay
}

export const WOHNUNGEN: Wohnung[] = [
  { id: 'beispiel', name: 'Beispielwohnung', initialDoc: beispiel.initialDoc },
]

export const wohnung = (id: string): Wohnung => WOHNUNGEN.find((w) => w.id === id) ?? WOHNUNGEN[0]
