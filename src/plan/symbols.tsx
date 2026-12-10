import { rugDataUrl } from '../rugs'
import type { RugPattern } from '../types'

// Draufsicht-Symbole für Möbel. Lokale Koordinaten in cm, zentriert, Vorderseite = +y (unten).

const stroke = 'rgba(40,36,32,0.55)'

export function Symbol({ type, w, d, color, color2, sw = 1, pattern, image }: { type: string; w: number; d: number; color: string; color2: string; sw?: number; pattern?: RugPattern; image?: string }) {
  const x0 = -w / 2, y0 = -d / 2
  const base = { stroke, strokeWidth: sw, vectorEffect: 'non-scaling-stroke' as const }
  const body = <rect x={x0} y={y0} width={w} height={d} rx={Math.min(4, w / 10, d / 10)} fill={color} {...base} />
  switch (type) {
    case 'sofa':
    case 'sessel': {
      const arm = Math.min(20, w * 0.14), back = Math.min(22, d * 0.25)
      const n = type === 'sessel' ? 1 : w - 2 * arm > 170 ? 3 : 2
      const cw = (w - 2 * arm) / n
      return (
        <g>
          {body}
          <rect x={x0 + arm} y={y0} width={w - 2 * arm} height={back} fill={color} {...base} />
          <rect x={x0} y={y0} width={arm} height={d} rx={6} fill={color} {...base} />
          <rect x={x0 + w - arm} y={y0} width={arm} height={d} rx={6} fill={color} {...base} />
          {Array.from({ length: n }, (_, i) => (
            <rect key={i} x={x0 + arm + cw * i + 1} y={y0 + back + 1} width={cw - 2} height={d - back - 2} rx={5} fill={color} {...base} />
          ))}
        </g>
      )
    }
    case 'ecksofa': {
      const dep = Math.min(95, d * 0.55)
      return (
        <g>
          <path d={`M${x0} ${y0} H${-x0} V${-y0} H${-x0 - dep} V${y0 + dep} H${x0} Z`} fill={color} {...base} />
          <rect x={x0} y={y0} width={w} height={dep * 0.25} fill={color} {...base} />
          <rect x={-x0 - dep} y={y0 + dep} width={dep} height={d - dep} rx={5} fill={color} {...base} />
        </g>
      )
    }
    case 'bodensofa': {
      const dep = Math.min(100, w / 2, d / 2), bt = Math.min(20, dep * 0.25), ar = Math.min(24, dep * 0.3)
      const nW = Math.max(1, Math.round(w / dep)), mw = w / nW
      const rest = d - dep, nD = Math.max(1, Math.round(rest / dep)), md = rest / nD
      return (
        <g>
          <path d={`M${x0} ${y0} H${-x0} V${-y0} H${-x0 - dep} V${y0 + dep} H${x0} Z`} fill={color} {...base} />
          {Array.from({ length: nW }, (_, i) => <rect key={`w${i}`} x={x0 + mw * i} y={y0} width={mw} height={dep} rx={5} fill={color} {...base} />)}
          {Array.from({ length: nD }, (_, j) => <rect key={`d${j}`} x={-x0 - dep} y={y0 + dep + md * j} width={dep} height={md} rx={5} fill={color} {...base} />)}
          <rect x={x0} y={y0} width={w} height={bt} rx={7} fill={color} {...base} />
          <rect x={-x0 - bt} y={y0 + bt} width={bt} height={d - bt - ar} rx={7} fill={color} {...base} />
          <rect x={-x0 - dep} y={-y0 - ar} width={dep} height={ar} rx={8} fill={color} {...base} />
          <line x1={-x0 + 1.2} y1={-y0 - 3} x2={-x0 + 1.2} y2={-y0 - 3 - Math.min(30, ar + 8)} stroke={color2} strokeWidth={2.5 * sw} vectorEffect="non-scaling-stroke" />
        </g>
      )
    }
    case 'bett': {
      const head = 7
      const pw = w > 120 ? w / 2 - 12 : w - 20
      return (
        <g>
          <rect x={x0} y={y0} width={w} height={d} rx={3} fill={color2} {...base} />
          <rect x={x0 + 3} y={y0 + head} width={w - 6} height={d - head - 3} rx={6} fill="#fbfaf7" {...base} />
          {(w > 120 ? [-w / 4, w / 4] : [0]).map((cx) => (
            <rect key={cx} x={cx - pw / 2} y={y0 + head + 6} width={pw} height={34} rx={8} fill="#fff" {...base} />
          ))}
          <rect x={x0 + 2} y={y0 + d * 0.3} width={w - 4} height={d * 0.7 - 2} rx={6} fill={color} {...base} />
          <line x1={x0 + 2} x2={-x0 - 2} y1={y0 + d * 0.3 + 14} y2={y0 + d * 0.3 + 14} {...base} />
        </g>
      )
    }
    case 'bartisch': {
      const planks = Math.max(3, Math.round(d / 14))
      const inset = Math.min(14, w * 0.12)
      return (
        <g>
          <rect x={x0} y={y0} width={w} height={d} rx={1.5} fill={color} {...base} />
          {Array.from({ length: planks - 1 }, (_, i) => (
            <line key={i} x1={x0 + 1} x2={-x0 - 1} y1={y0 + (d / planks) * (i + 1)} y2={y0 + (d / planks) * (i + 1)} {...base} strokeOpacity={0.35} />
          ))}
          {[-1, 1].map((sx) => (
            <line key={sx} x1={sx * (w / 2 - inset)} x2={sx * (w / 2 - inset)} y1={y0 + 5} y2={-y0 - 5} stroke={color2} strokeWidth={sw * 2.2} strokeDasharray="4 2" vectorEffect="non-scaling-stroke" opacity={0.7} />
          ))}
        </g>
      )
    }
    case 'esstisch_rund':
    case 'bistrotisch':
      return <ellipse cx={0} cy={0} rx={w / 2} ry={d / 2} fill={color} {...base} />
    case 'zylinder':
      return <ellipse cx={0} cy={0} rx={w / 2} ry={d / 2} fill={color} {...base} />
    case 'regal_industrial':
      return (
        <g>
          <rect x={x0} y={y0} width={w} height={d} fill={color} {...base} />
          <rect x={x0} y={y0} width={3} height={d} fill={color2} />
          <rect x={-x0 - 3} y={y0} width={3} height={d} fill={color2} />
          <rect x={x0 + 4} y={-y0 - 3} width={w - 8} height={3} fill={color2} opacity={0.85} />
        </g>
      )
    case 'gitarre_sg':
    case 'gitarre_strat':
      return (
        <g>
          <rect x={x0} y={y0} width={w} height={d} rx={d / 2} fill={color} {...base} />
          <line x1={x0 + w * 0.2} x2={-x0 - w * 0.2} y1={0} y2={0} stroke={color2} strokeWidth={sw * 2} vectorEffect="non-scaling-stroke" />
        </g>
      )
    case 'verstaerker':
      return (
        <g>
          <rect x={x0} y={y0} width={w} height={d} rx={2} fill={color} {...base} />
          <rect x={x0 + 2} y={-y0 - 3} width={w - 4} height={2.5} fill={color2} />
        </g>
      )
    case 'dartscheibe': {
      const bw = w * (45.1 / 71)
      return (
        <g>
          <rect x={x0} y={y0} width={w} height={Math.max(d * 0.3, 3)} rx={1.5} fill={color2} {...base} />
          <rect x={-bw / 2} y={y0} width={bw} height={Math.max(d * 0.38, 4)} rx={1} fill="#1a1a1a" {...base} />
          <line x1={x0 + w * 0.12} x2={-x0 - w * 0.12} y1={y0 + d * 0.8} y2={y0 + d * 0.8} stroke="#e8eef6" strokeWidth={sw * 2} vectorEffect="non-scaling-stroke" />
        </g>
      )
    }
    case 'barhocker':
      return (
        <g>
          <rect x={-w * 0.4} y={-d * 0.4} width={w * 0.8} height={d * 0.8} rx={2} fill="none" {...base} strokeDasharray="2 2" strokeOpacity={0.5} />
          <rect x={-w * 0.43} y={-d * 0.3} width={w * 0.86} height={d * 0.74} rx={8} fill={color} {...base} />
          <path d={`M${-w * 0.47} ${d * 0.05} A ${w * 0.47} ${d * 0.5} 0 0 1 ${w * 0.47} ${d * 0.05}`} fill="none" stroke={color} strokeWidth={6} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          <path d={`M${-w * 0.47} ${d * 0.05} A ${w * 0.47} ${d * 0.5} 0 0 1 ${w * 0.47} ${d * 0.05}`} fill="none" {...base} />
        </g>
      )
    case 'stuhl':
      return (
        <g>
          <rect x={x0} y={y0 + d * 0.12} width={w} height={d * 0.88} rx={4} fill={color} {...base} />
          <rect x={x0} y={y0} width={w} height={d * 0.12} rx={2} fill={color} {...base} />
        </g>
      )
    case 'buerostuhl':
      return (
        <g>
          <circle r={Math.min(w, d) / 2} fill="none" {...base} strokeDasharray="3 3" />
          <rect x={-w * 0.37} y={-d * 0.3} width={w * 0.75} height={d * 0.65} rx={10} fill={color} {...base} />
          <rect x={-w * 0.35} y={-d * 0.4} width={w * 0.7} height={d * 0.1} rx={4} fill={color} {...base} />
        </g>
      )
    case 'schrank':
    case 'oberschrank': {
      const n = Math.max(type === 'oberschrank' ? 1 : 2, Math.round(w / 50))
      return (
        <g>
          {body}
          {Array.from({ length: n - 1 }, (_, i) => (
            <line key={i} x1={x0 + (w / n) * (i + 1)} x2={x0 + (w / n) * (i + 1)} y1={y0} y2={-y0} {...base} />
          ))}
          <line x1={x0} y1={y0} x2={-x0} y2={-y0} {...base} strokeOpacity={0.35} />
          <line x1={-x0} y1={y0} x2={x0} y2={-y0} {...base} strokeOpacity={0.35} />
        </g>
      )
    }
    case 'regal':
    case 'wandregal':
      return (
        <g>
          {body}
          {Array.from({ length: Math.max(1, Math.round(w / 40)) }, (_, i) => {
            const n = Math.max(1, Math.round(w / 40)) + 1
            return <line key={i} x1={x0 + (w / n) * (i + 1)} x2={x0 + (w / n) * (i + 1)} y1={y0 + 2} y2={-y0 - 2} {...base} strokeOpacity={0.4} />
          })}
        </g>
      )
    case 'teppich':
      if (pattern === 'foto' && image)
        return (
          <g>
            <image href={image} x={x0} y={y0} width={w} height={d} preserveAspectRatio="none" />
            <rect x={x0} y={y0} width={w} height={d} fill="none" {...base} strokeOpacity={0.4} />
          </g>
        )
      if (pattern && pattern !== 'uni' && pattern !== 'foto')
        return (
          <g>
            <image href={rugDataUrl(pattern, color, color2, w, d)} x={x0} y={y0} width={w} height={d} preserveAspectRatio="none" />
            <rect x={x0} y={y0} width={w} height={d} fill="none" {...base} strokeOpacity={0.4} />
          </g>
        )
      return (
        <g>
          <rect x={x0} y={y0} width={w} height={d} rx={2} fill={color} fillOpacity={0.75} {...base} strokeDasharray="4 3" />
          <rect x={x0 + 8} y={y0 + 8} width={Math.max(0, w - 16)} height={Math.max(0, d - 16)} fill="none" {...base} strokeOpacity={0.3} />
        </g>
      )
    case 'pflanze':
      return (
        <g>
          <circle r={Math.min(w, d) * 0.32} fill={color2} {...base} />
          {Array.from({ length: 7 }, (_, i) => {
            const a = (i / 7) * Math.PI * 2
            const r = Math.min(w, d) / 2
            return <ellipse key={i} cx={Math.cos(a) * r * 0.5} cy={Math.sin(a) * r * 0.5} rx={r * 0.42} ry={r * 0.22} transform={`rotate(${(a * 180) / Math.PI} ${Math.cos(a) * r * 0.5} ${Math.sin(a) * r * 0.5})`} fill={color} fillOpacity={0.85} {...base} />
          })}
        </g>
      )
    case 'stehlampe':
    case 'tischlampe':
      return (
        <g>
          <circle r={Math.min(w, d) / 2} fill={color} {...base} />
          <circle r={Math.min(w, d) / 6} fill={color2} {...base} />
        </g>
      )
    case 'kuechenzeile':
    case 'unterschrank':
    case 'spuelenschrank':
    case 'kochfeldschrank':
    case 'schubladenschrank':
      return (
        <g>
          <rect x={x0} y={y0} width={w} height={d} fill={color2} {...base} />
          {type === 'spuelenschrank' && <rect x={-Math.min(25, w / 2 - 4)} y={y0 + 10} width={Math.min(50, w - 8)} height={d - 22} rx={5} fill="#d9dcde" {...base} />}
          {type === 'kochfeldschrank' &&
            [[-13, -11], [13, -11], [-13, 12], [13, 12]].map(([dx, dy]) => <circle key={`${dx}${dy}`} cx={dx} cy={dy} r={8} fill="#2a2a2a" {...base} />)}
          {type === 'kuechenzeile' && (
            <>
              <rect x={x0 + Math.min(45, w * 0.3) - 25} y={y0 + 10} width={50} height={d - 22} rx={5} fill="#d9dcde" {...base} />
              {w > 120 &&
                [[-13, -11], [13, -11], [-13, 12], [13, 12]].map(([dx, dy]) => (
                  <circle key={`${dx}${dy}`} cx={-x0 - 40 + dx} cy={dy} r={8} fill="#2a2a2a" {...base} />
                ))}
            </>
          )}
        </g>
      )
    case 'kuehlschrank':
      return (
        <g>
          {body}
          <line x1={x0 + 4} x2={-x0 - 4} y1={-y0 - 4} y2={-y0 - 4} {...base} />
        </g>
      )
    case 'dusche_bodentief':
      return (
        <g>
          <rect x={x0} y={y0} width={w} height={d} fill={color} {...base} />
          <rect x={-w * 0.375} y={y0 + 4} width={w * 0.75} height={5} fill={color2} {...base} />
          <rect x={-x0 - 2} y={y0} width={2} height={d} fill="#9fc3cf" {...base} />
        </g>
      )
    case 'dusche':
      return (
        <g>
          {body}
          <line x1={x0} y1={y0} x2={-x0} y2={-y0} {...base} />
          <line x1={-x0} y1={y0} x2={x0} y2={-y0} {...base} />
          <circle r={5} fill="#fff" {...base} />
        </g>
      )
    case 'badewanne':
      return (
        <g>
          {body}
          <rect x={x0 + 6} y={y0 + 6} width={w - 12} height={d - 12} rx={Math.min(d, w) / 3} fill={color2} {...base} />
        </g>
      )
    case 'wc':
      return (
        <g>
          <rect x={x0} y={y0} width={w} height={d * 0.28} rx={3} fill={color} {...base} />
          <ellipse cx={0} cy={y0 + d * 0.28 + (d * 0.72) / 2} rx={w / 2} ry={(d * 0.72) / 2} fill={color} {...base} />
        </g>
      )
    case 'waschtisch':
      return (
        <g>
          {body}
          <ellipse cx={0} cy={4} rx={w * 0.3} ry={d * 0.28} fill="#e3e8ea" {...base} />
        </g>
      )
    case 'waschmaschine':
      return (
        <g>
          {body}
          <line x1={x0 + w * 0.2} x2={-x0 - w * 0.2} y1={-y0 - 2} y2={-y0 - 2} {...base} strokeWidth={sw * 2} />
        </g>
      )
    case 'heizkoerper': {
      const n = Math.max(3, Math.floor(w / 6))
      return (
        <g>
          <rect x={x0} y={y0} width={w} height={d} rx={2} fill={color} {...base} />
          {Array.from({ length: n - 1 }, (_, i) => (
            <line key={i} x1={x0 + (w / n) * (i + 1)} x2={x0 + (w / n) * (i + 1)} y1={y0 + 1.5} y2={-y0 - 1.5} {...base} strokeOpacity={0.45} />
          ))}
        </g>
      )
    }
    case 'tv':
      return <rect x={x0} y={-3} width={w} height={6} rx={1} fill="#151515" {...base} />
    case 'bild':
    case 'spiegel':
    case 'spiegel_rund':
      return <rect x={x0} y={y0} width={w} height={Math.max(d, 3)} fill={type.startsWith('spiegel') ? '#cfdde2' : color} {...base} />
    case 'lowboard':
    case 'kommode':
    case 'nachttisch':
    default:
      return (
        <g>
          {body}
          <line x1={x0 + 3} x2={-x0 - 3} y1={-y0 - 3} y2={-y0 - 3} {...base} strokeOpacity={0.5} />
        </g>
      )
  }
}
