import { RoundedBox } from '@react-three/drei'
import { useMemo } from 'react'
import * as THREE from 'three'
import type { Finish, Item, RugPattern } from '../types'
import { rugTexture } from '../rugs'
import { dartTexture, quiltTexture } from '../textures'
import { Amp, GuitarSG, GuitarStrat } from './instruments'
import { schrankTueren } from '../catalog'

// Alle Modelle: Ursprung unten mittig, Breite entlang x, Tiefe entlang z (Vorderseite = +z), Maße in Metern.

type MatProps = { color: string; rough?: number; metal?: number; emissive?: string; ei?: number; opacity?: number; finish?: Finish }

function Mat({ color, rough = 0.75, metal = 0, emissive, ei = 0, opacity, finish }: MatProps) {
  if (finish === 'leder')
    return <meshPhysicalMaterial color={color} roughness={0.42} clearcoat={0.35} clearcoatRoughness={0.45} />
  if (finish === 'samt')
    return <meshPhysicalMaterial color={color} roughness={1} sheen={1} sheenRoughness={0.45} sheenColor={new THREE.Color(color).offsetHSL(0, -0.05, 0.18)} />
  return (
    <meshStandardMaterial
      color={color}
      roughness={rough}
      metalness={metal}
      emissive={emissive ?? '#000'}
      emissiveIntensity={ei}
      transparent={opacity !== undefined}
      opacity={opacity ?? 1}
    />
  )
}

type V3 = [number, number, number]

/** Quader: pos = Mittelpunkt */
function B({ p, s, ...m }: { p: V3; s: V3 } & MatProps) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <Mat {...m} />
    </mesh>
  )
}

/** Abgerundeter Quader */
function R({ p, s, r = 0.03, ...m }: { p: V3; s: V3; r?: number } & MatProps) {
  const rr = Math.max(0.002, Math.min(r, s[0] / 2.01, s[1] / 2.01, s[2] / 2.01))
  return (
    <RoundedBox position={p} args={s} radius={rr} smoothness={3} castShadow receiveShadow>
      <Mat {...m} />
    </RoundedBox>
  )
}

function Cyl({ p, r, h, rTop, seg = 24, ...m }: { p: V3; r: number; h: number; rTop?: number; seg?: number } & MatProps) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <cylinderGeometry args={[rTop ?? r, r, h, seg]} />
      <Mat {...m} />
    </mesh>
  )
}

function Legs({ w, d, h, inset = 0.05, r = 0.018, color }: { w: number; d: number; h: number; inset?: number; r?: number; color: string }) {
  const xs = [-w / 2 + inset, w / 2 - inset]
  const zs = [-d / 2 + inset, d / 2 - inset]
  return (
    <>
      {xs.flatMap((x) => zs.map((z) => <Cyl key={`${x}${z}`} p={[x, h / 2, z]} r={r} h={h} color={color} rough={0.5} metal={0.2} />))}
    </>
  )
}

function Handle({ p, color, vertical = false, size = 0.12 }: { p: V3; color: string; vertical?: boolean; size?: number }) {
  return <B p={p} s={vertical ? [0.012, size, 0.02] : [size, 0.012, 0.02]} color={color} rough={0.3} metal={0.6} />
}

