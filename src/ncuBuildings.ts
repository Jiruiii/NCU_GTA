import * as THREE from 'three'
import { Town, ink, lit, brickwork, font, type Point } from './streetsKit'

const pi = Math.PI, tau = 2 * pi
const ivory = 0xe0ded6, tile = 0xecece7, stone = 0xadada7, shadow = 0x474f50
const brass = 0xbea471, metal = 0x9ba6a7, dark = 0x243032
const sides = [-1, 1]

/** Hand-painted pane variations. The fixtures, blinds, silhouettes and reflected tree line
 * share the town lettering atlas, so all of the windows together cost one draw call. */
function glassSheet(t: Town) {
  for (let i = 0; i < 16; i++) {
    t.sheet.add('pane' + i, 228, 158, (c, w, h) => {
      const light = i > 11, blind = i % 4 === 3, warm = i > 13
      const interior = c.createLinearGradient(0, 0, 0, h)
      interior.addColorStop(0, light ? '#777b70' : '#142526')
      interior.addColorStop(.55, warm ? '#e3b882' : light ? '#c8cfc2' : '#435853')
      interior.addColorStop(1, light ? '#655444' : '#182d31')
      c.fillStyle = interior
      c.fillRect(0, 0, w, h)
      c.fillStyle = light ? '#39392c60' : '#06161880'
      c.fillRect(9 + t.rand() * 182, 0, 15, h)
      for (let j = 0; j < 8; j++) {
        const x = t.rand() * w
        c.fillRect(x, h - t.rand() * 45 - 25, 6 + t.rand() * 30, 76)
      }
      if (light) {
        c.fillStyle = '#fff9df'
        c.shadowBlur = 9
        c.shadowColor = '#fff8bd'
        for (let j = 0; j < 3; j++) c.fillRect(14 + 72 * j, 31, 50, 3)
        c.shadowBlur = 0
      }
      if (blind || i === 5 || i === 8) {
        const stop = blind ? h - 12 : 45 + 42 * t.rand()
        for (let j = 0; j < stop; j += 4) {
          c.fillStyle = light ? '#cfc29c' : '#728386'
          c.fillRect(0, j, w, 3)
        }
        c.fillStyle = '#363d3b83'
        for (let j = 18; j < w; j += 92) c.fillRect(j, 0, 1, stop)
      }
      const sky = c.createLinearGradient(0, 0, 18, h)
      sky.addColorStop(0, '#accae1b0')
      sky.addColorStop(.38, '#8bb7cb8a')
      sky.addColorStop(.97, '#3f8bac26')
      c.globalAlpha = light ? .4 : .92
      c.fillStyle = sky
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#122e2f3c'
      for (let j = 0; j < 185; j++) {
        const x = t.rand() * w
        c.beginPath()
        c.arc(x, h * .62 + Math.sin(x * .03 + i) * 16 + t.rand() * 40, 1 + 5 * t.rand(), 0, tau)
        c.fill()
      }
      c.globalAlpha = 1
      // Recessed aluminium frame, rubber gaskets, transom and sliding sash
      c.fillStyle = '#101a20'
      for (const x of [0, 74, 150, w - 4]) c.fillRect(x, 0, 5, h)
      for (const y of [0, 41, h - 4]) c.fillRect(0, y, w, 5)
      c.fillStyle = '#acb3ae'
      for (const x of [2, 76, 152, w - 3]) c.fillRect(x, 0, 2, h)
      for (const y of [1, 42, h - 2]) c.fillRect(0, y, w, 2)
      const shade = c.createLinearGradient(0, 0, 0, 26)
      shade.addColorStop(0, '#0a1419d6')
      shade.addColorStop(1, '#0d1b2000')
      c.fillStyle = shade
      c.fillRect(0, 0, w, 26)
    })
  }
}

