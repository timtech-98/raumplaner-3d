import type { Item, Opening, Room, Vec2, Wall } from './types'
import { TYPE_META } from './catalog'

export const len = (a: Vec2, b: Vec2) => Math.hypot(b.x - a.x, b.y - a.y)

export function wallFrame(w: Wall) {
  const L = len(w.a, w.b)
  const dir = { x: (w.b.x - w.a.x) / L, y: (w.b.y - w.a.y) / L }
  const n = { x: -dir.y, y: dir.x }
  return { L, dir, n, angle: Math.atan2(dir.y, dir.x) }
}

/** Eckpunkte der Wand als Rechteck (Plan) */
export function wallPolygon(w: Wall): Vec2[] {
  const { n } = wallFrame(w)
  const t = w.thickness / 2
  return [
    { x: w.a.x + n.x * t, y: w.a.y + n.y * t },
    { x: w.b.x + n.x * t, y: w.b.y + n.y * t },
    { x: w.b.x - n.x * t, y: w.b.y - n.y * t },
    { x: w.a.x - n.x * t, y: w.a.y - n.y * t },
  ]
}

export interface WallPiece {
  /** Start/Ende entlang der Wand (cm) */
  s0: number
  s1: number
  /** Unter-/Oberkante (cm) */
  y0: number
  y1: number
}

/** Zerlegt eine Wand in Quader, ausgespart um Türen/Fenster */
export function wallPieces(w: Wall, openings: Opening[], cut: number): WallPiece[] {
  const { L } = wallFrame(w)
  const top = Math.min(w.height, cut)
  const ops = openings
    .filter((o) => o.wallId === w.id)
    .map((o) => ({ s0: o.offset - o.width / 2, s1: o.offset + o.width / 2, o }))
    .sort((a, b) => a.s0 - b.s0)
  const pieces: WallPiece[] = []
  let s = 0
  for (const { s0, s1, o } of ops) {
    if (s0 > s) pieces.push({ s0: s, s1: s0, y0: 0, y1: top })
    const bottom = o.kind === 'window' ? o.sill : 0
    if (bottom > 0) pieces.push({ s0, s1, y0: 0, y1: Math.min(bottom, top) })
    const head = bottom + o.height
    if (head < top) pieces.push({ s0, s1, y0: head, y1: top })
    s = Math.max(s, s1)
  }
  if (s < L) pieces.push({ s0: s, s1: L, y0: 0, y1: top })
  return pieces.filter((p) => p.s1 - p.s0 > 0.01 && p.y1 - p.y0 > 0.01)
}

export function polygonArea(poly: Vec2[]) {
  let a = 0
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]
    const q = poly[(i + 1) % poly.length]
    a += p.x * q.y - q.x * p.y
  }
  return Math.abs(a / 2)
}

export function polygonCentroid(poly: Vec2[]): Vec2 {
  // Für die Raumbeschriftung reicht der Mittelpunkt der Bounding-Box
  const b = bbox(poly)
  return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }
}

export function bbox(pts: Vec2[]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const p of pts) {
    x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y)
    x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y)
  }
  return { x0, y0, x1, y1 }
}

export function pointInPolygon(p: Vec2, poly: Vec2[]) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

export function roomAt(p: Vec2, rooms: Room[]) {
  return rooms.find((r) => pointInPolygon(p, r.poly))
}

/** Eckpunkte eines (gedrehten) Möbels im Plan */
export function itemCorners(it: Pick<Item, 'x' | 'y' | 'w' | 'd' | 'rot'>): Vec2[] {
  const r = (it.rot * Math.PI) / 180
  const c = Math.cos(r), s = Math.sin(r)
  const hw = it.w / 2, hd = it.d / 2
  return [
    [-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd],
  ].map(([x, y]) => ({ x: it.x + x * c - y * s, y: it.y + x * s + y * c }))
}

/**
 * Grundfläche für die Kollisionsprüfung: Ecksofas sind L-förmig (Rückenteil + Schenkel rechts vorne),
 * damit in der freien Ecke z. B. ein Couchtisch stehen kann. Alles andere ist ein Rechteck.
 */
export function itemFootprints(it: Pick<Item, 'x' | 'y' | 'w' | 'd' | 'rot' | 'type'>): Vec2[][] {
  const dep = it.type === 'bodensofa' ? Math.min(100, it.w / 2, it.d / 2) : it.type === 'ecksofa' ? Math.min(95, it.d * 0.55) : 0
  if (!dep) return [itemCorners(it)]
  const r = (it.rot * Math.PI) / 180
  const c = Math.cos(r), s = Math.sin(r)
  const rect = (x0: number, y0: number, x1: number, y1: number) =>
    [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => ({ x: it.x + x * c - y * s, y: it.y + x * s + y * c }))
  const hw = it.w / 2, hd = it.d / 2
  return [rect(-hw, -hd, hw, -hd + dep), rect(hw - dep, -hd + dep, hw, hd)]
}

// ---------- Kollision (SAT für konvexe Polygone) ----------
function axes(poly: Vec2[]) {
  const out: Vec2[] = []
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length]
    const ex = q.x - p.x, ey = q.y - p.y
    const l = Math.hypot(ex, ey) || 1
    out.push({ x: -ey / l, y: ex / l })
  }
  return out
}
function project(poly: Vec2[], ax: Vec2) {
  let min = Infinity, max = -Infinity
  for (const p of poly) {
    const v = p.x * ax.x + p.y * ax.y
    min = Math.min(min, v); max = Math.max(max, v)
  }
  return [min, max]
}
/** Überlappung (in cm) — > 0 wenn sich die Polygone schneiden */
export function overlap(a: Vec2[], b: Vec2[]) {
  let minOverlap = Infinity
  for (const ax of [...axes(a), ...axes(b)]) {
    const [a0, a1] = project(a, ax)
    const [b0, b1] = project(b, ax)
    const o = Math.min(a1, b1) - Math.max(a0, b0)
    if (o <= 0) return 0
    minOverlap = Math.min(minOverlap, o)
  }
  return minOverlap
}

