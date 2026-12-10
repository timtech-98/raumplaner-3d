import type { Doc, Item, Opening, Room, Wall } from './types'

// Frei erfundene Beispielwohnung, alle Maße in Zentimetern.
// Wandseiten: Richtung +x → A zeigt nach unten (+y), Richtung +y → A zeigt nach links (-x)

const EXT = 24 // Außenwand
const INT = 10 // Innenwand
const H = 255 // Raumhöhe
const WHITE = '#F4F2EC'
const OUT = '#D9D4CB'
const SALBEI = '#A7B39A'
const SAND = '#D9C8AE'

const wall = (id: string, ax: number, ay: number, bx: number, by: number, thickness: number, colorA = WHITE, colorB = WHITE): Wall => ({
  id, a: { x: ax, y: ay }, b: { x: bx, y: by }, thickness, height: H, colorA, colorB,
})

const walls: Wall[] = [
  wall('oben-wohnen', -24, -12, 545, -12, EXT, WHITE, OUT),
  wall('oben-schlafen', 545, -12, 944, -12, EXT, SALBEI, OUT),
  wall('unten-kueche', -24, 662, 335, 662, EXT, OUT, WHITE),
  wall('unten-diele', 335, 662, 545, 662, EXT, OUT, WHITE),
  wall('unten-bad', 545, 662, 944, 662, EXT, OUT, WHITE),
  wall('links-wohnen', -12, 0, -12, 405, EXT, OUT, WHITE),
  wall('links-kueche', -12, 405, -12, 650, EXT, OUT, WHITE),
  wall('rechts-schlafen', 932, 0, 932, 405, EXT, WHITE, OUT),
  wall('rechts-bad', 932, 405, 932, 650, EXT, WHITE, OUT),
  wall('wohnen-schlafen', 545, 0, 545, 405, INT, SAND, WHITE),
  wall('diele-bad', 545, 405, 545, 650, INT),
  wall('kueche-wohnen', 0, 405, 335, 405, INT),
  wall('diele-wohnen', 335, 405, 540, 405, INT),
  wall('bad-schlafen', 550, 405, 920, 405, INT),
  wall('kueche-diele', 335, 410, 335, 650, INT),
]

const opening = (id: string, wallId: string, kind: Opening['kind'], offset: number, width: number, extra: Partial<Opening> = {}): Opening => ({
  id, wallId, kind, offset, width,
  height: kind === 'window' ? 130 : 205,
  sill: kind === 'window' ? 85 : 0,
  hinge: 'start',
  swing: 1,
  ...extra,
})

const openings: Opening[] = [
  opening('f-wohnen', 'oben-wohnen', 'window', 294, 240, { panes: 3 }),
  opening('f-wohnen-2', 'links-wohnen', 'window', 165, 140, { panes: 2 }),
  opening('f-schlafen', 'rechts-schlafen', 'window', 200, 160, { panes: 2 }),
  opening('f-kueche', 'links-kueche', 'window', 100, 100),
  opening('f-bad', 'rechts-bad', 'window', 80, 70, { sill: 130, height: 85 }),
  opening('t-schlafen', 'wohnen-schlafen', 'door', 340, 80, { hinge: 'end', swing: -1 }),
  opening('t-kueche', 'kueche-wohnen', 'passage', 240, 120),
  opening('t-wohnen', 'diele-wohnen', 'door', 100, 80, { swing: -1 }),
  opening('t-bad', 'diele-bad', 'door', 120, 80, { swing: -1 }),
  opening('t-eingang', 'unten-diele', 'door', 105, 90, { swing: -1 }),
]

const rect = (x0: number, y0: number, x1: number, y1: number) => [
  { x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 },
]

const rooms: Room[] = [
  { id: 'wohnen', name: 'Wohnzimmer', poly: rect(0, 0, 540, 400), floor: 'fischgrat', floorColor: '#B98D62' },
  { id: 'schlafen', name: 'Schlafzimmer', poly: rect(550, 0, 920, 400), floor: 'dielen', floorColor: '#C9A27A' },
  { id: 'kueche', name: 'Küche', poly: rect(0, 410, 330, 650), floor: 'fliesen', floorColor: '#D9D5CD' },
  { id: 'diele', name: 'Diele', poly: rect(340, 410, 540, 650), floor: 'fischgrat', floorColor: '#B98D62' },
  { id: 'bad', name: 'Bad', poly: rect(550, 410, 920, 650), floor: 'fliesen_gross', floorColor: '#CFCAC0' },
]