class Campus extends Town {
  /** Inset glazing in a local +Z facade, with an occasional illuminated room. */
  windows(x: number, y: number, z: number, w: number, h: number, n: number, color = 0xe0e9eb, glow = .12) {
    const dx = w / n
    for (let j = 0; j < n; j++) {
      const pane = this.rand() < glow ? 12 + Math.floor(this.rand() * 4) : Math.floor(this.rand() * 12)
      this.print('pane' + pane, x + dx * (j + .5) - w / 2, y, z, dx + .003, h, false, color)
    }
  }
  label(zh: string, en: string, y: number, z: number, w: number, h: number, color = '#ebcd8e', x = 0) {
    this.sheet.add(zh, 496, 104, (c, W, H) => {
      c.shadowColor = '#131c20af'
      c.shadowOffsetX = 1.3
      c.shadowOffsetY = 2.2
      c.fillStyle = color
      c.font = 'bold ' + (en ? 63 : 79) + 'px ' + font
      const pitch = (W - 4) / zh.length
      c.save()
      c.translate(W / 2, 0)
      c.scale(Math.min(1.08, W * h / (H * w)), 1)
      for (let j = 0; j < zh.length; j++) {
        c.fillText(zh[j], pitch * (j - (zh.length - 1) / 2), en ? 36 : H / 2, pitch - 7)
      }
      c.restore()
      if (en) {
        c.font = '600 24px Georgia,' + font
        c.fillText(en, W / 2, H - 15, W - 16)
      }
    })
    this.print(zh, x, y, z, w, h)
  }
  steps(w: number, front: number, n = 4, depth = .32) {
    for (let j = 0; j < n; j++) {
      const z = front - (j + .5) * depth
      this.box(0, .135 * j + .056, z, w, .16, depth, stone)
      this.box(0, .135 * j + .127, z + depth * .5, w, .03, .038, 0xe2ded5)
    }
  }
  lobby(w: number, z: number, base = .54, h = 3.45, trim = brass, pairs = 2) {
    this.box(0, base + h / 2, z - .12, w, h, .27, dark)
    const n = 2 * Math.ceil(w / 2.8), dx = w / n
    const bays = Math.ceil(n / 3)
    for (let j = 0; j < bays; j++) {
      const pane = [1, 6, 0, 2][j % 4]
      this.print('pane' + pane, ((j + .5) / bays - .5) * w, base + h / 2, z + .022, w / bays, h - .12, false, 0xadcbbb)
    }
    for (let j = 0; j <= n; j++) {
      const x = dx * (j - n / 2)
      this.box(x, base + h / 2, z + .07, .09, h, .11, trim)
      if (j >= n / 2 - pairs && j < n / 2 + pairs) {
        const x1 = x + (j % 2 === (n / 2 - pairs) % 2 ? dx - .16 : .16)
        this.box(x1, base + 1.18, z + .16, .035, .58, .04, 0xddd6b8)
        for (const dy of [.94, 1.42]) this.box(x1, base + dy, z + .1, .038, .04, .12, trim)
      }
    }
    for (const y of [.12, 2.44, h - .06]) this.box(0, base + y, z + .08, w, .11, .1, trim)
    this.box(0, base + 1.1, z + .055, w, .068, .04, 0xf6e5c2)
    if (pairs > 0) for (const s of sides) {
      this.panel(s * .5 * dx, base + 1.59, z + .068, .28, .39, 0xe6e5de)
      this.panel(s * .5 * dx, base + 1.71, z + .074, .25, .075, 0x1d5767)
      for (let i = 0; i < 4; i++) this.panel(s * .5 * dx, base + 1.62 - i * .05, z + .074, .21, .013, shadow)
    }
  }
  /** Long university lab wings. Horizontal concrete brows cast actual shadows into each bay. */
  wing(w: number, d: number, n: number, floor: number, paint = ivory, glazing = 0xcee2ea, pitch = 3.6, fins = false) {
    const h = n * floor
    this.box(0, h / 2 - .1, 0, w - .7, h + .2, d - .7, paint)
    this.box(0, .3, 0, w - .42, .8, d - .42, 0x777c7d)
    this.box(0, h + .12, 0, w, .68, d, paint)
    this.box(0, h + .52, 0, w + .04, .12, d + .04, stone)
    for (let face = 0; face < 4; face++) this.at(0, 0, face * pi / 2, () => {
      const width = (face % 2 ? d : w) - 1.6, z = (face % 2 ? w : d) * .5 - .35
      const bays = Math.max(2, Math.round(width / pitch))
      for (let j = 0; j < n; j++) {
        const y = (j + .545) * floor, height = floor * .57
        this.panel(0, y, z + .017, width + .04, height + .2, shadow)
        this.windows(0, y, z + .033, width, height, bays, glazing)
        this.box(0, y - height / 2 - .08, z + .08, width + .19, .14, .36, stone)
        this.box(0, y + height / 2 + .13, z + .12, width + .33, .19, .4, paint)
      }
      const span = width / bays
      for (let i = 0; i <= bays; i++) {
        const x = -width / 2 + i * span
        if (fins || !(i % 3) || i === bays) this.box(x, h * .5, z + .14, fins ? .2 : .33, h, .42, paint)
        else this.panel(x, h * .5, z + .05, .12, h, paint)
      }
    })
  }
  equipment(x: number, h: number, z: number, n: number) {
    this.box(x, h + .94, z, n * 1.52 + .4, 1.88, 3.3, stone)
    this.box(x, h + 1.95, z, n * 1.52 + .55, .16, 3.5, ivory)
    for (let j = 0; j < n; j++) {
      const a = x + (j - (n - 1) * .5) * 1.52
      this.panel(a, h + 1, z + 1.67, 1.29, 1.22, shadow)
      for (let k = 0; k < 8; k++) this.panel(a, h + .46 + k * .15, z + 1.68, 1.29, .06, metal)
      this.pole(a, h + 2.022, z, .074, .573, shadow, 12, .573, ink, true)
      for (let k = -2; k <= 2; k++) this.box(a, h + 2.101, z + k * .18, .98, .025, .044, metal)
    }
  }
  roof(w: number, d: number, y: number) {
    for (const s of sides) {
      this.box(s * (w / 2 - .27), y + .28, 0, .19, .63, d - .34, stone)
      this.box(0, y + .28, s * (d / 2 - .27), w - .72, .63, .19, stone)
      this.box(s * (w / 2 - .27), y + .63, 0, .25, .079, d - .29, tile)
      this.box(0, y + .63, s * (d / 2 - .27), w - .72, .079, .25, tile)
      // Low service conduits on the roof keep the aerial silhouette legible.
      this.box(0, y + .17, -d * .27 + s * .19, w * .84, .21, .29, metal)
      this.box(s * .316 * w, y + .15, -.035 * d, .42, .2, .49 * d, stone)
      for (let j = -2; j <= 2; j++) {
        this.box(s * w * .316, y + .28, d * (-.035 + .11 * j), .51, .055, .09, shadow)
      }
    }
    for (let i = 0; i < Math.floor(w / 4); i++) {
      this.box(i * 4.13 - .38 * w, y + .075, -d * .27, .14, .3, .83, stone)
    }
  }
  /** Annular concrete or metal band. A partial sweep leaves open views through a gallery. */
  ring(r: number, bottom: number, height: number, width: number, color: number, start = -pi, end = pi, n = 56) {
    for (let j = 0; j < n; j++) {
      const a = start + (end - start) * j / n, b = start + (end - start) * (j + 1) / n
      const point = (angle: number, radius: number, y: number): Point => [Math.sin(angle) * radius, y, Math.cos(angle) * radius]
      const top = bottom + height, inside = r - width
      const A = point(a, r, bottom), B = point(b, r, bottom), C = point(b, r, top), D = point(a, r, top)
      const E = point(a, inside, bottom), F = point(b, inside, bottom), G = point(b, inside, top), H = point(a, inside, top)
      this.face(A, B, C, D, color)
      this.face(D, C, G, H, color)
      this.face(B, A, E, F, color)
      if (inside > 0) this.face(F, E, H, G, color)
      if (!j && end - start < tau) this.face(E, A, D, H, color)
      if (j === n - 1 && end - start < tau) this.face(B, F, G, C, color)
    }
  }
}

