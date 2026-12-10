import * as THREE from 'three'
import type { FloorKind } from './types'

// Prozedurale Bodentexturen (hell/neutral, werden über material.color eingefärbt)
const cache = new Map<string, THREE.Texture>()

function rand(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function shade(ctx: CanvasRenderingContext2D, v: number) {
  const c = Math.round(255 * Math.min(1, Math.max(0, v)))
  ctx.fillStyle = `rgb(${c},${c},${c})`
}

function woodGrain(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: number, r: () => number, vertical = false) {
  shade(ctx, base)
  ctx.fillRect(x, y, w, h)
  const lines = 10
  for (let i = 0; i < lines; i++) {
    shade(ctx, base - 0.04 - r() * 0.06)
    ctx.globalAlpha = 0.35
    if (vertical) ctx.fillRect(x + r() * w, y, 1 + r() * 1.5, h)
    else ctx.fillRect(x, y + r() * h, w, 1 + r() * 1.5)
  }
  ctx.globalAlpha = 1
}

/** Meter, die eine Textur-Kachel abdeckt */
export const TILE_SIZE: Record<FloorKind, number> = {
  vinyl: 1.2,
  dielen: 2.4, parkett: 1.2, fischgrat: 0.8, fliesen: 0.6, fliesen_gross: 1.2, beton: 2, teppich: 1,
}

export function floorTexture(kind: FloorKind): THREE.Texture {
  const hit = cache.get(kind)
  if (hit) return hit
  const S = 1024
  const cv = document.createElement('canvas')
  cv.width = cv.height = S
  const ctx = cv.getContext('2d')!
  const r = rand(kind.length * 977 + 13)

  if (kind === 'dielen' || kind === 'parkett') {
    const rows = kind === 'dielen' ? 12 : 8
    const ph = S / rows
    for (let row = 0; row < rows; row++) {
      let x = -r() * S * 0.5
      while (x < S) {
        const pw = (kind === 'dielen' ? 0.5 + r() * 0.5 : 0.35 + r() * 0.2) * S
        woodGrain(ctx, x, row * ph, pw, ph, 0.9 + r() * 0.09, r)
        shade(ctx, 0.62)
        ctx.fillRect(x, row * ph, 2, ph)
        x += pw
      }
      shade(ctx, 0.6)
      ctx.fillRect(0, row * ph, S, 2)
    }
  } else if (kind === 'fischgrat') {
    shade(ctx, 0.85)
    ctx.fillRect(0, 0, S, S)
    const pw = S / 8, ph = pw * 4
    for (let col = -2; col < 10; col++) {
      for (let row = -6; row < 10; row++) {
        const x = col * pw * 2
        const y = row * pw * 2 + col * 0
        for (const dir of [1, -1]) {
          ctx.save()
          ctx.translate(x + (dir === 1 ? 0 : pw * 2), y)
          ctx.rotate((dir * Math.PI) / 4)
          woodGrain(ctx, 0, 0, pw * 0.98, ph * 0.49, 0.84 + r() * 0.16, r, true)
          ctx.restore()
        }
      }
    }
  } else if (kind === 'vinyl') {
    // Klickvinyl in Fliesenoptik: 60 × 30 cm, halb versetzt, leichte Steinstruktur, feine Fase
    shade(ctx, 0.95)
    ctx.fillRect(0, 0, S, S)
    const cols = 2, rows = 4
    const tw = S / cols, th = S / rows
    for (let row = 0; row < rows; row++) {
      const shift = row % 2 ? tw / 2 : 0
      for (let col = -1; col <= cols; col++) {
        const x = col * tw + shift, y = row * th
        const g = 0.94 + r() * 0.04
        shade(ctx, g)
        ctx.fillRect(x, y, tw, th)
        // Steinmaserung: weiche Wolken + feine Sprenkel
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, tw, th)
        ctx.clip()
        for (let k = 0; k < 70; k++) {
          shade(ctx, g - 0.02 - r() * 0.05)
          ctx.globalAlpha = 0.06
          ctx.beginPath()
          ctx.ellipse(x + r() * tw, y + r() * th, 10 + r() * 60, 6 + r() * 25, r() * Math.PI, 0, Math.PI * 2)
          ctx.fill()
        }
        for (let k = 0; k < 900; k++) {
          shade(ctx, g - 0.08 - r() * 0.1)
          ctx.globalAlpha = 0.12
          ctx.fillRect(x + r() * tw, y + r() * th, 1.5, 1.5)
        }
        ctx.restore()
        ctx.globalAlpha = 1
        // Fase: dunkle Fuge + heller Rand
        shade(ctx, 0.72)
        ctx.fillRect(x, y, tw, 2)
        ctx.fillRect(x, y, 2, th)
        shade(ctx, 0.99)
        ctx.globalAlpha = 0.6
        ctx.fillRect(x + 2, y + 2, tw - 2, 1)
        ctx.fillRect(x + 2, y + 2, 1, th - 2)
        ctx.globalAlpha = 1
      }
    }
  } else if (kind === 'fliesen' || kind === 'fliesen_gross') {
    // fliesen: 30 × 30 cm (2 × 2 auf 60 cm), fliesen_gross: 60 × 120 cm (2 × 1 auf 1,2 m)
    shade(ctx, 0.74)
    ctx.fillRect(0, 0, S, S)
    const cols = 2, rows = kind === 'fliesen' ? 2 : 1
    const tw = S / cols, th = S / rows
    const gap = kind === 'fliesen' ? 4 : 2
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const g = 0.95 + r() * 0.05
        shade(ctx, g)
        ctx.fillRect(i * tw + gap, j * th + gap, tw - 2 * gap, th - 2 * gap)
        for (let k = 0; k < 400 * rows; k++) {
          shade(ctx, g - r() * 0.05)
          ctx.globalAlpha = 0.3
          ctx.fillRect(i * tw + gap + r() * (tw - 2 * gap), j * th + gap + r() * (th - 2 * gap), 3, 3)
        }
        ctx.globalAlpha = 1
      }
  } else if (kind === 'beton') {
    shade(ctx, 0.92)
    ctx.fillRect(0, 0, S, S)
    for (let k = 0; k < 9000; k++) {
      shade(ctx, 0.8 + r() * 0.2)
      ctx.globalAlpha = 0.15
      const s = 2 + r() * 30
      ctx.beginPath()
      ctx.arc(r() * S, r() * S, s, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  } else {
    shade(ctx, 0.93)
    ctx.fillRect(0, 0, S, S)
    for (let k = 0; k < 60000; k++) {
      shade(ctx, 0.82 + r() * 0.18)
      ctx.fillRect(r() * S, r() * S, 2, 2)
    }
  }

  const tex = new THREE.CanvasTexture(cv)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const size = TILE_SIZE[kind]
  tex.repeat.set(1 / size, 1 / size)
  cache.set(kind, tex)
  return tex
}

/** Leichte Putzstruktur für Wände */
let wallTex: THREE.Texture | null = null
/** Wandfliesen 60 × 120 cm (hochkant); UV in Metern, eine Textur = 1,2 × 1,2 m */
export function wallTileTexture(): THREE.Texture {
  return floorTexture('fliesen_gross')
}

export function wallTexture() {
  if (wallTex) return wallTex
  const S = 256
  const cv = document.createElement('canvas')
  cv.width = cv.height = S
  const ctx = cv.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, S, S)
  const r = rand(42)
  for (let k = 0; k < 5000; k++) {
    const c = 235 + Math.round(r() * 20)
    ctx.fillStyle = `rgb(${c},${c},${c})`
    ctx.fillRect(r() * S, r() * S, 2, 2)
  }
  wallTex = new THREE.CanvasTexture(cv)
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping
  wallTex.colorSpace = THREE.SRGBColorSpace
  return wallTex
}

