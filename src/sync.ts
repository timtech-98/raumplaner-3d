import { create } from 'zustand'
import { useStore } from './store'
import { wohnung, WOHNUNGEN } from './wohnungen'

/** Speicherstatus für die Anzeige in der Werkzeugleiste. `bereit` = Wohnung ist geladen */
export const useSync = create<{ status: 'laden' | 'gespeichert' | 'speichert' | 'fehler'; at?: Date; bereit: boolean }>(() => ({
  status: 'laden',
  bereit: false,
}))

/** Solange true, werden Änderungen nicht gespeichert (beim Laden/Wechseln oder wenn das Laden fehlschlug) */
let pausiert = true
let offen = false
let timer: ReturnType<typeof setTimeout> | undefined

function snapshot() {
  const s = useStore.getState()
  return {
    app: 'raumplaner',
    version: 2,
    wohnung: s.wohnung,
    savedAt: new Date().toISOString(),
    doc: { walls: s.walls, openings: s.openings, rooms: s.rooms, items: s.items },
    customs: s.customs,
    variants: s.variants,
  }
}

const schluessel = (id: string) => `raumplaner-3d-wohnung-${id}`

function save() {
  clearTimeout(timer)
  offen = false
  const data = snapshot()
  try {
    localStorage.setItem(schluessel(data.wohnung), JSON.stringify(data))
    useSync.setState({ status: 'gespeichert', at: new Date() })
  } catch {
    // z. B. Speicher voll (große Fotos) oder vom Browser gesperrt
    useSync.setState({ status: 'fehler' })
  }
}

/** Lädt eine Wohnung aus dem Browser-Speicher. Gibt es noch keinen Stand, wird der Grundriss aus wohnungen.ts angelegt. */
function laden(id: string) {
  const w = wohnung(id)
  const frisch = { selection: null, past: [], future: [], wohnung: w.id }
  const gespeichert = localStorage.getItem(schluessel(w.id))
  if (!gespeichert) {
    useStore.setState({ ...w.initialDoc(), customs: [], variants: {}, ...frisch })
    save()
    return
  }
  const data = JSON.parse(gespeichert)
  if (!Array.isArray(data?.doc?.walls) || !Array.isArray(data?.doc?.items)) throw new Error('Stand unvollständig')
  useStore.setState({ ...data.doc, customs: data.customs ?? [], variants: data.variants ?? {}, ...frisch })
  useSync.setState({ status: 'gespeichert', at: data.savedAt ? new Date(data.savedAt) : new Date() })
}

/** Speichert offene Änderungen der aktuellen Wohnung und öffnet eine andere */
export function wechsleWohnung(id: string) {
  pausiert = true
  if (offen) save()
  useSync.setState({ status: 'laden', bereit: false })
  try {
    laden(id)
    useSync.setState({ bereit: true })
    pausiert = false // nur nach erfolgreichem Laden speichern – sonst könnte ein leerer Stand den gespeicherten überschreiben
  } catch {
    useSync.setState({ status: 'fehler' })
  }
  const url = new URL(location.href)
  url.searchParams.set('wohnung', useStore.getState().wohnung)
  history.replaceState(null, '', url)
}

/** Beim Start: Wohnung aus dem Link (?wohnung=…) oder die zuletzt geöffnete laden, danach jede Änderung automatisch speichern */
export function initSync() {
  useStore.subscribe((s, p) => {
    if (pausiert || s.wohnung !== p.wohnung) return
    if (s.walls === p.walls && s.items === p.items && s.rooms === p.rooms && s.openings === p.openings && s.customs === p.customs && s.variants === p.variants) return
    offen = true
    clearTimeout(timer)
    timer = setTimeout(save, 700)
  })
  const ausLink = new URLSearchParams(location.search).get('wohnung')
  const start = WOHNUNGEN.some((w) => w.id === ausLink) ? ausLink! : useStore.getState().wohnung
  wechsleWohnung(start)
}