/** Engineering Building V. Two wings frame the open-sided CSIE gallery. */
function engineeringV(t: Campus) {
  for (const s of sides) t.at(22 * s, -5.75, 0, () => {
    t.wing(28.6, 30.35, 4, 4, ivory, 0xbdd7ce)
    t.roof(28.6, 30.35, 16.58)
    t.equipment(-4 * s, 16.58, -5, 5)
    t.box(7 * s, 8.49, 15.3, 3.35, 17.12, .82, tile)
    for (let k = 0; k < 4; k++) {
      t.panel(7 * s, k * 4 + 2.36, 15.73, 2.38, 1.32, shadow)
      for (let i = 0; i < 6; i++) t.panel(7 * s, k * 4 + 1.83 + i * .21, 15.75, 2.34, .125, stone)
    }
    if (s === 1) {
      t.box(-1, 4.31, 16.88, 10.8, .65, 4.35, ivory)
      t.label('工程五館', 'Engineering Building V', 4.29, 19.08, 4.7, .66, '#2f4c5f', -1)
      t.at(-1, 15.34, 0, () => t.lobby(7, 0, .27, 3.75, metal, 1))
      t.at(-1, 17, 0, () => t.steps(8.25, 1.94, 2, 1.78))
      for (const x of [-4.9, 2.9]) t.pole(x, 0, 18, 4.02, .22, ivory, 10)
    }
  })
  t.box(0, 8.15, -12.82, 16.22, 16.42, 16.28, stone)
  t.box(0, 16.5, -12.82, 17, .32, 16.33, ivory)
  t.at(0, 7.72, 0, () => {
    // Broad curved granite risers and a recessed, brass-framed foyer.
    for (let j = 0; j < 4; j++) {
      const r = 13.18 - j * .39
      t.pole(0, j * .135 - .014, 0, .152, r, 0x999a97, 64, r, ink, true)
      t.ring(r + .01, j * .135 + .11, .028, .09, ivory, -pi / 2, pi / 2, 32)
    }
    t.pole(0, .54, 0, 16.25, 7.48, 0x475253, 40)
    t.lobby(11.65, 7.52, .54, 3.72, brass, 2)
    for (const s of sides) {
      t.box(5.94 * s, 2.4, 7.25, .46, 3.82, 1.5, 0x872d22)
      t.at(5.72 * s, 7.39, .86 * s, () => {
        t.at(2.47 * s, 0, 0, () => t.lobby(4.88, 0, .54, 3.72, brass, 0))
      })
      for (const a of [.35, 1.04, 1.68]) {
        const x = s * 10.18 * Math.sin(a), z = 10.18 * Math.cos(a)
        t.pole(x, .54, z, 3.8, .55, tile, 18)
        for (const y of [.55, 4.09]) t.pole(x, y, z, .145, .568, brass, 18)
      }
    }
    for (let j = 0; j < 4; j++) t.box(-9.48, .76 + 1.51 * j, 8.16, 1.46, 1.49, 2, 0xc00d23)
    t.box(-9.48, 3.03, 8.16, 1.42, 6.04, 1.92, 0x5d1920)
    for (let j = -8; j <= 8; j++) {
      t.at(0, 0, j * tau / 20, () => {
        for (const y of [7.07, 10.93, 14.83]) t.windows(0, y, 7.5, 2.36, 2.8, 1, 0x90b5be, .13)
      })
    }
    t.ring(11.27, 4.23, .31, 11.27, stone)
    t.ring(11.27, 4.54, 1.69, 4.1, tile)
    t.ring(10.16, 8.17, .57, 3.06, ivory)
    t.ring(11.27, 11.92, 1.6, 4.08, tile)
    for (const y of [4.61, 6.14, 12, 13.43]) t.ring(11.29, y, .047, .085, stone)
    // Vertical piers, setback floor and handrails leave the two-storey banner bay open.
    for (let j = -3; j <= 3; j++) {
      const angle = .34 + j * .77
      t.at(0, 0, angle, () => {
        t.box(0, 9.07, 10.67, 2.11, 5.7, 1.16, tile)
        t.box(0, 15.15, 9.59, .83, 3.26, 2.93, ivory)
        if (j === 0) {
          t.sheet.add('csie', 122, 752, (c, w, h) => {
            c.font = 'bold 91px "DFKai-SB","KaiTi",' + font
            c.shadowColor = '#241403'
            c.shadowOffsetX = 2
            c.shadowOffsetY = 3
            const g = c.createLinearGradient(7, 0, w - 7, 0)
            g.addColorStop(0, '#866133')
            g.addColorStop(.5, '#ffe4a0')
            g.addColorStop(1, '#b99454')
            c.fillStyle = g
            Array.from('資訊工程學系').forEach((ch, i) => c.fillText(ch, w / 2, (i + .51) * h / 6))
          })
          t.print('csie', 0, 9.74, 11.32, 1.07, 6.63)
        }
      })
      if (j !== -1) t.ring(11.28, 8.1, 1.17, 1.22, tile, angle + .07, angle + .7, 7)
    }
    for (const h of [6.53, 13.68, 13.96, 14.26]) t.ring(11.09, h, .058, .079, dark)
    for (let i = 0; i < 30; i++) t.at(0, 0, tau * i / 30, () => {
      t.box(0, 13.89, 11.04, .055, .74, .08, dark)
      t.box(0, 6.4, 11.04, .05, .35, .075, metal)
    })
    // Thin circular pergola with parallel blades above the terrace.
    t.ring(12, 16.8, .44, 1.41, tile)
    t.ring(10.65, 16.47, .35, .63, ivory)
    for (let i = -10; i <= 10; i++) t.box(i, 16.91, 0, .42, .43, 2 * Math.sqrt(112.8 - i * i), ivory)
    t.pole(0, 16.68, 0, .38, 7.48, stone, 40, 7.48, ink, true)
    t.sheet.add('banner', 612, 191, (c, w, h) => {
      const sky = c.createLinearGradient(0, 0, w, h)
      sky.addColorStop(0, '#0a4295')
      sky.addColorStop(.5, '#116dc2')
      sky.addColorStop(1, '#01437b')
      c.fillStyle = sky
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#9ad1f191'
      for (let i = 0; i < 19; i++) {
        c.beginPath()
        c.moveTo(0, 127 + i * 3)
        c.bezierCurveTo(350, 22, 463, 150 + i * 6, w, 125 + i * 2)
        c.stroke()
      }
      c.fillStyle = '#ecfaff'
      c.font = 'italic bold 52px ' + font
      c.fillText('中流砥柱　大智大勇', w / 2, 58)
      c.fillText('資深望重　工程之首', w / 2, 131)
    })
    t.at(0, 0, -.045, () => {
      t.print('banner', 0, 9.08, 10.64, 6.61, 2.07)
      for (const h of [8.02, 10.14]) t.box(0, h, 10.64, 6.82, .045, .05, metal)
    })
  })
}

