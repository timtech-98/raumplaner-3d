import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber'
import { memo, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { TYPE_META } from '../catalog'
import { bbox, findCollisions, itemCorners, placeItem, pointInPolygon, polygonCentroid, polygonArea, wallFrame, wallPieces } from '../geometry'
import { useStore, WALL_CUT } from '../store'
import { floorTexture, wallTileTexture } from '../textures'
import type { Item, Opening, Room, Wall } from '../types'
import { Model } from './models'
import { cameraApi } from '../cameraApi'

const M = 0.01 // cm → m


export default function Scene3D() {
  const light = useStore((s) => s.light)
  const evening = light === 'abend'
  return (
    <Canvas
      className="scene3d"
      shadows
      dpr={[1, 2]}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      camera={{ position: [4.3, 8.5, 12], fov: 40, near: 0.05, far: 200 }}
      onPointerMissed={() => useStore.getState().select(null)}
    >
      <color attach="background" args={[evening ? '#1d1f26' : '#E8E4DC']} />
      <fog attach="fog" args={[evening ? '#1d1f26' : '#E8E4DC', 30, 70]} />
      <Lights evening={evening} />
      <Ground evening={evening} />
      <Floors />
      <Walls />
      <WallTiles />
      <Openings />
      <Items evening={evening} />
      <Controls />
    </Canvas>
  )
}

function Controls() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ref = useRef<any>(null)
  const { camera, size, get } = useThree()
  const touched = useRef(false)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ctl = () => (ref.current ?? get().controls) as any
  useEffect(() => {
    const walls = useStore.getState().walls
    const b = bbox(walls.flatMap((w) => [w.a, w.b]))
    const cx = ((b.x0 + b.x1) / 2) * M, cz = ((b.y0 + b.y1) / 2) * M
    // Größere Wohnungen (über 9 m) aus entsprechend größerem Abstand zeigen
    const f = Math.max(1, (Math.max(b.x1 - b.x0, b.y1 - b.y0) * M) / 9)
    const reset = () => {
      // Abstand so wählen, dass die ganze Wohnung ins Bild passt (auch in schmalen Ansichten)
      const sz = get().size
      const aspect = sz.width > 10 && sz.height > 10 ? sz.width / sz.height : 1.6
      const k = Math.min(2.6, Math.max(1, 1.35 / aspect))
      camera.position.set(cx + 0.5, 9 * k * f, cz + 8 * k * f)
      const c = ctl()
      if (c) {
        c.target.set(cx, 0, cz)
        c.update()
      } else camera.lookAt(cx, 0, cz)
    }
    cameraApi.reset = reset
    cameraApi.focus = (x, y, dist = 4.5, h = 0, from = [0.12, 0.85, 1]) => {
      const c = ctl()
      if (!c) return
      touched.current = true
      const t = new THREE.Vector3(x * M, h * M, y * M)
      // Blick schräg von vorne (Süden) in den Raum
      const off = new THREE.Vector3(from[0], from[1], from[2]).setLength(dist)
      c.target.copy(t)
      camera.position.copy(t.clone().add(off))
      c.update()
    }
    reset()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera])
  // Bis zur ersten eigenen Kamerabewegung bei Größenänderung neu ausrichten
  const controls = useThree((st) => st.controls)
  useEffect(() => {
    if (!touched.current) cameraApi.reset()
  }, [size.width, size.height, controls])
  return (
    <OrbitControls
      onStart={() => (touched.current = true)}
      ref={ref}
      makeDefault
      enableDamping
      dampingFactor={0.12}
      maxPolarAngle={Math.PI * 0.49}
      minDistance={0.8}
      maxDistance={35}
      screenSpacePanning={false}
      zoomToCursor
    />
  )
}