// Drehung 0 = Rückseite zeigt nach oben, 90 = nach rechts, 180 = nach unten, 270 = nach links
const items: Item[] = [
  { id: 'sofa', type: 'sofa', name: 'Sofa', x: 56, y: 165, rot: 270, w: 220, d: 95, h: 82, elev: 0, color: '#7F9384', color2: '#3A2E25' },
  { id: 'teppich-wohnen', type: 'teppich', name: 'Teppich', x: 215, y: 165, rot: 90, w: 240, d: 170, h: 1, elev: 0, color: '#D8CDBB', color2: '#B7AA94', pattern: 'berber' },
  { id: 'couchtisch', type: 'esstisch_rund', name: 'Couchtisch rund', x: 205, y: 165, rot: 0, w: 80, d: 80, h: 40, elev: 0, color: '#B08A63', color2: '#2B2B2B' },
  { id: 'sessel', type: 'sessel', name: 'Sessel', x: 82, y: 342, rot: 220, w: 80, d: 85, h: 85, elev: 0, color: '#C0704F', color2: '#3A2E25' },
  { id: 'lowboard', type: 'lowboard', name: 'TV-Lowboard', x: 519, y: 165, rot: 90, w: 180, d: 42, h: 50, elev: 0, color: '#EDEAE3', color2: '#B08A63' },
  { id: 'tv', type: 'tv', name: 'Fernseher 55"', x: 521, y: 165, rot: 90, w: 123, d: 25, h: 78, elev: 50, color: '#151515', color2: '#2B2B2B' },
  { id: 'regal', type: 'regal', name: 'Regal', x: 450, y: 18, rot: 0, w: 80, d: 35, h: 180, elev: 0, color: '#B08A63', color2: '#B08A63' },
  { id: 'lampe-wohnen', type: 'stehlampe', name: 'Stehlampe', x: 100, y: 28, rot: 0, w: 40, d: 40, h: 160, elev: 0, color: '#F0E6D2', color2: '#2B2B2B' },
  { id: 'pflanze-wohnen', type: 'pflanze', name: 'Zimmerpflanze', x: 36, y: 28, rot: 0, w: 50, d: 50, h: 140, elev: 0, color: '#4F6B4A', color2: '#C9B9A5' },

  { id: 'bett', type: 'bett', name: 'Doppelbett 160', x: 735, y: 105, rot: 0, w: 170, d: 210, h: 95, elev: 0, color: '#E9E4DA', color2: '#9A8C7A' },
  { id: 'nacht-links', type: 'nachttisch', name: 'Nachttisch', x: 625, y: 19, rot: 0, w: 45, d: 38, h: 50, elev: 0, color: '#B08A63', color2: '#2B2B2B' },
  { id: 'nacht-rechts', type: 'nachttisch', name: 'Nachttisch', x: 845, y: 19, rot: 0, w: 45, d: 38, h: 50, elev: 0, color: '#B08A63', color2: '#2B2B2B' },
  { id: 'lampe-links', type: 'tischlampe', name: 'Tischlampe', x: 625, y: 19, rot: 0, w: 25, d: 25, h: 40, elev: 50, color: '#F0E6D2', color2: '#B08A63' },
  { id: 'lampe-rechts', type: 'tischlampe', name: 'Tischlampe', x: 845, y: 19, rot: 0, w: 25, d: 25, h: 40, elev: 50, color: '#F0E6D2', color2: '#B08A63' },
  { id: 'schrank', type: 'schrank', name: 'Kleiderschrank', x: 810, y: 370, rot: 180, w: 200, d: 60, h: 220, elev: 0, color: '#EDEAE3', color2: '#8C8C8C' },

  { id: 'kuechenzeile', type: 'kuechenzeile', name: 'Küchenzeile', x: 122, y: 620, rot: 180, w: 240, d: 60, h: 91, elev: 0, color: '#A7B39A', color2: '#B08A63' },
  { id: 'kuehlschrank', type: 'kuehlschrank', name: 'Kühlschrank', x: 290, y: 617, rot: 180, w: 60, d: 65, h: 185, elev: 0, color: '#E6E6E4', color2: '#9A9A9A' },
  { id: 'bistrotisch', type: 'bistrotisch', name: 'Bistrotisch', x: 52, y: 485, rot: 0, w: 70, d: 70, h: 75, elev: 0, color: '#EDEAE3', color2: '#2B2B2B' },
  { id: 'stuhl', type: 'stuhl', name: 'Stuhl', x: 124, y: 485, rot: 90, w: 45, d: 52, h: 82, elev: 0, color: '#B08A63', color2: '#2B2B2B' },

  { id: 'kommode-diele', type: 'kommode', name: 'Kommode', x: 356, y: 520, rot: 270, w: 90, d: 30, h: 85, elev: 0, color: '#EDEAE3', color2: '#B08A63' },
  { id: 'spiegel-diele', type: 'spiegel_rund', name: 'Wandspiegel rund', x: 342, y: 520, rot: 270, w: 70, d: 3, h: 70, elev: 105, color: '#C9C9C9', color2: '#2B2B2B' },

  { id: 'dusche', type: 'dusche_bodentief', name: 'Dusche bodentief', x: 859, y: 604, rot: 180, w: 120, d: 90, h: 200, elev: 0, color: '#D9D5CD', color2: '#A9B4B8' },
  { id: 'wc', type: 'wc', name: 'WC', x: 690, y: 441, rot: 0, w: 38, d: 60, h: 80, elev: 0, color: '#F7F7F5', color2: '#F7F7F5' },
  { id: 'waschtisch', type: 'waschtisch', name: 'Waschtisch', x: 795, y: 435, rot: 0, w: 80, d: 48, h: 85, elev: 0, color: '#F7F7F5', color2: '#B08A63' },
  { id: 'spiegel-bad', type: 'spiegel', name: 'Wandspiegel', x: 795, y: 412, rot: 0, w: 70, d: 3, h: 90, elev: 110, color: '#C9C9C9', color2: '#2B2B2B' },
  { id: 'waschmaschine', type: 'waschmaschine', name: 'Waschmaschine', x: 590, y: 619, rot: 180, w: 60, d: 60, h: 85, elev: 0, color: '#F3F3F1', color2: '#3A3A3A' },
]

export const initialDoc = (): Doc => structuredClone({ walls, openings, rooms, items })
