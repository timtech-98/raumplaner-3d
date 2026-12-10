import { useState } from 'react'
import { cameraApi } from '../cameraApi'
import { CATALOG, CATEGORIES, WALL_PALETTE, type CatalogEntry } from '../catalog'
import { fmtM2, polygonArea, polygonCentroid, roomAt } from '../geometry'
import { Symbol } from '../plan/symbols'
import { useStore } from '../store'
import type { CustomTemplate, RugPattern, Vec2 } from '../types'

type Tab = 'moebel' | 'raeume' | 'farben'

export default function Sidebar({ onCustom }: { onCustom: () => void }) {
  const [tab, setTab] = useState<Tab>('moebel')
  return (
    <aside className="sidebar">
      <nav className="tabs">
        <button className={tab === 'moebel' ? 'on' : ''} onClick={() => setTab('moebel')}>Möbel</button>
        <button className={tab === 'farben' ? 'on' : ''} onClick={() => setTab('farben')}>Farben</button>
        <button className={tab === 'raeume' ? 'on' : ''} onClick={() => setTab('raeume')}>Räume</button>
      </nav>
      <div className="side-body">
        {tab === 'moebel' && <Catalog onCustom={onCustom} />}
        {tab === 'farben' && <Paint />}
        {tab === 'raeume' && <Rooms />}
      </div>
    </aside>
  )
}

/** Ziel-Position für neue Möbel: Mitte des ausgewählten Raums bzw. Wohnzimmer */
function dropPoint(): Vec2 {
  const st = useStore.getState()
  const sel = st.selection
  let room = sel?.kind === 'room' ? st.rooms.find((r) => r.id === sel.id) : undefined
  if (!room && sel?.kind === 'item') {
    const it = st.items.find((i) => i.id === sel.id)
    if (it) room = roomAt(it, st.rooms)
  }
  room = room ?? st.rooms[0]
  const c = polygonCentroid(room.poly)
  // leicht versetzen, damit neue Möbel nicht exakt aufeinander liegen
  const k = st.items.length % 5
  return { x: c.x + k * 12, y: c.y + k * 12 }
}

export function addFromTemplate(t: CatalogEntry | Omit<CustomTemplate, 'id'>) {
  const p = dropPoint()
  useStore.getState().addItem({
    type: t.type, name: t.name, x: p.x, y: p.y, rot: 0, w: t.w, d: t.d, h: t.h,
    elev: t.elev ?? 0, color: t.color, color2: t.color2,
    image: 'image' in t ? t.image : undefined, link: 'link' in t ? t.link : undefined,
    seats: 'seats' in t ? t.seats : undefined, finish: 'finish' in t ? t.finish : undefined,
    pattern: 'pattern' in t ? t.pattern : undefined,
  })
}

function Thumb({ type, w, d, color, color2, pattern }: { type: string; w: number; d: number; color: string; color2: string; pattern?: RugPattern }) {
  const m = Math.max(w, d) * 0.08 + 4
  return (
    <svg viewBox={`${-w / 2 - m} ${-d / 2 - m} ${w + 2 * m} ${d + 2 * m}`} preserveAspectRatio="xMidYMid meet">
      <Symbol type={type} w={w} d={Math.max(d, 4)} color={color} color2={color2} sw={1} pattern={pattern} />
    </svg>
  )
}

function Catalog({ onCustom }: { onCustom: () => void }) {
  const [q, setQ] = useState('')
  const customs = useStore((s) => s.customs)
  const removeCustom = useStore((s) => s.removeCustom)
  const filter = (name: string) => name.toLowerCase().includes(q.toLowerCase())
  return (
    <>
      <input className="search" placeholder="Suchen … (z. B. Sofa, Regal)" value={q} onChange={(e) => setQ(e.target.value)} />
      <button className="cta" onClick={onCustom}>
        <span>＋</span>
        <div>
          <strong>Möbel aus dem Internet</strong>
          <small>Maße und Foto aus dem Shop übernehmen</small>
        </div>
      </button>

      {customs.filter((c) => filter(c.name)).length > 0 && (
        <section>
          <h4>Eigene Möbel</h4>
          <div className="grid">
            {customs.filter((c) => filter(c.name)).map((c) => (
              <div key={c.id} className="card" onClick={() => addFromTemplate(c)} title="Klicken zum Platzieren">
                <div className="thumb">
                  {c.image ? <img src={c.image} alt="" /> : <Thumb type={c.type} w={c.w} d={c.d} color={c.color} color2={c.color2} pattern={c.pattern} />}
                </div>
                <span className="name">{c.name}</span>
                <span className="dims">{c.w}×{c.d}×{c.h}</span>
                <button className="x" onClick={(e) => { e.stopPropagation(); if (confirm(`„${c.name}“ aus der Liste entfernen?`)) removeCustom(c.id) }}>×</button>
              </div>
            ))}
          </div>
        </section>
      )}

      {CATEGORIES.map((cat) => {
        const list = CATALOG.filter((c) => c.category === cat && filter(c.name))
        if (!list.length) return null
        return (
          <section key={cat}>
            <h4>{cat}</h4>
            <div className="grid">
              {list.map((c, i) => (
                <div key={c.name + i} className="card" onClick={() => addFromTemplate(c)} title="Klicken zum Platzieren">
                  <div className="thumb"><Thumb type={c.type} w={c.w} d={c.d} color={c.color} color2={c.color2} pattern={c.pattern} /></div>
                  <span className="name">{c.name}</span>
                  <span className="dims">{c.w}×{c.d}×{c.h}</span>
                </div>
              ))}
            </div>
          </section>
        )
      })}
    </>
  )
}