function Lights({ evening }: { evening: boolean }) {
  const rooms = useStore((s) => s.rooms)
  const walls = useStore((s) => s.walls)
  const sun = useRef<THREE.DirectionalLight>(null)
  // Sonne auf die Mitte der Wohnung richten, Schattenbereich an ihre Größe anpassen
  const { cx, cz, r } = useMemo(() => {
    const b = bbox(walls.flatMap((w) => [w.a, w.b]))
    return { cx: ((b.x0 + b.x1) / 2) * M, cz: ((b.y0 + b.y1) / 2) * M, r: Math.max(7, (Math.max(b.x1 - b.x0, b.y1 - b.y0) / 2) * M + 1) }
  }, [walls])
  useEffect(() => {
    if (!sun.current) return
    sun.current.target.position.set(cx, 0, cz)
    sun.current.target.updateMatrixWorld()
  }, [cx, cz])
  return (
    <>
      <hemisphereLight args={[evening ? '#2a3550' : '#fffaf0', evening ? '#1a140f' : '#b7a68c', evening ? 0.25 : 1.1]} />
      <ambientLight intensity={evening ? 0.06 : 0.15} />
      <directionalLight
        ref={sun}
        position={[cx - 2.8, 11, cz - 6.6]}
        intensity={evening ? 0.05 : 2.4}
        color={evening ? '#8aa0ff' : '#fff3df'}
        castShadow={!evening}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-r}
        shadow-camera-right={r}
        shadow-camera-top={r}
        shadow-camera-bottom={-r}
        shadow-camera-near={1}
        shadow-camera-far={30}
      />
      {evening &&
        rooms
          .filter((r) => polygonArea(r.poly) > 30000)
          .map((r) => {
            const c = polygonCentroid(r.poly)
            return <pointLight key={r.id} position={[c.x * M, 2.3, c.y * M]} intensity={1.6} distance={6} decay={1.5} color="#ffd6a0" />
          })}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={evening ? 0.15 : 1.5} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
        <Lightformer form="rect" intensity={evening ? 0.05 : 0.6} color="#ffe8cc" position={[-8, 3, 0]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={evening ? 0.05 : 0.5} color="#dbe8ff" position={[8, 3, 0]} rotation-y={-Math.PI / 2} scale={[10, 4, 1]} />
      </Environment>
    </>
  )
}

function Ground({ evening }: { evening: boolean }) {
  const walls = useStore((s) => s.walls)
  const b = bbox(walls.flatMap((w) => [w.a, w.b]))
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[((b.x0 + b.x1) / 2) * M, -0.03, ((b.y0 + b.y1) / 2) * M]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color={evening ? '#22242b' : '#DFDAD1'} roughness={1} />
      </mesh>
    </>
  )
}

function Floors() {
  const rooms = useStore((s) => s.rooms)
  return (
    <>
      {rooms.map((r) => (
        <Floor key={r.id} room={r} />
      ))}
    </>
  )
}

function Floor({ room }: { room: Room }) {
  const selected = useStore((s) => s.selection?.kind === 'room' && s.selection.id === room.id)
  const geom = useMemo(() => {
    const shape = new THREE.Shape(room.poly.map((p) => new THREE.Vector2(p.x * M, -p.y * M)))
    return new THREE.ShapeGeometry(shape)
  }, [room.poly])
  const tex = useMemo(() => floorTexture(room.floor), [room.floor])
  return (
    <mesh
      geometry={geom}
      rotation-x={-Math.PI / 2}
      receiveShadow
      onClick={(e) => {
        if (e.delta > 4) return
        e.stopPropagation()
        const st = useStore.getState()
        if (st.tool === 'select') st.select({ kind: 'room', id: room.id })
      }}
    >
      <meshStandardMaterial
        map={tex}
        color={room.floorColor}
        roughness={room.floor === 'fliesen' || room.floor === 'fliesen_gross' ? 0.35 : room.floor === 'vinyl' ? 0.5 : room.floor === 'teppich' ? 1 : 0.6}
        emissive={selected ? '#C0704F' : '#000'}
        emissiveIntensity={selected ? 0.12 : 0}
      />
    </mesh>
  )
}

const SHOWERS = new Set(['dusche', 'dusche_bodentief'])

function WallTiles() {
  const rooms = useStore((s) => s.rooms)
  return (
    <>
      {rooms.filter((r) => r.tiles).map((r) => (
        <RoomTiles key={r.id} room={r} />
      ))}
    </>
  )
}

