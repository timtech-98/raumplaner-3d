import { lazy, Suspense, useEffect, useState } from 'react'
import Plan2D from './plan/Plan2D'
import { useStore } from './store'
import Inspector from './ui/Inspector'
import Sidebar from './ui/Sidebar'
import Toolbar from './ui/Toolbar'
import CustomDialog from './ui/CustomDialog'
import ItemBar from './ui/ItemBar'
import { useSync } from './sync'

const Scene3D = lazy(() => import('./three/Scene3D'))

export default function App() {
  const view = useStore((s) => s.view)
  const tool = useStore((s) => s.tool)
  const leftOpen = useStore((s) => s.leftOpen)
  const showRight = useStore((s) => s.selection !== null || s.helpOpen)
  const [customOpen, setCustomOpen] = useState(false)
  const bereit = useSync((s) => s.bereit)
  const fehler = useSync((s) => s.status === 'fehler')
  useShortcuts()

  return (
    <div className="app">
      <Toolbar />
      {!bereit ? (
        <div className="main loading">{fehler ? 'Die gespeicherte Wohnung konnte nicht geladen werden.' : 'Wohnung wird geladen …'}</div>
      ) : (
      <div className="main">
        {leftOpen && <Sidebar onCustom={() => setCustomOpen(true)} />}
        <div className={`stage view-${view}`}>
          {view !== '3d' && (
            <section className="pane pane-2d">
              <span className="pane-label">Grundriss</span>
              <Plan2D />
            </section>
          )}
          {view !== '2d' && (
            <section className="pane pane-3d">
              <span className="pane-label">3D</span>
              <Suspense fallback={<div className="loading">3D wird geladen …</div>}>
                <Scene3D />
              </Suspense>
            </section>
          )}
          {tool !== 'paint' && <ItemBar />}
          {tool === 'paint' && <div className="paint-hint">Farbeimer aktiv: Klick auf eine Wandseite oder ein Möbelstück · <kbd>Esc</kbd> beendet</div>}
        </div>
        {showRight && <Inspector />}
      </div>
      )}
      {customOpen && <CustomDialog onClose={() => setCustomOpen(false)} />}
    </div>
  )
}

function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const st = useStore.getState()
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) st.redo()
        else st.undo()
        return
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        st.redo()
        return
      }
      if (e.key === 'Escape') {
        st.set({ tool: 'select' })
        st.select(null)
        return
      }
      const sel = st.selection
      if (sel?.kind !== 'item') return
      const it = st.items.find((i) => i.id === sel.id)
      if (!it) return
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        st.removeItem(it.id)
      } else if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        st.duplicateItem(it.id)
      } else if (e.key.toLowerCase() === 'r') {
        const step = e.shiftKey ? -15 : 90
        st.updateItem(it.id, { rot: (((it.rot + step) % 360) + 360) % 360 })
      } else if (e.key.startsWith('Arrow')) {
        e.preventDefault()
        const d = e.shiftKey ? 10 : 1
        const dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0
        const dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0
        st.updateItem(it.id, { x: it.x + dx, y: it.y + dy })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
