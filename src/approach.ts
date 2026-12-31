import type { Scene } from 'three'
import { Town, font, ink, lit, pavement, tiled, type Point } from './streetsKit'
import { tree, cluster } from './streetsTrees'

type Block = { x: number, z: number, w: number, d: number }
const road = 0x555659, white = 0xfffcf3, yellow = 0xffcd41
const stone = 0xb9b3a5, steel = 0x8c9b9a, dark = 0x3a4749
const canal = -242

function signs(t: Town) {
  t.sheet.canvas.width = t.sheet.canvas.height = 1024
  for (const [key, name, english] of [
    ['campus', '中央大學', 'National Central University'],
    ['city', '中壢市區', 'Zhongli City Center']
  ]) {
    t.sheet.add(key, 684, 192, (g, w, h) => {
      g.fillStyle = '#075949'
      g.fillRect(0, 0, w, h)
      g.fillStyle = g.strokeStyle = '#f7faed'
      g.lineWidth = 5
      g.beginPath()
      g.roundRect(6, 6, w - 12, h - 12, 16)
      g.stroke()
      g.font = 'bold 84px ' + font
      g.fillText(name.split('').join(' '), 388, 66, 493)
      g.font = 'bold 37px Arial'
      g.fillText(english, 388, 144, 505)
      g.beginPath()
      g.moveTo(75, 32)
      g.lineTo(116, 97)
      g.lineTo(86, 82)
      g.lineTo(86, 159)
      g.lineTo(64, 159)
      g.lineTo(64, 82)
      g.lineTo(34, 97)
      g.fill()
    })
  }
  t.sheet.add('slow', 174, 174, (g, w, h) => {
    g.fillStyle = '#e4e1d4'
    g.font = 'bold 165px ' + font
    g.fillText('慢', w / 2, h / 2 + 2)
  })
  t.sheet.add('speed', 154, 154, g => {
    g.fillStyle = '#e9ebde'
    g.strokeStyle = '#d83f35'
    g.lineWidth = 14
    g.beginPath()
    g.arc(77, 77, 68, 0, Math.PI * 2)
    g.fill()
    g.stroke()
    g.fillStyle = '#212933'
    g.font = 'bold 85px Arial'
    g.fillText('30', 77, 81)
  })
  t.sheet.add('street', 470, 139, (g, w, h) => {
    g.fillStyle = '#0b6b52'
    g.fillRect(0, 0, w, h)
    g.fillStyle = g.strokeStyle = '#eef4ee'
    g.lineWidth = 4
    g.strokeRect(5, 5, w - 10, h - 10)
    g.font = 'bold 63px ' + font
    g.fillText('中 大 路', 235, 47)
    g.font = 'bold 34px Arial'
    g.fillText('Zhongda Rd.', 235, 103)
  })
  t.sheet.add('hatch', 114, 216, g => {
    g.fillStyle = '#282d2d'
    g.fillRect(0, 0, 114, 216)
    for (let j = 0; j < 5; j++) {
      g.fillStyle = '#ffaa30'
      g.beginPath()
      g.moveTo(0, j * 72)
      g.lineTo(114, j * 72 - 65)
      g.lineTo(114, j * 72 - 32)
      g.lineTo(0, j * 72 + 33)
      g.fill()
    }
  })
  t.sheet.add('cover', 152, 152, g => {
    g.fillStyle = '#383a3b'
    g.strokeStyle = '#1d2426'
    g.translate(76, 76)
    g.lineWidth = 5
    g.beginPath()
    g.arc(0, 0, 71, 0, 2 * Math.PI)
    g.fill()
    g.stroke()
    g.fillStyle = '#686b68'
    for (let i = 0; i < 30; i++) {
      g.fillRect(-3, 48, 5, 15)
      g.rotate(Math.PI / 15)
    }
    g.font = 'bold 30px ' + font
    g.fillText('雨水', 0, 0)
  })
}