/** Wandfliesen eines Raums: Flächen vor den Wänden entlang der Raumkanten, Türen/Fenster ausgespart, hinter Duschen bis zur Decke */
function RoomTiles({ room }: { room: Room }) {
  const walls = useStore((s) => s.walls)
  const openings = useStore((s) => s.openings)
  const items = useStore((s) => s.items)
  const cut = WALL_CUT[useStore((s) => s.wallMode)]
  const tex = useMemo(() => wallTileTexture(), [])
  const geom = useMemo(() => {
    const tiles = room.tiles
    if (!tiles) return null
    const pos: number[] = [], uv: number[] = []
    const P = room.poly
    const showers = items.filter((i) => SHOWERS.has(i.type)).map((i) => itemCorners(i))
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length]
      const L = Math.hypot(b.x - a.x, b.y - a.y)
      if (L < 1) continue
      const u = { x: (b.x - a.x) / L, y: (b.y - a.y) / L }
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      let n = { x: -u.y, y: u.x }
      if (!pointInPolygon({ x: mid.x + n.x * 2, y: mid.y + n.y * 2 }, P)) n = { x: -n.x, y: -n.y }
      // Wand, deren Innenseite auf dieser Raumkante liegt (Geländer bekommen keine Fliesen)
      const wall = walls.find((w) => {
        if (w.railing) return false
        const f = wallFrame(w)
        if (Math.abs(f.dir.x * u.y - f.dir.y * u.x) > 0.05) return false
        const dist = Math.abs((mid.x - w.a.x) * f.n.x + (mid.y - w.a.y) * f.n.y)
        if (Math.abs(dist - w.thickness / 2) > 2) return false
        const s = (mid.x - w.a.x) * f.dir.x + (mid.y - w.a.y) * f.dir.y
        return s > -1 && s < f.L + 1
      })
      if (!wall) continue
      const wf = wallFrame(wall)
      const ceil = Math.min(wall.height, cut)
      const base = Math.min(tiles.height, ceil)
      const along = (q: { x: number; y: number }) => (q.x - a.x) * u.x + (q.y - a.y) * u.y
      const holes = openings
        .filter((o) => o.wallId === wall.id)
        .map((o) => {
          const s = along({ x: wall.a.x + wf.dir.x * o.offset, y: wall.a.y + wf.dir.y * o.offset })
          const y0 = o.kind === 'window' ? o.sill : 0
          return { s0: s - o.width / 2, s1: s + o.width / 2, y0, y1: y0 + o.height }
        })
      const high = showers
        .filter((poly) => Math.min(...poly.map((q) => (q.x - a.x) * n.x + (q.y - a.y) * n.y)) < 4)
        .map((poly) => ({ s0: Math.max(0, Math.min(...poly.map(along))), s1: Math.min(L, Math.max(...poly.map(along))) }))
        .filter((h) => h.s1 - h.s0 > 1)
      const stops = [0, L, ...holes.flatMap((h) => [h.s0, h.s1]), ...high.flatMap((h) => [h.s0, h.s1])]
        .filter((s) => s >= 0 && s <= L)
        .sort((x, y) => x - y)
      const off = 0.4 // vor der Wandfläche, damit nichts flimmert
      for (let k = 0; k + 1 < stops.length; k++) {
        const s0 = stops[k], s1 = stops[k + 1]
        if (s1 - s0 < 0.5) continue
        const sm = (s0 + s1) / 2
        const top = high.some((h) => sm > h.s0 && sm < h.s1) ? ceil : base
        let ranges: [number, number][] = [[0, top]]
        for (const h of holes)
          if (sm > h.s0 && sm < h.s1)
            ranges = ranges
              .flatMap(([y0, y1]): [number, number][] => [[y0, Math.min(y1, h.y0)], [Math.max(y0, h.y1), y1]])
              .filter(([y0, y1]) => y1 - y0 > 0.5)
        for (const [y0, y1] of ranges) {
          const p = (s: number, y: number) => [(a.x + u.x * s + n.x * off) * M, y * M, (a.y + u.y * s + n.y * off) * M]
          const q = [p(s0, y0), p(s1, y0), p(s1, y1), p(s0, y0), p(s1, y1), p(s0, y1)]
          const t = [[s0, y0], [s1, y0], [s1, y1], [s0, y0], [s1, y1], [s0, y1]]
          q.forEach((v) => pos.push(...v))
          t.forEach(([s, y]) => uv.push(s * M, y * M))
        }
      }
    }
    if (!pos.length) return null
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals()
    return g
  }, [room.tiles, room.poly, walls, openings, items, cut])
  useEffect(() => () => geom?.dispose(), [geom])
  if (!geom || !room.tiles) return null
  return (
    <mesh geometry={geom} receiveShadow>
      <meshStandardMaterial map={tex} color={room.tiles.color} roughness={0.3} side={THREE.DoubleSide} />
    </mesh>
  )
}