function useImageTexture(src?: string) {
  return useMemo(() => {
    if (!src) return null
    const t = new THREE.TextureLoader().load(src)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [src])
}

export function Model({ it, evening }: { it: Item; evening: boolean }) {
  const w = it.w / 100, d = it.d / 100, h = it.h / 100
  const c = it.color, c2 = it.color2
  switch (it.type) {
    case 'sofa':
      return <Sofa w={w} d={d} h={h} c={c} c2={c2} seats={it.seats} f={it.finish} />
    case 'ecksofa':
      return <CornerSofa w={w} d={d} h={h} c={c} c2={c2} seats={it.seats} f={it.finish} />
    case 'bodensofa':
      return <FloorCornerSofa w={w} d={d} h={h} c={c} c2={c2} f={it.finish} />
    case 'sessel':
      return <Sofa w={w} d={d} h={h} c={c} c2={c2} seats={1} f={it.finish} />
    case 'bett':
      return <Bed w={w} d={d} h={h} c={c} c2={c2} />
    case 'couchtisch':
    case 'esstisch':
    case 'schreibtisch':
      return (
        <>
          <R p={[0, h - 0.015, 0]} s={[w, 0.03, d]} r={0.008} color={c} rough={0.6} />
          <Legs w={w} d={d} h={h - 0.03} inset={0.06} color={c2} />
        </>
      )
    case 'bartisch':
      return <SledTable w={w} d={d} h={h} c={c} c2={c2} />
    case 'esstisch_rund':
    case 'bistrotisch':
      return (
        <>
          <Cyl p={[0, h - 0.015, 0]} r={w / 2} h={0.03} seg={48} color={c} rough={0.6} />
          <Cyl p={[0, (h - 0.03) / 2, 0]} r={0.035} h={h - 0.03} color={c2} rough={0.4} metal={0.3} />
          <Cyl p={[0, 0.01, 0]} r={Math.min(w, d) * 0.25} h={0.02} color={c2} rough={0.4} metal={0.3} />
        </>
      )
    case 'barhocker':
      return <BarStool w={w} d={d} h={h} c={c} c2={c2} />
    case 'stuhl':
      return (
        <>
          <R p={[0, 0.46, 0.02]} s={[w, 0.04, d * 0.85]} r={0.01} color={c} />
          <R p={[0, (0.48 + h) / 2, -d / 2 + 0.03]} s={[w, h - 0.48, 0.03]} r={0.01} color={c} />
          <Legs w={w} d={d * 0.9} h={0.44} inset={0.03} r={0.013} color={c2} />
        </>
      )
    case 'buerostuhl':
      return (
        <>
          <R p={[0, 0.48, 0]} s={[w * 0.75, 0.08, d * 0.7]} r={0.03} color={c} />
          <R p={[0, (0.55 + h) / 2, -d * 0.33]} s={[w * 0.7, h - 0.58, 0.06]} r={0.03} color={c} />
          <Cyl p={[0, 0.25, 0]} r={0.025} h={0.42} color={c2} metal={0.6} rough={0.3} />
          {[0, 72, 144, 216, 288].map((a) => (
            <B key={a} p={[Math.sin((a * Math.PI) / 180) * w * 0.2, 0.04, Math.cos((a * Math.PI) / 180) * w * 0.2]} s={[0.03, 0.03, 0.03]} color={c2} />
          ))}
          <Cyl p={[0, 0.04, 0]} r={w * 0.42} h={0.025} seg={5} color={c2} metal={0.5} rough={0.4} />
        </>
      )
    case 'schrank':
      return <Cabinet w={w} d={d} h={h} c={c} c2={c2} doors={schrankTueren(w * 100)} legs={0.03} mirrors={it.mirrors} />
    case 'kommode':
    case 'nachttisch':
      return <Drawers w={w} d={d} h={h} c={c} c2={c2} top={it.color3} />
    case 'lowboard':
      return <Cabinet w={w} d={d} h={h} c={c} c2={c2} doors={Math.max(2, Math.round(w / 0.6))} legs={0.12} handles={false} />
    case 'unterschrank':
      return <Kitchen w={w} d={d} h={h} c={c} c2={c2} sink={false} hob={false} />
    case 'spuelenschrank':
      return <Kitchen w={w} d={d} h={h} c={c} c2={c2} sink hob={false} sinkX={0} />
    case 'kochfeldschrank':
      return <Kitchen w={w} d={d} h={h} c={c} c2={c2} sink={false} hob hobX={0} />
    case 'schubladenschrank':
      return <KitchenDrawers w={w} d={d} h={h} c={c} c2={c2} />
    case 'kuechenzeile':
      return <Kitchen w={w} d={d} h={h} c={c} c2={c2} sink hob={w > 1.2} />
    case 'oberschrank':
      return <Cabinet w={w} d={d} h={h} c={c} c2={c2} doors={Math.max(1, Math.round(w / 0.5))} legs={0} handlesLow />
    case 'kuehlschrank':
      return (
        <>
          <R p={[0, h / 2, 0]} s={[w, h, d]} r={0.02} color={c} rough={0.35} metal={0.1} />
          <B p={[0, h * 0.62, d / 2 + 0.001]} s={[w * 0.98, 0.006, 0.004]} color="#999" />
          <Handle p={[w / 2 - 0.05, h * 0.78, d / 2 + 0.015]} vertical size={0.3} color={c2} />
          <Handle p={[w / 2 - 0.05, h * 0.45, d / 2 + 0.015]} vertical size={0.25} color={c2} />
        </>
      )
    case 'regal_industrial':
      return <IndustrialShelf w={w} d={d} h={h} c={c} c2={c2} />
    case 'regal':
      return <Shelf w={w} d={d} h={h} c={c} />
    case 'tv':
      return (
        <>
          <R p={[0, h / 2 + 0.06, 0]} s={[w, h - 0.06, 0.035]} r={0.006} color="#0c0c0c" rough={0.15} metal={0.4} />
          <B p={[0, h / 2 + 0.06, 0.0185]} s={[w * 0.97, (h - 0.06) * 0.94, 0.002]} color={evening ? '#1d2a3a' : '#111418'} rough={0.08} emissive="#20344a" ei={evening ? 0.6 : 0} />
          <B p={[0, 0.03, 0]} s={[0.04, 0.06, 0.04]} color={c2} />
          <B p={[0, 0.005, 0]} s={[w * 0.35, 0.01, d * 0.8]} color={c2} metal={0.5} rough={0.3} />
        </>
      )
    case 'teppich':
      if (it.pattern === 'foto' && it.image) return <PhotoRug w={w} d={d} c={c} image={it.image} />
      if (it.pattern && it.pattern !== 'uni' && it.pattern !== 'foto') return <PatternRug w={w} d={d} c={c} c2={c2} pattern={it.pattern} />
      return <R p={[0, 0.005, 0]} s={[w, 0.01, d]} r={0.004} color={c} rough={1} />
    case 'pflanze':
      return <Plant w={w} d={d} h={h} c={c} c2={c2} />
    case 'stehlampe':
      return (
        <>
          <Cyl p={[0, 0.012, 0]} r={Math.min(w, d) * 0.4} h={0.024} color={c2} metal={0.6} rough={0.3} />
          <Cyl p={[0, h / 2, 0]} r={0.012} h={h} color={c2} metal={0.6} rough={0.3} />
          <Cyl p={[0, h - 0.13, 0]} r={Math.min(w, d) / 2} rTop={Math.min(w, d) * 0.36} h={0.28} color={c} rough={0.9} emissive="#ffcf87" ei={evening ? 1.4 : 0} opacity={0.96} />
          {evening && <pointLight position={[0, h - 0.2, 0]} intensity={2.2} distance={5} decay={1.6} color="#ffc98a" />}
        </>
      )
    case 'tischlampe':
      return (
        <>
          <Cyl p={[0, 0.1, 0]} r={Math.min(w, d) * 0.22} rTop={Math.min(w, d) * 0.12} h={0.2} color={c2} rough={0.4} />
          <Cyl p={[0, h - 0.1, 0]} r={Math.min(w, d) / 2} rTop={Math.min(w, d) * 0.38} h={0.2} color={c} rough={0.9} emissive="#ffcf87" ei={evening ? 1.4 : 0} />
          {evening && <pointLight position={[0, h - 0.1, 0]} intensity={1} distance={3} decay={1.6} color="#ffc98a" />}
        </>
      )
    case 'bild':
      return <Picture w={w} d={d} h={h} c={c} c2={c2} image={it.image} />
    case 'gitarre_sg':
      return <GuitarSG w={w} d={d} h={h} color={c} color2={c2} />
    case 'gitarre_strat':
      return <GuitarStrat w={w} d={d} h={h} color={c} color2={c2} />
    case 'verstaerker':
      return <Amp w={w} d={d} h={h} color={c} color2={c2} />
    case 'dartscheibe':
      return <Dartboard w={w} d={d} h={h} c2={c2} evening={evening} />
    case 'wandregal':
      return <B p={[0, h / 2, 0]} s={[w, Math.max(h, 0.02), d]} color={c} rough={0.6} />
    case 'spiegel_rund': {
      // Runder Wandspiegel: schmaler Rahmen (Farbe 2), Spiegelfläche nach vorne
      const r = Math.min(w, h) / 2, t = Math.max(d, 0.02)
      return (
        <group position={[0, h / 2, 0]} rotation-x={Math.PI / 2}>
          <mesh castShadow>
            <cylinderGeometry args={[r, r, t, 64]} />
            <Mat color={c2} rough={0.4} metal={0.5} />
          </mesh>
          <mesh position={[0, t / 2 + 0.001, 0]}>
            <cylinderGeometry args={[r - 0.015, r - 0.015, 0.002, 64]} />
            {/* nicht voll metallisch – sonst spiegelt die Fläche nur die dunkle Szenen-Umgebung */}
            <Mat color="#dfe8ec" rough={0.12} metal={0.35} />
          </mesh>
        </group>
      )
    }
    case 'spiegel':
      return (
        <>
          <B p={[0, h / 2, 0]} s={[w, h, Math.max(d, 0.02)]} color={c2} rough={0.5} />
          {/* nicht voll metallisch – sonst spiegelt die Fläche nur die dunkle Szenen-Umgebung und wirkt schwarz */}
          <B p={[0, h / 2, Math.max(d, 0.02) / 2 + 0.001]} s={[w - 0.03, h - 0.03, 0.002]} color="#dfe8ec" rough={0.12} metal={0.35} />
        </>
      )
    case 'dusche':
      return (
        <>
          <B p={[0, 0.03, 0]} s={[w, 0.06, d]} color={c} rough={0.25} />
          <B p={[0, h / 2, d / 2 - 0.005]} s={[w, h - 0.06, 0.008]} color="#d8ecf2" rough={0.05} opacity={0.25} />
          <B p={[w / 2 - 0.005, h / 2, 0]} s={[0.008, h - 0.06, d]} color="#d8ecf2" rough={0.05} opacity={0.25} />
          <Cyl p={[-w / 4, h - 0.05, -d / 2 + 0.15]} r={0.1} h={0.015} color={c2} metal={0.9} rough={0.2} />
          <B p={[-w / 4, h - 0.04, -d / 2 + 0.07]} s={[0.02, 0.02, 0.14]} color={c2} metal={0.9} rough={0.2} />
        </>
      )
    case 'dusche_bodentief':
      // Bodengleiche Walk-in-Dusche: Fliesenfläche auf Bodenniveau, Rinne hinten, Glaswand rechts (lokal +x)
      return (
        <>
          <B p={[0, 0.004, 0]} s={[w, 0.008, d]} color={c} rough={0.35} />
          <B p={[0, 0.0085, -d / 2 + 0.06]} s={[w * 0.75, 0.002, 0.05]} color={c2} metal={0.9} rough={0.3} />
          <B p={[w / 2 - 0.005, h / 2 + 0.01, 0]} s={[0.008, h - 0.02, d]} color="#d8ecf2" rough={0.05} opacity={0.25} />
          <B p={[w / 2 - 0.005, h - 0.005, 0]} s={[0.012, 0.012, d]} color={c2} metal={0.9} rough={0.2} />
          <Cyl p={[0, h - 0.05, -d / 2 + 0.2]} r={0.13} h={0.012} color={c2} metal={0.9} rough={0.2} />
          <B p={[0, h - 0.04, -d / 2 + 0.1]} s={[0.02, 0.02, 0.2]} color={c2} metal={0.9} rough={0.2} />
          <B p={[-w / 4, 1.05, -d / 2 + 0.03]} s={[0.07, 0.12, 0.05]} color={c2} metal={0.9} rough={0.2} />
        </>
      )
    case 'badewanne':
      return (
        <>
          <R p={[0, h / 2, 0]} s={[w, h, d]} r={0.04} color={c} rough={0.2} />
          <R p={[0, h - 0.005, 0]} s={[w - 0.12, 0.012, d - 0.12]} r={0.005} color={c2} rough={0.1} />
        </>
      )
    case 'wc':
      return (
        <>
          <R p={[0, h * 0.85, -d / 2 + 0.08]} s={[w, h * 0.3, 0.16]} r={0.02} color={c} rough={0.2} />
          <mesh position={[0, 0.2, 0.06]} scale={[w / 2, 0.2, d * 0.38]} castShadow>
            <cylinderGeometry args={[1, 0.7, 2, 32]} />
            <Mat color={c} rough={0.2} />
          </mesh>
          <mesh position={[0, 0.41, 0.06]} scale={[w / 2, 0.02, d * 0.38]}>
            <cylinderGeometry args={[1, 1, 1, 32]} />
            <Mat color={c2} rough={0.3} />
          </mesh>
        </>
      )
    case 'waschtisch':
      return (
        <>
          <Cabinet w={w} d={d} h={h - 0.12} c={c2} c2="#999" doors={Math.max(1, Math.round(w / 0.5))} legs={0} handlesLow={false} yOffset={0} />
          <R p={[0, h - 0.06, 0]} s={[w, 0.12, d]} r={0.02} color={c} rough={0.2} />
          <R p={[0, h - 0.005, 0.02]} s={[w * 0.6, 0.012, d * 0.55]} r={0.005} color="#e3e8ea" rough={0.1} />
          <Cyl p={[0, h + 0.08, -d / 2 + 0.08]} r={0.015} h={0.16} color="#aaa" metal={0.9} rough={0.2} />
        </>
      )
    case 'waschmaschine':
      return (
        <>
          <R p={[0, h / 2, 0]} s={[w, h, d]} r={0.015} color={c} rough={0.4} />
          <mesh position={[0, h * 0.45, d / 2 + 0.01]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[w * 0.28, 0.025, 12, 40]} />
            <Mat color="#c9c9c9" metal={0.7} rough={0.3} />
          </mesh>
          <mesh position={[0, h * 0.45, d / 2 + 0.005]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[w * 0.26, w * 0.26, 0.01, 40]} />
            <Mat color={c2} rough={0.1} opacity={0.85} />
          </mesh>
          <B p={[0, h - 0.06, d / 2 + 0.002]} s={[w * 0.9, 0.08, 0.004]} color="#ddd" />
        </>
      )
    case 'heizkoerper':
      return <Radiator w={w} d={d} h={h} c={c} c2={c2} />
    case 'zylinder':
      return (
        <mesh position={[0, h / 2, 0]} scale={[w / 2, 1, d / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[1, 1, h, 40]} />
          <Mat color={c} />
        </mesh>
      )
    case 'fotobox':
      return <PhotoBox w={w} d={d} h={h} c={c} image={it.image} />
    default:
      return <R p={[0, h / 2, 0]} s={[w, h, d]} r={0.01} color={c} />
  }
}

type P = { w: number; d: number; h: number; c: string; c2: string }

function Sofa({ w, d, h, c, c2, seats, f }: P & { seats?: number; f?: Finish }) {
  const legH = 0.08
  const arm = Math.min(0.2, w * 0.14)
  const back = Math.min(0.22, d * 0.25)
  const seatTop = 0.44
  const n = Math.max(1, Math.round(seats ?? (w - 2 * arm > 1.45 ? 3 : 2)))
  const cw = (w - 2 * arm) / n
  return (
    <>
      <R p={[0, legH + (seatTop - 0.12 - legH) / 2, 0]} s={[w, seatTop - 0.12 - legH, d]} r={0.03} color={c} rough={0.95} finish={f} />
      {Array.from({ length: n }, (_, i) => (
        <R key={i} p={[-w / 2 + arm + cw * (i + 0.5), seatTop - 0.06, back / 2]} s={[cw - 0.008, 0.13, d - back]} r={0.05} color={c} rough={0.95} finish={f} />
      ))}
      <R p={[0, (legH + h) / 2, -d / 2 + back / 2]} s={[w - 2 * arm + 0.02, h - legH, back]} r={0.06} color={c} rough={0.95} finish={f} />
      {Array.from({ length: n }, (_, i) => (
        <R key={`b${i}`} p={[-w / 2 + arm + cw * (i + 0.5), seatTop + (h - seatTop) * 0.45, -d / 2 + back + 0.06]} s={[cw - 0.04, (h - seatTop) * 0.8, 0.12]} r={0.05} color={c} rough={0.95} finish={f} />
      ))}
      {[-1, 1].map((sx) => (
        <R key={sx} p={[sx * (w / 2 - arm / 2), (legH + seatTop + 0.14) / 2, 0]} s={[arm, seatTop + 0.14 - legH, d]} r={0.06} color={c} rough={0.95} finish={f} />
      ))}
      <Legs w={w} d={d} h={legH} inset={0.06} r={0.016} color={c2} />
    </>
  )
}

function CornerSofa({ w, d, h, c, c2, seats, f }: P & { seats?: number; f?: Finish }) {
  // L-Form: Hauptteil entlang der Breite, Ottomane rechts nach vorne
  const depth = Math.min(0.95, d * 0.55)
  return (
    <>
      <group position={[0, 0, -d / 2 + depth / 2]}>
        <Sofa w={w} d={depth} h={h} c={c} c2={c2} seats={seats} f={f} />
      </group>
      <group position={[w / 2 - depth / 2, 0, depth / 2 + (d - depth) / 2 - 0.0]}>
        <R p={[0, 0.2, -0.0]} s={[depth, 0.24, d - depth]} r={0.04} color={c} rough={0.95} finish={f} />
        <R p={[0, 0.38, 0]} s={[depth - 0.02, 0.13, d - depth - 0.01]} r={0.05} color={c} rough={0.95} finish={f} />
        <Legs w={depth} d={d - depth} h={0.08} inset={0.06} r={0.016} color={c2} />
      </group>
    </>
  )
}

/**
 * Niedriges Modul-Ecksofa ohne Füße (z. B. „Lazy L“): je Modul zwei gestapelte Sitzpolster,
 * Rückenkissen an der Rück- und der rechten Außenseite, vorne rechts eine Armlehne mit Metallbügel (Farbe 2).
 */
function FloorCornerSofa({ w, d, h, c, c2, f }: P & { f?: Finish }) {
  const dep = Math.min(1, w / 2, d / 2) // Tiefe eines Sitzmoduls
  const seat = Math.min(0.4, h * 0.6) // Sitzhöhe = zwei Polsterlagen
  const layer = seat / 2
  const bt = Math.min(0.2, dep * 0.25) // Tiefe der Rückenkissen
  const ar = Math.min(0.24, dep * 0.3) // Tiefe der Armlehne
  const backH = h - seat
  const nW = Math.max(1, Math.round(w / dep)), mw = w / nW
  const rest = d - dep, nD = Math.max(1, Math.round(rest / dep)), md = rest / nD
  const mods = [
    ...Array.from({ length: nW }, (_, i) => ({ x: -w / 2 + mw * (i + 0.5), z: -d / 2 + dep / 2, sx: mw, sz: dep })),
    ...Array.from({ length: nD }, (_, j) => ({ x: w / 2 - dep / 2, z: -d / 2 + dep + md * (j + 0.5), sx: dep, sz: md })),
  ]
  const sideL = d - bt - ar, nS = Math.max(1, Math.round(sideL / dep)), sl = sideL / nS
  const fz0 = d / 2 - 0.03, fz1 = d / 2 - 0.03 - Math.min(0.3, ar + 0.08), fh = h - 0.06 // Metallbügel
  const bar = (p: V3, s: V3, k: string) => <R key={k} p={p} s={s} r={0.004} color={c2} rough={0.35} metal={0.7} />
  const fx = w / 2 + 0.012
  return (
    <>
      {mods.flatMap((m, i) =>
        [0, 1].map((k) => <R key={`m${i}${k}`} p={[m.x, layer * (k + 0.5), m.z]} s={[m.sx - 0.012, layer - 0.01, m.sz - 0.012]} r={0.06} color={c} rough={1} finish={f} />),
      )}
      {Array.from({ length: nW }, (_, i) => (
        <R key={`b${i}`} p={[-w / 2 + mw * (i + 0.5), seat + backH / 2, -d / 2 + bt / 2]} s={[mw - 0.015, backH - 0.01, bt]} r={0.07} color={c} rough={1} finish={f} />
      ))}
      {Array.from({ length: nS }, (_, j) => (
        <R key={`s${j}`} p={[w / 2 - bt / 2, seat + backH / 2, -d / 2 + bt + sl * (j + 0.5)]} s={[bt, backH - 0.01, sl - 0.015]} r={0.07} color={c} rough={1} finish={f} />
      ))}
      <R p={[w / 2 - dep / 2, seat + backH / 2, d / 2 - ar / 2]} s={[dep - 0.012, backH - 0.01, ar]} r={0.08} color={c} rough={1} finish={f} />
      {bar([fx, fh / 2, fz0], [0.02, fh, 0.02], 'f0')}
      {bar([fx, fh / 2, fz1], [0.02, fh, 0.02], 'f1')}
      {bar([fx, fh, (fz0 + fz1) / 2], [0.02, 0.02, fz0 - fz1 + 0.02], 'f2')}
    </>
  )
}

function Bed({ w, d, h, c, c2 }: P) {
  const frameH = 0.32
  const head = 0.07
  return (
    <>
      <R p={[0, frameH / 2 + 0.03, head / 2]} s={[w, frameH - 0.06 + 0.0, d - head]} r={0.02} color={c2} rough={0.85} />
      <Legs w={w} d={d - head} h={0.06} inset={0.08} color="#3a2e25" />
      <R p={[0, h / 2, -d / 2 + head / 2]} s={[w, h, head]} r={0.025} color={c2} rough={0.9} />
      <R p={[0, frameH + 0.09, head / 2]} s={[w - 0.06, 0.2, d - head - 0.04]} r={0.05} color="#F7F6F2" rough={0.9} />
      {(w > 1.2 ? [-w / 4, w / 4] : [0]).map((x) => (
        <R key={x} p={[x, frameH + 0.24, -d / 2 + head + 0.22]} s={[Math.min(0.75, w / 2 - 0.1), 0.13, 0.4]} r={0.06} color="#FBFAF7" rough={0.95} />
      ))}
      <R p={[0, frameH + 0.21, d * 0.12]} s={[w - 0.02, 0.07, d * 0.66]} r={0.035} color={c} rough={0.95} />
    </>
  )
}

function Cabinet({ w, d, h, c, c2, doors, legs, handles = true, handlesLow = false, yOffset = 0, mirrors }: P & { doors: number; legs: number; handles?: boolean; handlesLow?: boolean; yOffset?: number; mirrors?: number[] }) {
  const bodyH = h - legs
  const dw = w / doors
  return (
    <group position={[0, yOffset, 0]}>
      <R p={[0, legs + bodyH / 2, 0]} s={[w, bodyH, d]} r={0.006} color={c} rough={0.6} />
      {mirrors
        ?.filter((i) => i >= 0 && i < doors)
        .map((i) => (
          // Spiegelfläche auf der Tür, wie beim runden Wandspiegel nicht voll metallisch
          <B key={`m${i}`} p={[-w / 2 + dw * (i + 0.5), legs + bodyH / 2, d / 2 + 0.0015]} s={[dw - 0.03, bodyH - 0.05, 0.002]} color="#dfe8ec" rough={0.12} metal={0.35} />
        ))}
      {Array.from({ length: doors - 1 }, (_, i) => (
        <B key={i} p={[-w / 2 + dw * (i + 1), legs + bodyH / 2, d / 2 + 0.0005]} s={[0.004, bodyH - 0.01, 0.002]} color="#000" opacity={0.3} />
      ))}
      {handles &&
        Array.from({ length: doors }, (_, i) => {
          const right = i % 2 === 0
          const x = -w / 2 + dw * i + (right ? dw - 0.04 : 0.04)
          return <Handle key={`h${i}`} p={[x, legs + (handlesLow ? 0.06 : bodyH * 0.5), d / 2 + 0.012]} vertical size={handlesLow ? 0.08 : 0.16} color={c2} />
        })}
      {legs > 0 && <Legs w={w} d={d} h={legs} inset={0.04} r={0.015} color={c2} />}
    </group>
  )
}

function Drawers({ w, d, h, c, c2, top }: P & { top?: string }) {
  const legs = 0.08
  const plate = top ? 0.025 : 0 // eigene Deckplatte, leicht überstehend
  const bodyH = h - legs - plate
  const n = Math.max(2, Math.round(bodyH / 0.22))
  const dh = bodyH / n
  return (
    <>
      <R p={[0, legs + bodyH / 2, 0]} s={[w, bodyH, d]} r={0.008} color={c} rough={0.6} />
      {Array.from({ length: n - 1 }, (_, i) => (
        <B key={i} p={[0, legs + dh * (i + 1), d / 2 + 0.0005]} s={[w - 0.01, 0.004, 0.002]} color="#000" opacity={0.25} />
      ))}
      {Array.from({ length: n }, (_, i) => (
        <Handle key={`h${i}`} p={[0, legs + dh * (i + 0.5), d / 2 + 0.012]} size={Math.min(0.16, w * 0.3)} color={c2} />
      ))}
      {top && <R p={[0, h - plate / 2, 0]} s={[w + 0.01, plate, d + 0.01]} r={0.004} color={top} rough={0.45} />}
      <Legs w={w} d={d} h={legs} inset={0.05} r={0.015} color={c2} />
    </>
  )
}

/** Küchen-Schubladenschrank: Sockel, Schubladenfront und Arbeitsplatte wie die Küchenunterschränke */
function KitchenDrawers({ w, d, h, c, c2 }: P) {
  const plinth = 0.1
  const top = 0.04
  const bodyH = h - plinth - top
  const n = Math.max(2, Math.round(bodyH / 0.25))
  const dh = bodyH / n
  return (
    <>
      <B p={[0, plinth / 2, -0.03]} s={[w, plinth, d - 0.06]} color="#2f2f2f" />
      <B p={[0, plinth + bodyH / 2, 0]} s={[w, bodyH, d - 0.02]} color={c} rough={0.5} />
      {Array.from({ length: n - 1 }, (_, i) => (
        <B key={i} p={[0, plinth + dh * (i + 1), d / 2 - 0.009]} s={[w - 0.004, 0.004, 0.002]} color="#000" opacity={0.25} />
      ))}
      {Array.from({ length: n }, (_, i) => (
        <Handle key={`h${i}`} p={[0, plinth + dh * (i + 1) - 0.05, d / 2 + 0.002]} size={w * 0.5} color="#8c8c8c" />
      ))}
      <B p={[0, h - top / 2, 0.01]} s={[w + 0.01, top, d + 0.02]} color={c2} rough={0.45} />
    </>
  )
}

/** Küchenunterschränke; sinkX/hobX = Mitte von Spüle/Kochfeld (lokal, m), sonst links bzw. rechts am Ende */
function Kitchen({ w, d, h, c, c2, sink, hob, sinkX, hobX }: P & { sink: boolean; hob: boolean; sinkX?: number; hobX?: number }) {
  const sx = sinkX ?? -w / 2 + Math.min(0.45, w * 0.3)
  const hx = hobX ?? w / 2 - 0.4
  const plinth = 0.1
  const top = 0.04
  const bodyH = h - plinth - top
  const units = Math.max(1, Math.round(w / 0.6))
  const uw = w / units
  return (
    <>
      <B p={[0, plinth / 2, -0.03]} s={[w, plinth, d - 0.06]} color="#2f2f2f" />
      <B p={[0, plinth + bodyH / 2, 0]} s={[w, bodyH, d - 0.02]} color={c} rough={0.5} />
      {Array.from({ length: units - 1 }, (_, i) => (
        <B key={i} p={[-w / 2 + uw * (i + 1), plinth + bodyH / 2, d / 2 - 0.009]} s={[0.004, bodyH, 0.002]} color="#000" opacity={0.25} />
      ))}
      {Array.from({ length: units }, (_, i) => (
        <Handle key={`h${i}`} p={[-w / 2 + uw * (i + 0.5), plinth + bodyH - 0.05, d / 2 + 0.002]} size={uw * 0.5} color="#8c8c8c" />
      ))}
      <B p={[0, h - top / 2, 0.01]} s={[w + 0.01, top, d + 0.02]} color={c2} rough={0.45} />
      {sink && (
        <>
          <B p={[sx, h + 0.001, 0.02]} s={[Math.min(0.5, w - 0.08), 0.004, 0.4]} color="#b9bcbf" metal={0.9} rough={0.25} />
          <Cyl p={[sx, h + 0.14, -d / 2 + 0.08]} r={0.014} h={0.28} color="#c9c9c9" metal={0.9} rough={0.2} />
        </>
      )}
      {hob && (
        <>
          <B p={[hx, h + 0.003, 0.02]} s={[Math.min(0.58, w - 0.02), 0.006, 0.5]} color="#111" rough={0.1} />
          {[[-0.13, -0.11], [0.13, -0.11], [-0.13, 0.12], [0.13, 0.12]].map(([x, z]) => (
            <mesh key={`${x}${z}`} position={[hx + x, h + 0.0065, 0.02 + z]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.07, 0.08, 32]} />
              <meshStandardMaterial color="#555" />
            </mesh>
          ))}
        </>
      )}
    </>
  )
}

function Shelf({ w, d, h, c }: { w: number; d: number; h: number; c: string }) {
  const t = 0.02
  const n = Math.max(2, Math.round(h / 0.36))
  const books = ['#8a5a44', '#3d5a80', '#c9a27a', '#4f6b4a', '#d8afa4', '#2e2e2e', '#c99a4b']
  return (
    <>
      <B p={[-w / 2 + t / 2, h / 2, 0]} s={[t, h, d]} color={c} rough={0.6} />
      <B p={[w / 2 - t / 2, h / 2, 0]} s={[t, h, d]} color={c} rough={0.6} />
      <B p={[0, h / 2, -d / 2 + 0.005]} s={[w, h, 0.01]} color={c} rough={0.7} />
      {Array.from({ length: n + 1 }, (_, i) => (
        <B key={i} p={[0, Math.min(h - t / 2, t / 2 + (i * (h - t)) / n), 0]} s={[w - 2 * t, t, d]} color={c} rough={0.6} />
      ))}
      {/* ein paar Bücher als Deko */}
      {Array.from({ length: n - 1 }, (_, i) =>
        Array.from({ length: Math.floor((w - 0.1) / 0.05 * 0.5) }, (_, k) => {
          const bh = 0.2 + ((i * 7 + k * 13) % 6) * 0.015
          const x = -w / 2 + 0.05 + k * 0.035
          return <B key={`${i}-${k}`} p={[x, t + (i * (h - t)) / n + bh / 2 + t / 2, 0.02]} s={[0.03, bh, Math.min(0.2, d - 0.06)]} color={books[(i * 3 + k) % books.length]} rough={0.85} />
        }),
      )}
    </>
  )
}

function Plant({ w, d, h, c, c2 }: P) {
  const potR = Math.min(w, d) * 0.32
  const potH = Math.max(0.15, h * 0.28)
  const leaves = useMemo(() => {
    const out: { p: V3; s: number }[] = []
    const n = 9
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + i
      const rr = (Math.min(w, d) / 2) * (0.25 + ((i * 37) % 10) / 20)
      out.push({ p: [Math.cos(a) * rr, potH + (h - potH) * (0.35 + ((i * 53) % 10) / 16), Math.sin(a) * rr], s: Math.min(w, d) * (0.22 + ((i * 17) % 10) / 50) })
    }
    return out
  }, [w, d, h, potH])
  return (
    <>
      <Cyl p={[0, potH / 2, 0]} r={potR * 0.8} rTop={potR} h={potH} color={c2} rough={0.8} />
      <Cyl p={[0, potH + (h - potH) * 0.3, 0]} r={0.01} h={(h - potH) * 0.6} color="#5a4632" />
      {leaves.map((l, i) => (
        <mesh key={i} position={l.p} castShadow>
          <icosahedronGeometry args={[l.s, 0]} />
          <meshStandardMaterial color={i % 2 ? c : new THREE.Color(c).offsetHSL(0.02, 0, 0.06).getStyle()} roughness={0.85} flatShading />
        </mesh>
      ))}
    </>
  )
}

