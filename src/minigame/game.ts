// Dito lahat ng rules at drawing ng game. Walang React dito, logic lang.

// Laki ng bawat "pixel" ng art: PX para kay ate girl, VEG_PX para sa veggies.
const PX = 4
const VEG_PX = 3
// Sukat ng picture ni ate girl + basket (art pixels). Dito nakadepende ang catch area, kaya wag galawin kung di sure.
const BASKET_COLS = 16
const BASKET_X = 0
const BASKET_ROW = 15
const PICTURE_COLS = 27
const PICTURE_ROWS = 26
const BASKET_W = BASKET_COLS * PX
const FARMER_H = PICTURE_ROWS * PX
const BASKET_TOP = (PICTURE_ROWS - BASKET_ROW) * PX
const START_LIVES = 3

// Dito mo i-tweak ang hirap. Numbers lang ang galawin.
export const LEVELS = {
  pointsPerPhase: 100, // points bago tumaas ang phase
  firstDropEvery: 1.4, // seconds kada bagsak sa phase 1 (mas malaki = mas konti ang veggies)
  moreVeggiesPerPhase: 0.4, // dagdag na veggies kada phase (0.1 = 10%)
  fasterPerPhase: 0, // dagdag na bilis kada phase, 0 = hindi bumibilis
  slowestFall: 90, // bilis ng bagsak (px/sec), random sa pagitan ng dalawang ito
  fastestFall: 140,
  rottenChance: 0.12, // chance na bulok yung babagsak (0.12 = 12%)
  quickestDrop: 0.3, // pinakamabilis na pagitan ng bagsak, para di mag-spam
  pointsPerHeart: 200, // kada ilang points may heart na babagsak (0 = walang heart)
  maxLives: 5, // hanggang ilang hearts lang
  pointsPerDayNight: 1000, // kada ilang points lilipat ang day/night (0 = laging day)
  dayNightSeconds: 3, // gaano katagal ang fade
}

export function phaseOf(score: number) {
  return Math.floor(score / LEVELS.pointsPerPhase) + 1
}

type Kind = 'carrot' | 'apple' | 'corn' | 'eggplant' | 'rotten' | 'heart'

const POINTS: Record<Kind, number> = { carrot: 10, apple: 10, corn: 15, eggplant: 20, rotten: 0, heart: 0 }
const GOOD: Kind[] = ['carrot', 'apple', 'corn', 'eggplant']

type Drop = { x: number; y: number; speed: number; kind: Kind; spin: number }

export type Game = {
  w: number
  h: number
  basketX: number // gitna ng basket, hindi ni ate girl
  drops: Drop[]
  score: number
  lives: number
  timeLeftToSpawn: number
  phase: number
  t: number
  nextHeartAt: number
  night: number
  heartsToDrop: number
  over: boolean
}

export function newGame(w = 360, h = 540): Game {
  return { w, h, basketX: w / 2, drops: [], score: 0, lives: START_LIVES, timeLeftToSpawn: 0.5, phase: 1, t: 0, nextHeartAt: LEVELS.pointsPerHeart, night: 0, heartsToDrop: 0, over: false }
}

// Kaya ng basket umabot sa dalawang gilid. Si ate girl na ang mag-aadjust.
export function moveBasket(g: Game, x: number) {
  g.basketX = Math.max(BASKET_W / 2, Math.min(g.w - BASKET_W / 2, x))
}

