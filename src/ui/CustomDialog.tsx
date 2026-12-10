import { useEffect, useRef, useState } from 'react'
import { TEMPLATE_TYPES, CATALOG, FURNITURE_PALETTE } from '../catalog'
import { useStore } from '../store'
import { dominantColor, downscale } from '../textures'
import { addFromTemplate } from './Sidebar'
import { ColorRow, NumField } from './Inspector'

export default function CustomDialog({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const [type, setType] = useState('sofa')
  const [w, setW] = useState(200)
  const [d, setD] = useState(90)
  const [h, setH] = useState(80)
  const [color, setColor] = useState('#8C8F86')
  const [color2, setColor2] = useState('#3A2E25')
  const [image, setImage] = useState<string | undefined>()
  const [link, setLink] = useState('')
  const [err, setErr] = useState('')
  const [drag, setDrag] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const addCustom = useStore((s) => s.addCustom)

  // Standardmaße der Vorlage übernehmen, wenn der Typ wechselt
  const pickType = (t: string) => {
    setType(t)
    const c = CATALOG.find((x) => x.type === t)
    if (c) {
      setW(c.w); setD(c.d); setH(c.h); setColor2(c.color2)
      if (!image) setColor(c.color)
    }
  }

  const loadImage = (src: string) => {
    setErr('')
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        setImage(downscale(img, type === 'teppich' ? 1024 : 512))
        setColor(dominantColor(img))
      } catch {
        setErr('Das Bild ist geschützt. Speichere es zuerst oder kopiere es (Rechtsklick → „Bild kopieren“) und füge es hier mit Strg+V ein.')
      }
    }
    img.onerror = () => setErr('Das Bild konnte nicht geladen werden. Speichere es zuerst oder kopiere es (Rechtsklick → „Bild kopieren“) und füge es hier mit Strg+V ein.')
    img.src = src
  }
  const loadFile = (f: File) => {
    if (!f.type.startsWith('image/')) return setErr('Bitte eine Bilddatei verwenden.')
    const r = new FileReader()
    r.onload = () => loadImage(r.result as string)
    r.readAsDataURL(f)
  }

  // Einfügen aus der Zwischenablage (Strg+V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'))
      if (file) {
        e.preventDefault()
        loadFile(file)
        return
      }
      const text = e.clipboardData?.getData('text') ?? ''
      if (/^https?:\/\/.+\.(png|jpe?g|webp|gif|avif)(\?.*)?$/i.test(text.trim())) {
        e.preventDefault()
        loadImage(text.trim())
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  })

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDrag(false)
    const file = [...e.dataTransfer.files].find((f) => f.type.startsWith('image/'))
    if (file) return loadFile(file)
    const html = e.dataTransfer.getData('text/html')
    const m = html.match(/<img[^>]+src="([^"]+)"/i)
    const url = m?.[1] ?? e.dataTransfer.getData('text/uri-list') ?? e.dataTransfer.getData('text')
    if (url) loadImage(url)
  }

  const submit = (place: boolean) => {
    const t = {
      type, name: name.trim() || TEMPLATE_TYPES.find((x) => x.type === type)?.label || 'Möbel', w, d, h,
      elev: type === 'bild' ? 130 : 0, color, color2, image, link: link.trim() || undefined,
      pattern: type === 'teppich' && image ? ('foto' as const) : undefined,
    }
    addCustom(t)
    if (place) addFromTemplate(t)
    onClose()
  }

  return (
    <div className="modal-bg" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <header>
          <h2>Möbel aus dem Internet</h2>
          <button className="x" onClick={onClose}>×</button>
        </header>
        <p className="hint">Trag die Maße vom Shop ein (B × T × H) und zieh das Produktfoto hier rein. Du kannst es auch kopieren und mit <kbd>Strg</kbd>+<kbd>V</kbd> einfügen. Die Farbe wird automatisch aus dem Foto übernommen.</p>
        <div className="modal-grid">
          <div
            className={`drop ${drag ? 'over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
          >
            {image ? <img src={image} alt="" /> : (
              <div>
                <strong>Foto hierher ziehen</strong>
                <small>oder klicken · oder Strg+V</small>
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && loadFile(e.target.files[0])} />
          </div>
          <div className="fields">
            <label className="num wide">
              <span>Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Sofa „Lund“ 3-Sitzer" autoFocus />
            </label>
            <label className="num wide">
              <span>Form / Vorlage</span>
              <select value={type} onChange={(e) => pickType(e.target.value)}>
                {TEMPLATE_TYPES.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
              </select>
            </label>
            <div className="row3">
              <NumField label="Breite" value={w} min={1} onCommit={setW} />
              <NumField label="Tiefe" value={d} min={1} onCommit={setD} />
              <NumField label="Höhe" value={h} min={1} onCommit={setH} />
            </div>
            <label className="num wide">
              <span>Link zum Produkt (optional)</span>
              <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" />
            </label>
          </div>
        </div>
        {err && <div className="warn">{err}</div>}
        <ColorRow label="Hauptfarbe" value={color} onChange={setColor} palette={FURNITURE_PALETTE} />
        <ColorRow label="Akzent (Beine, Gestell)" value={color2} onChange={setColor2} palette={FURNITURE_PALETTE} />
        <footer>
          <button onClick={() => submit(false)}>Nur in Liste speichern</button>
          <button className="primary" onClick={() => submit(true)}>Speichern & platzieren</button>
        </footer>
      </div>
    </div>
  )
}