const TOL = 0.6 // cm Toleranz, damit bündig gestellte Möbel nicht als Kollision zählen

export function findCollisions(items: Item[], walls: Wall[]): Set<string> {
  const hits = new Set<string>()
  const polys = items.map((it) => itemFootprints(it))
  const wallPolys = walls.map(wallPolygon)
  const hit = (as: Vec2[][], bs: Vec2[][]) => as.some((pa) => bs.some((pb) => overlap(pa, pb) > TOL))
  items.forEach((it, i) => {
    if (TYPE_META[it.type]?.flat) return
    if (wallPolys.some((wp) => hit(polys[i], [wp]))) hits.add(it.id)
    for (let j = i + 1; j < items.length; j++) {
      const other = items[j]
      if (TYPE_META[other.type]?.flat) continue
      const vOverlap = Math.min(it.elev + it.h, other.elev + other.h) - Math.max(it.elev, other.elev)
      if (vOverlap <= TOL) continue
      if (hit(polys[i], polys[j])) { hits.add(it.id); hits.add(other.id) }
    }
  })
  return hits
}

// ---------- Abstände zur Wand ----------
function raySegment(o: Vec2, d: Vec2, a: Vec2, b: Vec2): number | null {
  const ex = b.x - a.x, ey = b.y - a.y
  const den = d.x * ey - d.y * ex
  if (Math.abs(den) < 1e-9) return null
  const t = ((a.x - o.x) * ey - (a.y - o.y) * ex) / den
  const u = ((a.x - o.x) * d.y - (a.y - o.y) * d.x) / den
  if (t >= -0.01 && u >= 0 && u <= 1) return Math.max(0, t)
  return null
}

export function rayToWalls(o: Vec2, d: Vec2, walls: Wall[]): number | null {
  let best: number | null = null
  for (const w of walls) {
    const p = wallPolygon(w)
    for (let i = 0; i < 4; i++) {
      const t = raySegment(o, d, p[i], p[(i + 1) % 4])
      if (t !== null && (best === null || t < best)) best = t
    }
  }
  return best
}

export interface Measure {
  from: Vec2
  to: Vec2
  dist: number
}

/** Abstände der (achsparallelen Hülle der) Möbelstücks zu den nächsten Wänden in 4 Richtungen */
export function wallDistances(it: Item, walls: Wall[]): Measure[] {
  const b = bbox(itemCorners(it))
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2
  const rays: { o: Vec2; d: Vec2 }[] = [
    { o: { x: b.x0, y: cy }, d: { x: -1, y: 0 } },
    { o: { x: b.x1, y: cy }, d: { x: 1, y: 0 } },
    { o: { x: cx, y: b.y0 }, d: { x: 0, y: -1 } },
    { o: { x: cx, y: b.y1 }, d: { x: 0, y: 1 } },
  ]
  const out: Measure[] = []
  for (const { o, d } of rays) {
    const t = rayToWalls(o, d, walls)
    if (t !== null && t < 1500) out.push({ from: o, to: { x: o.x + d.x * t, y: o.y + d.y * t }, dist: t })
  }
  return out
}

/** Schiebt ein Möbelstück bündig an nahe Wände */
export function snapToWalls(it: Item, walls: Wall[], threshold = 10): { x: number; y: number } {
  let { x, y } = it
  const m = wallDistances(it, walls)
  for (const mm of m) {
    if (mm.dist > 0.01 && mm.dist < threshold) {
      const dx = mm.to.x - mm.from.x, dy = mm.to.y - mm.from.y
      x += dx; y += dy
    }
  }
  return { x, y }
}

/** Neue Position eines Möbels beim Ziehen: Raster + Andocken an Wände */
export function placeItem(it: Item, x: number, y: number, walls: Wall[], snap: boolean) {
  const step = snap ? 5 : 1
  const cand = { ...it, x: Math.round(x / step) * step, y: Math.round(y / step) * step }
  if (!snap) return { x: cand.x, y: cand.y }
  return snapToWalls(cand, walls, 12)
}

/** Namen der Räume, zu denen eine Wandseite zeigt (+1 = Seite A, -1 = Seite B) */
export function sideRooms(w: Wall, rooms: Room[], sgn: 1 | -1): string[] {
  const { n } = wallFrame(w)
  const off = w.thickness / 2 + 4
  const names = new Set<string>()
  for (const f of [0.15, 0.5, 0.85]) {
    const p = { x: w.a.x + (w.b.x - w.a.x) * f + n.x * off * sgn, y: w.a.y + (w.b.y - w.a.y) * f + n.y * off * sgn }
    const r = rooms.find((rr) => pointInPolygon(p, rr.poly))
    if (r) names.add(r.name)
  }
  return [...names]
}

/** Welche Wandseite liegt am Punkt p? */
export function sideAt(w: Wall, p: Vec2): 'A' | 'B' {
  const { n } = wallFrame(w)
  return (p.x - w.a.x) * n.x + (p.y - w.a.y) * n.y >= 0 ? 'A' : 'B'
}

export const fmtCm =(v: number) => `${Math.round(v)} cm`
export const fmtM2 = (cm2: number) => `${(cm2 / 10000).toFixed(2).replace('.', ',')} m²`
