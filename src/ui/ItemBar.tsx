import { useStore } from '../store'

/** Schwebende Leiste zum Drehen & Bearbeiten des ausgewählten Möbels */
export default function ItemBar() {
  const it = useStore((s) => (s.selection?.kind === 'item' ? s.items.find((i) => i.id === s.selection!.id) : undefined))
  const up = useStore((s) => s.updateItem)
  const dup = useStore((s) => s.duplicateItem)
  const remove = useStore((s) => s.removeItem)
  if (!it) return null
  const rot = (d: number) => up(it.id, { rot: (((it.rot + d) % 360) + 360) % 360 })
  return (
    <div className="item-bar" onPointerDown={(e) => e.stopPropagation()}>
      <button onClick={() => rot(-90)} title="90° gegen den Uhrzeigersinn">⟲<small>90</small></button>
      <button onClick={() => rot(-15)} title="15° gegen den Uhrzeigersinn (Umschalt+R)">⟲<small>15</small></button>
      <span className="ib-deg" title="Aktuelle Drehung">{Math.round(it.rot)}°</span>
      <button onClick={() => rot(15)} title="15° im Uhrzeigersinn">⟳<small>15</small></button>
      <button onClick={() => rot(90)} title="90° im Uhrzeigersinn (R)">⟳<small>90</small></button>
      <span className="ib-sep" />
      <button onClick={() => dup(it.id)} title="Duplizieren (Strg+D)">⧉</button>
      <button className="danger" onClick={() => remove(it.id)} title="Löschen (Entf)">✕</button>
    </div>
  )
}