/** Stab zwischen zwei Punkten (für schräge Beine) */
function Rod({ a, b, r, rTop, color }: { a: V3; b: V3; r: number; rTop?: number; color: string }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b)
    const dir = vb.clone().sub(va)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())
    return { pos: va.add(vb).multiplyScalar(0.5), quat: q, len: dir.length() }
  }, [a[0], a[1], a[2], b[0], b[1], b[2]])
  return (
    <mesh position={pos} quaternion={quat} castShadow>
      <cylinderGeometry args={[rTop ?? r, r, len, 12]} />
      <meshStandardMaterial color={color} roughness={0.45} metalness={0.5} />
    </mesh>
  )
}

/** Dartscheibe mit rotem Auffangring (Surround) und LED-Lichtring an drei Haltern */
function Dartboard({ w, d, h, c2, evening }: { w: number; d: number; h: number; c2: string; evening: boolean }) {
  const tex = dartTexture()
  const R = Math.min(w, h) / 2 // Surround außen (71 cm ⌀)
  const rb = R * (45.1 / 71) // Scheibe 45,1 cm ⌀
  const back = -d / 2
  const boardT = 0.04
  const ringR = rb + 0.045 // LED-Ring knapp außerhalb der Scheibe
  const ringZ = back + boardT + 0.055
  const cy = h / 2
  return (
    <>
      {/* Surround (Schaumstoff-Ring) */}
      <mesh position={[0, cy, back + 0.015]} rotation-x={Math.PI / 2} castShadow receiveShadow>
        <cylinderGeometry args={[R, R, 0.03, 64]} />
        <meshStandardMaterial color={c2} roughness={0.85} />
      </mesh>
      {/* Scheibe */}
      <mesh position={[0, cy, back + boardT / 2]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[rb, rb, boardT, 64]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
      </mesh>
      <mesh position={[0, cy, back + boardT + 0.0006]} receiveShadow>
        <circleGeometry args={[rb * 0.995, 64]} />
        <meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      {/* LED-Ring: Gehäuse + leuchtender Streifen */}
      <mesh position={[0, cy, ringZ]}>
        <torusGeometry args={[ringR, 0.014, 12, 96]} />
        <meshStandardMaterial color="#202020" roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[0, cy, ringZ + 0.006]}>
        <torusGeometry args={[ringR - 0.004, 0.008, 10, 96]} />
        <meshStandardMaterial color="#ffffff" emissive="#f4f8ff" emissiveIntensity={evening ? 2.2 : 0.9} toneMapped={false} />
      </mesh>
      {/* Halter (3 Arme vom Surround zum Ring) */}
      {[90, 210, 330].map((deg) => {
        const t = (deg * Math.PI) / 180
        return (
          <mesh key={deg} position={[Math.cos(t) * ringR, cy + Math.sin(t) * ringR, (back + 0.03 + ringZ) / 2]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.006, 0.006, ringZ - back - 0.03, 8]} />
            <meshStandardMaterial color="#202020" roughness={0.4} metalness={0.5} />
          </mesh>
        )
      })}
      {/* Licht auf die Scheibe */}
      <pointLight position={[0, cy, ringZ + 0.12]} intensity={evening ? 1.6 : 0.5} distance={1.4} decay={2} color="#f2f6ff" />
    </>
  )
}

