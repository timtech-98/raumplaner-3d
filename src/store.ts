import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { wohnung } from './wohnungen'
import type { CustomTemplate, Doc, Item, Opening, Room, Selection, Wall } from './types'

export type View = '2d' | 'split' | '3d'
export type WallMode = 'hoch' | 'halb' | 'niedrig'
export type Light = 'tag' | 'abend'
export type Tool = 'select' | 'paint'
export type Doors = 'offen' | 'zu' | 'aus'
/** A/B = Längsseiten, S/E = Stirnseite am Anfang/Ende */
export type WallSide = 'A' | 'B' | 'S' | 'E'
const SIDE_KEY = { A: 'colorA', B: 'colorB', S: 'colorS', E: 'colorE' } as const

export const WALL_CUT: Record<WallMode, number> = { hoch: 10000, halb: 110, niedrig: 18 }

const uid = () => Math.random().toString(36).slice(2, 10)

interface State extends Doc {
  /** aktuell geöffnete Wohnung (id aus wohnungen.ts) */
  wohnung: string
  past: Doc[]
  future: Doc[]
  selection: Selection
  view: View
  wallMode: WallMode
  light: Light
  tool: Tool
  paintColor: string
  showUnderlay: boolean
  snap: boolean
  doors: Doors
  leftOpen: boolean
  helpOpen: boolean
  customs: CustomTemplate[]
  variants: Record<string, Doc>

  checkpoint: () => void
  undo: () => void
  redo: () => void
  select: (s: Selection) => void
  set: (p: Partial<Pick<State, 'view' | 'wallMode' | 'light' | 'tool' | 'paintColor' | 'showUnderlay' | 'snap' | 'doors' | 'leftOpen' | 'helpOpen'>>) => void

  addItem: (it: Omit<Item, 'id'>) => string
  updateItem: (id: string, patch: Partial<Item>, transient?: boolean) => void
  removeItem: (id: string) => void
  duplicateItem: (id: string) => void
  updateWall: (id: string, patch: Partial<Wall>, transient?: boolean) => void
  paintWall: (id: string, side: WallSide, color: string) => void
  updateOpening: (id: string, patch: Partial<Opening>) => void
  addOpening: (o: Omit<Opening, 'id'>) => void
  removeOpening: (id: string) => void
  updateRoom: (id: string, patch: Partial<Room>) => void
  paintRoomWalls: (roomId: string, color: string) => void

  addCustom: (t: Omit<CustomTemplate, 'id'>) => void
  removeCustom: (id: string) => void

  saveVariant: (name: string) => void
  loadVariant: (name: string) => void
  deleteVariant: (name: string) => void
  loadDoc: (d: Doc) => void
  resetAll: () => void
}

const docOf = (s: Doc): Doc => ({ walls: s.walls, openings: s.openings, rooms: s.rooms, items: s.items })

/** Ansichts-Einstellungen, die im Browser gemerkt werden (die Einrichtung selbst speichert sync.ts) */
const UI_KEYS = ['wohnung', 'view', 'wallMode', 'light', 'paintColor', 'showUnderlay', 'snap', 'doors', 'leftOpen', 'helpOpen'] as const
const UI_STORE = 'raumplaner-3d-ui'

