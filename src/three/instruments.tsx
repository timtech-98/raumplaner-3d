import { RoundedBox } from '@react-three/drei'
import { useMemo } from 'react'
import * as THREE from 'three'

// Gitarren & Verstärker. Modellkoordinaten der Gitarren in cm (Gitarre steht aufrecht, Kopf oben,
// Vorderseite = +z), anschließend auf Meter und auf die Höhe des Möbels skaliert.

type Pt = [number, number]

function useShape(build: () => THREE.Shape, deps: unknown[]) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(build, deps)
}

function splineShape(start: Pt, a: Pt[], bridge: Pt | null, b: Pt[]) {
  const s = new THREE.Shape()
  s.moveTo(start[0], start[1])
  s.splineThru(a.map(([x, y]) => new THREE.Vector2(x, y)))
  if (bridge) s.lineTo(bridge[0], bridge[1])
  if (b.length) s.splineThru(b.map(([x, y]) => new THREE.Vector2(x, y)))
  s.closePath()
  return s
}

function Extruded({ shape, depth, z, color, rough = 0.35, metal = 0, bevel = 0.35, clearcoat = 0 }: { shape: THREE.Shape; depth: number; z: number; color: string; rough?: number; metal?: number; bevel?: number; clearcoat?: number }) {
  const geo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(shape, {
        depth: Math.max(0.01, depth - 2 * bevel),
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
        curveSegments: 40,
      }),
    [shape, depth, bevel],
  )
  return (
    <mesh geometry={geo} position={[0, 0, z + bevel]} castShadow receiveShadow>
      {clearcoat > 0 ? (
        <meshPhysicalMaterial color={color} roughness={rough} metalness={metal} clearcoat={clearcoat} clearcoatRoughness={0.15} />
      ) : (
        <meshStandardMaterial color={color} roughness={rough} metalness={metal} />
      )}
    </mesh>
  )
}

function Box({ p, s, color, rough = 0.4, metal = 0 }: { p: [number, number, number]; s: [number, number, number]; color: string; rough?: number; metal?: number }) {
  return (
    <mesh position={p} castShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={color} roughness={rough} metalness={metal} />
    </mesh>
  )
}

function Knob({ x, y, z, r = 1.1, color }: { x: number; y: number; z: number; r?: number; color: string }) {
  return (
    <mesh position={[x, y, z + 0.8]} rotation-x={Math.PI / 2} castShadow>
      <cylinderGeometry args={[r * 0.85, r, 1.6, 20]} />
      <meshStandardMaterial color={color} roughness={0.35} metalness={color === '#d9d9d9' ? 0.8 : 0.1} />
    </mesh>
  )
}

const CHROME = '#d9d9d9'
const ROSEWOOD = '#3a2318'
const MAPLE = '#dcb984'

interface GuitarSpec {
  body: THREE.Shape
  guard: THREE.Shape
  head: THREE.Shape
  bodyT: number
  neckJoin: number // y, an dem der Hals auf dem Korpus beginnt
  nut: number // y des Sattels
  scale: number // Mensur in cm
  neckBack: string
  headColor?: string
}