/** Ermittelt die dominante Farbe eines Produktfotos (ignoriert weißen/transparenten Hintergrund) */
export function dominantColor(img: HTMLImageElement): string {
  const S = 48
  const cv = document.createElement('canvas')
  cv.width = cv.height = S
  const ctx = cv.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, S, S)
  let data: Uint8ClampedArray
  try {
    data = ctx.getImageData(0, 0, S, S).data
  } catch {
    return '#BFB8AC'
  }
  const buckets = new Map<string, { n: number; r: number; g: number; b: number }>()
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]]
    if (a < 128) continue
    const max = Math.max(r, g, b), min = Math.min(r, g, b)
    if (min > 232) continue // weißer Hintergrund
    if (max - min < 8 && max > 215) continue // hellgrauer Hintergrund
    const key = `${r >> 5}-${g >> 5}-${b >> 5}`
    const e = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
    e.n++; e.r += r; e.g += g; e.b += b
    buckets.set(key, e)
  }
  let best: { n: number; r: number; g: number; b: number } | null = null
  for (const e of buckets.values()) if (!best || e.n > best.n) best = e
  if (!best) return '#EDEAE3'
  const hex = (v: number) => Math.round(v / best!.n).toString(16).padStart(2, '0')
  return `#${hex(best.r)}${hex(best.g)}${hex(best.b)}`
}

/** Gesteppter Polsterstoff (Rautenmuster), hell – wird über material.color eingefärbt */
let quilt: THREE.Texture | null = null
export function quiltTexture() {
  if (quilt) return quilt
  const S = 256
  const cv = document.createElement('canvas')
  cv.width = cv.height = S
  const ctx = cv.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, S, S)
  const r = rand(11)
  for (let k = 0; k < 3000; k++) {
    const c = 225 + Math.round(r() * 30)
    ctx.fillStyle = `rgb(${c},${c},${c})`
    ctx.fillRect(r() * S, r() * S, 2, 2)
  }
  // Rauten: dunkle Nähte, helle Polsterwölbung
  const n = 4
  const step = S / n
  for (let i = -n; i <= 2 * n; i++) {
    for (const dir of [1, -1]) {
      ctx.strokeStyle = 'rgba(60,40,30,0.55)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(i * step, dir === 1 ? 0 : S)
      ctx.lineTo(i * step + S, dir === 1 ? S : 0)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(i * step + 5, dir === 1 ? 0 : S)
      ctx.lineTo(i * step + S + 5, dir === 1 ? S : 0)
      ctx.stroke()
    }
  }
  quilt = new THREE.CanvasTexture(cv)
  quilt.wrapS = quilt.wrapT = THREE.RepeatWrapping
  quilt.colorSpace = THREE.SRGBColorSpace
  quilt.anisotropy = 4
  return quilt
}

