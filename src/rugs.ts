import * as THREE from 'three'

import type { RugPattern } from './types'
export type { RugPattern }

const cache = new Map<string, THREE.CanvasTexture>()

function rng(seed: number) {
  let s = seed % 2147483647 || 1
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

const CREAM = '#E9DCC0'
const GOLD = '#C9973F'
const ORANGE = '#D07A3A'

/** Zeichnet ein Teppichmuster auf ein Canvas (Breite × Tiefe in cm bestimmen das Seitenverhältnis) */
export function drawRug(ctx: CanvasRenderingContext2D, W: number, H: number, pattern: RugPattern, field: string, accent: string) {
  const r = rng(7)
  ctx.fillStyle = field
  ctx.fillRect(0, 0, W, H)
  if (pattern === 'orient') drawOrient(ctx, W, H, field, accent, r)
  else if (pattern === 'berber') drawBerber(ctx, W, H, accent)
  else if (pattern === 'streifen') drawStripes(ctx, W, H, accent)
  // Textilstruktur: feine Flor-Sprenkel
  const m = Math.min(W, H)
  for (let i = 0; i < (W * H) / 60; i++) {
    ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'
    ctx.fillRect(r() * W, r() * H, (m / 600) * 2, (m / 600) * 2)
  }
}

function diamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) {
  ctx.beginPath()
  ctx.moveTo(cx, cy - ry)
  ctx.lineTo(cx + rx, cy)
  ctx.lineTo(cx, cy + ry)
  ctx.lineTo(cx - rx, cy)
  ctx.closePath()
}

/** Gestuftes Medaillon (typisch für Orientteppiche) */
function steppedMedallion(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, steps = 6) {
  ctx.beginPath()
  const pts: [number, number][] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    pts.push([cx + rx * t, cy - ry * (1 - t)])
    if (i < steps) pts.push([cx + rx * (t + 1 / steps), cy - ry * (1 - t)])
  }
  // Viertel spiegeln
  const quad = (sx: number, sy: number) => pts.map(([x, y]) => [cx + (x - cx) * sx, cy + (y - cy) * sy] as [number, number])
  const all = [...quad(1, 1), ...quad(1, -1).reverse(), ...quad(-1, -1), ...quad(-1, 1).reverse()]
  all.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
}