/** Industrie-Regal: Metallrahmen mit Kreuzstreben, offene Holzböden oben, Spind-Schubladen unten */
function IndustrialShelf({ w, d, h, c, c2 }: P) {
  const t = 0.025 // Rohrprofil
  const board = 0.025
  const metal = { color: c2, rough: 0.45, metal: 0.55 }
  const side = w / 2 - t / 2
  const cabTop = Math.min(h * 0.48, 0.86)
  const cabBot = 0.06
  const innerW = w - 2 * t - 0.01
  const shelfYs = [cabTop + 0.36, cabTop + 0.72].filter((y) => y < h - 0.08)
  const nDrawers = 3
  const dh = (cabTop - board - cabBot) / nDrawers
  const zFront = d / 2 - 0.01
  return (
    <>
      {/* Seitenrahmen links/rechts */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * side, 0, 0]}>
          {[-1, 1].map((sz) => (
            <B key={sz} p={[0, h / 2, sz * (d / 2 - t / 2)]} s={[t, h, t]} {...metal} />
          ))}
          {/* zweites Vorderrohr (Doppelstrebe wie im Original) */}
          <B p={[-sx * 0.035, h / 2, d / 2 - t / 2]} s={[0.012, h, 0.012]} {...metal} />
          <B p={[0, h - t / 2, 0]} s={[t, t, d]} {...metal} />
          <B p={[0, t / 2, 0]} s={[t, t, d]} {...metal} />
          {/* Kreuzstreben im offenen Teil */}
          <Rod a={[0, cabTop + 0.02, -d / 2 + t]} b={[0, h - t, d / 2 - t]} r={0.003} color={c2} />
          <Rod a={[0, cabTop + 0.02, d / 2 - t]} b={[0, h - t, -d / 2 + t]} r={0.003} color={c2} />
        </group>
      ))}
      {/* oberer Rahmen vorne/hinten */}
      {[-1, 1].map((sz) => (
        <B key={sz} p={[0, h - t / 2, sz * (d / 2 - t / 2)]} s={[w, t, t]} {...metal} />
      ))}
      {/* offene Holzböden */}
      {shelfYs.map((y) => (
        <R key={y} p={[0, y, 0]} s={[innerW, board, d - 0.01]} r={0.003} color={c} rough={0.7} />
      ))}
      {/* Kommoden-Korpus aus Holz */}
      <R p={[0, cabTop - board / 2, 0]} s={[innerW + 0.01, board, d]} r={0.003} color={c} rough={0.7} />
      {[-1, 1].map((sx) => (
        <B key={`s${sx}`} p={[sx * (innerW / 2 - 0.008), (cabTop + cabBot) / 2 - board / 2, 0]} s={[0.016, cabTop - cabBot - board, d - 0.02]} color={c} rough={0.7} />
      ))}
      <B p={[0, cabBot + 0.008, 0]} s={[innerW, 0.016, d - 0.02]} color={c} rough={0.7} />
      {/* Spind-Schubladen: schwarze Metallfront mit Lüftungsschlitzen und Griffbügel */}
      {Array.from({ length: nDrawers }, (_, i) => {
        const y = cabBot + dh * (i + 0.5)
        const fw = innerW - 0.035
        return (
          <group key={`d${i}`} position={[0, y, zFront]}>
            <B p={[0, 0, 0]} s={[fw, dh - 0.012, 0.018]} {...metal} rough={0.5} />
            {[-1, 1].map((sx) =>
              [-0.018, -0.006, 0.006, 0.018].map((dy) => (
                <B key={`${sx}${dy}`} p={[sx * fw * 0.36 * (sx > 0 ? 1 : 1), (sx > 0 ? -1 : 1) * dh * 0.25 + dy, 0.0095]} s={[fw * 0.12, 0.004, 0.002]} color="#8a8a8a" rough={0.4} metal={0.6} />
              )),
            )}
            <B p={[0, dh * 0.1, 0.016]} s={[0.1, 0.01, 0.012]} color="#2a2a2a" rough={0.3} metal={0.7} />
            <B p={[0, dh * 0.1 + 0.015, 0.012]} s={[0.1, 0.008, 0.004]} color="#2a2a2a" rough={0.3} metal={0.7} />
          </group>
        )
      })}
    </>
  )
}