/** The auditorium has a low curtain wall and a sequence of overlapping curved roof shells. */
function auditorium(t: Campus) {
  t.pole(0, -.16, 0, 12.26, 16.28, 0x393c37, 56)
  t.pole(0, 12.1, 0, .47, 16.72, tile, 56, 16.72, ink, true)
  t.ring(16.64, -.08, .34, .47, stone)
  t.ring(16.69, 12.47, .42, .24, ivory)
  // Glass curtain bays follow tangent planes around the perimeter.
  const count = 56, step = tau / count
  for (let j = 0; j < count; j++) t.at(0, 0, step * j, () => {
    if (j > 1 && j < count - 1) {
      t.windows(0, 1.78, 16.36, 1.844, 3.12, 1, 0xe5b97e, .72)
    }
    for (let i = 0; i < 3; i++) {
      t.print('pane' + (i === 2 ? 2 : (j + i) % 4 ? 13 : 14), 0, 4.85 + 2.91 * i, 16.36, 1.844, 2.92, false,
        i === 2 ? 0x93c4e4 : 0xe6d5a9)
    }
    t.box(.92, 6.15, 16.395, .055, 11.98, .087, dark)
  })
  for (let j = 0; j < 7; j++) t.ring(16.53, 3.32 + j * 1.45, .117, .23, metal)
  t.lobby(5.58, 16.48, .04, 3.23, metal, 1)
  t.box(0, 3.62, 16.46, 6.54, .67, .88, shadow)
  t.label('大禮堂', 'Multi-functional Auditorium', 3.62, 16.925, 4.4, .62)
  // Variegated copper cladding. Horizontal seams are staggered between strips.
  t.sheet.add('copper', 360, 254, (c, w, h) => {
    const colors = ['#766558', '#af7644', '#916a4b', '#605347', '#927455', '#8a613e', '#b38f68', '#6e5643']
    c.fillStyle = '#60432c'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 16; i++) {
      for (let k = -1; k < 4; k++) {
        const x = w * i / 16, y = (k + (i % 2) * .5) * h / 4
        c.fillStyle = colors[Math.floor(t.rand() * colors.length)]
        c.fillRect(x, y, w / 16 - 1, h / 4 - 1)
        c.fillStyle = '#ffeccc30'
        c.fillRect(x, y, 1, h / 4)
      }
    }
  })
  const shells = [
    [-12.86, -8.97, 7.36, 10, 23.35],
    [-8.97, -4.14, 10, 11.87, 21.97],
    [-4.14, .74, 11.87, 12.39, 20.8],
    [.74, 5.63, 12.39, 11.96, 19.56],
    [5.63, 10.45, 11.96, 9.19, 18.17]
  ]
  for (let j = 0; j < shells.length; j++) {
    const [back, front, w1, w2, y] = shells[j]
    const paint = j ? 0xc4a88d : ivory
    for (let i = 0; i < 24; i++) {
      function section(index: number, forward: boolean, height: number): Point {
        const f = index / 12 - 1, r = 1 - f * f
        return [(forward ? w2 : w1) * f, height + .84 * r, (forward ? front : back) + 2.72 * r]
      }
      const a = section(i, false, y), b = section(i + 1, false, y)
      const d = section(i, true, y - .48), c = section(i + 1, true, y - .48)
      const low = j === shells.length - 1 ? 11.5 : y - 2.4
      t.face(d, c, b, a, paint, ink, .9 + .15 * t.rand())
      if (j < shells.length - 1) {
        t.face(section(i, true, low), section(i + 1, true, low), c, d, j ? 0x8f633e : ivory)
      } else {
        const colors = [0xa87140, 0x775339, 0x966c4e, 0x564d46, 0xb78858, 0x98603b]
        const step = (y - .48 - low) / 3
        for (let k = 0; k < 4; k++) {
          const a = Math.max(low, low + step * (k - (i % 2) * .5))
          const b = Math.min(y - .48, low + step * (k + 1 - (i % 2) * .5))
          if (b > a) t.face(section(i, true, a), section(i + 1, true, a),
            section(i + 1, true, b), section(i, true, b), colors[(i * 3 + k * 2 + Math.floor(i / 3)) % colors.length])
        }
      }
      t.beam(d, c, .085, j ? brass : ivory, 4)
      if (!j) t.face(section(i + 1, false, 11.6), section(i, false, 11.6), a, b, ivory)
    }
    for (const s of sides) t.at(s * (w1 + w2) / 2, (back + front) / 2, s * (pi / 2 + Math.atan2(w2 - w1, front - back)), () => {
      const w = Math.hypot(front - back, w2 - w1)
      t.box(0, 12 + (y - 12.55) / 2, -.12, w, y - 12.55, .26, j ? 0x865934 : ivory)
      if (j) t.print('copper', 0, 12 + (y - 12.55) / 2, .025, w, y - 12.55)
      t.box(0, y - .5, 0, w, .16, .19, paint)
    })
  }
}

