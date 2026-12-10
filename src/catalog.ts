export interface CatalogEntry {
  type: string
  name: string
  category: string
  w: number
  d: number
  h: number
  elev?: number
  color: string
  color2: string
  /** liegt flach am Boden (Teppich) → keine Kollision */
  flat?: boolean
  /** Lichtquelle im Abendmodus */
  light?: boolean
  pattern?: 'uni' | 'orient' | 'berber' | 'streifen' | 'foto'
}

/** Türanzahl eines Kleiderschranks (Breite in cm) – gleiche Regel in 3D und im Inspector */
export const schrankTueren = (wCm: number) => Math.max(2, Math.round(wCm / 50))

export const CATEGORIES = ['Wohnen', 'Schlafen', 'Essen & Arbeiten', 'Küche', 'Bad', 'Deko & Licht', 'Basis'] as const

export const CATALOG: CatalogEntry[] = [
  { type: 'sofa', name: 'Sofa', category: 'Wohnen', w: 220, d: 95, h: 82, color: '#8C8F86', color2: '#3A2E25' },
  { type: 'ecksofa', name: 'Ecksofa', category: 'Wohnen', w: 260, d: 180, h: 82, color: '#B7AE9F', color2: '#3A2E25' },
  { type: 'bodensofa', name: 'Ecksofa niedrig', category: 'Wohnen', w: 200, d: 200, h: 70, color: '#B9AC9F', color2: '#1E1E1E' },
  { type: 'sessel', name: 'Sessel', category: 'Wohnen', w: 80, d: 85, h: 85, color: '#C0704F', color2: '#3A2E25' },
  { type: 'couchtisch', name: 'Couchtisch', category: 'Wohnen', w: 110, d: 60, h: 42, color: '#B08A63', color2: '#2B2B2B' },
  { type: 'esstisch_rund', name: 'Couchtisch rund', category: 'Wohnen', w: 60, d: 60, h: 40, color: '#B08A63', color2: '#2B2B2B' },
  { type: 'lowboard', name: 'TV-Lowboard', category: 'Wohnen', w: 180, d: 42, h: 50, color: '#EDEAE3', color2: '#B08A63' },
  { type: 'tv', name: 'Fernseher 55"', category: 'Wohnen', w: 123, d: 25, h: 78, elev: 50, color: '#151515', color2: '#2B2B2B' },
  { type: 'regal_industrial', name: 'Industrie-Regal mit Schubladen', category: 'Wohnen', w: 90, d: 35, h: 180, color: '#B98A5E', color2: '#1E1E1E' },
  { type: 'regal', name: 'Regal', category: 'Wohnen', w: 80, d: 35, h: 180, color: '#EDEAE3', color2: '#EDEAE3' },
  { type: 'kommode', name: 'Sideboard', category: 'Wohnen', w: 160, d: 45, h: 80, color: '#B08A63', color2: '#2B2B2B' },
  { type: 'teppich', name: 'Teppich', category: 'Wohnen', w: 200, d: 140, h: 1, color: '#D8CDBB', color2: '#B7AA94' },
  { type: 'teppich', name: 'Orientteppich', category: 'Wohnen', w: 230, d: 160, h: 1, color: '#A3302A', color2: '#1B1D2A', pattern: 'orient' },

  { type: 'bett', name: 'Doppelbett 160', category: 'Schlafen', w: 170, d: 210, h: 95, color: '#E9E4DA', color2: '#9A8C7A' },
  { type: 'bett', name: 'Bett 140', category: 'Schlafen', w: 150, d: 210, h: 90, color: '#E9E4DA', color2: '#9A8C7A' },
  { type: 'nachttisch', name: 'Nachttisch', category: 'Schlafen', w: 45, d: 38, h: 50, color: '#B08A63', color2: '#2B2B2B' },
  { type: 'schrank', name: 'Kleiderschrank', category: 'Schlafen', w: 200, d: 60, h: 220, color: '#EDEAE3', color2: '#8C8C8C' },
  { type: 'kommode', name: 'Kommode', category: 'Schlafen', w: 100, d: 48, h: 85, color: '#EDEAE3', color2: '#B08A63' },
  { type: 'spiegel', name: 'Standspiegel', category: 'Schlafen', w: 60, d: 4, h: 170, color: '#C9C9C9', color2: '#2B2B2B' },

  { type: 'esstisch', name: 'Esstisch', category: 'Essen & Arbeiten', w: 140, d: 80, h: 75, color: '#B08A63', color2: '#2B2B2B' },
  { type: 'esstisch_rund', name: 'Runder Tisch', category: 'Essen & Arbeiten', w: 100, d: 100, h: 75, color: '#EDEAE3', color2: '#B08A63' },
  { type: 'bartisch', name: 'Bartisch (Kufen)', category: 'Essen & Arbeiten', w: 120, d: 80, h: 105, color: '#B98A5E', color2: '#1E1E1E' },
  { type: 'barhocker', name: 'Barhocker', category: 'Essen & Arbeiten', w: 50, d: 57, h: 105, color: '#7A4A2E', color2: '#1C1C1C' },
  { type: 'stuhl', name: 'Stuhl', category: 'Essen & Arbeiten', w: 45, d: 52, h: 82, color: '#B08A63', color2: '#2B2B2B' },
  { type: 'schreibtisch', name: 'Schreibtisch', category: 'Essen & Arbeiten', w: 140, d: 70, h: 75, color: '#EDEAE3', color2: '#2B2B2B' },
  { type: 'buerostuhl', name: 'Bürostuhl', category: 'Essen & Arbeiten', w: 65, d: 65, h: 110, color: '#2E2E2E', color2: '#555555' },

  { type: 'kuechenzeile', name: 'Küchenzeile', category: 'Küche', w: 240, d: 60, h: 91, color: '#F1EFEA', color2: '#6B5B4D' },
  { type: 'unterschrank', name: 'Unterschrank', category: 'Küche', w: 60, d: 60, h: 91, color: '#F1EFEA', color2: '#6B5B4D' },
  { type: 'spuelenschrank', name: 'Spülenschrank', category: 'Küche', w: 60, d: 60, h: 91, color: '#F1EFEA', color2: '#6B5B4D' },
  { type: 'kochfeldschrank', name: 'Kochfeldschrank', category: 'Küche', w: 60, d: 60, h: 91, color: '#F1EFEA', color2: '#6B5B4D' },
  { type: 'schubladenschrank', name: 'Schubladenschrank', category: 'Küche', w: 80, d: 40, h: 91, color: '#F1EFEA', color2: '#6B5B4D' },
  { type: 'oberschrank', name: 'Hängeschrank', category: 'Küche', w: 80, d: 35, h: 70, elev: 145, color: '#F1EFEA', color2: '#8C8C8C' },
  { type: 'kuehlschrank', name: 'Kühlschrank', category: 'Küche', w: 60, d: 65, h: 185, color: '#E6E6E4', color2: '#9A9A9A' },
  { type: 'bistrotisch', name: 'Bistrotisch', category: 'Küche', w: 70, d: 70, h: 75, color: '#EDEAE3', color2: '#2B2B2B' },

  { type: 'dusche', name: 'Dusche', category: 'Bad', w: 90, d: 90, h: 200, color: '#F5F5F3', color2: '#A9B4B8' },
  { type: 'dusche_bodentief', name: 'Dusche bodentief (Walk-in)', category: 'Bad', w: 120, d: 90, h: 200, color: '#D9D5CD', color2: '#A9B4B8' },
  { type: 'badewanne', name: 'Badewanne', category: 'Bad', w: 170, d: 75, h: 58, color: '#F7F7F5', color2: '#DDE6EA' },
  { type: 'wc', name: 'WC', category: 'Bad', w: 38, d: 60, h: 80, color: '#F7F7F5', color2: '#F7F7F5' },
  { type: 'waschtisch', name: 'Waschtisch', category: 'Bad', w: 80, d: 48, h: 85, color: '#F7F7F5', color2: '#B08A63' },
  { type: 'waschmaschine', name: 'Waschmaschine', category: 'Bad', w: 60, d: 60, h: 85, color: '#F3F3F1', color2: '#3A3A3A' },
  { type: 'spiegel', name: 'Wandspiegel', category: 'Bad', w: 70, d: 3, h: 90, elev: 110, color: '#C9C9C9', color2: '#2B2B2B' },
  { type: 'spiegel_rund', name: 'Wandspiegel rund', category: 'Deko & Licht', w: 70, d: 3, h: 70, elev: 105, color: '#C9C9C9', color2: '#2B2B2B' },

  { type: 'pflanze', name: 'Zimmerpflanze', category: 'Deko & Licht', w: 50, d: 50, h: 140, color: '#4F6B4A', color2: '#C9B9A5' },
  { type: 'pflanze', name: 'Kleine Pflanze', category: 'Deko & Licht', w: 30, d: 30, h: 50, color: '#5C7A52', color2: '#E5DED3' },
  { type: 'stehlampe', name: 'Stehlampe', category: 'Deko & Licht', w: 40, d: 40, h: 160, color: '#F0E6D2', color2: '#2B2B2B', light: true },
  { type: 'tischlampe', name: 'Tischlampe', category: 'Deko & Licht', w: 25, d: 25, h: 40, elev: 50, color: '#F0E6D2', color2: '#B08A63', light: true },
  { type: 'bild', name: 'Bild / Poster', category: 'Deko & Licht', w: 50, d: 3, h: 70, elev: 130, color: '#C9B79C', color2: '#2B2B2B' },
  { type: 'dartscheibe', name: 'Dartscheibe mit LED-Ring', category: 'Deko & Licht', w: 71, d: 12, h: 71, elev: 137.5, color: '#1A1A1A', color2: '#B3141B', light: true },
  { type: 'gitarre_sg', name: 'E-Gitarre (SG-Form)', category: 'Deko & Licht', w: 34, d: 9, h: 99, elev: 95, color: '#121212', color2: '#070707' },
  { type: 'gitarre_strat', name: 'E-Gitarre (Strat-Form)', category: 'Deko & Licht', w: 34, d: 10, h: 99, elev: 95, color: '#F3D6D3', color2: '#F6F4EF' },
  { type: 'verstaerker', name: 'Gitarrenverstärker (Combo)', category: 'Deko & Licht', w: 35, d: 19, h: 34, color: '#141414', color2: '#C9A44C' },
  { type: 'wandregal', name: 'Wandregal', category: 'Deko & Licht', w: 80, d: 22, h: 3, elev: 150, color: '#B08A63', color2: '#2B2B2B' },

  { type: 'heizkoerper', name: 'Heizkörper', category: 'Basis', w: 120, d: 14, h: 60, elev: 12, color: '#F2F1EC', color2: '#D9D7D0' },
  { type: 'box', name: 'Quader (frei)', category: 'Basis', w: 100, d: 50, h: 80, color: '#BFB8AC', color2: '#8C8C8C' },
  { type: 'zylinder', name: 'Zylinder (frei)', category: 'Basis', w: 50, d: 50, h: 50, color: '#BFB8AC', color2: '#8C8C8C' },
  { type: 'fotobox', name: 'Quader mit Foto', category: 'Basis', w: 100, d: 45, h: 80, color: '#BFB8AC', color2: '#8C8C8C' },
]