/** Barhocker mit gesteppter Sitzschale (Rauten), geschwungener Lehne, Metallbeinen und Fußstütze */
function BarStool({ w, d, h, c, c2 }: P) {
  const seatH = Math.min(h - 0.2, h * 0.724) // 76 cm bei 105 cm Gesamthöhe
  const tex = useMemo(() => {
    const t = quiltTexture().clone()
    t.repeat.set(3.6, 2.6)
    t.needsUpdate = true
    return t
  }, [])
  const fabric = useMemo(() => new THREE.MeshStandardMaterial({ color: c, map: tex, roughness: 0.95 }), [c, tex])
  const inner = useMemo(() => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).offsetHSL(0, 0, -0.04), map: tex, roughness: 0.95, side: THREE.DoubleSide }), [c, tex])
  // Lehne: offene Zylinderschale um die Rückseite, elliptisch auf die Tiefe gestreckt
  const R = w * 0.47
  const span = Math.PI * 1.15
  const start = Math.PI - span / 2
  const backH = h - seatH + 0.03
  const legTop = seatH - 0.07
  const lx = w * 0.3, lz = d * 0.27, bx = w * 0.4, bz = d * 0.38
  const ring = 0.3 // Höhe Fußstütze
  const at = (t: number, top: number, bot: number) => bot + (top - bot) * t
  const fx = at(ring / legTop, lx, bx), fz = at(ring / legTop, lz, bz)
  return (
    <>
      {/* Beine (leicht gespreizt, nach unten schlanker) */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => (
        <Rod key={`${sx}${sz}`} a={[sx * bx, 0, sz * bz]} b={[sx * lx, legTop, sz * lz]} r={0.009} rTop={0.014} color={c2} />
      ))}
      {/* Fußstütze */}
      <Rod a={[-fx, ring, fz]} b={[fx, ring, fz]} r={0.008} color={c2} />
      <Rod a={[-fx, ring, -fz]} b={[fx, ring, -fz]} r={0.008} color={c2} />
      <Rod a={[-fx, ring, -fz]} b={[-fx, ring, fz]} r={0.008} color={c2} />
      <Rod a={[fx, ring, -fz]} b={[fx, ring, fz]} r={0.008} color={c2} />
      {/* Sitzplatte */}
      <mesh position={[0, legTop + 0.015, 0]}>
        <boxGeometry args={[w * 0.62, 0.02, d * 0.55]} />
        <meshStandardMaterial color={c2} roughness={0.6} />
      </mesh>
      {/* Sitzpolster */}
      <RoundedBox position={[0, seatH - 0.04, d * 0.06]} args={[w * 0.86, 0.09, d * 0.74]} radius={0.035} smoothness={3} material={fabric} castShadow receiveShadow />
      {/* Lehne */}
      <group position={[0, seatH - 0.03, -d * 0.02]} scale={[1, 1, (d * 0.5) / R]}>
        <mesh position={[0, backH / 2, 0]} material={fabric} castShadow>
          <cylinderGeometry args={[R, R * 0.96, backH, 32, 1, true, start, span]} />
        </mesh>
        <mesh position={[0, backH / 2, 0]} material={inner}>
          <cylinderGeometry args={[R - 0.045, R * 0.96 - 0.045, backH, 32, 1, true, start, span]} />
        </mesh>
        <mesh position={[0, backH, 0]} rotation-x={-Math.PI / 2} material={fabric}>
          <ringGeometry args={[R - 0.045, R, 32, 1, start - Math.PI / 2, span]} />
        </mesh>
      </group>
    </>
  )
}