// The new two-way road tapers between the 15 m town streets and the 13 m
// gate driveway. All longitudinal primitives share the same terrain samples.
function halfWidth(x: number) {
  const u = Math.max(0, Math.min(1, (x + 209) / 20))
  return 6.5 + u * u * (3 - 2 * u)
}

function pavementAndPaint(t: Town) {
  for (let x = -274; x < -189; x++) {
    const a = halfWidth(x), b = halfWidth(x + 1)
    const strip = (l: number, r: number, p: number, q: number, y: number, color: number, kind = pavement) => {
      const start = (x + 274) / 2.82
      t.face([x, y, r], [x + 1, y, q], [x + 1, y, p], [x, y, l], color, kind, 1,
        [start, 0, start + 1 / 2.82, Math.abs(r - l) / 2.82])
    }
    strip(-a, a, -b, b, .002, road)
    for (const s of [-1, 1]) {
      strip(s * (a - .217), s * (a - .1), s * (b - .217), s * (b - .1), .017, 0xca5941)
      if (x < -192) {
        const left = a * .634, right = b * .634
        strip(s * (left - .055), s * (left + .055), s * (right - .055), s * (right + .055), .017, white)
        t.floor(x + .5, .017, s * .117, 1, .118, yellow)
      }
      // Mount the curb and sidewalk on both sides of the sloped road.
      t.face([x, -.074, a * s], [x + 1, -.074, b * s], [x + 1, .1, b * s], [x, .1, a * s], stone, pavement)
      strip(s * a, s * (a + .242), s * b, s * (b + .242), .10, stone)
      const l = s > 0 ? a + .242 : -10.26, r = s > 0 ? 10.26 : -a - .242
      const p = s > 0 ? b + .242 : -10.26, q = s > 0 ? 10.26 : -b - .242
      strip(l, r, p, q, .098, 0xe4dbc7, tiled)
      t.panel(x + .5, .011, s * 10.26, 1, .174, stone, pavement)
      t.floor(x, .105, s * (a + .121), .012, .242, 0x625f56)
      if (x % 7 === 0 && Math.abs(x - canal) > 8) {
        t.floor(x, .013, s * (a - .405), .657, .31, 0x33353b)
        for (let i = -4; i <= 4; i++) t.floor(x + i * .069, .021, s * (a - .405), .026, .31, 0x797679)
      }
    }
  }
  // The western crossing of the last city intersection.
  for (let i = -6; i <= 6; i++) t.floor(-190.54, .022, i * 1.08, 2.48, .55, white)
  t.floor(-192.47, .023, 3.7, .34, 6.77, white)
  for (const s of [-1, 1]) {
    const westbound = s > 0
    const dir = s * Math.PI / 2
    t.at(westbound ? -259 : -207, -s * 2.15, dir, () => {
      t.print('slow', 0, .024, 0, 1.96, 3.51, true)
    })
    t.at(westbound ? -209 : -261, -s * 2.15, dir, () => {
      t.floor(0, .024, .61, .217, 2.98, white)
      t.face([-.85, .024, -.42], [0, .024, -2.11], [.85, .024, -.42], [0, .024, -.87], white, pavement)
    })
    for (let i = 0; i < 5; i++) t.floor((westbound ? -232 : -253) + i * s * .44, .023, -s * 2.16, .105, 3.41, white)
    t.print('cover', westbound ? -225.2 : -267.6, .024, -s * 4.89, .76, .76, true)
    for (const x of [-250, -234]) {
      t.floor(x, .009, s * 3.25, .18, 6.45, 0x33383b)
      for (const k of [-1, 1]) t.floor(x + .058 * k, .012, s * 3.25, .022, 6.45, 0x949895)
    }
  }
}