export const useStore = create<State>()(
  persist(
    (set, get) => {
      /** Speichert den aktuellen Stand in der Undo-Historie */
      const commit = () => set((s) => ({ past: [...s.past.slice(-80), docOf(s)], future: [] }))

      return {
        // Leer, bis sync.ts die Wohnung geladen hat
        walls: [],
        openings: [],
        rooms: [],
        items: [],
        wohnung: 'beispiel',
        past: [],
        future: [],
        selection: null,
        view: typeof window !== 'undefined' && window.innerWidth > 1500 ? 'split' : '3d',
        wallMode: 'halb',
        light: 'tag',
        tool: 'select',
        paintColor: '#A7B39A',
        showUnderlay: false,
        snap: true,
        doors: 'offen',
        leftOpen: true,
        helpOpen: true,
        customs: [],
        variants: {},

        checkpoint: commit,
        undo: () =>
          set((s) => {
            const prev = s.past[s.past.length - 1]
            if (!prev) return s
            return { ...prev, past: s.past.slice(0, -1), future: [docOf(s), ...s.future], selection: null }
          }),
        redo: () =>
          set((s) => {
            const next = s.future[0]
            if (!next) return s
            return { ...next, past: [...s.past, docOf(s)], future: s.future.slice(1), selection: null }
          }),
        select: (selection) => set({ selection }),
        set: (p) => set(p),

        addItem: (it) => {
          commit()
          const id = uid()
          set((s) => ({ items: [...s.items, { ...it, id }], selection: { kind: 'item', id } }))
          return id
        },
        updateItem: (id, patch, transient) => {
          if (!transient) commit()
          set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }))
        },
        removeItem: (id) => {
          commit()
          set((s) => ({ items: s.items.filter((i) => i.id !== id), selection: null }))
        },
        duplicateItem: (id) => {
          const src = get().items.find((i) => i.id === id)
          if (!src) return
          commit()
          const nid = uid()
          set((s) => ({
            items: [...s.items, { ...src, id: nid, x: src.x + 20, y: src.y + 20 }],
            selection: { kind: 'item', id: nid },
          }))
        },
        updateWall: (id, patch, transient) => {
          if (!transient) commit()
          set((s) => ({ walls: s.walls.map((w) => (w.id === id ? { ...w, ...patch } : w)) }))
        },
        paintWall: (id, side, color) => {
          commit()
          set((s) => ({
            walls: s.walls.map((w) => (w.id === id ? { ...w, [SIDE_KEY[side]]: color } : w)),
          }))
        },
        updateOpening: (id, patch) => {
          commit()
          set((s) => ({ openings: s.openings.map((o) => (o.id === id ? { ...o, ...patch } : o)) }))
        },
        addOpening: (o) => {
          commit()
          const id = uid()
          set((s) => ({ openings: [...s.openings, { ...o, id }], selection: { kind: 'opening', id } }))
        },
        removeOpening: (id) => {
          commit()
          set((s) => ({ openings: s.openings.filter((o) => o.id !== id), selection: null }))
        },
        updateRoom: (id, patch) => {
          commit()
          set((s) => ({ rooms: s.rooms.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))
        },
        paintRoomWalls: (roomId, color) => {
          const room = get().rooms.find((r) => r.id === roomId)
          if (!room) return
          commit()
          set((s) => ({ walls: s.walls.map((w) => paintIfFacingRoom(w, room, color)) }))
        },

        addCustom: (t) => set((s) => ({ customs: [...s.customs, { ...t, id: uid() }] })),
        removeCustom: (id) => set((s) => ({ customs: s.customs.filter((c) => c.id !== id) })),

        saveVariant: (name) => set((s) => ({ variants: { ...s.variants, [name]: structuredClone(docOf(s)) } })),
        loadVariant: (name) => {
          const v = get().variants[name]
          if (!v) return
          commit()
          set({ ...structuredClone(v), selection: null })
        },
        deleteVariant: (name) =>
          set((s) => {
            const v = { ...s.variants }
            delete v[name]
            return { variants: v }
          }),
        loadDoc: (d) => {
          commit()
          set({ ...d, selection: null })
        },
        resetAll: () => {
          commit()
          set({ ...wohnung(get().wohnung).initialDoc(), selection: null })
        },
      }
    },
    {
      name: UI_STORE,
      partialize: (s) => Object.fromEntries(UI_KEYS.map((k) => [k, s[k]])) as Partial<State>,
    },
  ),
)

/** Färbt die Wandseiten, die zum Raum zeigen */
function paintIfFacingRoom(w: Wall, room: Room, color: string): Wall {
  const L = Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y)
  const dx = (w.b.x - w.a.x) / L, dy = (w.b.y - w.a.y) / L
  const n = { x: -dy, y: dx }
  const off = w.thickness / 2 + 4
  let next = w
  // Mehrere Stichproben entlang der Wand, weil Wände über mehrere Räume laufen können
  for (const f of [0.2, 0.5, 0.8]) {
    const mx = w.a.x + (w.b.x - w.a.x) * f, my = w.a.y + (w.b.y - w.a.y) * f
    if (inPoly({ x: mx + n.x * off, y: my + n.y * off }, room.poly)) next = { ...next, colorA: color }
    if (inPoly({ x: mx - n.x * off, y: my - n.y * off }, room.poly)) next = { ...next, colorB: color }
  }
  // Stirnseiten, die frei in den Raum zeigen (z. B. Schacht, Mauervorsprung)
  if (inPoly({ x: w.a.x - dx * 4, y: w.a.y - dy * 4 }, room.poly)) next = { ...next, colorS: color }
  if (inPoly({ x: w.b.x + dx * 4, y: w.b.y + dy * 4 }, room.poly)) next = { ...next, colorE: color }
  return next
}

function inPoly(p: { x: number; y: number }, poly: { x: number; y: number }[]) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}