export const TYPE_META: Record<string, { flat?: boolean; light?: boolean; wallMounted?: boolean }> = {
  teppich: { flat: true },
  stehlampe: { light: true },
  tischlampe: { light: true },
  bild: { wallMounted: true },
  spiegel_rund: { wallMounted: true },
  wandregal: { wallMounted: true },
  dartscheibe: { wallMounted: true, light: true },
  gitarre_sg: { wallMounted: true },
  gitarre_strat: { wallMounted: true },
  oberschrank: { wallMounted: true },
}

/** Vorlagen, die sich für eigene Möbel (aus dem Internet) anbieten */
export const TEMPLATE_TYPES: { type: string; label: string }[] = [
  { type: 'sofa', label: 'Sofa' },
  { type: 'ecksofa', label: 'Ecksofa' },
  { type: 'bodensofa', label: 'Ecksofa niedrig (Modulsofa ohne Füße)' },
  { type: 'sessel', label: 'Sessel' },
  { type: 'bett', label: 'Bett' },
  { type: 'esstisch', label: 'Tisch (eckig)' },
  { type: 'bartisch', label: 'Bartisch / Tisch mit Kufen' },
  { type: 'esstisch_rund', label: 'Tisch (rund)' },
  { type: 'couchtisch', label: 'Couchtisch' },
  { type: 'schreibtisch', label: 'Schreibtisch' },
  { type: 'stuhl', label: 'Stuhl' },
  { type: 'barhocker', label: 'Barhocker' },
  { type: 'schrank', label: 'Schrank' },
  { type: 'kommode', label: 'Kommode / Sideboard' },
  { type: 'lowboard', label: 'Lowboard' },
  { type: 'regal', label: 'Regal' },
  { type: 'regal_industrial', label: 'Regal Industrie (Metall + Schubladen)' },
  { type: 'teppich', label: 'Teppich' },
  { type: 'stehlampe', label: 'Stehlampe' },
  { type: 'pflanze', label: 'Pflanze' },
  { type: 'bild', label: 'Bild / Poster (Foto als Motiv)' },
  { type: 'fotobox', label: 'Quader mit Foto vorne' },
  { type: 'box', label: 'Quader' },
]