function gantry(t: Town, walls: Block[], x: number, direction: number) {
  const z = 10.86
  walls.push({x, z: -direction * z, w: .67, d: .68})
  t.at(x, 0, direction * Math.PI / 2, () => {
    t.box(z, .158, 0, .68, .42, .67, 0xaaa698)
    t.pole(z, .33, 0, 6.79, .166, steel, 10, .128, ink, true)
    t.pole(z, .31, 0, .19, .26, dark, 8)
    for (const y of [5.62, 6.68]) {
      t.box(6.92, y, 0, 7.97, .123, .138, steel)
      t.pole(z, y - .10, 0, .20, .191, dark, 8)
    }
    for (let i = 0; i < 6; i++) {
      const a = 3.23 + 1.27 * i
      t.beam([a, i % 2 ? 5.63 : 6.69, 0], [a + 1.27, i % 2 ? 6.69 : 5.63, 0], .041, steel)
    }
    t.beam([z, 3.95, 0], [8.55, 5.62, 0], .059, steel)
    t.box(5.34, 6.15, .17, 5.03, 1.47, .148, 0x505e60)
    t.print(direction > 0 ? 'campus' : 'city', 5.34, 6.15, .25, 5, 1.404)
    for (let i = -1; i <= 1; i++) {
      const a = 5.34 + i * 1.87
      t.box(a, 6.15, -.103, .073, 1.43, .082, steel)
      t.box(a, 6.91, .345, .061, .046, .55, dark)
      t.box(a, 6.87, .63, .57, .12, .21, dark)
      t.box(a, 6.80, .63, .54, .04, .19, 0xfff3d2, lit)
    }
    t.print('speed', z, 2.52, .20, .902, .902)
    t.print('street', z - .78, 3.51, .202, 2.35, .694)
  })
}

// A concrete span over the irrigation cut. The opening remains visible from
// either parapet, including the water beneath the deck.
function crossing(t: Town, walls: Block[]) {
  for (let x = canal - 8; x < canal + 8; x++) {
    t.box(x + .5, -.272, 0, 1, .51, 21.29, 0xada99f, pavement)
  }
  for (const s of [-1, 1]) {
    const z = 10.485 * s
    walls.push({x: canal, z, w: 18.77, d: .415})
    t.box(canal, -.535, z, 16, .545, .284, 0x7e807c, pavement)
    t.box(canal, .115, z, 18.55, .38, .41, 0xc7c4b8, pavement)
    t.box(canal, .29, z, 18.62, .078, .457, 0xddd8c9, pavement)
    for (const end of [-1, 1]) {
      const x = canal + end * 8.87
      t.box(x, .608, z, .87, 1.32, .59, 0xbab5a9)
      t.box(x, 1.246, z, .94, .12, .64, 0xdddacf)
      t.box(x, 1.36, z, .735, .105, .53, 0x818782)
      t.at(x, z, end * Math.PI / 2, () => {
        t.print('hatch', 0, .69, .447, .52, .927)
        t.box(0, 1.47, 0, .389, .121, .311, 0xffbc59, lit)
      })
    }
    for (let j = -4; j <= 4; j++) {
      const x = canal + 2.09 * j
      t.box(x, .777, z, .18, .886, .193, 0x567064)
      t.box(x, .376, z, .24, .086, .24, dark)
      t.box(x, 1.229, z, .236, .063, .24, 0x9ca99d)
      t.box(x, .897, z - s * .115, .076, .224, .042, 0xfdaf42, lit)
      if (j === 4) continue
      for (let i = 1; i < 10; i++) t.box(x + i * .209, .75, z, .045, .654, .051, 0x466055)
    }
    for (const y of [.445, 1.067, 1.189]) {
      t.box(canal, y, z, 16.98, y > 1.1 ? .099 : .063, .131, 0x668878)
    }
  }
  for (let z = -240; z < 240; z += 4) {
    const a = Math.abs(z + 2)
    t.floor(canal, -1.20, z + 2, 11.12, 4, a < 12 ? 0x264948 : 0x49837d)
    for (const s of [-1, 1]) {
      const outer = canal + s * 7, inner = canal + s * 5.5
      t.face([outer, .022, z], [inner, -1.297, z], [inner, -1.297, z + 4], [outer, .022, z + 4], 0xa7a08f, pavement)
      t.floor(outer + s * .17, .012, z + 2, .34, 4, 0xb3b1a9)
      if (a < 12) continue
      t.floor(outer + s * 1.44, -.021, z + 2, 2.26, 4, 0xa29a8b)
      if (a > 100) continue
      for (let i = 0; i < 4; i++) {
        const f = t.rand(), x = canal + s * (4.44 - t.rand() * 4)
        t.floor(x, -1.186, z + i + f, .31 + f * 1.19, .026 + f * .059, f < .7 ? 0x6a9690 : 0x436d68)
      }
      if (t.rand() < .75) cluster(t, inner + .1 * s, -.97, z + 1.3, 1.14, 1.49, .86, 0xecff97)
      if (a > 52) continue
      for (let j = 0; j < 3; j++) {
        const q = z + t.rand() * 4
        for (let i = 0; i < 5; i++) {
          const base: Point = [inner + t.rand() * .219 * s, -1.215, q + i * .112]
          const tip: Point = [inner + (t.rand() - .63) * .68 * s, -.38 + t.rand() * .8, base[2] + t.rand() * .54]
          t.face(base, [base[0] + .083, -1.21, base[2] - .11], tip, null, 0xabb85e, pavement)
        }
      }
    }
  }
}