function Paint() {
  const tool = useStore((s) => s.tool)
  const color = useStore((s) => s.paintColor)
  const set = useStore((s) => s.set)
  const rooms = useStore((s) => s.rooms)
  const paintRoomWalls = useStore((s) => s.paintRoomWalls)
  return (
    <>
      <p className="hint">Farbe wählen, Farbeimer aktivieren und dann im 2D-Plan oder in 3D auf eine <b>Wandseite</b> klicken. So kannst du auch eine einzelne Akzentwand streichen. Ein Klick auf ein Möbelstück färbt es ein.</p>
      <button className={`paint-toggle ${tool === 'paint' ? 'on' : ''}`} onClick={() => set({ tool: tool === 'paint' ? 'select' : 'paint' })}>
        <span className="swatch big" style={{ background: color }} />
        {tool === 'paint' ? 'Farbeimer aktiv (Esc)' : 'Farbeimer aktivieren'}
      </button>
      <section>
        <h4>Wandfarben</h4>
        <div className="palette">
          {WALL_PALETTE.map((p) => (
            <button key={p.hex} className={`pal ${color === p.hex ? 'on' : ''}`} onClick={() => set({ paintColor: p.hex, tool: 'paint' })} title={p.name}>
              <span style={{ background: p.hex }} />
              <small>{p.name}</small>
            </button>
          ))}
        </div>
        <label className="custom-color">
          <input type="color" value={color} onChange={(e) => set({ paintColor: e.target.value, tool: 'paint' })} />
          Eigene Farbe <code>{color.toUpperCase()}</code>
        </label>
      </section>
      <section>
        <h4>Ganzen Raum streichen</h4>
        <div className="room-paint">
          {rooms.map((r) => (
            <button key={r.id} onClick={() => paintRoomWalls(r.id, color)}>
              <span className="swatch" style={{ background: color }} /> {r.name}
            </button>
          ))}
        </div>
      </section>
    </>
  )
}

function Rooms() {
  const rooms = useStore((s) => s.rooms)
  const items = useStore((s) => s.items)
  const select = useStore((s) => s.select)
  const selection = useStore((s) => s.selection)
  const total = rooms.reduce((a, r) => a + polygonArea(r.poly), 0)
  return (
    <>
      <div className="room-list">
        {rooms.map((r) => {
          const c = polygonCentroid(r.poly)
          const count = items.filter((it) => roomAt(it, [r])).length
          return (
            <button
              key={r.id}
              className={`room ${selection?.kind === 'room' && selection.id === r.id ? 'on' : ''}`}
              onClick={() => {
                select({ kind: 'room', id: r.id })
                cameraApi.focus(c.x, c.y, Math.sqrt(polygonArea(r.poly)) / 100 * 2.2 + 1.5)
              }}
            >
              <span className="swatch" style={{ background: r.floorColor }} />
              <div>
                <strong>{r.name}</strong>
                <small>{fmtM2(polygonArea(r.poly))} · {count} Möbel</small>
              </div>
            </button>
          )
        })}
      </div>
      <p className="total">Wohnfläche gesamt: <b>{fmtM2(total)}</b></p>
      <p className="hint">Klick auf einen Raum zeigt ihn in 3D und öffnet rechts Bodenbelag und Wandfarbe. Neue Möbel landen im ausgewählten Raum.</p>
    </>
  )
}