/** Dartscheibe (Steeldart-Turniermaß) als Textur */
let dart: THREE.Texture | null = null
export function dartTexture() {
  if (dart) return dart
  const S = 1024
  const cv = document.createElement('canvas')
  cv.width = cv.height = S
  const ctx = cv.getContext('2d')!
  const c = S / 2
  const k = c / 225.5 // Pixel pro mm
  const order = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
  const seg = (Math.PI * 2) / 20
  ctx.fillStyle = '#141414'
  ctx.beginPath()
  ctx.arc(c, c, c, 0, Math.PI * 2)
  ctx.fill()
  const ring = (r0: number, r1: number, colA: string, colB: string) => {
    for (let i = 0; i < 20; i++) {
      const a0 = -Math.PI / 2 - seg / 2 + i * seg
      ctx.fillStyle = i % 2 ? colB : colA
      ctx.beginPath()
      ctx.arc(c, c, r1 * k, a0, a0 + seg)
      ctx.arc(c, c, r0 * k, a0 + seg, a0, true)
      ctx.closePath()
      ctx.fill()
    }
  }
  ring(107, 170, '#151515', '#EDE3C6') // äußere Einzelfelder
  ring(162, 170, '#C0262D', '#1E8A4C') // Doppel
  ring(15.9, 107, '#151515', '#EDE3C6') // innere Einzelfelder
  ring(99, 107, '#C0262D', '#1E8A4C') // Triple
  ctx.fillStyle = '#1E8A4C'
  ctx.beginPath(); ctx.arc(c, c, 15.9 * k, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#C0262D'
  ctx.beginPath(); ctx.arc(c, c, 6.35 * k, 0, Math.PI * 2); ctx.fill()
  // Drahtspinne
  ctx.strokeStyle = 'rgba(210,210,210,0.85)'
  ctx.lineWidth = 2
  for (const r of [6.35, 15.9, 99, 107, 162, 170]) {
    ctx.beginPath(); ctx.arc(c, c, r * k, 0, Math.PI * 2); ctx.stroke()
  }
  for (let i = 0; i < 20; i++) {
    const a = -Math.PI / 2 - seg / 2 + i * seg
    ctx.beginPath()
    ctx.moveTo(c + Math.cos(a) * 15.9 * k, c + Math.sin(a) * 15.9 * k)
    ctx.lineTo(c + Math.cos(a) * 170 * k, c + Math.sin(a) * 170 * k)
    ctx.stroke()
  }
  // Zahlenring
  ctx.fillStyle = '#F2F2F2'
  ctx.font = `bold ${Math.round(24 * k)}px Arial, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  order.forEach((n, i) => {
    const a = -Math.PI / 2 + i * seg
    ctx.fillText(String(n), c + Math.cos(a) * 196 * k, c + Math.sin(a) * 196 * k)
  })
  dart = new THREE.CanvasTexture(cv)
  dart.colorSpace = THREE.SRGBColorSpace
  dart.anisotropy = 8
  return dart
}

/** Teppichfoto: verkleinern und um 90° drehen, falls Hoch-/Querformat nicht zum Teppich passt */
export function fitRugPhoto(img: HTMLImageElement, w: number, d: number, max = 1024): string {
  const portraitImg = img.naturalHeight > img.naturalWidth
  const portraitRug = d > w
  if (portraitImg === portraitRug) return downscale(img, max)
  const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
  const iw = Math.round(img.naturalWidth * s), ih = Math.round(img.naturalHeight * s)
  const cv = document.createElement('canvas')
  cv.width = ih
  cv.height = iw
  const ctx = cv.getContext('2d')!
  ctx.translate(ih / 2, iw / 2)
  ctx.rotate(Math.PI / 2)
  ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih)
  return cv.toDataURL('image/jpeg', 0.88)
}

/** Verkleinert ein Bild auf max. Kantenlänge und gibt eine Data-URL zurück */
export function downscale(img: HTMLImageElement, max = 512): string {
  const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
  const cv = document.createElement('canvas')
  cv.width = Math.round(img.naturalWidth * s)
  cv.height = Math.round(img.naturalHeight * s)
  const ctx = cv.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, cv.width, cv.height)
  ctx.drawImage(img, 0, 0, cv.width, cv.height)
  return cv.toDataURL('image/jpeg', 0.85)
}