/** The gridded library entrance encloses an oversized circular mullioned transom. */
function library(t: Campus) {
  t.at(0, -1.95, 0, () => {
    t.wing(49.8, 22.94, 7, 4.08, 0xc8c7be, 0xb4dcf5, 3.29)
  })
  const face = 9.58
  t.box(0, 14.74, face, 45, 29.55, .72, 0xc7c7bf)
  for (const side of sides) {
    t.box(22.29 * side, 15.89, 9.54, 5.23, 31.96, 2.94, 0xc5c5bd)
    t.box(22.29 * side, 30.5, -1.25, 5.23, 2.68, 23.53, 0xc5c5bd)
  }
  t.box(0, 30.52, 0, 39.6, 2.7, 22, 0xc7c6bc)
  t.box(0, 31.94, -1.02, 49.86, .19, 24.3, stone)
  t.at(0, -1.02, 0, () => t.roof(49.86, 24.3, 32.035))
  t.equipment(-9, 32.03, -7.42, 7)
  t.equipment(12, 32.03, -7.42, 4)
  t.box(0, 33.46, -.47, 9.41, 2.9, 7.15, 0xc7c6bc)
  t.box(0, 34.98, -.47, 9.84, .19, 7.52, ivory)
  t.windows(0, 33.58, 3.13, 7.74, 1.29, 3, 0x77989e)
  for (const s of sides) {
    t.box(8.31 * s, 32.54, -.62, 7.24, .71, 1.57, metal)
    t.box(11.23 * s, 32.54, -3.35, 1.41, .7, 4.36, metal)
    for (let k = 0; k < 5; k++) t.box((5.06 + k * 1.58) * s, 32.55, -.62, .084, .77, 1.63, stone)
  }
  for (let j = -5; j <= 5; j++) {
    const x = j * 3.47
    for (let i = 0; i < 7; i++) {
      if ((Math.abs(j) < 2 && !i) || (j === 0 && i === 3)) continue
      const y = 2.41 + 3.88 * i
      t.panel(x, y, 10, 2.94, 2.91, shadow)
      t.windows(x, y, 10.025, 2.79, 2.68, 1, 0xcae7f9, .045)
      t.box(x, y - 1.41, 10.09, 2.97, .12, .31, stone)
      t.box(x, y + 1.42, 10.08, 3.01, .13, .32, ivory)
    }
  }
  t.windows(0, 27.94, 10.01, 39.12, 1.88, 16, 0xadcde0)
  t.steps(40, 13.47, 4, .44)
  t.box(0, .209, 10.4, 39.9, .64, 2.72, stone)
  t.lobby(12.92, 10.16, .54, 3.36, metal, 3)
  // Repeating horizontal and vertical elements project nearly two metres.
  for (const side of sides) for (let j = 0; j < 5; j++) {
    const x = side * (1.735 + j * 3.47)
    const h = j < 2 ? 12.6 : 8.84, bottom = j < 2 ? 4.47 : .54
    t.box(x, (h + bottom) / 2, 10.82, .38, h - bottom, 1.74, stone)
    t.box(x, (h + bottom) / 2, 11.7, .159, h - bottom, .22, ivory)
  }
  for (const [y, w] of [[4.07, 36.5], [8.22, 36.5], [12.16, 10.8]]) {
    t.box(0, y, 10.71, w, .84, 1.74, stone)
    t.box(0, y + .46, 10.78, w + .31, .13, 1.81, ivory)
    t.box(0, y - .46, 10.78, w + .31, .13, 1.81, ivory)
  }
  t.beam([0, 14.13, 9.93], [0, 14.13, 11.43], 1.89, stone, 36, 1.89, ink, true)
  t.beam([0, 14.13, 11.42], [0, 14.13, 11.53], 1.73, 0x6192ac, 36, 1.73, ink, true)
  for (const d of [0, 1]) t.box(0, 14.13, 11.61, d ? 3.49 : .088, d ? .088 : 3.49, .088, metal)
  t.label('圖書館', '', 4.06, 11.862, 10.55, .98)
}