/** Massivholz-Tisch in Bohlenoptik mit Kufen-Gestell (geschlossene Metallrahmen) */
function SledTable({ w, d, h, c, c2 }: P) {
  const top = 0.04
  const planks = Math.max(3, Math.round(d / 0.14))
  const pw = d / planks
  const tube = 0.045
  const inset = Math.min(0.14, w * 0.12)
  const fd = d - 0.1 // Kufenbreite (in Tiefe)
  const fh = h - top
  const tones = useMemo(
    () => Array.from({ length: planks }, (_, i) => new THREE.Color(c).offsetHSL(((i * 37) % 7) * 0.003 - 0.01, 0, ((i * 53) % 9) * 0.012 - 0.05).getStyle()),
    [c, planks],
  )
  return (
    <>
      {/* Tischplatte aus einzelnen Bohlen */}
      {tones.map((tone, i) => (
        <R key={i} p={[0, h - top / 2, -d / 2 + pw * (i + 0.5)]} s={[w, top, pw - 0.003]} r={0.004} color={tone} rough={0.7} />
      ))}
      {/* Kufen: je ein geschlossener Rechteckrahmen pro Seite */}
      {[-1, 1].map((sx) => {
        const x = sx * (w / 2 - inset)
        return (
          <group key={sx}>
            <B p={[x, tube / 2, 0]} s={[tube, tube, fd]} color={c2} rough={0.45} metal={0.5} />
            <B p={[x, fh - tube / 2, 0]} s={[tube, tube, fd]} color={c2} rough={0.45} metal={0.5} />
            <B p={[x, fh / 2, -fd / 2 + tube / 2]} s={[tube, fh, tube]} color={c2} rough={0.45} metal={0.5} />
            <B p={[x, fh / 2, fd / 2 - tube / 2]} s={[tube, fh, tube]} color={c2} rough={0.45} metal={0.5} />
          </group>
        )
      })}
    </>
  )
}