function lighting(t: Town, walls: Block[]) {
  for (const s of [-1, 1]) {
    for (const x of [-197, -218, -231.4, -252.6, -269.6]) {
      const z = 10.72 * s
      t.box(x, .124, z, .55, .35, .55, 0xbab09b)
      t.pole(x, .25, z, .68, .184, 0x75817b, 8, .133)
      t.pole(x, .85, z, 6.57, .112, steel, 8, .061)
      t.beam([x, 6.741, z], [x, 7.924, s * 9.203], .074, steel, 6, .058)
      t.beam([x, 7.924, s * 9.203], [x, 8.09, s * 6.683], .062, steel, 6, .046)
      t.beam([x, 7.347, z], [x, 7.89, s * 8.79], .036, steel, 5)
      t.box(x, 8.034, s * 6.583, .482, .137, 1.085, dark)
      t.box(x, 7.927, s * 6.583, .401, .079, .894, 0xffe2ae, lit)
      t.box(x, 1.38, z - s * .11, .113, .352, .039, 0x345b69)
      walls.push({x, z, w: .55, d: .55})
    }
  }
}

function powerLines(t: Town, walls: Block[]) {
  const poles = [-194.53, -224.55, -253.97, -272.53], z = 11.728
  poles.forEach((x, i) => {
    const height = 10.67 + (i === 1 ? .499 : 0)
    t.pole(x, -.09, z, height, .198, 0xb0aa98, 8, .112)
    t.pole(x, -.002, z, 1.65, .20, 0x2e2c29, 8)
    t.pole(x, 1.64, z, .08, .227, 0x5c6965, 8)
    for (let j = 0; j < 16; j++) {
      const v = (k: number, y: number): Point => [
        x + Math.cos(k * Math.PI / 4) * .208, y + k * .071, z + Math.sin(k * Math.PI / 4) * .208
      ]
      t.face(v(j, .128), v(j, .413), v(j + 1, .413), v(j + 1, .128), 0xffbe39)
    }
    t.box(x, height - .46, z, .139, .123, 2.49, 0x685e53)
    t.box(x, height - 2.07, z, .173, .071, 1.85, dark)
    if (i === 1) {
      for (const side of [-1, 1]) {
        t.pole(x, height - 2, z + .52 * side, .92, .293, 0x94948b, 8, .29, ink, true)
        for (const j of [.1, .87]) t.pole(x, height - 2 + j, z + .52 * side, .044, .317, steel, 8)
      }
    }
    walls.push({x, z, w: .4, d: .4})
    for (const dz of [-1, 0, 1]) {
      const y = height - .172
      t.pole(x, height - .46, z + dz, .31, .093, dark)
      if (i === 0) continue
      const before = poles[i - 1], prevHeight = i === 2 ? 11.169 : 10.67
      let last: Point = [x, y, z + dz]
      for (let j = 1; j <= 12; j++) {
        const u = j / 12
        const next: Point = [x + u * (before - x), y + (prevHeight - height) * u - u * (1 - u) * 3.89, z + dz]
        t.beam(last, next, .016, 0x28292c, 3, .016, pavement)
        last = next
      }
    }
  })
}