function Walls() {
  const walls = useStore((s) => s.walls)
  const openings = useStore((s) => s.openings)
  const cut = WALL_CUT[useStore((s) => s.wallMode)]
  return (
    <>
      {walls.map((w) => (w.railing ? <Railing3D key={w.id} wall={w} /> : <Wall3D key={w.id} wall={w} openings={openings} cut={cut} />))}
    </>
  )
}

const steelMat = new THREE.MeshStandardMaterial({ color: '#3a3b3d', roughness: 0.35, metalness: 0.7 })
const glassMat = new THREE.MeshStandardMaterial({ color: '#cfe4ea', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false })
const glassSelMat = new THREE.MeshStandardMaterial({ color: '#C0704F', roughness: 0.2, transparent: true, opacity: 0.35, depthWrite: false })

/** Halbhohes Glasgeländer: Pfosten, Handlauf, Bodenprofil und Glasscheiben */
function Railing3D({ wall }: { wall: Wall }) {
  const selected = useStore((s) => s.selection?.kind === 'wall' && s.selection.id === wall.id)
  const { dir, angle, L } = wallFrame(wall)
  const H = wall.height
  const n = Math.max(1, Math.ceil(L / 120))
  const seg = L / n
  const at = (s: number, y: number): [number, number, number] => [(wall.a.x + dir.x * s) * M, y * M, (wall.a.y + dir.y * s) * M]
  const select = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 4) return
    e.stopPropagation()
    useStore.getState().select({ kind: 'wall', id: wall.id })
  }
  return (
    <group onClick={select}>
      {Array.from({ length: n + 1 }, (_, i) => (
        <mesh key={`p${i}`} position={at(Math.min(L - 2, Math.max(2, seg * i)), H / 2)} rotation-y={-angle} material={steelMat} castShadow>
          <boxGeometry args={[0.04, H * M, 0.04]} />
        </mesh>
      ))}
      <mesh position={at(L / 2, H - 2)} rotation-y={-angle} material={steelMat} castShadow>
        <boxGeometry args={[L * M, 0.04, 0.05]} />
      </mesh>
      <mesh position={at(L / 2, 2.5)} rotation-y={-angle} material={steelMat}>
        <boxGeometry args={[L * M, 0.05, 0.04]} />
      </mesh>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={`g${i}`} position={at(seg * (i + 0.5), (5 + H - 4) / 2)} rotation-y={-angle} material={selected ? glassSelMat : glassMat}>
          <boxGeometry args={[(seg - 4) * M, (H - 9) * M, 0.01]} />
        </mesh>
      ))}
    </group>
  )
}

const capMat = new THREE.MeshStandardMaterial({ color: '#57524c', roughness: 0.9 })
const endMat = new THREE.MeshStandardMaterial({ color: '#E9E6DF', roughness: 0.9 })