/** Teppich mit eigenem Foto als Muster (Fransen an den Schmalseiten) */
function PhotoRug({ w, d, c, image }: { w: number; d: number; c: string; image: string }) {
  const tex = useImageTexture(image)
  const fr = 0.05
  const long = w >= d
  return (
    <>
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <boxGeometry args={[w, 0.01, d]} />
        <meshStandardMaterial color={c} roughness={1} />
      </mesh>
      <mesh position={[0, 0.0102, 0]} rotation-x={-Math.PI / 2} rotation-z={long ? 0 : 0} receiveShadow>
        <planeGeometry args={[w, d]} />
        {tex ? <meshStandardMaterial map={tex} roughness={0.95} /> : <meshStandardMaterial color={c} roughness={1} />}
      </mesh>
      {[-1, 1].map((sgn) => (
        <mesh key={sgn} position={long ? [sgn * (w / 2 + fr / 2), 0.003, 0] : [0, 0.003, sgn * (d / 2 + fr / 2)]} receiveShadow>
          <boxGeometry args={long ? [fr, 0.004, d * 0.96] : [w * 0.96, 0.004, fr]} />
          <meshStandardMaterial color="#EDE3CC" roughness={1} />
        </mesh>
      ))}
    </>
  )
}

/** Gemusterter Teppich mit Fransen an den Schmalseiten */
function PatternRug({ w, d, c, c2, pattern }: { w: number; d: number; c: string; c2: string; pattern: RugPattern }) {
  const tex = useMemo(() => rugTexture(pattern, c, c2, w, d), [pattern, c, c2, w, d])
  const fr = 0.05 // Fransenlänge
  const long = w >= d
  return (
    <>
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <boxGeometry args={[w, 0.01, d]} />
        <meshStandardMaterial color={c2} roughness={1} />
      </mesh>
      <mesh position={[0, 0.0102, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      {pattern === 'orient' &&
        [-1, 1].map((sgn) => (
          <mesh key={sgn} position={long ? [sgn * (w / 2 + fr / 2), 0.003, 0] : [0, 0.003, sgn * (d / 2 + fr / 2)]} receiveShadow>
            <boxGeometry args={long ? [fr, 0.004, d * 0.96] : [w * 0.96, 0.004, fr]} />
            <meshStandardMaterial color="#EDE3CC" roughness={1} />
          </mesh>
        ))}
    </>
  )
}

/** Klassischer Gliederheizkörper (Gasetagenheizung) */
function Radiator({ w, d, h, c, c2 }: P) {
  const pitch = 0.06
  const n = Math.max(3, Math.floor((w - 0.04) / pitch))
  const span = n * pitch
  return (
    <>
      {/* Glieder */}
      {Array.from({ length: n }, (_, i) => (
        <R key={i} p={[-span / 2 + pitch * (i + 0.5), h / 2, 0]} s={[pitch * 0.72, h, d * 0.9]} r={0.012} color={c} rough={0.4} />
      ))}
      {/* Sammelrohre oben/unten */}
      {[0.035, h - 0.035].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.022, 0.022, span, 16]} />
          <Mat color={c} rough={0.4} />
        </mesh>
      ))}
      {/* Thermostatventil */}
      <mesh position={[span / 2 + 0.035, h - 0.06, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.012, 0.012, 0.07, 12]} />
        <Mat color="#d8d8d8" rough={0.3} metal={0.6} />
      </mesh>
      <Cyl p={[span / 2 + 0.075, h - 0.06, 0]} r={0.026} h={0.07} color={c2} rough={0.5} />
      {/* Anschlussrohre */}
      <Cyl p={[span / 2 + 0.035, (h - 0.06) / 2 - 0.08, -d * 0.2]} r={0.009} h={h - 0.06 + 0.16 + 0.12} color={c} rough={0.4} />
      <Cyl p={[-span / 2 - 0.03, -0.06, -d * 0.2]} r={0.009} h={0.16} color={c} rough={0.4} />
    </>
  )
}

