import { useEffect, useState } from 'react'
import { FLOOR_KINDS, FURNITURE_PALETTE, schrankTueren, WALL_PALETTE } from '../catalog'
import { findCollisions, fmtM2, len, polygonArea, sideRooms, wallDistances } from '../geometry'
import { useStore } from '../store'
import { fitRugPhoto } from '../textures'
import type { Finish, FloorKind, Item, Opening, Room, RugPattern, Wall } from '../types'

export function NumField({ label, value, onCommit, min, max, step = 1, unit = 'cm' }: { label: string; value: number; onCommit: (v: number) => void; min?: number; max?: number; step?: number; unit?: string }) {
  const [v, setV] = useState(String(Math.round(value * 10) / 10))
  useEffect(() => setV(String(Math.round(value * 10) / 10)), [value])
  const commit = () => {
    const n = parseFloat(v.replace(',', '.'))
    if (Number.isFinite(n)) {
      const c = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n))
      if (c !== value) onCommit(c)
      setV(String(c))
    } else setV(String(value))
  }
  return (
    <label className="num">
      <span>{label}</span>
      <div>
        <input
          value={v}
          inputMode="decimal"
          onChange={(e) => setV(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault()
              const d = (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? step * 10 : step)
              const c = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, value + d))
              onCommit(c)
            }
          }}
        />
        <em>{unit}</em>
      </div>
    </label>
  )
}

export function ColorRow({ label, value, onChange, palette }: { label: string; value: string; onChange: (c: string) => void; palette: string[] }) {
  return (
    <div className="color-row">
      <span>{label}</span>
      <div className="swatches">
        {palette.map((c) => (
          <button key={c} className={value.toLowerCase() === c.toLowerCase() ? 'on' : ''} style={{ background: c }} onClick={() => onChange(c)} title={c} />
        ))}
        <label className="picker" title="Eigene Farbe">
          <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
          <span style={{ background: value }}>✎</span>
        </label>
      </div>
    </div>
  )
}

export default function Inspector() {
  const sel = useStore((s) => s.selection)
  const items = useStore((s) => s.items)
  const walls = useStore((s) => s.walls)
  const rooms = useStore((s) => s.rooms)
  const openings = useStore((s) => s.openings)

  let body: React.ReactNode = <Empty />
  let title = 'Hilfe'
  if (sel?.kind === 'item') {
    const it = items.find((i) => i.id === sel.id)
    if (it) { body = <ItemPanel it={it} />; title = 'Möbel' }
  } else if (sel?.kind === 'wall') {
    const w = walls.find((x) => x.id === sel.id)
    if (w) { body = <WallPanel w={w} side={sel.side} />; title = 'Wand' }
  } else if (sel?.kind === 'room') {
    const r = rooms.find((x) => x.id === sel.id)
    if (r) { body = <RoomPanel r={r} />; title = 'Raum' }
  } else if (sel?.kind === 'opening') {
    const o = openings.find((x) => x.id === sel.id)
    if (o) { body = <OpeningPanel o={o} />; title = o.kind === 'door' ? 'Tür' : o.kind === 'window' ? 'Fenster' : 'Durchgang' }
  }
  const close = () => {
    const st = useStore.getState()
    if (st.selection) st.select(null)
    else st.set({ helpOpen: false })
  }
  return (
    <aside className="inspector">
      <div className="insp-head">
        <span>{title}</span>
        <button className="x" onClick={close} title="Schließen">×</button>
      </div>
      {body}
    </aside>
  )
}

function Empty() {
  return (
    <div className="empty">
      <h3>So geht's</h3>
      <ol>
        <li><b>Möbel</b> links anklicken: Es landet im ausgewählten Raum.</li>
        <li><b>Ziehen</b> zum Verschieben, in 2D und 3D. Möbel rasten an Wänden ein.</li>
        <li><b>Drehen</b> mit dem Griff im 2D-Plan oder <kbd>R</kbd>.</li>
        <li><b>Abstände</b> zur Wand siehst du im 2D-Plan, sobald ein Möbel ausgewählt ist.</li>
        <li><b>Farben</b>: Tab „Farben“, dann Wandseiten anklicken.</li>
      </ol>
      <h3>Tastenkürzel</h3>
      <dl className="keys">
        <dt><kbd>R</kbd></dt><dd>90° drehen</dd>
        <dt><kbd>⇧</kbd>+<kbd>R</kbd></dt><dd>15° drehen</dd>
        <dt><kbd>←↑→↓</kbd></dt><dd>1 cm schieben (⇧: 10 cm)</dd>
        <dt><kbd>Strg</kbd>+<kbd>D</kbd></dt><dd>Duplizieren</dd>
        <dt><kbd>Entf</kbd></dt><dd>Löschen</dd>
        <dt><kbd>Strg</kbd>+<kbd>Z</kbd></dt><dd>Rückgängig</dd>
        <dt><kbd>Alt</kbd> beim Ziehen</dt><dd>ohne Einrasten</dd>
      </dl>
      <h3>3D-Ansicht</h3>
      <p>Linke Maustaste: drehen · Rechte: verschieben · Mausrad: zoomen</p>
    </div>
  )
}