function Wall3D({ wall, openings, cut }: { wall: Wall; openings: Opening[]; cut: number }) {
  // null = nicht ausgewählt, 'A'/'B' = nur diese Seite, 'both' = ganze Wand
  const selected = useStore((s) => (s.selection?.kind === 'wall' && s.selection.id === wall.id ? s.selection.side ?? 'both' : null))
  const { dir, angle } = wallFrame(wall)
  const pieces = wallPieces(wall, openings, cut)
  const L = wallFrame(wall).L
  const m = useMemo(() => {
    const hi = { emissive: new THREE.Color('#C0704F'), emissiveIntensity: 0.22 }
    const mk = (c: string, on = false) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, ...(on ? hi : {}) })
    const sel = selected === 'both'
    return {
      a: mk(wall.colorA, sel || selected === 'A'), b: mk(wall.colorB, sel || selected === 'B'),
      s: wall.colorS ? mk(wall.colorS, sel) : endMat, e: wall.colorE ? mk(wall.colorE, sel) : endMat,
    }
  }, [wall.colorA, wall.colorB, wall.colorS, wall.colorE, selected])
  useEffect(() => () => Object.values(m).forEach((x) => x !== endMat && x.dispose()), [m])
  // Material-Reihenfolge der Box: +x (Richtung b), -x (Richtung a), oben, unten, Seite A, Seite B
  const matsFor = (p: { s0: number; s1: number }) => [
    p.s1 >= L - 0.01 ? m.e : endMat, p.s0 <= 0.01 ? m.s : endMat, capMat, capMat, m.a, m.b,
  ]

  const onClick = (e: ThreeEvent<MouseEvent>, p: { s0: number; s1: number }) => {
    if (e.delta > 4) return
    e.stopPropagation()
    const st = useStore.getState()
    const mi = e.face?.materialIndex
    if (st.tool === 'paint') {
      if (mi === 4) st.paintWall(wall.id, 'A', st.paintColor)
      else if (mi === 5) st.paintWall(wall.id, 'B', st.paintColor)
      else if (mi === 0 && p.s1 >= L - 0.01) st.paintWall(wall.id, 'E', st.paintColor)
      else if (mi === 1 && p.s0 <= 0.01) st.paintWall(wall.id, 'S', st.paintColor)
    } else {
      st.select({ kind: 'wall', id: wall.id, side: mi === 4 ? 'A' : mi === 5 ? 'B' : undefined })
    }
  }

  return (
    <>
      {pieces.map((p, i) => {
        const s = (p.s0 + p.s1) / 2
        const cx = wall.a.x + dir.x * s
        const cy = wall.a.y + dir.y * s
        return (
          <mesh
            key={i}
            position={[cx * M, ((p.y0 + p.y1) / 2) * M, cy * M]}
            rotation-y={-angle}
            material={matsFor(p)}
            castShadow
            receiveShadow
            onClick={(e) => onClick(e, p)}
            onPointerOver={(e) => {
              e.stopPropagation()
              if (useStore.getState().tool === 'paint') document.body.style.cursor = 'crosshair'
            }}
            onPointerOut={() => (document.body.style.cursor = '')}
          >
            <boxGeometry args={[(p.s1 - p.s0) * M, (p.y1 - p.y0) * M, wall.thickness * M]} />
          </mesh>
        )
      })}
    </>
  )
}

function Openings() {
  const openings = useStore((s) => s.openings)
  const walls = useStore((s) => s.walls)
  const cut = WALL_CUT[useStore((s) => s.wallMode)]
  return (
    <>
      {openings.map((o) => {
        const w = walls.find((x) => x.id === o.wallId)
        return w ? <Opening3D key={o.id} o={o} wall={w} cut={cut} /> : null
      })}
    </>
  )
}

const frameColor = '#F4F2EC'

