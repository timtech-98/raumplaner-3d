// Alle Maße in Zentimetern. Plan-Koordinaten: x nach rechts, y nach unten.
export type Vec2 = { x: number; y: number }

export interface Wall {
  id: string
  a: Vec2
  b: Vec2
  thickness: number
  height: number
  /** Farbe der Seite in Normalenrichtung (-dy, dx) */
  colorA: string
  /** Farbe der Gegenseite */
  colorB: string
  /** Farbe der Stirnseite am Wandanfang (a) bzw. -ende (b), z. B. bei Vorsprüngen */
  colorS?: string
  colorE?: string
  /** Halbhohes Glasgeländer statt gemauerter Wand (z. B. Terrasse); Höhe = height */
  railing?: boolean
}

export type OpeningKind = 'door' | 'window' | 'passage'

export interface Opening {
  id: string
  wallId: string
  kind: OpeningKind
  /** Abstand vom Wandanfang (a) bis zur Mitte der Öffnung */
  offset: number
  width: number
  height: number
  /** Brüstungshöhe (nur Fenster) */
  sill: number
  /** Scharnier am Anfang ('start') oder Ende ('end') der Öffnung, entlang der Wand */
  hinge: 'start' | 'end'
  /** Aufschlagrichtung: +1 = Normalenseite (A), -1 = Gegenseite (B) */
  swing: 1 | -1
  /** Anzahl der Fensterflügel nebeneinander (nur Fenster) */
  panes?: number
}

export type FloorKind = 'parkett' | 'dielen' | 'fischgrat' | 'fliesen' | 'fliesen_gross' | 'vinyl' | 'beton' | 'teppich'

export interface Room {
  id: string
  name: string
  poly: Vec2[]
  floor: FloorKind
  floorColor: string
  /** Wandfliesen bis zur angegebenen Höhe (cm); hinter Duschen automatisch bis zur Decke */
  tiles?: { color: string; height: number }
}

export interface Item {
  id: string
  type: string
  name: string
  x: number
  y: number
  /** Drehung in Grad, im Uhrzeigersinn (Plan-Ansicht) */
  rot: number
  w: number
  d: number
  h: number
  /** Höhe über dem Boden (z. B. für Wandregale, Bilder) */
  elev: number
  color: string
  color2: string
  image?: string
  link?: string
  /** Sitzplätze (Sofa) */
  seats?: number
  /** Bezug bei Polstermöbeln */
  finish?: Finish
  /** Muster (Teppich) */
  pattern?: RugPattern
  /** Kommode/Nachttisch: eigene Farbe der Deckplatte */
  color3?: string
  /** Kleiderschrank: Türen mit Spiegel (Index von links, von vorne gesehen) */
  mirrors?: number[]
}

export type RugPattern = 'uni' | 'orient' | 'berber' | 'streifen' | 'foto'

export type Finish = 'stoff' | 'leder' | 'samt'

/** Eigene Möbel-Vorlagen (z. B. aus Online-Shops) */
export interface CustomTemplate {
  id: string
  type: string
  name: string
  w: number
  d: number
  h: number
  elev: number
  color: string
  color2: string
  image?: string
  link?: string
  seats?: number
  finish?: Finish
  pattern?: RugPattern
}

export interface Doc {
  walls: Wall[]
  openings: Opening[]
  rooms: Room[]
  items: Item[]
}

export type Selection =
  | { kind: 'item'; id: string }
  | { kind: 'wall'; id: string; side?: 'A' | 'B' }
  | { kind: 'opening'; id: string }
  | { kind: 'room'; id: string }
  | null