export function step(g: Game, dt: number) {
  if (g.over) return

  g.t += dt

  const wantNight = LEVELS.pointsPerDayNight > 0 && Math.floor(g.score / LEVELS.pointsPerDayNight) % 2 === 1 ? 1 : 0
  const move = dt / Math.max(0.1, LEVELS.dayNightSeconds)
  g.night = wantNight > g.night ? Math.min(wantNight, g.night + move) : Math.max(wantNight, g.night - move)
  g.phase = phaseOf(g.score)
  const more = 1 + LEVELS.moreVeggiesPerPhase * (g.phase - 1)
  const faster = 1 + LEVELS.fasterPerPhase * (g.phase - 1)
  g.timeLeftToSpawn -= dt
  if (g.timeLeftToSpawn <= 0) {
    g.timeLeftToSpawn = Math.max(LEVELS.quickestDrop, LEVELS.firstDropEvery / more)
    const rotten = Math.random() < LEVELS.rottenChance
    const heart = g.heartsToDrop > 0
    if (heart) g.heartsToDrop -= 1
    g.drops.push({
      x: 20 + Math.random() * (g.w - 40),
      y: -20,
      speed: (LEVELS.slowestFall + Math.random() * (LEVELS.fastestFall - LEVELS.slowestFall)) * faster,
      kind: heart ? 'heart' : rotten ? 'rotten' : GOOD[Math.floor(Math.random() * GOOD.length)],
      spin: Math.random() * 6,
    })
  }

  const basketTop = g.h - 24 - BASKET_TOP
  g.drops = g.drops.filter((d) => {
    d.y += d.speed * dt
    d.spin += dt * 2

    const caught = d.y > basketTop - 8 && d.y < basketTop + 24 && Math.abs(d.x - g.basketX) < BASKET_W / 2 + 4
    if (caught) {
      if (d.kind === 'rotten') g.lives -= 1
      else if (d.kind === 'heart') g.lives = Math.min(LEVELS.maxLives, g.lives + 1)
      else g.score += POINTS[d.kind]
      return false
    }

    if (d.y > g.h + 20) {
      // pag miss ang heart, wala lang, hindi nababawasan ng buhay
      if (d.kind !== 'rotten' && d.kind !== 'heart') g.lives -= 1
      return false
    }
    return true
  })

  if (LEVELS.pointsPerHeart > 0) {
    while (g.score >= g.nextHeartAt) {
      g.nextHeartAt += LEVELS.pointsPerHeart
      g.heartsToDrop += 1
    }
  }

  if (g.lives <= 0) {
    g.lives = 0
    g.over = true
  }
}

// Letters ang drawing: bawat letter ay kulay (tingnan dito), tuldok = wala.
// Isang beses lang pini-paint sa hidden canvas, para magaan.
const COLORS: Record<string, string> = {
  K: '#1d2a1f',
  O: '#e8862a', o: '#c46a17',
  G: '#4a9a58', g: '#2e6b3d',
  R: '#d6403a', r: '#a62b25',
  Y: '#f2c230', y: '#d29a14',
  P: '#7a4aa3', p: '#573080',
  S: '#8c9a4e', s: '#626d33',
  N: '#8b5a2b',
  B: '#e0aa5f', b: '#b07a35',
  W: '#ffffff',
  m: '#c4504a',
  H: '#6b4426',
  Z: '#f6f6f0', z: '#cfd5cf',
  C: '#ee9a94',
  F: '#eebf93',
  D: '#c8483c',
  V: '#3f6fb0',
  T: '#e2c06a', t: '#a97c30',
  L: '#6b4423',
}

const SPRITES: Record<Kind, string[]> = {
  heart: [
    '.KKK.KKK.',
    'KRRRKRRRK',
    'KRWRRRRRK',
    'KRRRRRRRK',
    '.KRRRRRK.',
    '..KRRRK..',
    '...KRK...',
    '....K....',
  ],
  carrot: [
    '....gGGg....',
    '.....gG.....',
    '...KKKKKK...',
    '..KOOOOWOK..',
    '..KOOOOOoK..',
    '...KOOOOoK..',
    '...KOOOooK..',
    '....KOOoK...',
    '....KOooK...',
    '.....KOoK...',
    '.....KooK...',
    '......KK....',
  ],
  apple: [
    '.....NN.....',
    '....NgG.....',
    '...KKKNKKK..',
    '..KRRRRRRRK.',
    '.KRWWRRRRRrK',
    '.KRWRRRRRRrK',
    '.KRRRRRRRRrK',
    '.KRRRRRRRrrK',
    '.KRRRRRRrrrK',
    '..KRRRRRrrK.',
    '...KKrrrKK..',
    '............',
  ],
  corn: [
    '.....KK.....',
    '....KYYK....',
    '...KYyYYK...',
    '...KYYyYK...',
    '...KYyYYK...',
    '..KgYYyYgK..',
    '..KGgYYYgGK.',
    '..KGGgYgGGK.',
    '...KGGgGGK..',
    '....KGGGK...',
    '.....KGK....',
    '......K.....',
  ],
  eggplant: [
    '....gGg.....',
    '...KKGGKK...',
    '..KPPPPPPK..',
    '.KPWPPPPPPK.',
    '.KPWPPPPPPK.',
    '.KPPPPPPPpK.',
    '.KPPPPPPPpK.',
    '.KPPPPPPppK.',
    '..KPPPPPppK.',
    '..KPPPPppK..',
    '...KKPPpKK..',
    '.....KK.....',
  ],
  rotten: [
    '............',
    '....KKKK....',
    '..KKSSSSKK..',
    '.KSSSSSSSSK.',
    '.KSSKSSSKSSK',
    '.KSSSSSSSSsK',
    '.KSsSSKKSSsK',
    '.KSSSKSSKSsK',
    '..KSSSSSSsK.',
    '...KKSSsKK..',
    '.....KK.....',
    '............',
  ],
}