function Opening3D({ o, wall, cut }: { o: Opening; wall: Wall; cut: number }) {
  const doors = useStore((s) => s.doors)
  const { dir, n, angle } = wallFrame(wall)
  const t = wall.thickness
  const c = { x: wall.a.x + dir.x * o.offset, y: wall.a.y + dir.y * o.offset }
  const select = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 4) return
    e.stopPropagation()
    useStore.getState().select({ kind: 'opening', id: o.id })
  }

  if (o.kind === 'window') return <Window3D o={o} wall={wall} cut={cut} c={c} angle={angle} n={n} select={select} />

  // Tür oder Durchgang: Zarge
  const H = Math.min(o.height, cut)
  const zarge = (
    <group position={[c.x * M, 0, c.y * M]} rotation-y={-angle} onClick={select}>
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[(sx * (o.width / 2 - 1.7)) * M, (H / 2) * M, 0]} castShadow>
          <boxGeometry args={[0.03, (H - 0.2) * M, (t + 2) * M]} />
          <meshStandardMaterial color={frameColor} roughness={0.5} />
        </mesh>
      ))}
      {o.height <= cut && (
        <mesh position={[0, (o.height - 1.7) * M, 0]}>
          <boxGeometry args={[(o.width - 0.4) * M, 0.03, (t + 2) * M]} />
          <meshStandardMaterial color={frameColor} roughness={0.5} />
        </mesh>
      )}
    </group>
  )
  const schwelle = (
    <mesh position={[c.x * M, 0.002, c.y * M]} rotation-y={-angle} receiveShadow>
      <boxGeometry args={[o.width * M, 0.004, (t + 1) * M]} />
      <meshStandardMaterial color="#cdbfae" roughness={0.6} />
    </mesh>
  )
  if (o.kind === 'passage' || doors === 'aus') return <>{zarge}{schwelle}</>

  // Türblatt, ca. 75° geöffnet in Aufschlagrichtung
  const hingeS = o.hinge === 'start' ? o.offset - o.width / 2 + 3 : o.offset + o.width / 2 - 3
  const closed = o.hinge === 'start' ? dir : { x: -dir.x, y: -dir.y }
  const sn = { x: n.x * o.swing, y: n.y * o.swing }
  const a = ((doors === 'zu' ? 0 : 75) * Math.PI) / 180
  const v = { x: closed.x * Math.cos(a) + sn.x * Math.sin(a), y: closed.y * Math.cos(a) + sn.y * Math.sin(a) }
  const leafW = o.width - 6
  const off = doors === 'zu' ? 0 : t / 2
  const hinge = { x: wall.a.x + dir.x * hingeS + sn.x * off, y: wall.a.y + dir.y * hingeS + sn.y * off }
  const lc = { x: hinge.x + v.x * (leafW / 2), y: hinge.y + v.y * (leafW / 2) }
  const leafH = Math.min(o.height - 3, cut)
  return (
    <>
      {zarge}
      {schwelle}
      <group position={[lc.x * M, 0, lc.y * M]} rotation-y={-Math.atan2(v.y, v.x)} onClick={select}>
        <mesh position={[0, (leafH / 2) * M, 0]} castShadow receiveShadow>
          <boxGeometry args={[leafW * M, leafH * M, 0.04]} />
          <meshStandardMaterial color="#F7F6F2" roughness={0.45} />
        </mesh>
        {leafH > 110 && (
          <mesh position={[(leafW / 2 - 7) * M, 1.05, 0]}>
            <boxGeometry args={[0.12, 0.02, 0.07]} />
            <meshStandardMaterial color="#9a9a9a" metalness={0.8} roughness={0.25} />
          </mesh>
        )}
      </group>
    </>
  )
}