function ItemPanel({ it }: { it: Item }) {
  const up = useStore((s) => s.updateItem)
  const remove = useStore((s) => s.removeItem)
  const dup = useStore((s) => s.duplicateItem)
  const walls = useStore((s) => s.walls)
  const items = useStore((s) => s.items)
  const addCustom = useStore((s) => s.addCustom)
  const colliding = findCollisions(items, walls).has(it.id)
  const dists = wallDistances(it, walls)
  const set = (p: Partial<Item>) => up(it.id, p)
  return (
    <div className="panel">
      <header>
        {it.image && <img className="item-img" src={it.image} alt="" />}
        <input className="title-input" value={it.name} onChange={(e) => up(it.id, { name: e.target.value }, true)} onFocus={() => useStore.getState().checkpoint()} />
      </header>
      {colliding && <div className="warn">⚠ Überschneidet sich mit einer Wand oder einem anderen Möbel</div>}
      <h4>Maße</h4>
      <div className="row3">
        <NumField label="Breite" value={it.w} min={1} onCommit={(v) => set({ w: v })} />
        <NumField label="Tiefe" value={it.d} min={1} onCommit={(v) => set({ d: v })} />
        <NumField label="Höhe" value={it.h} min={1} onCommit={(v) => set({ h: v })} />
      </div>
      <div className="row3">
        <NumField label="Über Boden" value={it.elev} min={0} onCommit={(v) => set({ elev: v })} />
        <NumField label="Drehung" value={it.rot} unit="°" step={15} onCommit={(v) => set({ rot: ((v % 360) + 360) % 360 })} />
        <div className="btn-cell">
          <button onClick={() => set({ rot: (it.rot + 90) % 360 })} title="90° drehen (R)">⟳ 90°</button>
        </div>
      </div>
      {it.type === 'schrank' && (
        <>
          <h4>Spiegeltüren</h4>
          <div className="floors" title="Türen von links nach rechts, von vorne gesehen">
            {Array.from({ length: schrankTueren(it.w) }, (_, i) => {
              const on = it.mirrors?.includes(i) ?? false
              return (
                <button key={i} className={on ? 'on' : ''} onClick={() => set({ mirrors: on ? (it.mirrors ?? []).filter((x) => x !== i) : [...(it.mirrors ?? []), i].sort((a, b) => a - b) })}>
                  Tür {i + 1}
                </button>
              )
            })}
          </div>
        </>
      )}
      {(it.type === 'sofa' || it.type === 'ecksofa' || it.type === 'bodensofa' || it.type === 'sessel') && (
        <>
          <h4>Polster</h4>
          <div className="row3">
            {it.type !== 'sessel' && it.type !== 'bodensofa' && (
              <NumField label="Sitzplätze" unit="" value={it.seats ?? autoSeats(it)} min={1} max={5} onCommit={(v) => set({ seats: Math.round(v) })} />
            )}
          </div>
          <div className="floors">
            {(['stoff', 'leder', 'samt'] as Finish[]).map((f) => (
              <button key={f} className={(it.finish ?? 'stoff') === f ? 'on' : ''} onClick={() => set({ finish: f })}>
                {f === 'stoff' ? 'Stoff' : f === 'leder' ? 'Leder' : 'Samt'}
              </button>
            ))}
          </div>
        </>
      )}
      {it.type === 'teppich' && (
        <>
          <h4>Muster</h4>
          <div className="floors">
            {(['uni', 'orient', 'berber', 'streifen'] as RugPattern[]).map((p) => (
              <button
                key={p}
                className={(it.pattern ?? 'uni') === p ? 'on' : ''}
                onClick={() =>
                  set(
                    p === 'orient' && (it.pattern ?? 'uni') !== 'orient'
                      ? { pattern: p, color: '#A3302A', color2: '#1B1D2A' }
                      : { pattern: p },
                  )
                }
              >
                {p === 'uni' ? 'Uni' : p === 'orient' ? 'Orient' : p === 'berber' ? 'Berber' : 'Streifen'}
              </button>
            ))}
            <label className={`file-btn ${it.pattern === 'foto' ? 'on' : ''}`} title="Eigenes Foto (z. B. aus dem Shop) als Teppichmuster">
              Foto …
              <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) loadPhoto(f, it.w, it.d, (url) => set({ image: url, pattern: 'foto' })) }} />
            </label>
          </div>
          {it.image && it.pattern !== 'foto' && <button className="link-btn" onClick={() => set({ pattern: 'foto' })}>Vorhandenes Foto als Muster nutzen</button>}
        </>
      )}
      {dists.length > 0 && (
        <p className="dist">
          Abstand zur Wand: {dists.map((m) => `${Math.round(m.dist)}`).join(' · ')} cm
        </p>
      )}
      <h4>Farben</h4>
      <ColorRow label="Hauptfarbe" value={it.color} onChange={(c) => set({ color: c })} palette={FURNITURE_PALETTE} />
      <ColorRow label="Akzent (Beine, Gestell)" value={it.color2} onChange={(c) => set({ color2: c })} palette={FURNITURE_PALETTE} />
      {(it.type === 'kommode' || it.type === 'nachttisch') && (
        <ColorRow label="Deckplatte" value={it.color3 ?? it.color} onChange={(c) => set({ color3: c })} palette={FURNITURE_PALETTE} />
      )}
      {it.link && (
        <p className="dist"><a href={it.link} target="_blank" rel="noreferrer">Zum Produkt im Shop ↗</a></p>
      )}
      <div className="actions">
        <button onClick={() => dup(it.id)}>Duplizieren</button>
        <button
          onClick={() => {
            addCustom({ type: it.type, name: it.name, w: it.w, d: it.d, h: it.h, elev: it.elev, color: it.color, color2: it.color2, image: it.image, link: it.link, seats: it.seats, finish: it.finish, pattern: it.pattern })
            alert('Unter „Eigene Möbel“ gespeichert.')
          }}
          title="Mit diesen Maßen und Farben als Vorlage merken"
        >
          Als Vorlage merken
        </button>
        <button className="danger" onClick={() => remove(it.id)}>Löschen</button>
      </div>
    </div>
  )
}