function oldLibrary(t: Campus) {
  t.sheet.add('breezeBlock', 140, 760, (c, w, h) => {
    c.fillStyle = '#f1ead9'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 7; i++) for (let j = 0; j < 38; j++) {
      const x = i * 20, y = j * 20
      c.fillStyle = '#b1aa96'
      c.fillRect(x, y, 1, 20)
      c.fillRect(x, y, 20, 1)
      c.fillStyle = '#41483b'
      for (const dx of [6, 14]) for (const dy of [6, 14]) {
        c.beginPath()
        c.arc(x + dx, y + dy, 3.35, 0, tau)
        c.fill()
      }
    }
  })
  t.box(0, 5.4, 0, 42.4, 10.95, 18.21, ivory)
  t.box(0, 11.07, 0, 47.95, 1.34, 23.95, tile)
  t.box(0, 11.81, 0, 48, .18, 24, stone)
  t.roof(48, 24, 11.9)
  for (const s of sides) {
    t.box(0, 12.01, s * 2.52, 26.52, .31, 3.71, ivory)
    t.box(0, 12.13, s * 2.52, 25.74, .15, 3.18, 0x56767e)
    for (let k = -6; k <= 6; k++) t.box(k * 2.02, 12.22, s * 2.52, .14, .14, 3.47, metal)
  }
  t.box(0, .21, 0, 47.8, .66, 21.4, stone)
  for (const s of sides) t.box(s * 13.45, .21, 0, 20.9, .66, 23.89, stone)
  for (let j = 0; j < 4; j++) t.at(0, 0, j * pi / 2, () => {
    const side = j % 2 === 1, n = side ? 6 : 12, z = side ? 21.24 : 9.14
    for (let i = 0; i <= n; i++) {
      const x = (i - n * .5) * 3.88 * (side ? .98 : 1)
      if (side || x !== 0) t.box(x, 5.43, z + 2.47, .41, 9.98, .55, tile)
      t.box(x, 10.22, z + 1.34, .37, .42, 2.51, ivory)
    }
    for (let i = 0; i < n * 2 - 2; i++) {
      const x = (i - n + 1.5) * (side ? 1.75 : 1.9)
      if (!side && Math.abs(x) < 1.8) {
        t.print('breezeBlock', x, 7.06, z, 1.13, 6.27)
      } else {
        t.print('breezeBlock', x, 5.49, z, 1.21, 9.34)
        if (i % 4 === 2) {
          t.box(x + .29, 4.07, z + .28, .93, .61, .61, 0xcac8b9)
          t.beam([x + .21, 4.07, z + .59], [x + .21, 4.07, z + .62], .254, shadow, 12, .254, ink, true)
          for (let k = -2; k <= 2; k++) t.panel(x + .21, 4.07 + .083 * k, z + .636, .42, .02, metal)
        }
      }
    }
    if (!side) {
      t.lobby(3.68, z + .06, .54, 3.08, metal, 1)
      t.box(0, 3.75, z + .36, 3.98, .19, .76, tile)
      t.label('館書圖正中', '', 11.07, 11.995, 9.96, 1.21, '#ad8252')
      t.steps(6, 11.98, 4)
    }
  })
}

function administration(t: Campus) {
  t.at(0, -2.43, 0, () => {
    t.wing(47.92, 17.9, 4, 3.46, tile, 0xadcac3, 3.1, true)
    t.roof(47.92, 17.9, 14.42)
  })
  t.equipment(-9, 14.42, -3, 4)
  t.equipment(12, 14.42, -7, 3)
  for (const s of sides) {
    t.box(19.76 * s, 7.29, 6.13, 7.94, 14.75, 3.03, ivory)
    for (let j = 0; j < 4; j++) {
      t.windows(19.76 * s, 1.96 + j * 3.46, 7.675, 6.78, 1.8, 2, 0x93b2b7)
      t.box(19.76 * s, 2.98 + j * 3.46, 7.78, 7.32, .19, .41, tile)
    }
    t.box(19.76 * s, 14.7, 6.13, 8.03, .17, 3.34, stone)
  }
  t.box(0, 7.01, 6.57, 10.61, 14.35, 1.21, ivory)
  for (let j = 0; j < 3; j++) {
    t.windows(0, 5.81 + 3.26 * j, 7.2, 8.06, 2.46, 3, 0x8ba7ae)
    t.box(0, 7.12 + 3.26 * j, 7.39, 8.3, .18, .61, tile)
  }
  for (const x of [-4.14,-1.4,1.4,4.14]) t.box(x, 8.94, 7.36, .22, 9.12, .67, tile)
  t.lobby(9.8, 7.32, .4, 3.47, brass)
  t.steps(13.8, 11.46, 3, .41)
  t.box(0, .14, 8.75, 13.78, .53, 2.99, stone)
  t.box(0, 3.96, 8.94, 12.36, .37, 4.69, shadow)
  t.box(0, 4.43, 8.94, 12.74, .85, 4.89, ivory)
  t.box(0, 4.94, 8.94, 12.8, .17, 4.98, stone)
  t.label('行政大樓', 'Administrative Building', 4.45, 11.41, 6.09, .84, '#36444c')
  for (const s of sides) {
    for (const z of [7.32, 10.76]) {
      t.box(5.58 * s, 1.93, z, .49, 3.82, .48, tile)
      t.box(5.58 * s, .42, z, .56, .82, .56, stone)
    }
    t.box(2.98 * s, 3.76, 9.65, 2.42, .055, .15, 0xffebca, lit)
    // Narrow brass notice cases flanking the glazed doors.
    t.box(6.82 * s, 1.51, 6.92, 2.55, 1.31, .28, brass)
    t.panel(6.82 * s, 1.51, 7.08, 2.41, 1.2, 0x2f6458)
    for (let j = -2; j <= 2; j++) t.panel(6.82 * s + j * .43, 1.62 - .13 * t.rand(), 7.09, .4, .57, j % 2 ? 0xc8d5d3 : ivory)
  }
}