function Window3D({ o, wall, cut, c, angle, n, select }: { o: Opening; wall: Wall; cut: number; c: { x: number; y: number }; angle: number; n: { x: number; y: number }; select: (e: ThreeEvent<MouseEvent>) => void }) {
  const rooms = useStore((s) => s.rooms)
  const t = wall.thickness
  // Innenseite = Seite, auf der ein Raum liegt
  const probe = { x: c.x + n.x * (t / 2 + 12), y: c.y + n.y * (t / 2 + 12) }
  const inSide = rooms.some((r) => pointInPolygon(probe, r.poly)) ? 1 : -1
  const y0 = o.sill, top = o.sill + o.height, y1 = Math.min(top, cut)
  if (y1 <= y0 + 2) return null
  const e = 0.2 // Abstand zur Laibung gegen Flimmern
  const w = o.width - 2 * e
  const fb = 5.5 // Rahmenbreite
  const fd = 7 // Rahmentiefe
  const zf = -inSide * (t / 2 - 9) // Rahmenmitte (Fenster sitzt eher außen, innen bleibt Laibung)
  const sash = 5.5
  const hasTop = top <= cut
  const H = y1 - y0 - e - (hasTop ? e : 0)
  const yc = y0 + e + H / 2
  const bar = (x: number, y: number, bw: number, bh: number, z: number, d: number, key: string, col = frameColor) => (
    <mesh key={key} position={[x * M, y * M, z * M]} castShadow>
      <boxGeometry args={[bw * M, bh * M, d * M]} />
      <meshStandardMaterial color={col} roughness={0.45} />
    </mesh>
  )
  const innerW = w - 2 * fb
  const innerH = H - fb - (hasTop ? fb : 0)
  const innerYc = y0 + e + fb + innerH / 2
  const zs = zf + inSide * 1 // Flügel leicht nach innen versetzt
  // Mehrflügelige Fenster (Fensterband): Flügel nebeneinander, getrennt durch Pfosten
  const count = Math.max(1, Math.round(o.panes ?? Math.max(1, Math.round(o.width / 90))))
  const mull = 7
  const paneW = (innerW - (count - 1) * mull) / count
  const panes = Array.from({ length: count }, (_, i) => {
    const x = -innerW / 2 + paneW / 2 + i * (paneW + mull)
    return { x, handle: count === 1 ? 1 : x < -0.01 ? 1 : x > 0.01 ? -1 : 1 }
  })
  // Innen-Fensterbank: von Rahmen bis 3 cm vor die Wand
  const zA = zf + inSide * (fd / 2), zB = inSide * (t / 2 + 3)
  const sillD = Math.abs(zB - zA)
  // Außen-Fensterbank
  const oA = zf - inSide * (fd / 2), oB = -inSide * (t / 2 + 4)
  return (
    <group position={[c.x * M, 0, c.y * M]} rotation-y={-angle} onClick={select}>
      {/* Blendrahmen */}
      {bar(0, y0 + e + fb / 2, w, fb, zf, fd, 'b')}
      {hasTop && bar(0, y1 - e - fb / 2, w, fb, zf, fd, 't')}
      {bar(-w / 2 + fb / 2, yc, fb, H, zf, fd, 'l')}
      {bar(w / 2 - fb / 2, yc, fb, H, zf, fd, 'r')}
      {/* Pfosten zwischen den Flügeln */}
      {panes.slice(1).map((pc, i) => bar(pc.x - paneW / 2 - mull / 2, yc, mull, H, zf, fd, `m${i}`))}
      {panes.map((pc, i) => (
        <group key={`p${i}`} position={[pc.x * M, 0, 0]}>
          {/* Flügel */}
          {bar(0, y0 + e + fb + sash / 2, paneW, sash, zs, 6, 'sb')}
          {hasTop && bar(0, y1 - e - fb - sash / 2, paneW, sash, zs, 6, 'st')}
          {bar(-paneW / 2 + sash / 2, innerYc, sash, innerH, zs, 6, 'sl')}
          {bar(paneW / 2 - sash / 2, innerYc, sash, innerH, zs, 6, 'sr')}
          {/* Glas */}
          <mesh position={[0, innerYc * M, zs * M]}>
            <planeGeometry args={[(paneW - 2 * sash + 0.4) * M, (innerH - (hasTop ? 2 : 1) * sash + 0.4) * M]} />
            <meshPhysicalMaterial color="#d6e8f0" transparent opacity={0.22} roughness={0.03} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {/* Griff innen, zur Bandmitte hin */}
          {innerH > 40 && (
            <mesh position={[(pc.handle * (paneW / 2 - sash / 2)) * M, Math.min(innerYc, y0 + 110) * M, (zs + inSide * 4) * M]}>
              <boxGeometry args={[0.018, 0.12, 0.02]} />
              <meshStandardMaterial color="#e8e8e8" roughness={0.3} metalness={0.3} />
            </mesh>
          )}
        </group>
      ))}
      {/* Fensterbank innen */}
      <mesh position={[0, (y0 + 1.05) * M, ((zA + zB) / 2) * M]} receiveShadow castShadow>
        <boxGeometry args={[(o.width + 4) * M, 0.02, sillD * M]} />
        <meshStandardMaterial color="#EEECE8" roughness={0.35} />
      </mesh>
      {/* Fensterbank außen */}
      <mesh position={[0, (y0 + 0.7) * M, ((oA + oB) / 2) * M]} receiveShadow>
        <boxGeometry args={[(o.width + 4) * M, 0.012, Math.abs(oB - oA) * M]} />
        <meshStandardMaterial color="#9a9c9e" roughness={0.4} metalness={0.5} />
      </mesh>
    </group>
  )
}

// ---------------- Möbel ----------------