/** Lädt ein Foto, verkleinert es und gibt eine Data-URL zurück */
function loadPhoto(f: File, w: number, d: number, done: (url: string) => void) {
  const r = new FileReader()
  r.onload = () => {
    const img = new Image()
    img.onload = () => done(fitRugPhoto(img, w, d))
    img.src = r.result as string
  }
  r.readAsDataURL(f)
}

function autoSeats(it: Item) {
  const arm = Math.min(20, it.w * 0.14)
  return it.w - 2 * arm > 145 ? 3 : 2
}

function WallPanel({ w, side }: { w: Wall; side?: 'A' | 'B' }) {
  const up = useStore((s) => s.updateWall)
  const paint = useStore((s) => s.paintWall)
  const rooms = useStore((s) => s.rooms)
  const walls = useStore((s) => s.walls)
  const pal = WALL_PALETTE.map((p) => p.hex)
  const label = (sgn: 1 | -1) => {
    const names = sideRooms(w, rooms, sgn)
    return names.length ? names.join(' / ') : 'Außenseite'
  }
  const first: 'A' | 'B' = side ?? 'A'
  const second: 'A' | 'B' = first === 'A' ? 'B' : 'A'
  const sgn = (s: 'A' | 'B') => (s === 'A' ? 1 : -1) as 1 | -1
  const color = (s: 'A' | 'B') => (s === 'A' ? w.colorA : w.colorB)
  return (
    <div className="panel">
      <header><h3>{w.railing ? 'Glasgeländer' : 'Wand'}</h3><span className="sub">{Math.round(len(w.a, w.b))} cm lang · {w.railing ? `${w.height} cm hoch` : `${w.thickness} cm stark`}</span></header>
      <label className="check" title="Halbhohes Glasgeländer statt gemauerter Wand, z. B. an Terrasse oder Balkon">
        <input
          type="checkbox"
          checked={!!w.railing}
          onChange={(e) => {
            const full = Math.max(200, ...walls.filter((x) => !x.railing).map((x) => x.height))
            up(w.id, e.target.checked ? { railing: true, height: 100 } : { railing: false, height: full })
          }}
        />{' '}
        Glasgeländer statt Wand
      </label>
      <h4>Wandfarbe</h4>
      <div className="side-box on">
        <ColorRow label={`${side ? 'Angeklickte Seite' : 'Seite'}: ${label(sgn(first))}`} value={color(first)} onChange={(c) => paint(w.id, first, c)} palette={pal} />
      </div>
      <div className="side-box">
        <ColorRow label={`${side ? 'Rückseite' : 'Andere Seite'}: ${label(sgn(second))}`} value={color(second)} onChange={(c) => paint(w.id, second, c)} palette={pal} />
      </div>
      {len(w.a, w.b) < 80 && (
        <>
          <ColorRow label="Stirnseite Anfang" value={w.colorS ?? '#E9E6DF'} onChange={(c) => paint(w.id, 'S', c)} palette={pal} />
          <ColorRow label="Stirnseite Ende" value={w.colorE ?? '#E9E6DF'} onChange={(c) => paint(w.id, 'E', c)} palette={pal} />
        </>
      )}
      <p className="hint">Jede Seite hat ihre eigene Farbe. Die angeklickte Seite ist in 3D und im Plan orange markiert.</p>
      <h4>Einsetzen</h4>
      <div className="actions tight">
        <button onClick={() => addOpeningTo(w, 'window')}>＋ Fenster</button>
        <button onClick={() => addOpeningTo(w, 'door')}>＋ Tür</button>
        <button onClick={() => addOpeningTo(w, 'passage')}>＋ Durchgang</button>
      </div>
      <h4>Geometrie</h4>
      <div className="row3">
        <NumField label="Höhe" value={w.height} min={50} max={500} onCommit={(v) => up(w.id, { height: v })} />
        <NumField label="Stärke" value={w.thickness} min={2} max={80} onCommit={(v) => up(w.id, { thickness: v })} />
      </div>
    </div>
  )
}