function lectureHall(t: Campus) {
  t.box(0, 6.04, -2.31, 49.78, 12.3, 27, 0xfbd4be, brickwork)
  t.box(0, 12.32, -2.31, 49.95, .46, 27.18, tile)
  t.box(0, 13.9, -3.88, 34.6, 3.41, 19.55, ivory)
  t.box(0, 15.72, -3.88, 34.91, .28, 19.71, stone)
  t.at(0, -3.88, 0, () => t.roof(34.91, 19.71, 15.86))
  t.equipment(-9, 15.86, -8.84, 3)
  for (let j = 0; j < 4; j++) t.at(0, 0, j * pi / 2, () => {
    const side = j % 2 === 1
    const w = side ? 26.89 : 49.7, z = side ? 24.89 : j === 0 ? 11.19 : 15.81
    const n = side ? 6 : 12, x = side ? (j === 1 ? 2.31 : -2.31) : 0
    t.box(x, 1.31, z + .013, w, 2.82, .09, stone)
    for (let i = 0; i < n; i++) {
      const ax = x + (i + .5 - n / 2) * w / n
      if (j === 0 && Math.abs(ax) < 8) continue
      t.box(ax, 7.18, z + .02, 2.98, 7.1, .15, ivory)
      t.windows(ax, 7.18, z + .11, 2.46, 6.68, 1, 0xadbeca)
      for (let k = 0; k < 6; k++) t.panel(ax, 3.94 + k * 1.3, z + .123, 2.56, .084, ivory)
    }
  })
  t.box(0, 6.56, 11.2, 16.87, 13.37, 2.38, ivory)
  t.box(0, 7.4, 12.46, 13.85, 7.2, .28, 0xd6c4ab)
  t.windows(0, 7.5, 12.69, 12.6, 6.21, 5, 0x90a8af)
  t.lobby(13.8, 12.75, .54, 3.32, brass)
  t.steps(17.83, 15.97, 4, .41)
  t.box(0, .21, 13.25, 17.82, .65, 2.12, stone)
  for (const x of [-7.11,-4.61,-2.31,2.31,4.61,7.11]) {
    t.box(x, 7.76, 13.09, .46, 7.18, 1.29, tile)
    if (Math.abs(x) > 2.4) t.box(x, 2.11, 14.04, .51, 4.12, .52, tile)
  }
  t.box(0, 4.11, 13.99, 16.79, .32, 3.21, tile)
  t.box(0, 11.75, 12.83, 17.28, 1.84, 2.36, ivory)
  t.box(0, 12.74, 12.83, 17.68, .19, 2.53, stone)
  t.label('大講堂', 'Grand Lecture Hall', 11.77, 14.04, 8.73, 1.49, '#805b30')
}

function labs(t: Campus, second: boolean) {
  const w = second ? 63.88 : 61.88, d = second ? 39.86 : 33.86
  const glass = second ? 0x6faffc : 0xb0cad1, paint = second ? tile : 0xd8d4c8
  const n = second ? 5 : 4, h = 3.77 * n
  t.at(0, 6.85 - d / 2, 0, () => t.wing(w, 13.67, n, 3.77, paint, glass, 3.23))
  for (const s of sides) t.at((w / 2 - 7.02) * s, 6.37, 0, () => {
    t.wing(13.98, d - 12.77, n, 3.77, paint, glass, 3.23)
    t.equipment(0, h + .58, -1.7, 4)
  })
  const z = d / 2 - 4.76
  t.at(0, z - 5.48, 0, () => t.wing(w - 26.14, 10.88, n - 1, 3.77, paint, glass, 3.4, !second))
  t.box(0, h / 2 - .87, z - .19, 13.17, h - 1.53, 1.99, second ? 0x99a1a2 : 0xd1c9b9)
  t.lobby(10.18, z + 1.08, .54, 3.72, metal)
  t.steps(14.58, z + 4.71, 4)
  t.box(0, .21, z + 2, 14.53, .64, 2.88, stone)
  t.box(0, 4.43, z + 2.22, 14.44, .57, 4.43, ivory)
  t.box(0, 4.69, z + 4.42, 13.97, .93, .21, second ? 0x26496b : shadow)
  t.label(second ? '工程二館' : '工程一館', second ? 'Engineering Building II' : 'Engineering Building I', 4.69, z + 4.55, 6.47, .94)
  for (const x of [-6, -5.46, 5.46, 6]) t.box(x, 2.17, z + 3.96, .27, 4.21, .42, ivory)
  for (let j = 1; j < n - 1; j++) t.windows(0, 2.58 + 3.77 * j, z + .84, 10.24, 2.22, 4, glass)
}

