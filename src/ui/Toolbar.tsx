import { useRef, useState } from 'react'
import { useStore, type Doors, type Light, type View, type WallMode } from '../store'
import type { Doc } from '../types'
import { cameraApi } from '../cameraApi'
import { useSync, wechsleWohnung } from '../sync'
import { wohnung, WOHNUNGEN } from '../wohnungen'

function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; label: string; title?: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={o.v} className={value === o.v ? 'on' : ''} onClick={() => onChange(o.v)} title={o.title}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export default function Toolbar() {
  const s = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [menu, setMenu] = useState(false)

  const exportJSON = () => {
    const doc: Doc = { walls: s.walls, openings: s.openings, rooms: s.rooms, items: s.items }
    const blob = new Blob([JSON.stringify({ app: 'raumplaner', version: 1, doc, customs: s.customs }, null, 2)], { type: 'application/json' })
    download(URL.createObjectURL(blob), `${aktuell.id}-${new Date().toISOString().slice(0, 10)}.json`)
  }
  const importJSON = async (f: File) => {
    try {
      const data = JSON.parse(await f.text())
      const doc = data.doc ?? data
      if (!Array.isArray(doc.walls) || !Array.isArray(doc.items)) throw new Error()
      s.loadDoc(doc)
      if (Array.isArray(data.customs)) useStore.setState({ customs: data.customs })
    } catch {
      alert('Die Datei konnte nicht gelesen werden.')
    }
  }
  const screenshot = () => {
    const cv = document.querySelector('.pane-3d canvas') as HTMLCanvasElement | null
    if (!cv) return alert('Screenshot gibt es in der 3D-Ansicht.')
    download(cv.toDataURL('image/png'), `raumplaner-${Date.now()}.png`)
  }

  const variantNames = Object.keys(s.variants)
  const aktuell = wohnung(s.wohnung)

  return (
    <header className="toolbar">
      <button className={`icon side-toggle ${s.leftOpen ? 'on' : ''}`} onClick={() => s.set({ leftOpen: !s.leftOpen })} title={s.leftOpen ? 'Seitenleiste einklappen' : 'Seitenleiste ausklappen'}>
        <svg viewBox="0 0 20 20" width="18" height="18"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><rect x="2.5" y="3.5" width="5.5" height="13" rx="2" fill={s.leftOpen ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" /></svg>
      </button>
      <div className="brand">
        <svg viewBox="0 0 32 32" width="26" height="26"><rect x="2" y="2" width="28" height="28" rx="8" fill="#C0704F" /><path d="M9 23V13l7-5 7 5v10h-5v-5h-4v5z" fill="#fff" /></svg>
        <div>
          <strong>Raumplaner</strong>
          <WohnungWahl />
        </div>
      </div>

      <div className="tb-group">
        <Seg<View>
          value={s.view}
          onChange={(v) => s.set({ view: v })}
          options={[
            { v: '2d', label: '2D' },
            { v: 'split', label: 'Geteilt' },
            { v: '3d', label: '3D' },
          ]}
        />
        <Seg<WallMode>
          value={s.wallMode}
          onChange={(v) => s.set({ wallMode: v })}
          options={[
            { v: 'hoch', label: 'Wände hoch', title: 'Wände in voller Raumhöhe' },
            { v: 'halb', label: 'halb', title: 'Wände halb hoch (1,10 m)' },
            { v: 'niedrig', label: 'unten', title: 'Nur Wandsockel' },
          ]}
        />
        <Seg<Doors>
          value={s.doors}
          onChange={(v) => s.set({ doors: v })}
          options={[
            { v: 'offen', label: 'Türen offen', title: 'Türblätter geöffnet' },
            { v: 'zu', label: 'zu', title: 'Türen geschlossen' },
            { v: 'aus', label: 'aus', title: 'Türblätter ausblenden (im Plan bleibt der Aufschlag sichtbar)' },
          ]}
        />
        <Seg<Light>
          value={s.light}
          onChange={(v) => s.set({ light: v })}
          options={[
            { v: 'tag', label: '☀', title: 'Tageslicht' },
            { v: 'abend', label: '☾', title: 'Abendlicht' },
          ]}
        />
      </div>

      <div className="tb-group">
        <button className="icon" onClick={s.undo} disabled={!s.past.length} title="Rückgängig (Strg+Z)">↶</button>
        <button className="icon" onClick={s.redo} disabled={!s.future.length} title="Wiederholen (Strg+Y)">↷</button>
        <label className="check" title="Am Raster (5 cm) und an Wänden einrasten. Alt beim Ziehen = frei">
          <input type="checkbox" checked={s.snap} onChange={(e) => s.set({ snap: e.target.checked })} /> Einrasten
        </label>
        {aktuell.underlay && (
          <label className="check" title="Original-Grundriss im 2D-Plan einblenden">
            <input type="checkbox" checked={s.showUnderlay} onChange={(e) => s.set({ showUnderlay: e.target.checked })} /> Vorlage
          </label>
        )}
        <button className="icon" onClick={() => cameraApi.reset()} title="3D-Kamera zurücksetzen">⟲</button>
        <button className="icon" onClick={screenshot} title="Bild der 3D-Ansicht speichern">
          <svg viewBox="0 0 20 20" width="17" height="17"><path d="M3 6.5h3l1.5-2h5L14 6.5h3v9H3z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><circle cx="10" cy="11" r="2.8" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
        </button>
        <div className="menu-wrap">
          <button className={menu ? 'on' : ''} onClick={() => setMenu(!menu)}>Varianten ▾</button>
          {menu && (
            <div className="menu" onMouseLeave={() => setMenu(false)}>
              <button
                onClick={() => {
                  const name = prompt('Name der Variante:', `Variante ${variantNames.length + 1}`)
                  if (name) s.saveVariant(name)
                }}
              >
                ＋ Aktuellen Stand als Variante speichern
              </button>
              {variantNames.length > 0 && <div className="menu-sep" />}
              {variantNames.map((n) => (
                <div key={n} className="menu-row">
                  <button onClick={() => { s.loadVariant(n); setMenu(false) }}>{n}</button>
                  <button className="x" onClick={() => confirm(`Variante „${n}“ löschen?`) && s.deleteVariant(n)} title="Löschen">×</button>
                </div>
              ))}
              <div className="menu-sep" />
              <button onClick={exportJSON}>⭳ Als Datei exportieren</button>
              <button onClick={() => fileRef.current?.click()}>⭱ Datei importieren</button>
              <div className="menu-sep" />
              <button className="danger" onClick={() => confirm(`Alle Möbel entfernen und „${aktuell.name}“ zurücksetzen? (Rückgängig möglich)`) && s.resetAll()}>Alles zurücksetzen</button>
            </div>
          )}
        </div>
        <SaveBadge />
        <button className={`icon ${s.helpOpen ? 'on' : ''}`} onClick={() => s.set({ helpOpen: !s.helpOpen })} title="Hilfe & Tastenkürzel">?</button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJSON(e.target.files[0])} />
      </div>
    </header>
  )
}

/** Umschalter zwischen den Wohnungen – jede wird getrennt gespeichert */
function WohnungWahl() {
  const id = useStore((s) => s.wohnung)
  const bereit = useSync((s) => s.bereit)
  const w = wohnung(id)
  return (
    <span className="wohnung-wahl" title="Wohnung wechseln – jede Wohnung wird getrennt gespeichert">
      <select value={w.id} disabled={!bereit} onChange={(e) => wechsleWohnung(e.target.value)}>
        {WOHNUNGEN.map((x) => (
          <option key={x.id} value={x.id}>{x.name}</option>
        ))}
      </select>
      {w.info && <em>· {w.info}</em>}
    </span>
  )
}

function SaveBadge() {
  const { status, at } = useSync()
  const time = at ? at.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : ''
  const label = status === 'gespeichert' ? `Gespeichert ${time}` : status === 'speichert' ? 'Speichert …' : status === 'laden' ? 'Lädt …' : 'Nicht gespeichert!'
  return (
    <span className={`save-badge ${status}`} title="Die Einrichtung wird automatisch in diesem Browser gespeichert">
      <i />{label}
    </span>
  )
}

function download(url: string, name: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
}