export const WALL_PALETTE: { name: string; hex: string }[] = [
  { name: 'Reinweiß', hex: '#F7F6F2' },
  { name: 'Kalkweiß', hex: '#EFECE4' },
  { name: 'Leinen', hex: '#E6DDCC' },
  { name: 'Greige', hex: '#C9BFB1' },
  { name: 'Sand', hex: '#D9C8AE' },
  { name: 'Ocker', hex: '#C99A4B' },
  { name: 'Terrakotta', hex: '#C0704F' },
  { name: 'Altrosa', hex: '#D8AFA4' },
  { name: 'Mint', hex: '#CFE0D3' },
  { name: 'Salbei', hex: '#A7B39A' },
  { name: 'Eukalyptus', hex: '#7F9384' },
  { name: 'Waldgrün', hex: '#3F5245' },
  { name: 'Lavendel', hex: '#B9B2CB' },
  { name: 'Taubenblau', hex: '#8FA3B0' },
  { name: 'Petrolblau', hex: '#245B72' },
  { name: 'Petrol mittel', hex: '#44717F' },
  { name: 'Rauchpetrol', hex: '#668B99' },
  { name: 'Nebelpetrol', hex: '#93AFB9' },
  /** Farrow & Ball Sloe Blue No. 87 (Farbfeld auf farrow-ball.com) */
  { name: 'Sloe Blue', hex: '#5B7984' },
  /** Farrow & Ball Drop Cloth No. 283 (Farbkonzept auf farrow-ball.com) */
  { name: 'Drop Cloth', hex: '#C5BDAC' },
  { name: 'Nachtblau', hex: '#2E3A4B' },
  { name: 'Anthrazit', hex: '#43464B' },
]