/** Setzt eine neue Öffnung an eine freie Stelle der Wand */
function addOpeningTo(w: Wall, kind: Opening['kind']) {
  const st = useStore.getState()
  const L = len(w.a, w.b)
  const width = kind === 'window' ? 75 : kind === 'door' ? 80 : 90
  const taken = st.openings.filter((o) => o.wallId === w.id).map((o) => [o.offset - o.width / 2 - 10, o.offset + o.width / 2 + 10])
  const free = (c: number) => c - width / 2 >= 15 && c + width / 2 <= L - 15 && taken.every(([a, b]) => c + width / 2 < a || c - width / 2 > b)
  let offset = L / 2
  for (let d = 0; d < L / 2; d += 5) {
    if (free(L / 2 + d)) { offset = L / 2 + d; break }
    if (free(L / 2 - d)) { offset = L / 2 - d; break }
  }
  st.addOpening({
    wallId: w.id, kind, offset, width,
    height: kind === 'window' ? 125 : 200, sill: kind === 'window' ? 90 : 0,
    hinge: 'start', swing: 1,
  })
}

function RoomPanel({ r }: { r: Room }) {
  const up = useStore((s) => s.updateRoom)
  const paintRoomWalls = useStore((s) => s.paintRoomWalls)
  const walls = useStore((s) => s.walls)
  const [wallColor, setWallColor] = useState('#F4F2EC')
  const setH = (h: number) => {
    const st = useStore.getState()
    st.checkpoint()
    useStore.setState({ walls: walls.map((w) => ({ ...w, height: h })) })
  }
  return (
    <div className="panel">
      <header>
        <input className="title-input" value={r.name} onChange={(e) => up(r.id, { name: e.target.value })} />
        <span className="sub">{fmtM2(polygonArea(r.poly))}</span>
      </header>
      <h4>Bodenbelag</h4>
      <div className="floors">
        {FLOOR_KINDS.map((f) => (
          <button key={f.kind} className={r.floor === f.kind ? 'on' : ''} onClick={() => up(r.id, { floor: f.kind as FloorKind, floorColor: r.floor === f.kind ? r.floorColor : f.color })}>
            {f.label}
          </button>
        ))}
      </div>
      <ColorRow
        label="Farbton Boden"
        value={r.floorColor}
        onChange={(c) => up(r.id, { floorColor: c })}
        palette={['#E0C9A6', '#D4B48C', '#C9A27A', '#B98D62', '#9C7148', '#7A5636', '#5A3E28', '#F1EFEA', '#E4E1DA', '#CFCAC0', '#B5B1AA', '#8C8780', '#4A4744']}
      />
      <h4>Wandfliesen</h4>
      <label className="check" title="Fliesen an allen Wänden des Raums; hinter einer Dusche automatisch bis zur Decke">
        <input type="checkbox" checked={!!r.tiles} onChange={(e) => up(r.id, { tiles: e.target.checked ? { color: r.floorColor, height: 120 } : undefined })} /> Wände fliesen
      </label>
      {r.tiles && (
        <>
          <div className="row3">
            <NumField label="Fliesenhöhe" value={r.tiles.height} min={10} max={300} onCommit={(v) => up(r.id, { tiles: { ...r.tiles!, height: v } })} />
          </div>
          <ColorRow
            label="Farbe Wandfliesen"
            value={r.tiles.color}
            onChange={(c) => up(r.id, { tiles: { ...r.tiles!, color: c } })}
            palette={['#F7F6F2', '#E4E1DA', '#CFCAC0', '#B5B1AA', '#8C8780', '#5B5F5A', '#43464B', '#2E2E2E', '#A7B39A', '#8FA3B0', '#245B72']}
          />
        </>
      )}
      <h4>Alle Wände in diesem Raum</h4>
      <ColorRow label="Wandfarbe" value={wallColor} onChange={(c) => { setWallColor(c); paintRoomWalls(r.id, c) }} palette={WALL_PALETTE.map((p) => p.hex)} />
      <h4>Raumhöhe (alle Wände)</h4>
      <div className="row3">
        <NumField label="Höhe" value={walls[0]?.height ?? 250} min={200} max={450} onCommit={setH} />
      </div>
    </div>
  )
}