function landscape(t: Town, walls: Block[]) {
  for (const s of [-1, 1]) {
    for (const [a, b] of [[-275, -249], [-235, -189]]) {
      for (let x = a; x < b; x += 4) {
        const w = Math.min(4, b - x)
        for (let z = 10; z < 240; z += 10) {
          const grass = [0x6f9148, 0x78934b, 0x7e9a51, 0x719149]
          t.floor(x + w / 2, -.041, s * (z + 5), w, 10, grass[Math.floor(t.rand() * 4)])
        }
      }
      const min = a === -235 ? -233 : a
      const max = b === -249 ? -251 : b
      for (let x = min; x < max; x += 1) {
        // Low stone edge and clipped hedgerow at the edge of the footpath.
        t.box(x + .5, .109, s * 11.602, 1, .368, 1.8, 0x978e7e, pavement)
        t.box(x + .5, .32, s * 10.718, 1, .112, .172, 0xb8b19c, pavement)
        cluster(t, x + t.rand(), .626, s * 11.401, .938, 1.35, .81, 0xe5f494)
        if (t.rand() < .41) cluster(t, x + t.rand(), .814, s * 11.12, .469, .72, 1.21, 0xf49783)
      }
      walls.push({x: (min + max) / 2, z: s * 11.602, w: max - min, d: 1.79})
      // Beyond the pedestrian avenue, shelter belts divide the open fields.
      for (let z = 18; z < 239; z += 6 + 4 * t.rand()) {
        for (let k = 0; k < 3; k++) {
          const x = a + 3 + t.rand() * (b - a - 6), p = s * (z + t.rand() * 4)
          const h = 6.5 + t.rand() * 5.65
          t.pole(x, -.16, p, h, .28, 0x75604a, 5, .098, pavement)
          cluster(t, x, h * .78, p, 5.06, h * .77, .84)
          cluster(t, x + t.rand() - .5, h, p, 4.72, h * .69, .99)
        }
      }
    }
    for (const x of [-273, -265, -256.87, -229, -221, -212, -201.34, -191.8]) {
      const z = s * (12.13 + t.rand() * 1.45)
      const size = 1.81 + .58 * t.rand()
      tree(t, x, z, size)
      walls.push({x, z, w: .36 * size, d: .36 * size})
    }
    // Shrubs by the abutments prevent a shortcut from the verge to the canal.
    for (const dir of [-1, 1]) {
      const x = canal + 9.54 * dir
      walls.push({x, z: s * 11.9, w: 1.16, d: 2.66})
      for (let i = 0; i < 4; i++) cluster(t, x, .624, s * (10.96 + .89 * i), .88, 1.53, .94)
    }
  }
}

import {elevation} from './terrain'
export function buildApproach(scene: Scene): Block[] {
  const t = new Town(), walls: Block[] = []
  t.surface=elevation
  signs(t)
  pavementAndPaint(t)
  crossing(t, walls)
  gantry(t, walls, -204.58, 1)
  gantry(t, walls, -261.77, -1)
  lighting(t, walls)
  powerLines(t, walls)
  landscape(t, walls)
  t.finish(scene)
  return walls
}