/** Gemeinsamer Aufbau: Korpus, Hals mit Griffbrett & Bünden, Kopfplatte, Saiten, Wandhalter */
function GuitarBase({ spec, color, guardColor, children, wallGap }: { spec: GuitarSpec; color: string; guardColor: string; children: React.ReactNode; wallGap: number }) {
  const { body, guard, head, bodyT, neckJoin, nut, scale } = spec
  const top = bodyT // Vorderseite Korpus (z)
  const neckW0 = 5.6, neckW1 = 4.3
  const neckShape = useShape(() => {
    const s = new THREE.Shape()
    s.moveTo(-neckW0 / 2, neckJoin)
    s.lineTo(neckW0 / 2, neckJoin)
    s.lineTo(neckW1 / 2, nut)
    s.lineTo(-neckW1 / 2, nut)
    s.closePath()
    return s
  }, [neckJoin, nut])
  const widthAt = (y: number) => neckW1 + ((nut - y) / (nut - neckJoin)) * (neckW0 - neckW1)
  const frets = Array.from({ length: 22 }, (_, i) => nut - scale * (1 - Math.pow(2, -(i + 1) / 12))).filter((y) => y > neckJoin + 1)
  const dots = [3, 5, 7, 9, 15, 17, 19, 21].map((n) => nut - scale * (1 - Math.pow(2, -(n - 0.5) / 12)))
  const twelve = nut - scale * (1 - Math.pow(2, -11.5 / 12))
  const bridgeY = nut - scale
  const boardZ = top + 0.9 // Oberseite Griffbrett
  const strings = useMemo(() => {
    const pts: number[] = []
    for (let i = 0; i < 6; i++) {
      const t = i / 5 - 0.5
      pts.push(t * 5.0, bridgeY, boardZ + 0.5, t * 3.4, nut, boardZ + 0.15)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#c8c8c8' }))
  }, [bridgeY, nut, boardZ])
  return (
    <group position={[0, 0, wallGap]}>
      <Extruded shape={body} depth={bodyT} z={0} color={color} rough={0.25} clearcoat={0.8} bevel={0.6} />
      <Extruded shape={guard} depth={0.25} z={top + 0.02} color={guardColor} rough={0.3} bevel={0.05} />
      {/* Hals + Griffbrett */}
      <Extruded shape={neckShape} depth={2.2} z={top - 1.6} color={spec.neckBack} rough={0.45} bevel={0.4} />
      <Extruded shape={neckShape} depth={0.6} z={top + 0.3} color={ROSEWOOD} rough={0.7} bevel={0.05} />
      {frets.map((y, i) => (
        <Box key={i} p={[0, y, boardZ + 0.05]} s={[widthAt(y) - 0.2, 0.18, 0.12]} color="#e6e2da" metal={0.7} rough={0.3} />
      ))}
      {dots.map((y, i) => (
        <mesh key={`d${i}`} position={[0, y, boardZ + 0.01]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.3, 0.3, 0.05, 12]} />
          <meshStandardMaterial color="#efeae0" roughness={0.4} />
        </mesh>
      ))}
      {[-1, 1].map((sx) => (
        <mesh key={`t${sx}`} position={[sx * 1.1, twelve, boardZ + 0.01]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.3, 0.3, 0.05, 12]} />
          <meshStandardMaterial color="#efeae0" roughness={0.4} />
        </mesh>
      ))}
      {/* Sattel */}
      <Box p={[0, nut - 0.2, boardZ + 0.1]} s={[neckW1, 0.4, 0.5]} color="#f1ece2" />
      {/* Kopfplatte */}
      <Extruded shape={head} depth={1.4} z={top - 1.0} color={spec.headColor ?? color} rough={0.25} clearcoat={0.6} bevel={0.25} />
      <primitive object={strings} />
      {children}
      {/* Wandhalter unter der Kopfplatte */}
      <Box p={[0, nut - 0.5, (-wallGap + top - 1.6) / 2]} s={[4.5, 1.6, wallGap + 1.6]} color="#1a1a1a" rough={0.5} metal={0.3} />
      <Box p={[0, nut - 0.5, -wallGap + 0.3]} s={[6, 10, 0.6]} color="#1a1a1a" rough={0.5} metal={0.3} />
    </group>
  )
}

// ---------- Gibson-SG-Form ----------
const SG_RIGHT: Pt[] = [[8, 0.8], [14, 4], [16.3, 10], [16, 17], [14.3, 23], [14.8, 29], [15.6, 35], [14.6, 40.5], [12.6, 41.3], [11, 38], [8.5, 33.5], [5, 31.5], [2.8, 32.5]]

function sgBody() {
  const left = [...SG_RIGHT].reverse().map(([x, y]) => [-x, y] as Pt)
  return splineShape([0, 0], SG_RIGHT, [-2.8, 32.5], [...left.slice(1), [0, 0]])
}
function sgGuard() {
  return splineShape([2.8, 32.4], [[6.2, 30.5], [8.2, 26.5], [7, 22], [3, 20.2], [-2.5, 21], [-6.5, 25], [-8.3, 29], [-6.2, 31.8], [-2.8, 32.4]], null, [])
}
function sgHead(nut: number) {
  return splineShape([-2.2, nut - 1], [[-3.6, nut + 4], [-4.6, nut + 11], [-4.4, nut + 17.5], [-1.5, nut + 16.8], [0, nut + 18.5], [1.5, nut + 16.8], [4.4, nut + 17.5], [4.6, nut + 11], [3.6, nut + 4], [2.2, nut - 1]], null, [])
}