export const FURNITURE_PALETTE = [
  '#F1EFEA', '#E9E4DA', '#D8CDBB', '#BFB8AC', '#8C8F86', '#5B5F5A', '#2E2E2E', '#151515',
  '#E0C9A6', '#C9A27A', '#B08A63', '#8A6A4A', '#5E4532', '#3A2E25',
  '#C0704F', '#A8553A', '#D8AFA4', '#C99A4B', '#A7B39A', '#4F6B4A', '#3F5245', '#8FA3B0', '#3D5A80', '#2E3A4B',
]

export const FLOOR_KINDS: { kind: string; label: string; color: string }[] = [
  { kind: 'dielen', label: 'Dielen', color: '#C9A27A' },
  { kind: 'parkett', label: 'Parkett', color: '#B98D62' },
  { kind: 'fischgrat', label: 'Fischgrät', color: '#B98D62' },
  { kind: 'fliesen', label: 'Fliesen', color: '#D9D5CD' },
  { kind: 'fliesen_gross', label: 'Fliesen groß', color: '#D9D5CD' },
  { kind: 'vinyl', label: 'Vinyl Fliesenoptik', color: '#DCDAD5' },
  { kind: 'beton', label: 'Beton', color: '#B5B1AA' },
  { kind: 'teppich', label: 'Teppichboden', color: '#BDB3A3' },
]
