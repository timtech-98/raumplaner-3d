import { useEffect, useMemo, useRef, useState } from 'react'
import { wohnung } from '../wohnungen'
import { TYPE_META } from '../catalog'
import {
  bbox, findCollisions, fmtM2, itemCorners, placeItem, pointInPolygon, polygonArea, polygonCentroid,
  sideAt, wallDistances, wallFrame, wallPolygon,
} from '../geometry'
import { useStore } from '../store'
import type { Item, Opening, Vec2, Wall } from '../types'
import { Symbol } from './symbols'

const ACCENT = '#C0704F'
const pts = (p: Vec2[]) => p.map((q) => `${q.x},${q.y}`).join(' ')

export default function Plan2D() {
  const svgRef = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ w: 800, h: 600 })
  const [cam, setCam] = useState<{ cx: number; cy: number; s: number } | null>(null)
  const walls = useStore((s) => s.walls)
  const openings = useStore((s) => s.openings)
  const rooms = useStore((s) => s.rooms)
  const items = useStore((s) => s.items)
  const selection = useStore((s) => s.selection)
  const underlay = useStore((s) => (s.showUnderlay ? wohnung(s.wohnung).underlay : undefined))
  const showUnderlay = !!underlay
  const tool = useStore((s) => s.tool)
  const collisions = useMemo(() => findCollisions(items, walls), [items, walls])

  // Größe beobachten
  useEffect(() => {
    const el = svgRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Initial einpassen
  const fit = () => {
    const b = bbox(walls.flatMap((w) => wallPolygon(w)))
    const s = Math.max((b.x1 - b.x0 + 80) / size.w, (b.y1 - b.y0 + 80) / size.h)
    setCam({ cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, s })
  }
  // Solange der Nutzer nicht selbst gezoomt/verschoben hat, bei Größenänderung neu einpassen
  const userMoved = useRef(false)
  useEffect(() => {
    if ((!cam || !userMoved.current) && size.w > 10) fit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size])

  const c = cam ?? { cx: 420, cy: 360, s: 1.5 }
  const vb = { x: c.cx - (size.w * c.s) / 2, y: c.cy - (size.h * c.s) / 2, w: size.w * c.s, h: size.h * c.s }
  const px = c.s // cm pro Bildschirmpixel

  const toPlan = (clientX: number, clientY: number): Vec2 => {
    const r = svgRef.current!.getBoundingClientRect()
    return { x: vb.x + (clientX - r.left) * c.s, y: vb.y + (clientY - r.top) * c.s }
  }

  // Zoomen mit dem Mausrad
  useEffect(() => {
    const el = svgRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      userMoved.current = true
      setCam((cur) => {
        if (!cur) return cur
        const r = el.getBoundingClientRect()
        const vx = cur.cx - (r.width * cur.s) / 2, vy = cur.cy - (r.height * cur.s) / 2
        const p = { x: vx + (e.clientX - r.left) * cur.s, y: vy + (e.clientY - r.top) * cur.s }
        const f = Math.exp(e.deltaY * 0.0015)
        const s = Math.min(6, Math.max(0.12, cur.s * f))
        const k = s / cur.s
        return { s, cx: p.x + (cur.cx - p.x) * k, cy: p.y + (cur.cy - p.y) * k }
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  // Hintergrund: verschieben bzw. Klick = Auswahl
  const onBgDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.button !== 1) return
    const start = { x: e.clientX, y: e.clientY, cx: c.cx, cy: c.cy }
    let moved = false
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - start.x, dy = ev.clientY - start.y
      if (!moved && Math.hypot(dx, dy) < 4) return
      moved = true
      userMoved.current = true
      setCam((cur) => (cur ? { ...cur, cx: start.cx - dx * cur.s, cy: start.cy - dy * cur.s } : cur))
    }
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      if (moved) return
      const p = toPlan(ev.clientX, ev.clientY)
      const st = useStore.getState()
      const op = st.openings.find((o) => {
        const w = st.walls.find((x) => x.id === o.wallId)
        return w && pointInPolygon(p, openingPolygon(o, w, 6))
      })
      const wall = st.walls.find((w) => pointInPolygon(p, wallPolygon(w)))
      if (st.tool === 'paint' && wall) {
        st.paintWall(wall.id, sideAt(wall, p), st.paintColor)
        return
      }
      if (op) return st.select({ kind: 'opening', id: op.id })
      if (wall) return st.select({ kind: 'wall', id: wall.id, side: sideAt(wall, p) })
      const room = st.rooms.find((r) => pointInPolygon(p, r.poly))
      st.select(room ? { kind: 'room', id: room.id } : null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  // Möbel ziehen
  const onItemDown = (e: React.PointerEvent, it: Item) => {
    if (e.button !== 0) return
    e.stopPropagation()
    const st = useStore.getState()
    if (st.tool === 'paint') {
      st.updateItem(it.id, { color: st.paintColor })
      return
    }
    st.select({ kind: 'item', id: it.id })
    const p0 = toPlan(e.clientX, e.clientY)
    const off = { x: it.x - p0.x, y: it.y - p0.y }
    const start = { x: e.clientX, y: e.clientY }
    let started = false
    const move = (ev: PointerEvent) => {
      if (!started) {
        if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 3) return
        started = true
        useStore.getState().checkpoint()
      }
      const p = toPlan(ev.clientX, ev.clientY)
      const s = useStore.getState()
      const cur = s.items.find((i) => i.id === it.id)
      if (!cur) return
      s.updateItem(it.id, placeItem(cur, p.x + off.x, p.y + off.y, s.walls, s.snap && !ev.altKey), true)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  // Drehgriff
  const onRotateDown = (e: React.PointerEvent, it: Item) => {
    e.stopPropagation()
    useStore.getState().checkpoint()
    const move = (ev: PointerEvent) => {
      const p = toPlan(ev.clientX, ev.clientY)
      let a = (Math.atan2(p.y - it.y, p.x - it.x) * 180) / Math.PI + 90
      if (!ev.shiftKey) a = Math.round(a / 15) * 15
      a = ((a % 360) + 360) % 360
      useStore.getState().updateItem(it.id, { rot: a }, true)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const selItem = selection?.kind === 'item' ? items.find((i) => i.id === selection.id) : undefined
  const sorted = [...items].sort((a, b) => layer(a) - layer(b))
  const fs = 12 * px

  return (
    <div className="plan2d">
      <svg
        ref={svgRef}
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        onPointerDown={onBgDown}
        style={{ cursor: tool === 'paint' ? 'crosshair' : 'default' }}
      >
        <defs>
          <pattern id="g10" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M10 0H0V10" fill="none" stroke="rgba(60,50,40,0.06)" strokeWidth={px} />
          </pattern>
          <pattern id="g100" width="100" height="100" patternUnits="userSpaceOnUse">
            <rect width="100" height="100" fill="url(#g10)" />
            <path d="M100 0H0V100" fill="none" stroke="rgba(60,50,40,0.13)" strokeWidth={px} />
          </pattern>
          <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill="#3b3733" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="#55504a" strokeWidth="3" />
          </pattern>
        </defs>
        <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} fill="url(#g100)" />

        {underlay && <image href={underlay.src} x={underlay.x} y={underlay.y} width={underlay.w} height={underlay.h} opacity={0.55} style={{ pointerEvents: 'none' }} />}

        {/* Räume */}
        {rooms.map((r) => {
          const sel = selection?.kind === 'room' && selection.id === r.id
          return (
            <polygon key={r.id} points={pts(r.poly)} fill={r.floorColor} fillOpacity={showUnderlay ? 0.15 : 0.32} stroke={sel ? ACCENT : 'none'} strokeWidth={2 * px} />
          )
        })}

        {/* Möbel */}
        {sorted.map((it) => {
          const sel = selItem?.id === it.id
          const hit = collisions.has(it.id)
          const wm = TYPE_META[it.type]?.wallMounted || it.elev > 30
          return (
            <g
              key={it.id}
              transform={`translate(${it.x} ${it.y}) rotate(${it.rot})`}
              onPointerDown={(e) => onItemDown(e, it)}
              style={{ cursor: tool === 'paint' ? 'crosshair' : 'grab' }}
              opacity={wm ? 0.8 : 1}
            >
              <Symbol type={it.type} w={it.w} d={it.d} color={it.color} color2={it.color2} pattern={it.pattern} image={it.image} />
              {(sel || hit) && (
                <rect x={-it.w / 2 - 2 * px} y={-it.d / 2 - 2 * px} width={it.w + 4 * px} height={it.d + 4 * px} fill="none" stroke={hit ? '#E5484D' : ACCENT} strokeWidth={2 * px} strokeDasharray={hit && !sel ? `${4 * px} ${3 * px}` : undefined} rx={3 * px} />
              )}
            </g>
          )
        })}

        {/* Wände */}
        {walls.map((w) => (
          <WallShape key={w.id} w={w} selected={selection?.kind === 'wall' && selection.id === w.id} selSide={selection?.kind === 'wall' && selection.id === w.id ? selection.side : undefined} px={px} />
        ))}
        {openings.map((o) => {
          const w = walls.find((x) => x.id === o.wallId)
          return w ? <OpeningShape key={o.id} o={o} w={w} px={px} selected={selection?.kind === 'opening' && selection.id === o.id} /> : null
        })}

        {/* Raumbeschriftung */}
        {rooms.map((r) => {
          const cc = polygonCentroid(r.poly)
          const b = bbox(r.poly)
          const hasItemsAtCenter = items.some((it) => pointInPolygon(cc, itemCorners(it)))
          return (
            <g key={r.id} style={{ pointerEvents: 'none' }} opacity={hasItemsAtCenter ? 0.35 : 1}>
              <text x={cc.x} y={cc.y - fs * 0.4} textAnchor="middle" fontSize={fs * 1.15} fontWeight={600} fill="#2b2622">{r.name}</text>
              <text x={cc.x} y={cc.y + fs * 0.9} textAnchor="middle" fontSize={fs * 0.92} fill="#6b625a">
                {fmtM2(polygonArea(r.poly))} · {Math.round(b.x1 - b.x0)} × {Math.round(b.y1 - b.y0)} cm
              </text>
            </g>
          )
        })}

        {/* Auswahl-Overlays */}
        {selItem && <ItemOverlay it={selItem} walls={walls} px={px} onRotateDown={(e) => onRotateDown(e, selItem)} />}
      </svg>
      <div className="plan-tools">
        <button onClick={() => { userMoved.current = false; fit() }} title="Ansicht einpassen">⤢</button>
        <button onClick={() => setCam((k) => (k ? { ...k, s: k.s / 1.25 } : k))} title="Hineinzoomen">+</button>
        <button onClick={() => setCam((k) => (k ? { ...k, s: k.s * 1.25 } : k))} title="Herauszoomen">−</button>
      </div>
      <ScaleBar px={px} />
    </div>
  )
}

function layer(it: Item) {
  if (TYPE_META[it.type]?.flat) return 0
  if (it.elev > 30) return 2
  return 1
}

function WallShape({ w, selected, selSide, px }: { w: Wall; selected: boolean; selSide?: 'A' | 'B'; px: number }) {
  if (w.railing) {
    // Glasgeländer: schmale Scheibe mit Handlauf-Linie und Pfosten
    const { dir, L } = wallFrame(w)
    const glass = wallPolygon({ ...w, thickness: 4 })
    const n = Math.max(1, Math.ceil(L / 120))
    return (
      <g style={{ pointerEvents: 'none' }}>
        <polygon points={pts(glass)} fill="#d6e8ee" stroke="#5f7680" strokeWidth={1 * px} />
        {Array.from({ length: n + 1 }, (_, i) => {
          const s = Math.min(L - 2, Math.max(2, (L / n) * i))
          return <rect key={i} x={w.a.x + dir.x * s - 2.5} y={w.a.y + dir.y * s - 2.5} width={5} height={5} fill="#3a3b3d" />
        })}
        {selected && <polygon points={pts(wallPolygon(w))} fill="none" stroke={ACCENT} strokeWidth={2.5 * px} />}
      </g>
    )
  }
  const poly = wallPolygon(w)
  const { n, dir } = wallFrame(w)
  const t = w.thickness / 2
  const strip = Math.min(4, t * 0.6)
  const side = (sgn: number) => {
    const o1 = t * sgn, o2 = (t - strip) * sgn
    return [
      { x: w.a.x + n.x * o1, y: w.a.y + n.y * o1 },
      { x: w.b.x + n.x * o1, y: w.b.y + n.y * o1 },
      { x: w.b.x + n.x * o2, y: w.b.y + n.y * o2 },
      { x: w.a.x + n.x * o2, y: w.a.y + n.y * o2 },
    ]
  }
  void dir
  return (
    <g style={{ pointerEvents: 'none' }}>
      <polygon points={pts(poly)} fill="url(#hatch)" />
      <polygon points={pts(side(1))} fill={w.colorA} />
      <polygon points={pts(side(-1))} fill={w.colorB} />
      {selected && !selSide && <polygon points={pts(poly)} fill="none" stroke={ACCENT} strokeWidth={2.5 * px} />}
      {selected && selSide && (
        <>
          <polygon points={pts(poly)} fill="none" stroke={ACCENT} strokeOpacity={0.35} strokeWidth={1.5 * px} />
          <polygon points={pts(side(selSide === 'A' ? 1 : -1))} fill="none" stroke={ACCENT} strokeWidth={3 * px} />
        </>
      )}
    </g>
  )
}

function openingPolygon(o: Opening, w: Wall, extra = 0): Vec2[] {
  const { dir, n } = wallFrame(w)
  const t = w.thickness / 2 + extra
  const s0 = o.offset - o.width / 2, s1 = o.offset + o.width / 2
  const P = (s: number, k: number) => ({ x: w.a.x + dir.x * s + n.x * k, y: w.a.y + dir.y * s + n.y * k })
  return [P(s0, t), P(s1, t), P(s1, -t), P(s0, -t)]
}

function OpeningShape({ o, w, px, selected }: { o: Opening; w: Wall; px: number; selected: boolean }) {
  const { dir, n } = wallFrame(w)
  const t = w.thickness / 2
  const P = (s: number, k: number) => ({ x: w.a.x + dir.x * s + n.x * k, y: w.a.y + dir.y * s + n.y * k })
  const s0 = o.offset - o.width / 2, s1 = o.offset + o.width / 2
  const col = selected ? ACCENT : '#2b2622'
  const lw = 1.3 * px
  const gap = <polygon points={pts(openingPolygon(o, w, 0.3))} fill="#F6F3EE" />
  if (o.kind === 'window') {
    return (
      <g style={{ pointerEvents: 'none' }}>
        {gap}
        <polygon points={pts(openingPolygon(o, w))} fill="#eef5f8" stroke={col} strokeWidth={lw} />
        <line x1={P(s0, t * 0.2).x} y1={P(s0, t * 0.2).y} x2={P(s1, t * 0.2).x} y2={P(s1, t * 0.2).y} stroke={col} strokeWidth={lw} />
        <line x1={P(s0, -t * 0.2).x} y1={P(s0, -t * 0.2).y} x2={P(s1, -t * 0.2).x} y2={P(s1, -t * 0.2).y} stroke={col} strokeWidth={lw} />
        {Array.from({ length: Math.max(1, o.panes ?? Math.round(o.width / 90)) - 1 }, (_, i) => {
          const k = Math.max(1, o.panes ?? Math.round(o.width / 90))
          const s = s0 + ((s1 - s0) / k) * (i + 1)
          return <line key={i} x1={P(s, t).x} y1={P(s, t).y} x2={P(s, -t).x} y2={P(s, -t).y} stroke={col} strokeWidth={lw} />
        })}
      </g>
    )
  }
  if (o.kind === 'passage') {
    return (
      <g style={{ pointerEvents: 'none' }}>
        {gap}
        {[t, -t].map((k) => (
          <line key={k} x1={P(s0, k).x} y1={P(s0, k).y} x2={P(s1, k).x} y2={P(s1, k).y} stroke={col} strokeWidth={lw} strokeDasharray={`${4 * px} ${3 * px}`} />
        ))}
      </g>
    )
  }
  // Tür: Blatt 90° offen + Aufschlagbogen
  const hs = o.hinge === 'start' ? s0 : s1
  const fs = o.hinge === 'start' ? s1 : s0
  const k = t * o.swing
  const hinge = P(hs, k)
  const closedEnd = P(fs, k)
  const r = o.width
  const open = { x: hinge.x + n.x * o.swing * r, y: hinge.y + n.y * o.swing * r }
  // Bogenrichtung bestimmen
  const cross = (closedEnd.x - hinge.x) * (open.y - hinge.y) - (closedEnd.y - hinge.y) * (open.x - hinge.x)
  const sweep = cross > 0 ? 1 : 0
  return (
    <g style={{ pointerEvents: 'none' }}>
      {gap}
      <line x1={hinge.x} y1={hinge.y} x2={open.x} y2={open.y} stroke={col} strokeWidth={lw * 1.6} />
      <path d={`M${closedEnd.x} ${closedEnd.y} A${r} ${r} 0 0 ${sweep} ${open.x} ${open.y}`} fill="none" stroke={col} strokeWidth={lw} strokeDasharray={`${3 * px} ${2.5 * px}`} />
    </g>
  )
}

function ItemOverlay({ it, walls, px, onRotateDown }: { it: Item; walls: Wall[]; px: number; onRotateDown: (e: React.PointerEvent) => void }) {
  const dists = wallDistances(it, walls)
  const fs = 11 * px
  const r = (it.rot * Math.PI) / 180
  const hd = it.d / 2 + 22 * px
  const handle = { x: it.x + Math.sin(r) * hd, y: it.y - Math.cos(r) * hd }
  const top = { x: it.x + Math.sin(r) * (it.d / 2), y: it.y - Math.cos(r) * (it.d / 2) }
  return (
    <g>
      {dists.map((m, i) => {
        const mx = (m.from.x + m.to.x) / 2, my = (m.from.y + m.to.y) / 2
        if (m.dist < 0.5) return null
        const label = `${Math.round(m.dist)}`
        return (
          <g key={i} style={{ pointerEvents: 'none' }}>
            <line x1={m.from.x} y1={m.from.y} x2={m.to.x} y2={m.to.y} stroke="#2f6f8f" strokeWidth={1.2 * px} strokeDasharray={`${4 * px} ${2 * px}`} />
            <circle cx={m.to.x} cy={m.to.y} r={2 * px} fill="#2f6f8f" />
            <rect x={mx - (label.length * 3.6 + 9) * px} y={my - 8 * px} width={(label.length * 7.2 + 18) * px} height={16 * px} rx={8 * px} fill="#2f6f8f" />
            <text x={mx} y={my + 4 * px} textAnchor="middle" fontSize={fs} fill="#fff" fontWeight={600}>{label} cm</text>
          </g>
        )
      })}
      {/* Maße des Möbels */}
      <g style={{ pointerEvents: 'none' }}>
        <text x={it.x} y={it.y + 4 * px} textAnchor="middle" fontSize={fs} fontWeight={700} fill="#2b2622" stroke="#fff" strokeWidth={3 * px} paintOrder="stroke">
          {Math.round(it.w)} × {Math.round(it.d)}
        </text>
      </g>
      <line x1={top.x} y1={top.y} x2={handle.x} y2={handle.y} stroke={ACCENT} strokeWidth={1.5 * px} style={{ pointerEvents: 'none' }} />
      <circle cx={handle.x} cy={handle.y} r={7 * px} fill="#fff" stroke={ACCENT} strokeWidth={2 * px} style={{ cursor: 'grab' }} onPointerDown={onRotateDown} />
      <path d={`M${handle.x - 3 * px} ${handle.y - 1 * px} a ${3 * px} ${3 * px} 0 1 1 ${3 * px} ${4 * px}`} fill="none" stroke={ACCENT} strokeWidth={1.4 * px} style={{ pointerEvents: 'none' }} />
    </g>
  )
}

function ScaleBar({ px }: { px: number }) {
  const target = 120 * px
  const steps = [10, 20, 50, 100, 200, 500]
  const len = steps.find((s) => s >= target * 0.6) ?? 500
  return (
    <div className="scalebar">
      <div style={{ width: len / px }} />
      <span>{len >= 100 ? `${len / 100} m` : `${len} cm`}</span>
    </div>
  )
}