function Picture({ w, d, h, c, c2, image }: P & { image?: string }) {
  const tex = useImageTexture(image)
  const depth = Math.max(d, 0.02)
  return (
    <>
      <B p={[0, h / 2, 0]} s={[w, h, depth]} color={c2} rough={0.5} />
      <mesh position={[0, h / 2, depth / 2 + 0.001]}>
        {/* schmaler Rahmen (ca. 2 cm), Motiv füllt den Rest */}
        <planeGeometry args={[w - 2 * Math.min(0.02, w * 0.06), h - 2 * Math.min(0.02, h * 0.06)]} />
        {tex ? <meshStandardMaterial map={tex} roughness={0.6} /> : <meshStandardMaterial color={c} roughness={0.9} />}
      </mesh>
    </>
  )
}

function PhotoBox({ w, d, h, c, image }: { w: number; d: number; h: number; c: string; image?: string }) {
  const tex = useImageTexture(image)
  return (
    <>
      <B p={[0, h / 2, 0]} s={[w, h, d]} color={c} />
      {tex && (
        <mesh position={[0, h / 2, d / 2 + 0.001]}>
          <planeGeometry args={[w, h]} />
          <meshStandardMaterial map={tex} roughness={0.7} />
        </mesh>
      )}
    </>
  )
}