function rosette(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, c1: string, c2: string) {
  ctx.fillStyle = c1
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2
    ctx.beginPath()
    ctx.ellipse(cx + Math.cos(a) * s * 0.55, cy + Math.sin(a) * s * 0.55, s * 0.32, s * 0.16, a, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = c2
  ctx.beginPath()
  ctx.arc(cx, cy, s * 0.28, 0, Math.PI * 2)
  ctx.fill()
}

function drawOrient(ctx: CanvasRenderingContext2D, W: number, H: number, field: string, accent: string, r: () => number) {
  const m = Math.min(W, H)
  const fieldDark = new THREE.Color(field).offsetHSL(0, 0, -0.08).getStyle()
  // Feld mit leichter Wolkung (Abrash)
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = 'rgba(0,0,0,0.035)'
    ctx.fillRect(0, r() * H, W, (H / 40) * (1 + r() * 3))
  }

  // ---- Bordüre ----
  const B = m * 0.12 // Breite Hauptbordüre
  const g = m * 0.018 // Wächterstreifen
  const borderRed = new THREE.Color(field).offsetHSL(0, 0, -0.03).getStyle()
  ctx.fillStyle = fieldDark
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = accent
  ctx.fillRect(g, g, W - 2 * g, H - 2 * g)
  ctx.fillStyle = ORANGE
  ctx.fillRect(g * 1.4, g * 1.4, W - 2.8 * g, H - 2.8 * g)
  ctx.fillStyle = borderRed
  ctx.fillRect(g * 1.8, g * 1.8, W - 3.6 * g, H - 3.6 * g)
  // Hauptbordüre: Rosetten + Ranken
  const bIn = g * 2.4, bOut = bIn + B
  const step = B * 0.95
  const drawBand = (x0: number, y0: number, len: number, horiz: boolean) => {
    const n = Math.max(2, Math.floor(len / step))
    const st = len / n
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * st
      const cx = horiz ? x0 + c : x0 + B / 2
      const cy = horiz ? y0 + B / 2 : y0 + c
      ctx.strokeStyle = accent
      ctx.lineWidth = m * 0.005
      ctx.beginPath()
      if (horiz) ctx.moveTo(cx - st / 2, cy), ctx.quadraticCurveTo(cx - st / 4, cy - B * 0.3, cx, cy), ctx.quadraticCurveTo(cx + st / 4, cy + B * 0.3, cx + st / 2, cy)
      else ctx.moveTo(cx, cy - st / 2), ctx.quadraticCurveTo(cx - B * 0.3, cy - st / 4, cx, cy), ctx.quadraticCurveTo(cx + B * 0.3, cy + st / 4, cx, cy + st / 2)
      ctx.stroke()
      rosette(ctx, cx, cy, B * 0.36, i % 2 ? GOLD : accent, i % 2 ? accent : ORANGE)
    }
  }
  drawBand(bIn, bIn, W - 2 * bIn, true)
  drawBand(bIn, H - bOut, W - 2 * bIn, true)
  drawBand(bIn, bOut, H - 2 * bOut, false)
  drawBand(W - bOut, bOut, H - 2 * bOut, false)
  // innere Wächter
  ctx.fillStyle = accent
  ctx.fillRect(bOut, bOut, W - 2 * bOut, H - 2 * bOut)
  ctx.fillStyle = ORANGE
  ctx.fillRect(bOut + g * 0.6, bOut + g * 0.6, W - 2 * bOut - 1.2 * g, H - 2 * bOut - 1.2 * g)
  const f0 = bOut + g * 1.2
  ctx.fillStyle = field
  ctx.fillRect(f0, f0, W - 2 * f0, H - 2 * f0)
  const fw = W - 2 * f0, fh = H - 2 * f0
  const cx = W / 2, cy = H / 2

  // ---- Feld: kleine Streumotive ----
  const cols = Math.max(4, Math.round(fw / (m * 0.09)))
  const rows = Math.max(4, Math.round(fh / (m * 0.09)))
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = f0 + ((i + 0.5) / cols) * fw + ((j % 2) * fw) / cols / 2
      const y = f0 + ((j + 0.5) / rows) * fh
      if (x > f0 + fw - 4) continue
      const s = m * 0.018
      ctx.fillStyle = (i + j) % 3 === 0 ? accent : (i + j) % 3 === 1 ? fieldDark : GOLD
      diamond(ctx, x, y, s, s * 1.3)
      ctx.fill()
      ctx.fillStyle = CREAM
      ctx.fillRect(x - s * 0.15, y - s * 0.15, s * 0.3, s * 0.3)
    }

  // ---- Eckzwickel (Viertelmedaillons) ----
  const qx = fw * 0.2, qy = fh * 0.24
  for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const x = f0 + sx * fw, y = f0 + sy * fh
    ctx.save()
    ctx.beginPath()
    ctx.rect(f0, f0, fw, fh)
    ctx.clip()
    ctx.fillStyle = accent
    steppedMedallion(ctx, x, y, qx, qy, 5)
    ctx.fill()
    ctx.strokeStyle = ORANGE
    ctx.lineWidth = m * 0.005
    ctx.stroke()
    ctx.fillStyle = GOLD
    steppedMedallion(ctx, x, y, qx * 0.55, qy * 0.55, 4)
    ctx.fill()
    ctx.restore()
  }

  // ---- Zentralmedaillon ----
  const mx = fw * 0.26, my = fh * 0.34
  // Anhänger oben/unten
  ctx.fillStyle = accent
  diamond(ctx, cx, cy - my * 1.18, mx * 0.22, my * 0.22)
  ctx.fill()
  diamond(ctx, cx, cy + my * 1.18, mx * 0.22, my * 0.22)
  ctx.fill()
  ctx.fillStyle = ORANGE
  steppedMedallion(ctx, cx, cy, mx * 1.06, my * 1.06, 7)
  ctx.fill()
  ctx.fillStyle = accent
  steppedMedallion(ctx, cx, cy, mx, my, 7)
  ctx.fill()
  ctx.fillStyle = field
  steppedMedallion(ctx, cx, cy, mx * 0.68, my * 0.68, 6)
  ctx.fill()
  ctx.fillStyle = GOLD
  diamond(ctx, cx, cy, mx * 0.42, my * 0.42)
  ctx.fill()
  rosette(ctx, cx, cy, Math.min(mx, my) * 0.36, accent, CREAM)
  // Ranken um das Medaillon
  ctx.strokeStyle = GOLD
  ctx.lineWidth = m * 0.004
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8
    ctx.beginPath()
    ctx.ellipse(cx + Math.cos(a) * mx * 0.82, cy + Math.sin(a) * my * 0.82, m * 0.02, m * 0.01, a, 0, Math.PI * 2)
    ctx.stroke()
  }
}

function drawBerber(ctx: CanvasRenderingContext2D, W: number, H: number, accent: string) {
  const m = Math.min(W, H)
  const s = m * 0.16
  ctx.strokeStyle = accent
  ctx.lineWidth = m * 0.008
  for (let x = -s; x < W + s; x += s)
    for (let y = -s; y < H + s; y += s * 1.4) {
      diamond(ctx, x + ((Math.round(y / (s * 1.4)) % 2) * s) / 2, y, s / 2, s * 0.7)
      ctx.stroke()
    }
}

function drawStripes(ctx: CanvasRenderingContext2D, W: number, H: number, accent: string) {
  const s = W / 14
  ctx.fillStyle = accent
  for (let i = 0; i < 14; i += 2) ctx.fillRect(i * s + s * 0.25, 0, s * 0.5, H)
}

export function rugTexture(pattern: RugPattern, field: string, accent: string, w: number, d: number) {
  const key = `${pattern}|${field}|${accent}|${Math.round((w / d) * 20)}`
  const hit = cache.get(key)
  if (hit) return hit
  const W = 1024
  const H = Math.max(64, Math.round((W * d) / w))
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  drawRug(cv.getContext('2d')!, W, H, pattern, field, accent)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  cache.set(key, t)
  return t
}

/** Kleines Vorschaubild als Data-URL (für 2D-Plan & Katalog) */
const urlCache = new Map<string, string>()
export function rugDataUrl(pattern: RugPattern, field: string, accent: string, w: number, d: number) {
  const key = `${pattern}|${field}|${accent}|${Math.round((w / d) * 20)}`
  const hit = urlCache.get(key)
  if (hit) return hit
  const W = 256
  const H = Math.max(16, Math.round((W * d) / w))
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  drawRug(cv.getContext('2d')!, W, H, pattern, field, accent)
  const url = cv.toDataURL('image/png')
  urlCache.set(key, url)
  return url
}