import {campusElevation} from './terrain'
export function buildAcademics(scene: THREE.Scene) {
  const t = new Campus()
  t.surface=campusElevation
  glassSheet(t)
  const glassBottom = t.sheet.coords.get('pane15')![1]
  const litStart = t.sheet.coords.get('pane12')!
  function hall(x:number,z:number,fn:()=>void){
    t.level(x,z,()=>t.at(x,z,0,fn))
  }
  hall(-68,-378,()=>engineeringV(t))
  hall(0,-168,()=>auditorium(t))
  hall(0,-89,()=>library(t))
  hall(0,-125,()=>oldLibrary(t))
  hall(0,-46,()=>administration(t))
  hall(-89,-47,()=>lectureHall(t))
  hall(-74,-150,()=>labs(t,false))
  hall(-74,-206,()=>labs(t,true))
  const lattice = new THREE.Vector4(...t.sheet.coords.get('breezeBlock')!)
  const copper = new THREE.Vector4(...t.sheet.coords.get('copper')!)
  const start = scene.children.length
  t.finish(scene)
  for (const mesh of scene.children.slice(start)) {
    // World-projected ivory tile joints fade away as they approach a screen pixel.
    // Only this Town instance uses the material, and all of its districts share it.
    if (mesh instanceof THREE.Mesh && mesh.name.endsWith('/ architecture')) {
      const mat = mesh.material as THREE.MeshLambertMaterial
      mat.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          float ceramic = smoothstep(.4, .91, vColor.r);
          diffuseColor.rgb = mix(diffuseColor.rgb, vColor.rgb * vec3(1.17, 1.2, 1.27), ceramic * .52);
          vec2 cell = vMapUv * vec2(23., 22.);
          vec2 aa = max(fwidth(cell), vec2(0.001));
          vec2 joint = abs(fract(cell + .5) - .5);
          vec2 lines = 1. - smoothstep(vec2(.011), vec2(.024) + aa * .39, joint);
          lines *= 1. - smoothstep(vec2(.02), vec2(.42), aa);
          diffuseColor.rgb *= 1. - .36 * max(lines.x, lines.y) * smoothstep(.23, .8, vColor.r);
        `)
      }
    }
    if (mesh instanceof THREE.Mesh && mesh.name.endsWith('/ lettering')) {
      const mat = mesh.material as THREE.MeshBasicMaterial
      // Only the window rows participate in the moving sky reflection. Signs and
      // lettering keep their own color even though they use the same atlas.
      mat.onBeforeCompile = shader => {
        shader.uniforms.glassUV = { value: new THREE.Vector3(glassBottom, litStart[0], litStart[3]) }
        shader.uniforms.latticeUV = { value: lattice }
        shader.uniforms.copperUV = { value: copper }
        shader.vertexShader = 'varying vec3 vGlassWorld;\n' + shader.vertexShader.replace('#include <project_vertex>', `
          #include <project_vertex>
          vGlassWorld = (modelMatrix * vec4(transformed, 1.)).xyz;
        `)
        shader.fragmentShader = `
          uniform vec3 glassUV;
          uniform vec4 latticeUV, copperUV;
          varying vec3 vGlassWorld;
          bool inPanel(vec2 p, vec4 rect) {
            return all(greaterThanEqual(p, rect.xy)) && all(lessThanEqual(p, rect.zw));
          }
        ` +
          shader.fragmentShader.replace('#include <color_fragment>', `
            #include <color_fragment>
            vec3 wallN = normalize(cross(dFdx(vGlassWorld), dFdy(vGlassWorld)));
            vec3 skyTint = vec3(.43, .62, .84);
            #ifdef USE_FOG
              skyTint = fogColor;
            #endif
            float day = smoothstep(.06, .6, skyTint.b);
            if (vMapUv.y >= glassUV.x) {
              float bulb = step(glassUV.y, vMapUv.x) * step(vMapUv.y, glassUV.z);
              vec3 ray = normalize(vGlassWorld - cameraPosition);
              float fresnel = 1.0 - abs(dot(ray, wallN));
              float leafLine = .065 + .04 * sin(dot(vGlassWorld.xz, vec2(.55))) + .014 * sin(vGlassWorld.x * 6.);
              float clearSky = smoothstep(leafLine - .09, leafLine + .07, ray.y);
              float strength = .027 + .31 * fresnel * fresnel + .087 * clearSky;
              vec3 local = diffuseColor.rgb * mix(.3 + .7 * day, 1.24 - .38 * day, bulb);
              diffuseColor.rgb = mix(local, skyTint, strength * (1. - bulb * .55));
            } else if (inPanel(vMapUv, latticeUV) || inPanel(vMapUv, copperUV)) {
              diffuseColor.rgb *= mix(vec3(.17, .17, .3), vec3(.66, .71, .78), day);
            }
          `)
      }
    }
    mesh.name = mesh.name.replace('Zhongli /', 'NCU academics /')
  }
}