const MemoModel = memo(Model, (a, b) => {
  const x = a.it, y = b.it
  return a.evening === b.evening && x.type === y.type && x.w === y.w && x.d === y.d && x.h === y.h && x.color === y.color && x.color2 === y.color2 && x.image === y.image && x.seats === y.seats && x.finish === y.finish && x.pattern === y.pattern && x.elev === y.elev
})

function Items({ evening }: { evening: boolean }) {
  const items = useStore((s) => s.items)
  const walls = useStore((s) => s.walls)
  const selection = useStore((s) => s.selection)
  const collisions = useMemo(() => findCollisions(items, walls), [items, walls])
  const { camera, gl, controls } = useThree()
  const drag = useRef<{ id: string; ox: number; oz: number; sx: number; sy: number; started: boolean } | null>(null)

  const floorPoint = (cx: number, cy: number) => {
    const r = gl.domElement.getBoundingClientRect()
    const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1)
    const ray = new THREE.Raycaster()
    ray.setFromCamera(ndc, camera)
    const p = new THREE.Vector3()
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p) ? p : null
  }

  const onDown = (e: ThreeEvent<PointerEvent>, it: Item) => {
    const st = useStore.getState()
    if (e.nativeEvent.button !== 0) return
    e.stopPropagation()
    if (st.tool === 'paint') {
      st.updateItem(it.id, { color: st.paintColor })
      return
    }
    st.select({ kind: 'item', id: it.id })
    const p = floorPoint(e.nativeEvent.clientX, e.nativeEvent.clientY)
    if (!p) return
    drag.current = { id: it.id, ox: it.x * M - p.x, oz: it.y * M - p.z, sx: e.nativeEvent.clientX, sy: e.nativeEvent.clientY, started: false }
    const ctl = controls as unknown as { enabled: boolean } | null
    if (ctl) ctl.enabled = false
    const move = (ev: PointerEvent) => {
      const d = drag.current
      if (!d) return
      if (!d.started) {
        if (Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < 4) return
        useStore.getState().checkpoint()
        d.started = true
        document.body.style.cursor = 'grabbing'
      }
      const q = floorPoint(ev.clientX, ev.clientY)
      if (!q) return
      const s = useStore.getState()
      const cur = s.items.find((i) => i.id === d.id)
      if (!cur) return
      const pos = placeItem(cur, (q.x + d.ox) / M, (q.z + d.oz) / M, s.walls, s.snap && !ev.altKey)
      s.updateItem(d.id, pos, true)
    }
    const up = () => {
      drag.current = null
      if (ctl) ctl.enabled = true
      document.body.style.cursor = ''
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  return (
    <>
      {items.map((it) => {
        const sel = selection?.kind === 'item' && selection.id === it.id
        const hit = collisions.has(it.id)
        return (
          <group
            key={it.id}
            position={[it.x * M, it.elev * M, it.y * M]}
            rotation-y={(-it.rot * Math.PI) / 180}
            onPointerDown={(e) => onDown(e, it)}
            onPointerOver={(e) => {
              e.stopPropagation()
              document.body.style.cursor = useStore.getState().tool === 'paint' ? 'crosshair' : 'grab'
            }}
            onPointerOut={() => (document.body.style.cursor = '')}
          >
            <MemoModel it={it} evening={evening} />
            {(sel || hit) && <Outline w={it.w * M} d={it.d * M} h={Math.max(it.h, 1) * M} color={hit ? '#E5484D' : '#C0704F'} elev={it.elev * M} />}
          </group>
        )
      })}
    </>
  )
}

function Outline({ w, d, h, color, elev }: { w: number; d: number; h: number; color: string; elev: number }) {
  const geo = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.02, h + 0.02, d + 0.02)), [w, d, h])
  return (
    <>
      <lineSegments geometry={geo} position={[0, h / 2, 0]}>
        <lineBasicMaterial color={color} transparent opacity={0.9} depthTest={false} />
      </lineSegments>
      {/* Bodenmarkierung */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -elev + 0.004, 0]}>
        <planeGeometry args={[w + 0.04, d + 0.04]} />
        <meshBasicMaterial color={color} transparent opacity={0.18} depthWrite={false} />
      </mesh>
    </>
  )
}

export function isLight(type: string) {
  return !!TYPE_META[type]?.light
}