export function GuitarSG({ h, d, color, color2 }: { w: number; h: number; d: number; color: string; color2: string }) {
  const nut = 79
  const spec = useMemo<GuitarSpec>(
    () => ({ body: sgBody(), guard: sgGuard(), head: sgHead(nut), bodyT: 3.6, neckJoin: 30, nut, scale: 62.9, neckBack: '#4a2516' }),
    [],
  )
  const s = h / 0.99 / 100 // cm → m, auf Möbelhöhe skaliert
  const wallGap = Math.max(1.5, d * 100 - 6)
  const top = spec.bodyT
  return (
    <group scale={[s, s, 0.01]} position={[0, 0, -d / 2]}>
      <GuitarBase spec={spec} color={color} guardColor={color2} wallGap={wallGap}>
        {/* 2 Humbucker */}
        {[26.5, 16.5].map((y) => (
          <group key={y}>
            <Box p={[0, y, top + 0.6]} s={[7.2, 3.9, 0.9]} color={CHROME} metal={0.85} rough={0.25} />
            <Box p={[0, y, top + 0.25]} s={[8.2, 4.8, 0.4]} color="#111" />
          </group>
        ))}
        {/* Steg + Saitenhalter */}
        <Box p={[0, 12.5, top + 0.9]} s={[7, 1, 1]} color={CHROME} metal={0.85} rough={0.25} />
        <Box p={[0, 8, top + 0.6]} s={[7.5, 1.1, 0.9]} color={CHROME} metal={0.85} rough={0.25} />
        {/* 4 Regler + Schalter */}
        {[[6.5, 9], [10, 11], [7.5, 4.5], [11, 6.5]].map(([x, y], i) => (
          <Knob key={i} x={x} y={y} z={top} color="#1a1a1a" />
        ))}
        <Knob x={-9.5} y={30} z={top} r={0.5} color={CHROME} />
        {/* Mechaniken 3+3 */}
        {[-1, 1].map((sx) =>
          [4, 9, 14].map((dy) => (
            <mesh key={`${sx}${dy}`} position={[sx * 5.3, nut + dy, top - 0.3]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.45, 0.45, 2.2, 10]} />
              <meshStandardMaterial color={CHROME} metalness={0.85} roughness={0.25} />
            </mesh>
          )),
        )}
      </GuitarBase>
    </group>
  )
}

// ---------- Fender-Stratocaster-Form ----------
const ST_RIGHT: Pt[] = [[9, 0.6], [15, 4.5], [16.2, 11], [15, 17], [12.6, 22], [13.2, 27], [15, 32], [14.5, 37], [12, 39.2], [10, 36], [7, 31], [3, 31], [2.8, 33]]
const ST_LEFT: Pt[] = [[-3, 31], [-6.5, 32], [-9, 36], [-10.8, 42], [-12.8, 44.8], [-14.6, 42], [-15.3, 36], [-13.6, 28], [-12.8, 22], [-15.2, 17], [-16.3, 11], [-15, 4.5], [-9, 0.6], [0, 0]]

function stBody() {
  return splineShape([0, 0], ST_RIGHT, [-2.8, 33], ST_LEFT)
}
function stGuard() {
  return splineShape([2.8, 33], [[6.5, 31], [9.5, 27.5], [10.8, 22], [11.6, 15.5], [9.2, 9.5], [5, 7.2], [0, 8.4], [-6, 10.2], [-10.2, 14.5], [-11.6, 20.5], [-10.4, 27.5], [-7, 31.2], [-2.8, 33]], null, [])
}
function stHead(nut: number) {
  // Kopfplatte mit 6 Mechaniken in einer Reihe (zur Bass-Seite = links in Vorderansicht)
  return splineShape([2.1, nut - 1], [[2.6, nut + 4], [2.2, nut + 10], [1.2, nut + 16], [-1.2, nut + 19.5], [-4.4, nut + 19], [-5.6, nut + 16.5], [-4.6, nut + 13], [-3.4, nut + 7], [-2.6, nut + 2], [-2.1, nut - 1]], null, [])
}

export function GuitarStrat({ h, d, color, color2 }: { w: number; h: number; d: number; color: string; color2: string }) {
  const nut = 79
  const spec = useMemo<GuitarSpec>(
    () => ({ body: stBody(), guard: stGuard(), head: stHead(nut), bodyT: 4.4, neckJoin: 31, nut, scale: 64.8, neckBack: MAPLE, headColor: MAPLE }),
    [],
  )
  const s = h / 0.99 / 100
  const wallGap = Math.max(1.5, d * 100 - 7)
  const top = spec.bodyT
  return (
    <group scale={[s, s, 0.01]} position={[0, 0, -d / 2]}>
      <GuitarBase spec={spec} color={color} guardColor={color2} wallGap={wallGap}>
        {/* 3 Single-Coils (Steg-Pickup schräg) */}
        {[[26.5, 0], [21.5, 0], [15.2, 0.18]].map(([y, a], i) => (
          <mesh key={i} position={[0, y, top + 0.55]} rotation-z={a} castShadow>
            <boxGeometry args={[7, 1.8, 0.8]} />
            <meshStandardMaterial color="#f4f1ea" roughness={0.4} />
          </mesh>
        ))}
        {/* Tremolo-Steg */}
        <Box p={[0, 13.5, top + 0.5]} s={[7, 1.4, 0.8]} color={CHROME} metal={0.85} rough={0.25} />
        <Box p={[0, 11.2, top + 0.3]} s={[7.4, 4, 0.3]} color={CHROME} metal={0.85} rough={0.25} />
        {/* 3 Regler + Schalter */}
        {[[6.8, 13], [8.9, 9.8], [10.4, 6.4]].map(([x, y], i) => (
          <Knob key={i} x={x} y={y} z={top + 0.25} color="#f4f1ea" />
        ))}
        <Box p={[8.2, 17, top + 0.6]} s={[0.6, 2.2, 0.8]} color="#f4f1ea" />
        {/* Mechaniken in einer Reihe */}
        {Array.from({ length: 6 }, (_, i) => {
          const y = nut + 2.8 + i * 2.7
          const x = -0.6 - i * 0.55
          return (
            <group key={i}>
              <mesh position={[x, y, top + 0.6]} rotation-x={Math.PI / 2}>
                <cylinderGeometry args={[0.45, 0.5, 1.2, 10]} />
                <meshStandardMaterial color={CHROME} metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh position={[x - 3.6, y, top - 0.3]} rotation-z={Math.PI / 2}>
                <cylinderGeometry args={[0.45, 0.45, 2, 10]} />
                <meshStandardMaterial color={CHROME} metalness={0.85} roughness={0.25} />
              </mesh>
            </group>
          )
        })}
      </GuitarBase>
    </group>
  )
}