function OpeningPanel({ o }: { o: Opening }) {
  const up = useStore((s) => s.updateOpening)
  const remove = useStore((s) => s.removeOpening)
  const label = o.kind === 'door' ? 'Tür' : o.kind === 'window' ? 'Fenster' : 'Durchgang'
  return (
    <div className="panel">
      <header><h3>{label}</h3></header>
      <div className="row3">
        <NumField label="Breite" value={o.width} min={30} max={400} onCommit={(v) => up(o.id, { width: v })} />
        <NumField label="Höhe" value={o.height} min={30} max={300} onCommit={(v) => up(o.id, { height: v })} />
        {o.kind === 'window' && <NumField label="Brüstung" value={o.sill} min={0} max={200} onCommit={(v) => up(o.id, { sill: v })} />}
      </div>
      <div className="row3">
        <NumField label="Position" value={o.offset} min={0} onCommit={(v) => up(o.id, { offset: v })} />
        {o.kind === 'window' && (
          <NumField label="Flügel" unit="" value={o.panes ?? Math.max(1, Math.round(o.width / 90))} min={1} max={8} onCommit={(v) => up(o.id, { panes: Math.round(v) })} />
        )}
      </div>
      {o.kind === 'door' && (
        <div className="actions">
          <button onClick={() => up(o.id, { swing: o.swing === 1 ? -1 : 1 })}>Aufschlag umkehren</button>
          <button onClick={() => up(o.id, { hinge: o.hinge === 'start' ? 'end' : 'start' })}>Scharnierseite wechseln</button>
        </div>
      )}
      <div className="row3">
        <label className="num">
          <span>Art</span>
          <select value={o.kind} onChange={(e) => up(o.id, { kind: e.target.value as Opening['kind'], sill: e.target.value === 'window' ? 90 : 0, height: e.target.value === 'window' ? 125 : 200 })}>
            <option value="door">Tür</option>
            <option value="window">Fenster</option>
            <option value="passage">Durchgang</option>
          </select>
        </label>
      </div>
      <p className="hint">„Position“ ist der Abstand vom Wandanfang bis zur Mitte. Mit den Pfeiltasten im Feld verschiebst du die Öffnung schrittweise.</p>
      <div className="actions">
        <button className="danger" onClick={() => remove(o.id)}>{label} entfernen</button>
      </div>
    </div>
  )
}