// Si ate girl. Nasa kanan siya ng basket; pag malapit sa kanang gilid, iflip siya (tingnan draw).
const GIRL = [
  '.....KKKKKK.....',
  '....KTTTTTTK....',
  '....KTRRRRTK....',
  '.KTTTTTTTTTTTTK.',
  '..KHHFFFFFFHHK..',
  '..KHHFKFFKFHHK..',
  '..KHHCFFFFCHHK..',
  '..KHHFFmmFFHHK..',
  '...KHHKFFKHHK...',
  '...KHHZZZZHHK...',
  '...KHHZZZZHHK...',
  '...KHZZZZZZHK...',
  '...KZZZZZZZZK...',
  '...KFZZZZZZFK...',
  '....KZZZZZZK....',
  '....KZZZZZZK....',
  '....KNNNNNNK....',
  '...KVVVVVVVVK...',
  '...KVVVVVVVVK...',
  '...KVVVKKVVVK...',
  '...KVVK..KVVK...',
  '...KVVK..KVVK...',
  '...KVVK..KVVK...',
  '...KVVK..KVVK...',
  '...KLLK..KLLK...',
  '...KKKK..KKKK...',
]

function basketRows() {
  const w = BASKET_COLS
  const rows: string[] = ['.' + 'K'.repeat(w - 2) + '.', 'K' + 'B'.repeat(w - 2) + 'K', 'K' + 'b'.repeat(w - 2) + 'K']
  for (let y = 0; y < 4; y++) {
    const inset = y === 3 ? 1 : 0
    let row = ''
    for (let x = 0; x < w; x++) {
      if (x < inset || x >= w - inset) row += '.'
      else if (x === inset || x === w - 1 - inset) row += 'K'
      else row += (x + y) % 4 < 2 ? 'B' : 'b'
    }
    rows.push(row)
  }
  rows.push('.' + 'K'.repeat(w - 2) + '.')
  return rows
}

function stamp(grid: string[][], rows: string[], x0: number, y0: number) {
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch !== '.') grid[y0 + y][x0 + x] = ch
    }),
  )
}

function farmerRows() {
  const grid = Array.from({ length: PICTURE_ROWS }, () => Array<string>(PICTURE_COLS).fill('.'))
  stamp(grid, GIRL, PICTURE_COLS - 16, 0)
  stamp(grid, basketRows(), BASKET_X, BASKET_ROW)
  stamp(grid, ['.KKKKK', 'K....K'], 9, BASKET_ROW - 2)
  return grid.map((row) => row.join(''))
}

function paint(rows: string[], px = VEG_PX) {
  const c = document.createElement('canvas')
  c.width = rows[0].length * px
  c.height = rows.length * px
  const x = c.getContext('2d')!
  rows.forEach((row, y) =>
    [...row].forEach((ch, i) => {
      if (ch === '.') return
      x.fillStyle = COLORS[ch]
      x.fillRect(i * px, y * px, px, px)
    }),
  )
  return c
}

let pictures: Record<string, HTMLCanvasElement> | null = null
function getPictures() {
  if (!pictures) {
    const basket = paint(farmerRows(), PX)
    const turned = document.createElement('canvas')
    turned.width = basket.width
    turned.height = basket.height
    const tc = turned.getContext('2d')!
    tc.translate(basket.width, 0)
    tc.scale(-1, 1)
    tc.drawImage(basket, 0, 0)
    pictures = { basket, turned }
    ;(Object.keys(SPRITES) as Kind[]).forEach((k) => (pictures![k] = paint(SPRITES[k])))
  }
  return pictures
}

// Halo ng dalawang kulay, para sa fade ng day/night.
function mix(a: string, b: string, k: number) {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16)
  const ch = (i: number) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * k)
  return 'rgb(' + ch(0) + ',' + ch(1) + ',' + ch(2) + ')'
}