// ---------- Kompakter Gitarrenverstärker (Combo) ----------
export function Amp({ w, d, h, color, color2 }: { w: number; d: number; h: number; color: string; color2: string }) {
  const panelH = 0.055
  const grilleTop = h - panelH - 0.025
  const grilleBot = 0.03
  const gw = w - 0.05
  const gh = grilleTop - grilleBot
  const grilleTex = useMemo(() => {
    const S = 128
    const cv = document.createElement('canvas')
    cv.width = cv.height = S
    const ctx = cv.getContext('2d')!
    ctx.fillStyle = '#262626'
    ctx.fillRect(0, 0, S, S)
    for (let i = 0; i < S; i += 4) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)'
      ctx.fillRect(i, 0, 1, S)
      ctx.fillRect(0, i, S, 1)
    }
    const t = new THREE.CanvasTexture(cv)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(4, 4)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  const fz = d / 2
  return (
    <>
      {/* Gehäuse mit Tolex */}
      <RoundedBox args={[w, h - 0.012, d]} radius={0.012} smoothness={3} position={[0, h / 2 + 0.006, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.85} />
      </RoundedBox>
      {/* Bespannung */}
      <mesh position={[0, grilleBot + gh / 2, fz + 0.002]}>
        <planeGeometry args={[gw, gh]} />
        <meshStandardMaterial map={grilleTex} roughness={0.95} />
      </mesh>
      {/* goldene Einfassung */}
      {[
        [0, grilleTop, gw + 0.006, 0.005],
        [0, grilleBot, gw + 0.006, 0.005],
        [-gw / 2, grilleBot + gh / 2, 0.005, gh],
        [gw / 2, grilleBot + gh / 2, 0.005, gh],
      ].map(([x, y, bw, bh], i) => (
        <mesh key={i} position={[x, y, fz + 0.004]}>
          <boxGeometry args={[bw, bh, 0.004]} />
          <meshStandardMaterial color={color2} metalness={0.7} roughness={0.3} />
        </mesh>
      ))}
      {/* Schriftzug-Platte (ohne Logo) */}
      <mesh position={[0, grilleTop - 0.04, fz + 0.004]}>
        <boxGeometry args={[w * 0.32, 0.03, 0.003]} />
        <meshStandardMaterial color="#f2efe6" roughness={0.4} />
      </mesh>
      {/* goldenes Bedienfeld oben vorne */}
      <mesh position={[0, h - panelH / 2 - 0.012, fz + 0.002]}>
        <boxGeometry args={[w - 0.03, panelH, 0.004]} />
        <meshStandardMaterial color={color2} metalness={0.75} roughness={0.28} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={`k${i}`} position={[-w / 2 + 0.06 + i * ((w - 0.1) / 7), h - panelH / 2 - 0.012, fz + 0.012]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.008, 0.009, 0.014, 16]} />
          <meshStandardMaterial color="#111" roughness={0.35} />
        </mesh>
      ))}
      {/* Klinkenbuchse */}
      <mesh position={[w / 2 - 0.03, h - panelH / 2 - 0.012, fz + 0.008]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.006, 0.006, 0.01, 12]} />
        <meshStandardMaterial color="#c9c9c9" metalness={0.8} roughness={0.25} />
      </mesh>
      {/* Tragegriff */}
      <mesh position={[0, h + 0.006, 0]}>
        <boxGeometry args={[w * 0.4, 0.012, 0.03]} />
        <meshStandardMaterial color="#111" roughness={0.6} />
      </mesh>
    </>
  )
}