function cloud(c: CanvasRenderingContext2D, x: number, y: number, color: string) {
  const b = PX * 2
  c.fillStyle = color
  c.fillRect(x + b, y, b * 3, b)
  c.fillRect(x, y + b, b * 6, b)
  c.fillRect(x + b, y + b * 2, b * 4, b)
}

export function draw(c: CanvasRenderingContext2D, g: Game) {
  c.imageSmoothingEnabled = false // para hindi mag-blur ang pixels
  const pics = getPictures()
  const ground = g.h - 24

  const n = g.night

  const sky = mix('#a9d8ea', '#141c3a', n)
  c.fillStyle = sky
  c.fillRect(0, 0, g.w, g.h)

  if (n > 0.05) {
    c.fillStyle = '#ffffff'
    for (let i = 0; i < 28; i++) {
      const sxp = (i * 97 + 31) % g.w
      const syp = (i * 53 + 17) % Math.max(60, g.h - 140)
      c.globalAlpha = n * (0.5 + 0.5 * Math.sin(g.t * 2 + i))
      c.fillRect(sxp, syp, i % 3 === 0 ? PX : 2, i % 3 === 0 ? PX : 2)
    }
    c.globalAlpha = 1
  }

  const sx = g.w - 64
  const sunY = 24 + n * g.h
  c.fillStyle = '#f9dc5c'
  c.fillRect(sx + PX * 2, sunY, PX * 6, PX * 8)
  c.fillRect(sx, sunY + PX * 2, PX * 10, PX * 4)
  c.fillStyle = '#f2c230'
  c.fillRect(sx + PX * 2, sunY + PX * 7, PX * 6, PX)

  const moonY = 24 + (1 - n) * g.h
  c.fillStyle = '#f4f1d6'
  c.fillRect(sx + PX * 2, moonY, PX * 6, PX * 8)
  c.fillRect(sx, moonY + PX * 2, PX * 10, PX * 4)
  c.fillStyle = sky
  c.fillRect(sx + PX * 5, moonY + PX, PX * 5, PX * 6)

  const cloudColor = mix('#ffffff', '#4d5878', n)
  const span = g.w + 120
  cloud(c, ((g.t * 8 + 40) % span) - 60, 70, cloudColor)
  cloud(c, ((g.t * 5 + 220) % span) - 60, 170, cloudColor)
  cloud(c, ((g.t * 11 + 120) % span) - 60, 290, cloudColor)

  c.fillStyle = mix('#5f9b4d', '#2d5a3a', n)
  c.fillRect(0, ground, g.w, 9)
  c.fillStyle = mix('#4a8039', '#234a30', n)
  for (let x = 0; x < g.w; x += PX * 4) c.fillRect(x, ground + 6, PX * 2, 3)
  c.fillStyle = mix('#8b6a43', '#4a3924', n)
  c.fillRect(0, ground + 9, g.w, 15)
  c.fillStyle = mix('#74562f', '#3a2b1a', n)
  for (let x = PX * 2; x < g.w; x += PX * 6) c.fillRect(x, ground + 14, PX * 2, PX * 2)
  c.fillStyle = '#1d2a1f'
  c.fillRect(0, ground - 2, g.w, 2)

  for (let x = PX * 5, n = 0; x < g.w; x += PX * 11, n++) {
    c.fillStyle = n % 2 ? '#ffffff' : '#f2c230'
    c.fillRect(x, ground - 5, PX, PX)
    c.fillStyle = '#2e6b3d'
    c.fillRect(x, ground - 2, PX, 2)
  }

  // sway lang, hindi rotate, para hindi mag-blur ang pixels
  g.drops.forEach((d) => {
    const pic = pics[d.kind]
    c.drawImage(pic, Math.round(d.x - pic.width / 2 + Math.sin(d.spin) * 3), Math.round(d.y - pic.height / 2))
  })

  // Pag malapit sa kanang gilid, iniikot si ate para kasya pa rin siya at maabot pa rin ng basket ang dulo.
  const room = PICTURE_COLS * PX - BASKET_W / 2
  const y = Math.round(ground - FARMER_H)
  if (g.basketX + room > g.w) {
    c.drawImage(pics.turned, Math.round(g.basketX - (PICTURE_COLS * PX - BASKET_W / 2)), y)
  } else {
    c.drawImage(pics.basket, Math.round(g.basketX - BASKET_W / 2 - BASKET_X * PX), y)
  }
 }
