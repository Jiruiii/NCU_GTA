import { Town, font, ink, lit, pavement, type Point, brickwork, tiled } from './streetsKit'
import { palm, tree, cluster } from './streetsTrees'
import { registerProp } from './obstacles'
import { parkGate, schoolGate, bridgeHalf, bridgeCenter, spanHeight } from './walk'
import * as THREE from 'three'

const pi = Math.PI, gold = 0xf1ad45, copper = 0x286063, ivory = 0xe7d6b6, brick = 0xa55340
const vermilion = 0xb32a22, amber = 0xffd591

function graphics(t: Town) {
  const atlas = t.sheet
  atlas.add('university', 1024, 166, (g, w, h) => {
    g.fillStyle = '#17334b'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#e5b967'
    g.lineWidth = 4
    g.strokeRect(6, 6, w - 12, h - 12)
    g.font = 'bold 95px "DFKai-SB","Microsoft JhengHei",serif'
    g.fillStyle = '#ffdf9e'
    const text = '中壢鐘樓廣場'
    for (let i = 0; i < text.length; ++i) g.fillText(text[i], 225 + i * 138, 67)
    g.font = 'bold 28px Arial'
    g.fillStyle = '#fff3d2'
    g.fillText('Z H O N G L I     C L O C K     S Q U A R E', 568, 131)
    g.translate(87, 83)
    g.beginPath()
    g.arc(0, 0, 57, 0, 2 * pi)
    g.stroke()
    for (let i = 0; i < 3; ++i) {
      g.beginPath()
      g.ellipse(0, 0, 44, 19, 0, 0, 2 * pi)
      g.stroke()
      g.rotate(pi / 3)
    }
    g.beginPath()
    g.arc(0, 0, 9, 0, 2 * pi)
    g.fill()
  })
  atlas.add('station', 856, 162, (g, w, h) => {
    g.fillStyle = '#113654'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#fafffd'
    g.font = 'bold 97px ' + font
    g.fillText('中　壢　車　站', 502, 59)
    g.font = 'bold 34px Arial'
    g.fillText('Z H O N G L I    S T A T I O N', 500, 131)
    g.beginPath()
    g.arc(95, 81, 61, 0, 2 * pi)
    g.fill()
    g.fillStyle = '#134773'
    g.beginPath()
    g.roundRect(62, 37, 66, 69, 14)
    g.fill()
    g.fillRect(70, 107, 8, 14)
    g.fillRect(111, 107, 8, 14)
    g.fillStyle = '#fff'
    g.fillRect(70, 50, 50, 28)
    g.fillRect(72, 89, 9, 8)
    g.fillRect(109, 89, 9, 8)
  })
  atlas.add('pond', 528, 163, (g, w, h) => {
    g.fillStyle = '#155258'
    g.fillRect(0, 0, w, h)
    g.font = 'bold 88px ' + font
    g.fillStyle = '#ffebbb'
    g.fillText('青 塘 公 園', w / 2, 59)
    g.font = 'bold 26px Arial'
    g.fillStyle = '#c9eeb1'
    g.fillText('Q I N G T A N G    P A R K', w / 2, 128)
  })
  atlas.add('temple', 504, 195, (g, w, h) => {
    g.fillStyle = '#501518'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#ffae33'
    g.lineWidth = 6
    g.strokeRect(6, 6, w - 12, h - 12)
    g.font = 'bold 134px "DFKai-SB","Microsoft JhengHei",serif'
    g.fillStyle = '#ffcf5b'
    g.fillText('宮安仁', 252, 104)
  })
  atlas.add('clock', 220, 220, (g) => {
    g.fillStyle = '#fff1be'
    g.beginPath()
    g.arc(110, 110, 106, 0, pi * 2)
    g.fill()
    g.translate(110, 110)
    g.fillStyle = '#162331'
    for (let i = 0; i < 12; ++i) {
      g.fillRect(-4, -98, 8, 20)
      g.rotate(pi / 6)
    }
    g.rotate(-.84)
    g.fillRect(-6, -66, 12, 72)
    g.rotate(2)
    g.fillRect(-4, -80, 8, 88)
  })
  atlas.add('flag', 130, 351, (g, w, h) => {
    g.fillStyle = '#16468b'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#edf9ff'
    g.font = 'bold 83px ' + font
    g.fillText('中', 65, 77)
    g.fillText('大', 65, 167)
    g.fillStyle = '#ffb23c'
    g.font = 'bold 44px Arial'
    g.fillText('NCU', 65, 257)
    g.fillRect(0, 319, w, 18)
  })
  atlas.add('rail', 416, 80, (g, w, h) => {
    g.fillStyle = '#161e27'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#ffb14f'
    g.font = 'bold 44px ' + font
    g.fillText('1  月台　往台北　↑', 208, 42, 392)
  })
  for (const room of ['window', 'office', 'entrance']) atlas.add(room, 260, 254, (g, w, h) => {
    const dark = room === 'window', station = room === 'entrance'
    const grad = g.createLinearGradient(0, 0, 37, h)
    grad.addColorStop(0, dark ? '#182932' : '#73553d')
    grad.addColorStop(.39, dark ? '#435566' : '#fbd39a')
    grad.addColorStop(1, dark ? '#2b3540' : '#967d60')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    g.fillStyle = dark ? '#293442' : '#fff4d3'
    g.fillRect(20, 26, 77, 8)
    g.fillRect(167, 26, 79, 8)
    g.fillStyle = '#17202a55'
    for (let i = 0; i < 8; ++i) {
      const y = 122 + 37 * Math.sin(i * 13.71)
      g.fillRect(i * 35, y, 34, h - y)
    }
    g.fillStyle = '#28242169'
    if (station) {
      for (const x of [39, 170]) {
        g.fillRect(x, 138, 46, 92)
        g.fillStyle = '#303841'
        g.fillRect(x + 4, 144, 38, 42)
        g.fillStyle = '#91abc1'
        g.fillRect(x + 7, 148, 30, 25)
        g.fillStyle = '#42494c'
      }
      g.fillStyle = '#161e28'
      g.fillRect(81, 65, 98, 23)
      g.fillStyle = '#ffad5f'
      g.font = 'bold 14px ' + font
      g.fillText('售票處', 130, 78)
      g.fillStyle = '#3b4b59bd'
      g.fillRect(0, 0, w, h)
    } else {
      for (let y = 12; y < (dark ? 89 : 148); y += 7) g.fillRect(0, y, w, 2)
      g.fillRect(17, 98, 38, 157)
      g.fillRect(85, 209, 171, 46)
    }
    for (const x of [24, 154, 181]) {
      g.fillStyle = '#c2dfed15'
      g.beginPath()
      g.moveTo(x, 0)
      g.lineTo(x + 23, 0)
      g.lineTo(x - 42, h)
      g.lineTo(x - 65, h)
      g.fill()
    }
    const shadow = g.createLinearGradient(0, 0, 0, 65)
    shadow.addColorStop(0, '#100e12a1')
    shadow.addColorStop(1, '#100e1200')
    g.fillStyle = shadow
    g.fillRect(0, 0, w, 65)
    g.strokeStyle = '#131b21'
    g.lineWidth = 9
    g.strokeRect(0, 0, w, h)
  })
  atlas.add('coupletL', 62, 440, (g, w, h) => couplet(g, w, h, '山明水秀福無疆'))
  atlas.add('coupletR', 62, 440, (g, w, h) => couplet(g, w, h, '風調雨順民安樂'))
  atlas.add('frieze', 620, 52, (g, w, h) => {
    g.fillStyle = '#37514b'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#ffc672'
    g.lineWidth = 3
    g.strokeRect(1, 1, w - 2, h - 2)
    for (let i = 0; i < 12; ++i) {
      g.save()
      g.translate(26 + 51.5 * i, h * .5)
      g.rotate(pi / 4)
      g.strokeRect(-13, -13, 26, 26)
      g.fillStyle = '#b4211c'
      g.fillRect(-9, -9, 18, 18)
      g.beginPath()
      g.arc(0, 0, 6, 0, 2 * pi)
      g.stroke()
      g.restore()
    }
  })
  atlas.add('hall', 460, 107, (g, w, h) => {
    g.fillStyle = '#172c43'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#f3c071'
    g.fillRect(1, 1, 7, h - 2)
    g.font = 'bold 52px ' + font
    g.fillText('中 壢 文 化 會 館', w / 2, 39)
    g.fillStyle = '#e2edf1'
    g.font = 'bold 17px Arial'
    g.fillText('Zhongli Cultural Centre', w / 2, 83)
  })
  atlas.add('campusMap', 476, 216, (g, w, h) => {
    g.fillStyle = '#1d3543'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#d2e0d2'
    g.lineWidth = 3
    g.strokeRect(6, 6, w - 12, h - 12)
    g.font = 'bold 38px ' + font
    g.fillStyle = '#f8da8a'
    g.fillText('↑　中壢文化會館', 215, 47)
    g.fillStyle = '#f0f8ee'
    g.fillText('←　市民活動中心', 215, 109)
    g.fillText('→　專題成果展　', 215, 171)
  })
  atlas.add('posters', 686, 278, (g, w, h) => {
    g.fillStyle = '#76624b'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#213d43'
    g.fillRect(0, 0, w, 58)
    g.font = 'bold 30px ' + font
    g.fillStyle = '#f6ecdb'
    g.fillText('系學會公告欄　／　CSIE', w / 2, 30)
    const headings = ['找隊友', '社團招募', '專題成果展', '讀書會', '實習徵才']
    for (let j = 0; j < 5; ++j) {
      g.save()
      g.translate(76 + 132 * j, 79)
      g.rotate(.047 * Math.cos(j * 1.61))
      g.fillStyle = ['#eed9ae', '#d5e6ee', '#442562', '#d0dfb8', '#f5f2ec'][j]
      g.fillRect(-59, 0, 118, 177)
      g.fillStyle = j === 2 ? '#ffb771' : '#282e40'
      g.font = 'bold 20px ' + font
      g.fillText(headings[j], 0, 28)
      g.font = 'bold 24px Arial'
      g.fillText(['ML', 'CLUB', 'CSIE', 'CODE', 'WORK'][j], 0, 62)
      for (let i = 0; i < 8; ++i) g.fillRect(-46, 92 + i * 9, 77 + (i * j * 3) % 18, 2)
      g.fillStyle = '#b63f29'
      g.fillRect(-4, 2, 8, 9)
      g.restore()
    }
  })
  atlas.add('lobby', 754, 448, (g, w, h) => {
    const base = g.createLinearGradient(0, 0, 0, h)
    base.addColorStop(0, '#162732')
    base.addColorStop(.48, '#565d57')
    base.addColorStop(1, '#29343f')
    g.fillStyle = base
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#525758'
    g.beginPath()
    g.moveTo(0, h)
    g.lineTo(293, 252)
    g.lineTo(461, 252)
    g.lineTo(w, h)
    g.fill()
    for (let i = 0; i < 18; ++i) {
      g.lineWidth = 2
      g.strokeStyle = '#c7d1c831'
      g.beginPath()
      g.moveTo((i - 6) * 112, h)
      g.lineTo(377, 208)
      g.stroke()
    }
    for (let i = 0; i < 6; ++i) {
      const k = .65 ** i
      g.fillStyle = '#939a975e'
      g.fillRect(0, 251 + 190 * k, w, 2)
      for (const side of [-1, 1]) {
        const x = 377 + side * k * 286
        g.fillStyle = '#243133'
        g.fillRect(x - k * 53, 212 - 104 * k, 106 * k, 215 * k)
        g.fillStyle = '#7c8476'
        g.fillRect(x - 42 * k, 218 - 103 * k, 84 * k, 101 * k)
        g.fillStyle = '#d7cfac'
        g.fillRect(x - 34 * k, 216 - 88 * k, 68 * k, 55 * k)
        g.fillStyle = '#ded9b9'
        g.fillRect(377 + (side * 127 - 51) * k, 205 - k * 176, 101 * k, 11 * k)
      }
    }
    for (const x of [62, 134, 427, 491, 625]) {
      g.fillStyle = '#c9edff14'
      g.beginPath()
      g.moveTo(x, 0)
      g.lineTo(x + 39, 0)
      g.lineTo(x - 58, h)
      g.lineTo(x - 97, h)
      g.fill()
    }
    g.fillStyle = '#41637d46'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#e5f3ff4f'
    g.fillRect(0, 206, w, 55)
    g.fillStyle = '#f6f8eed9'
    g.font = 'bold 27px Arial'
    for (const x of [192, 562]) g.fillText('N C U    /    C S I E', x, 234)
  })
}

function couplet(g: CanvasRenderingContext2D, w: number, h: number, text: string) {
  g.fillStyle = '#76191a'
  g.fillRect(0, 0, w, h)
  g.strokeStyle = '#e8a33c'
  g.lineWidth = 3
  g.strokeRect(3, 3, w - 6, h - 6)
  g.fillStyle = '#ffca64'
  g.font = 'bold 43px "DFKai-SB","Microsoft JhengHei",serif'
  Array.from(text).forEach((s, i) => g.fillText(s, w / 2, 43 + 59 * i))
}

function clock(t: Town, x: number, y: number, z: number, diameter: number) {
  t.beam([x, y, z], [x, y, z + .18], diameter * .54, 0x353b46, 20, diameter * .54, ink, true)
  t.print('clock', x, y, z + .2, diameter, diameter)
}

function walls(t: Town, h = .84, color = brick) {
  for (let i = 0; i < 4; ++i) {
    t.at(0, 0, i * pi / 2, () => {
      for (const side of [-1, 1]) {
        const span = i ? 18.8 : 11.2
        t.box(side * (18.8 - span * .5), h / 2 + .1, 18.64, span, h, .37, 0xffe5cc, brickwork)
        t.box(side * (18.8 - span * .5), h + .15, 18.64, span, .12, .42, ivory)
        for (let j = i ? 0 : 2; j <= 4; ++j) {
          if (!j && side < 0) continue
          const x = side * j * 4.48
          t.box(x, h * .5 + .24, 18.64, .42, h + .3, .48, ivory)
          t.box(x, h + .46, 18.64, .55, .16, .57, 0x696257)
          if (j % 2 === 0) t.box(x, h + .69, 18.64, .29, .36, .29, 0xffcd86, lit)
        }
      }
    })
  }
}

function school(t: Town, x: number, z: number, w: number, d: number, floors: number) {
  const h = floors * 3.58
  t.at(x, z, 0, () => {
    t.box(0, .12 + h / 2, 0, w, h, d, 0xffeeec, brickwork)
    t.box(0, h + .15, 0, w + .7, .35, d + .7, ivory)
    t.box(0, h + .52, 0, w + .5, .44, d + .5, copper)
    for (let i = 0; i < 4; ++i) {
      const span = i % 2 ? d : w, depth = i % 2 ? w : d
      const n = Math.max(2, Math.round(span / 3.09))
      t.at(0, 0, i * pi / 2, () => {
        const f = depth / 2 + .014
        for (let k = 0; k < n; ++k) {
          const px = ((k + .5) / n - .5) * span
          for (let j = 0; j < floors; ++j) {
            const y = j * 3.58 + 2.11
            const win = span / n * .68
            t.panel(px, y, f, win + .2, 2.02, 0x593a36)
            t.print(t.rand() > .34 ? 'window' : 'office', px, y, f + .014, win, 1.82)
            t.panel(px, y + .58, f + .02, win, .055, 0x322b31)
            t.panel(px, y, f + .02, .1, 1.9, 0x322b31)
          }
        }
        for (let j = 0; j < floors; ++j) t.box(0, j * 3.58 + .96, f, span + .17, .17, .34, ivory)
      })
    }
  })
}

function trunk(t: Town, x: number, z: number, radius: number) {
  const [worldX, , worldZ] = t.world([x, 0, z])
  registerProp(worldX, worldZ, radius)
}

function college(t: Town) {
  t.floor(0, .119, 0, 37.62, 37.62, 0x77934a)
  t.floor(0, .124, 4.9, 11.52, 27.86, 0xffefd2, tiled, [0, 0, 4, 10])
  t.floor(0, .13, 1.7, 27, 5, 0xffdeb8, tiled, [0, 0, 10, 2])
  for (const side of [-1, 1]) {
    t.floor(side * 5.87, .13, 5.22, .21, 27.04, 0xcebfab)
    t.floor(side * 5.49, .139, 5.38, .056, 25.81, 0xdec074)
    t.floor(side * 9.28, .124, 7.54, 2.82, 8.1, 0xffeacd, tiled, [0, 0, 1, 3])
    t.at(side * 10.62, 8.65, -side * pi / 2, () => {
      t.shadow(0, 0, 4.69, 1.63, .15)
      for (const end of [-1, 1]) {
        t.box(end * 1.19, .34, 0, .14, .42, .57, 0x313b3e)
        t.box(end * 1.19, .77, -.265, .079, .84, .092, 0x243336)
      }
      for (let i = 0; i < 4; ++i) {
        t.box(0, .584, -.19 + i * .154, 3.04, .076, .142, 0xab6d43)
        t.box(0, .737 + .12 * i, -.22, 3.04, .104, .058, 0x8b5733)
      }
    })
  }
  t.shadow(0, 2.4, 14, 14, .143)
  t.shadow(0, -7.49, 32, 8, .156)
  walls(t)
  school(t, 0, -13.12, 34.2, 8.46, 4)
  school(t, -13.82, -.8, 7.79, 13.24, 3)
  school(t, 13.78, -3.9, 7.64, 7.7, 5)
  // Clock tower with an oxidised copper cupola.
  t.box(0, 9.91, -9.91, 6.84, 19.68, 5.99, 0xffefe6, brickwork)
  for (let i = 0; i < 4; ++i) {
    t.at(0, -9.91, i * pi / 2, () => {
      const front = i % 2 ? 3.43 : 3.01
      clock(t, 0, 17, front, 3.84)
      if (i > 0) return
      for (const x of [-2.82, -1.22, 1.22, 2.82]) t.box(x, 7.46, front, .4, 14.71, .44, ivory)
      t.panel(0, 6.2, front + .01, 2.33, 12.2, 0x24424f)
    })
  }
  t.box(0, 19.82, -9.91, 7.82, .55, 7.32, ivory)
  t.at(0, -9.91, pi / 4, () => t.pole(0, 20.02, 0, 2.17, 5.33, copper, 4, 2.43))
  t.pole(0, 22.11, -9.91, 1.3, 1.69, 0x305062, 8)
  t.oval(0, 23.42, -9.91, 1.81, 1.1, 1.81, copper, 8)
  t.pole(0, 24.11, -9.91, 2.1, .262, gold, 6, 0)
  // Recessed glazed doors under the departmental lettering.
  t.box(0, 1.67, -6.81, 4.71, 3.12, .27, 0x242d37)
  t.print('lobby', 0, 1.67, -6.66, 4.45, 2.97)
  t.box(0, 1.67, -6.637, .081, 2.97, .055, 0x303c45)
  for (const side of [-1, 1]) {
    t.box(side * .16, 1.47, -6.61, .055, .76, .11, 0xc1b498)
    t.box(side * 1.12, .27, -6.644, 2.2, .22, .078, 0x797974)
    t.box(side * 1.12, 2.66, -6.644, 2.2, .056, .078, 0x797974)
  }
  t.box(0, 3.77, -6.78, 4.74, 1.09, .34, 0x404b54)
  t.print('hall', 0, 3.77, -6.592, 4.68, 1.067)
  t.box(0, 4.44, -6.2, 5.99, .2, 1.91, copper)
  t.box(0, 4.32, -5.63, 4.41, .079, .18, 0xffe6c4, lit)
  t.box(13.43, 1.71, .037, 4.26, 1.82, .24, 0x443c37)
  t.print('posters', 13.43, 1.71, .176, 4.1, 1.68)
  t.box(4.94, 1.47, 14.31, 1.96, .94, .16, 0x1b2d35)
  t.print('campusMap', 4.94, 1.47, 14.406, 1.91, .88)
  for (const side of [-1, 1]) t.box(4.94 + side * .73, .72, 14.31, .095, 1.22, .095, 0x39454b)

  // A pool with an abstract orbital sculpture at the heart of the quad.
  t.pole(0, .14, 2.4, .46, 4.38, 0xd9c8ac, 48, 4.44, ink, true)
  for (let i = 0; i < 48; ++i) {
    const rim = (n: number, r: number, h: number): Point => [r * Math.cos(n * pi / 24), h, 2.4 + r * Math.sin(n * pi / 24)]
    const color = i % 3 ? 0xb5ac96 : 0xd2c4ab
    t.face(rim(i, 4.45, .76), rim(i + 1, 4.45, .76), rim(i + 1, 4.02, .76), rim(i, 4.02, .76), color)
    for (const r of [4.02, 4.45]) {
      t.face(rim(i, r, .59), rim(i + 1, r, .59), rim(i + 1, r, .76), rim(i, r, .76), color)
    }
  }
  t.pole(0, .598, 2.4, .066, 4.03, 0x175663, 48, 4.03, ink, true)
  for (let j = 0; j < 12; ++j) {
    const a = j * pi / 6
    t.pole(3.42 * Math.cos(a), .656, 2.4 + 3.42 * Math.sin(a), .118, .116, 0x887656, 8, .074, ink, true)
  }
  t.pole(0, .68, 2.4, .76, 1.35, 0x45626b, 8, .88, ink, true)
  for (let i = 0; i < 3; ++i) {
    t.at(0, 2.4, i * pi / 3, () => {
      const ring = (a: number): Point => [2.2 * Math.cos(a), 2.81 + 1.72 * Math.sin(a), .96 * Math.sin(a)]
      for (let k = 0; k < 48; ++k) t.beam(ring(k * pi / 24), ring((k + 1) * pi / 24), .08, gold, 7)
    })
  }
  for (const side of [-1, 1]) {
    for (const z of [-5, 2, 10.6]) {
      palm(t, side * 6.89, z, 9.18 + 1.5 * t.rand())
      trunk(t, side * 6.89, z, .29)
    }
    tree(t, side * 13.65, 10.56, 1.49)
    tree(t, side * 16.75, 14.47, 1.07)
    trunk(t, side * 13.65, 10.56, .26)
    trunk(t, side * 16.75, 14.47, .21)
    for (let i = 0; i < 6; ++i) {
      const x = side * (9.08 + 1.49 * i)
      cluster(t, x, 1.05, 16.97, 1.4, 2.24)
      for (let k = 0; k < 8; ++k) {
        const px = x - .7 + t.rand() * 1.4
        const pz = 17 + t.rand() * 1.07
        t.oval(px, 1.49 + t.rand() * .28, pz, .086, .068, .091, k % 3 ? 0xcb5260 : 0xdf899a, 4, .34)
      }
    }
    t.pole(9.86 * side, .1, 18.13, 5.96, .063, 0x495663)
    t.beam([9.86 * side, 5.87, 18.13], [11.11 * side, 5.87, 18.13], .05, gold)
    t.print('flag', 10.48 * side, 4.41, 18.19, 1.05, 2.78)
    const x = side * 7.24
    t.shadow(x, 17.73, 4.37, 5.6, .153)
    t.box(x, 2.63, 17.73, 1.22, 5.26, 1.73, 0xfff6f0, brickwork)
    t.box(x, .55, 17.73, 1.56, .89, 2.04, ivory)
    t.box(x, 4.57, 17.73, 1.61, .42, 2.12, ivory)
    for (const s of [-1, 1]) t.box(x + s * .41, 2.62, 18.65, .143, 3.78, .18, ivory)
    t.panel(x, 2.69, 18.628, .48, 2.21, 0xffdd8e, lit)
  }
  t.box(0, 5.59, 17.73, 15.88, 2, 1.78, ivory)
  t.box(0, 4.65, 17.73, 16.62, .22, 2.31, 0x614030)
  t.box(0, 6.64, 17.73, 17.38, .26, 2.58, copper)
  t.box(0, 6.91, 17.73, 16.94, .32, 2.29, 0x499690)
  t.box(0, 7.14, 17.73, 16.27, .18, 1.76, copper)
  t.print('university', 0, 5.66, 18.647, 10.74, 1.737)
  t.at(0, 17.73, pi, () => t.print('university', 0, 5.66, .92, 10.74, 1.737))
  for (let i = -6; i <= 6; ++i) t.box(i * 1.21, 4.48, 17.84, .81, .14, .38, amber, lit)
  for (const side of [-1, 1]) {
    const width = 6.74 - schoolGate
    for (let i = 0; i <= 10; ++i) {
      t.box(side * (schoolGate + i * width / 10), .73, 18.5, .073, 1.29, .079, 0x334854)
    }
    t.box(side * (schoolGate + width * .5), 1.29, 18.51, width, .116, .14, 0x334854)
    t.box(side * (schoolGate + width * .5), .32, 18.51, width, .29, .16, 0x334854)
    t.box(side * schoolGate, .84, 18.52, .177, 1.48, .238, 0x4b5459)
    t.box(side * schoolGate, 1.61, 18.52, .146, .091, .217, amber, lit)
  }
}

/** Hipped roof with sprung eaves. Curves are shared by tile strips, verge and end caps. */
function roof(t: Town, x: number, y: number, z: number, w: number, d: number, h: number, tile: number, ornate = true) {
  const n = 2 * Math.ceil(w / .61)
  const crest = ornate ? 0xffb52d : 0x4c8e83
  t.at(x, z, 0, () => {
    const point = (u: number, v: number, dy = 0): Point => [
      (w / 2 - d * .18 * v) * u,
      y + h * (.93 * v * v + .27 * u ** 6 + .09 * v) + dy,
      (1 - v) * d * .5
    ]
    for (let k = 0; k < 2; ++k) {
      t.at(0, 0, k * pi, () => {
        for (let i = 0; i < n; ++i) {
          const a = 2 * i / n - 1, b = 2 * (i + 1) / n - 1
          for (let j = 0; j < 3; ++j) {
            const v = j / 3, next = (j + 1) / 3
            const color = j === 2 && ornate ? 0xe36e23 : tile
            t.face(point(a, v), point(b, v), point(b, next), point(a, next), color, ink, .78 + (i % 3) * .15)
            t.face(point(a, v), point(a + .009, v, .084), point(a + .009, next, .084), point(a, next), color, ink, 1.45)
            t.face(point(a + .009, v, .084), point(a + .017, v), point(a + .017, next), point(a + .009, next, .084), color, ink, .51)
          }
          t.face(point(a, 0, -.31), point(b, 0, -.31), point(b, 0), point(a, 0), copper)
          t.face(point(a, 0), point(b, 0), point(b, 0, .11), point(a, 0, .11), crest)
        }
        for (const s of [-1, 1]) {
          t.face(point(s, 0), point(s, 1), [s * w * .5, y - .31, 0], null, ornate ? vermilion : copper)
          t.beam(point(s, 0), point(s, 1), .12, crest)
          const tip: Point = [s * (w / 2 + .36), y + .29 * h + .79, d / 2 + .18]
          t.beam(point(s, 0, -.12), tip, .204, crest, 5, .01)
          if (ornate) t.oval(s * w / 2, y + .28 * h - .37, d / 2, .125, .17, .125, amber, 5, 0, lit)
        }
      })
    }
    for (let i = 0; i < 12; ++i) t.beam(point(i / 6 - 1, 1), point((i + 1) / 6 - 1, 1), .19, crest, 6)
    if (ornate) {
      for (const side of [-1, 1]) {
        const top = point(side, 1)
        const shoulder: Point = [top[0] + side * .48, top[1] + .58, 0]
        const end: Point = [top[0] + side * .29, top[1] + 1.52, 0]
        t.beam(top, shoulder, .28, vermilion, 7, .2)
        t.beam(shoulder, end, .225, gold, 6, .01)
        t.beam(shoulder, [shoulder[0] + side * .68, shoulder[1] + .48, 0], .22, 0x45805d, 6, .03)
      }
      t.oval(0, y + 1.03 * h + .79, 0, .54, .57, .54, 0xff5123, 8, 0, lit)
      t.pole(0, y + 1.04 * h + 1.25, 0, .74, .26, gold, 6, .01)
    }
    t.box(0, y - .49, 0, w - .96, .38, d - .77, ornate ? vermilion : 0x7d4435)
    t.box(0, y - .74, 0, w - 1.38, .16, d - 1.38, crest)
    if (ornate) {
      const count = Math.ceil(w / 5.2), span = (w - 1.04) / count
      for (let i = 0; i < count; ++i) t.print('frieze', (i - (count - 1) * .5) * span, y - .49, d * .5 - .37, span, .33)
    }
  })
}

function lantern(t: Town, x: number, y: number, z: number, scale = 1) {
  const point = (u: number, v: number): Point => {
    const a = u * pi / 6
    const r = (.178 + .211 * Math.sin(v * pi / 7)) * scale
    return [x + r * Math.cos(a), y + (v / 7 - .5) * .96 * scale, z + r * Math.sin(a)]
  }
  for (let i = 0; i < 12; ++i) {
    for (let j = 0; j < 7; ++j) {
      const c = [0xbf2616, 0xd42b16, 0xf73d17, 0xff6316, 0xf73d17, 0xd42b16, 0xbf2616][j]
      t.face(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j), c, lit, 1.11 + .32 * Math.sin(i * pi / 6))
    }
  }
  t.pole(x, y - .62 * scale, z, .18 * scale, .205 * scale, gold, 6)
  t.pole(x, y + .44 * scale, z, .28 * scale, .17 * scale, 0x6b3425)
  t.pole(x, y - .94 * scale, z, .35 * scale, .062 * scale, 0xff9d2a, 4, .026 * scale, lit)
}

function column(t: Town, x: number, z: number, h: number, y = .14) {
  t.pole(x, y, z, h, .321, vermilion, 8)
  t.pole(x, y, z, .61, .498, 0x807a6e, 8, .392, ink, true)
  t.pole(x, y + .67, z, .13, .36, gold, 8)
  t.pole(x, y + h - .77, z, .3, .36, gold, 8)
  t.box(x, y + h - .26, z, 1.36, .42, .9, copper)
}

function temple(t: Town) {
  walls(t, 1.31, 0xbd4830)
  t.floor(0, .119, 0, 37.6, 37.6, 0xffffff, tiled, [0, 0, 14, 14])
  t.shadow(0, 8.54, 6.71, 5.78, .14)
  t.shadow(0, 16.7, 25, 8.32, .153)
  t.floor(0, .126, 9.1, 7.28, 18.49, 0xbe8e77)
  for (let i = 0; i < 4; ++i) t.box(0, .25 + .258 * i, -6 - .35 * i, 25.4 - 1.2 * i, .266, 18.9 - .72 * i, 0xb0a698)
  t.box(0, 5.45, -8.11, 21.46, 9.14, 12.5, 0xb03a2a)
  t.box(0, 11.9, -8.11, 15.47, 7.5, 9.32, 0x96281b)
  for (let i = -2; i <= 2; ++i) {
    const x = i * 4.12
    t.panel(x, 3.85, -1.83, 3.39, 5.4, 0x432526)
    t.panel(x, 3.86, -1.807, 3.09, 5.17, i === 0 ? 0x301918 : 0xffbb67, lit)
    if (i !== 0) {
      for (let j = -3; j <= 3; ++j) t.panel(x + .414 * j, 3.86, -1.795, .12, 5.21, 0x932818)
      for (let j = 0; j < 5; ++j) t.panel(x, 2 + .93 * j, -1.786, 3.29, .139, 0x932818)
    }
    t.panel(x * .698, 11.24, -3.43, 1.82, 2.67, amber, lit)
  }
  for (let i = -3; i <= 3; ++i) column(t, i * 3.47 + (i === 0 ? 1.94 : 0), .45, 5.81, 1.13)
  column(t, -1.94, .45, 5.81, 1.13)
  for (let i = -5; i <= 5; ++i) lantern(t, 1.933 * i, 5.45, 1.21)
  roof(t, 0, 7.44, -6.96, 26.91, 18.57, 3.45, 0xbb4425)
  roof(t, 0, 12.3, -8.11, 21.91, 14.24, 3.29, 0xb84523)
  roof(t, 0, 16.06, -8.11, 17.49, 11.1, 3.56, 0xce5624)
  for (const s of [-1, 1]) {
    const x = s * 14.82
    t.box(x, 2.79, -6.8, 5.84, 5.55, 17.96, 0xbd4935)
    t.panel(x, 2.55, 2.21, 4.87, 4.22, 0x60312c)
    t.at(x, -6.8, s * pi / 2, () => roof(t, 0, 5.97, 0, 20, 7.24, 2.24, 0xd76329))
    tree(t, s * 14.25, 10.52, 1.48)
    for (const x0 of [5.84, 9.72]) column(t, s * x0, 16.6, 4.99)
    roof(t, s * 7.89, 5.22, 16.58, 6.12, 3.08, 1.53, 0xc94622)
    t.pole(s * 13.32, .1, 17, 8.73, .11, 0x89352c)
    for (let j = 0; j < 4; ++j) lantern(t, s * 13.32, 7.99 - 1.29 * j, 17.23, 1.08)
    // Carved granite lanterns either side of the entrance.
    const post = s * 4.65
    t.box(post, .24, 18.05, 1.56, .28, 1.62, 0x948f87)
    t.pole(post, .38, 18.05, .55, .78, 0xb1a89b, 8, .55, ink, true)
    t.pole(post, .93, 18.05, .21, .62, 0xe3d2b4, 8, .31, ink, true)
    t.pole(post, 1.14, 18.05, 1.03, .31, 0xb1a89b, 8, .26)
    t.pole(post, 2.14, 18.05, .21, .29, 0x998774, 8, .76, ink, true)
    t.pole(post, 2.35, 18.05, .09, .76, 0xbeb39a, 8, .72, ink, true)
    t.pole(post, 2.45, 18.05, .67, .41, 0xffae54, 8, .41, lit)
    for (let i = 0; i < 8; ++i) {
      const a = i * pi / 4
      t.pole(post + .44 * Math.cos(a), 2.44, 18.05 + .44 * Math.sin(a), .73, .056, 0x756556, 5)
    }
    t.pole(post, 3.11, 18.05, .17, .53, 0x94887e, 8, .86, ink, true)
    t.pole(post, 3.28, 18.05, .38, .86, 0xb7aa9d, 8, .21, ink, true)
    t.pole(post, 3.64, 18.05, .27, .19, 0xb7aa9d, 8, .015)
    t.print(s < 0 ? 'coupletL' : 'coupletR', s * 3.21, 2.91, 17.045, .51, 3.66)
    for (let j = 0; j <= 7; ++j) {
      const line = (n: number): Point => [s * 7.4, 5.1 - .97 * Math.sin(n * pi / 8), 2.7 + n * 1.68]
      const p = line(j)
      t.beam(p, line(j + 1), .027, 0x4d3230, 3)
      lantern(t, p[0], p[1] - .46, p[2], .72)
    }
  }
  // Bronze incense cauldron in the forecourt.
  for (let i = 0; i < 3; ++i) t.pole(Math.cos(i * 2.094) * .93, .11, 8.54 + Math.sin(i * 2.094) * .93, 1.2, .16, 0x695237)
  t.oval(0, 1.48, 8.54, 2.11, .99, 2.11, 0x675a36, 12)
  t.pole(0, 2.01, 8.54, .3, 1.92, 0xa7803c, 12, 2.03, ink, true)
  for (let i = 0; i < 10; ++i) t.pole((t.rand() - .5) * 1.6, 2.25, 8.54 + t.rand() * .8, .8 + t.rand() * .46, .035, 0xed682f)
  for (const side of [-1, 1]) column(t, side * 3.21, 16.7, 6.83)
  t.box(0, 5.72, 16.8, 7.87, 1.94, 1.51, vermilion)
  t.print('temple', 0, 5.72, 17.57, 4.8, 1.86)
  for (const side of [-1, 1]) lantern(t, side * 2.36, 3.94, 17.31, 1.18)
  roof(t, 0, 7.38, 16.7, 9.83, 4.02, 1.97, 0xd24823)
}

function pond(t: Town) {
  t.floor(0, .121, 0, 37.72, 37.72, 0x375b55)
  // The waterfront promenade wraps all four sides and meets each bridge landing flush.
  for (let i = 0; i < 4; ++i) t.at(0, 0, i * pi / 2, () => {
    const side = i % 2 !== 0
    const span = side ? 29.44 : 37.52
    const boardwalk = (x: number, z: number, width: number, depth: number) => {
      t.box(x, .177, z, width, .106, depth, 0x6d5a47)
      t.floor(x, .235, z, width, depth, 0xffe6c7, tiled, [0, 0, width / 2.72, depth / 2.72])
    }
    if (i !== 0) boardwalk(0, 16.74, span, 4.04)
    else {
      for (const s of [-1, 1]) boardwalk(s * (span / 4 + parkGate * .5), 16.74, span / 2 - parkGate, 4.04)
      boardwalk(0, 16.17, parkGate * 2, 2.9)
      t.face([-parkGate, .105, 18.76], [parkGate, .105, 18.76], [parkGate, .235, 17.62], [-parkGate, .235, 17.62], 0xafa290)
    }
    const railing = (a: number, b: number) => {
      const n = Math.ceil((b - a) / 2.16)
      for (let j = 0; j <= n; ++j) {
        const u = a + (b - a) * j / n
        t.box(u, .715, 14.76, .112, 1.04, .114, 0x534537)
        t.box(u, 1.238, 14.76, .138, .07, .147, j % 3 === 0 ? amber : copper, j % 3 === 0 ? lit : ink)
      }
      t.box((a + b) / 2, 1.158, 14.76, b - a, .102, .136, 0x846045)
      for (const y of [.54, .81]) t.box((a + b) / 2, y, 14.76, b - a, .024, .026, 0xaea89c)
    }
    if (side) {
      const crossing = i === 1 ? -bridgeCenter : bridgeCenter
      railing(-bridgeHalf, crossing - 1.78)
      railing(crossing + 1.78, bridgeHalf)
    } else railing(-bridgeHalf, bridgeHalf)
  })
  for (const s of [-1, 1]) {
    for (const z of [-13.11, -7.33, -.86, 8.77, 14.56]) {
      const x = s * 17.87
      tree(t, x, z, 1 + .68 * t.rand())
      trunk(t, x, z, .34)
      t.floor(x, .241, z, .98, .98, 0x504335)
      t.shadow(x, z, 4.81, 4.81, .252)
      t.oval(s * 13.74, .25, z, .78, .55, 1.45, 0x7f8676, 7, .41)
    }
    for (let i = 0; i < 3; ++i) {
      const x = s * (2.55 + 5.02 * i)
      tree(t, x, -17.88, 1.47 + t.rand() * .59)
      trunk(t, x, -17.88, .4)
      t.shadow(x, -17.88, 4.81, 4.81, .252)
    }
    cluster(t, s * 11.8, .82, 13.42, 2.01, 2.42)
  }
  for (let i = 0; i < 34; ++i) {
    const x = (i % 2 ? -1 : 1) * (5.29 + t.rand() * 7.92), z = 8.44 + t.rand() * 4.97
    const r = .21 + t.rand() * .36
    t.pole(x, .17, z, .02, r, 0x77ab48, 6, r, pavement, true)
    if (i % 3 === 1) {
      t.pole(x, .2, z, .29, .036, 0x618c54)
      t.oval(x, .53, z, .29, .18, .29, 0xf6a3a4)
    }
  }
  // Moon bridge with a dark reflection and continuous handrails over the water.
  const bridge = (k: number, side: number, h: number): Point =>
    [k * bridgeHalf / 8, spanHeight(k) + h, bridgeCenter + side * 1.77]
  for (let i = -8; i <= 8; ++i) {
    if (i !== 8) {
      for (let plank = 0; plank < 7; ++plank) {
        const u = i + plank / 7, v = u + .143
        const y = (n: number) => spanHeight(i) + (n - i) * (spanHeight(i + 1) - spanHeight(i)) - spanHeight(n)
        t.face(bridge(u, 1, y(u)), bridge(v, 1, y(v)), bridge(v, -1, y(v)), bridge(u, -1, y(u)),
          [0x966345, 0x835439, 0x914f2f, 0x996039][(i + plank + 8) % 4])
        t.face(bridge(u, 1, y(u) + .007), bridge(u + .009, 1, y(u + .009) + .007),
          bridge(u + .009, -1, y(u + .009) + .007), bridge(u, -1, y(u) + .007), 0x483426)
      }
    }
    for (const side of [-1, 1]) {
      t.beam(bridge(i, side, -.18), bridge(i, side, 1.04), .097, vermilion, 5)
      if (i % 3 === 0) {
        const [x, y, z] = bridge(i, side, 1.12)
        t.pole(x, y - .117, z, .238, .119, amber, 12, .119, lit, true)
        t.pole(x, y + .116, z, .068, .149, copper, 12, .084, ink, true)
      }
      if (i === 8) continue
      t.beam(bridge(i, side, .91), bridge(i + 1, side, .91), .089, 0x8e3426, 5)
      t.beam(bridge(i, side, .47), bridge(i + 1, side, .47), .059, 0x94402e, 4)
      t.face(bridge(i, side, -.39), bridge(i + 1, side, -.39), bridge(i + 1, side, .05), bridge(i, side, .05), ivory)
    }
  }
  t.pole(5, .17, -5.7, .61, 5, 0x8e8d78, 8, 5.23, ink, true)
  for (const x of [2.36, 7.64]) for (const z of [-8.37, -3.03]) column(t, x, z, 3.93, .79)
  roof(t, 5, 5.35, -5.7, 8.1, 8.1, 2.18, copper, false)
  t.pole(5, 7.24, -5.7, 1.14, .32, gold, 6, 0)
  for (const side of [-1, 1]) lantern(t, 5 + side * 1.63, 3.89, -2.58)
  for (let i = 0; i < 4; ++i) {
    t.at(0, 0, i * pi / 2, () => {
      const gap = i === 0 ? parkGate : 0
      for (const s of [-1, 1]) {
        t.box(s * (18.71 + gap) * .5, .31, 18.61, 18.71 - gap, .42, .36, 0x836f61)
        t.box(s * (18.71 + gap) * .5, 1.07, 18.64, 18.71 - gap, .135, .149, 0x47332d)
      }
      for (let j = -6; j <= 6; ++j) {
        if (gap && j === 0) continue
        t.box(j * 2.98, .69, 18.64, .245, 1.11, .244, 0x754d3a)
        if (j % 2 === 0) t.box(j * 2.98, 1.32, 18.64, .27, .19, .27, amber, lit)
      }
    })
  }
  t.box(-6.16, 1.42, 18.64, 6.06, 2.32, .38, 0x70533b)
  t.print('pond', -6.16, 1.54, 18.84, 5.75, 1.8)
  t.at(-6.16, 18.64, pi, () => t.print('pond', 0, 1.54, .207, 5.75, 1.8))
  t.box(-6.1, 2.66, 18.64, 6.37, .21, .7, 0x523c2e)
}

function station(t: Town) {
  const navy = 0x204560, white = 0xe5e0d6, blue = 0x337b93
  // Concrete viaduct and a two-car orange local service on the far side.
  for (let i = -2; i <= 2; ++i) {
    t.box(i * 7.73, 2.85, -13.48, 1.95, 5.58, 4.18, 0x8a949c)
    t.box(i * 7.73, 4.93, -13.48, 3.93, .93, 7.21, 0xb8b9b2)
  }
  t.box(0, 5.76, -13.48, 37.94, 1.11, 9.23, 0xbbbab1)
  for (const z of [-16.55, -15.14, -11.82, -10.36]) t.box(0, 6.42, z, 37.97, .23, .19, 0x575f65)
  for (const side of [-1, 1]) {
    t.at(9.28 * side, -15.56, side > 0 ? 0 : pi, () => {
      t.box(0, 8.39, 0, 17.84, 3.31, 3.23, white)
      t.box(0, 7.83, 0, 17.97, .53, 3.36, 0xe26628)
      t.box(0, 10.14, 0, 17.9, .25, 3.29, 0x7c8790)
      for (const x of [-5.6, 5.6]) {
        t.box(x, 6.73, 0, 2.62, .52, 2.66, 0x273039)
        t.box(x, 10.42, 0, 2.48, .41, 2, 0x697882)
      }
      for (const s of [0, pi]) t.at(0, 0, s, () => {
        t.panel(0, 8.96, 1.627, 17.86, 1.35, navy)
        for (let k = -5; k <= 5; ++k) {
          if (Math.abs(k) === 3) {
            t.panel(k * 1.58, 8.45, 1.692, 1.38, 2.84, 0xcd662e)
            t.panel(k * 1.58, 8.94, 1.705, 1.17, 1.04, amber, lit)
          } else t.panel(k * 1.58, 8.94, 1.645, 1.33, 1.05, k % 2 ? 0xffcf8b : 0x8d9c98, lit)
        }
      })
      t.box(8.944, 8.97, 0, .059, 1.48, 3.25, navy)
      for (const s of [-1, 1]) t.box(9, 7.97, s * 1.07, .055, .24, .62, 0xffeed7, lit)
    })
  }
  // Barrel-vaulted roof over the booking hall.
  t.box(0, 4.82, .65, 34, 9.5, 16.27, 0xc6cbd0)
  t.box(0, 9.41, .65, 34.83, .48, 17.71, navy)
  const arch = (k: number, z: number, dy = 0): Point =>
    [17.34 * Math.sin(k * pi / 18), 9.32 + 4.29 * Math.cos(k * pi / 18) + dy, z]
  for (let i = -9; i < 9; ++i) {
    t.face(arch(i, 9.61), arch(i + 1, 9.61), arch(i + 1, -7.93), arch(i, -7.93), i % 3 ? 0x657c84 : 0x45758b)
    for (const z of [9.59, -7.91]) {
      t.face(arch(i, z), arch(i + 1, z), [0, 9.35, z], null, blue)
      t.beam(arch(i, z), arch(i + 1, z), .21, white, 5)
      t.beam(arch(i, z), [0, 9.35, z], .087, white, 4)
    }
  }
  t.box(0, 7.45, 9.09, 33.86, 3.33, .61, navy)
  t.print('station', 0, 7.91, 9.423, 13.63, 2.58)
  t.box(0, 5.46, 11.58, 35.01, .48, 6.24, white)
  t.box(0, 5.21, 14.33, 35.08, .28, .86, 0xe96a30)
  t.box(0, 4.96, 14.41, 34.85, .207, .54, amber, lit)
  clock(t, 0, 11.43, 9.81, 3.48)
  for (let i = -4; i <= 4; ++i) {
    t.print('entrance', i * 3.62, 2.64, 8.81, 3.54, 4.88)
    t.panel(i * 3.62, 3.61, 8.832, 3.44, .17, 0x486473)
    t.panel(i * 3.62, 1.89, 8.845, .12, 3.48, 0x788b8b)
    t.panel(i * 3.62, 1.47, 8.845, 3.48, .12, 0xc6cbc0)
    for (const a of [-1, 1]) t.box(i * 3.62 + .19 * a, 1.47, 8.913, .055, .84, .083, 0xa2b2b7)
    t.box(i * 3.62, 5.18, 10.34, 2.41, .105, .37, 0xffeac2, lit)
  }
  t.shadow(0, 9.24, 49, 15)
  for (const side of [-1, 1]) {
    for (const x of [4.26, 10.5, 16.36]) {
      t.pole(x * side, .11, 13.2, 5.11, .24, white, 8)
      t.beam([x * side, 3.51, 13.2], [(x + 1.55) * side, 5.19, 13.2], .116, white)
      t.beam([x * side, 3.51, 13.2], [(x - 1.55) * side, 5.19, 13.2], .116, white)
    }
    t.at(17.05 * side, .65, side * pi / 2, () => {
      t.panel(0, 6.28, 0, 16.19, 4.12, navy)
      t.panel(0, 3.82, 0, 16.24, .36, 0xf17936)
      for (let i = -4; i <= 4; ++i) t.panel(i * 1.76, 6.25, .021, 1.5, 3.73, i % 3 ? 0x568895 : amber, lit)
    })
    t.floor(3.39 * side, .118, 14.28, .48, 9.36, 0xd29e39)
    planterBench(t, 12 * side, 17.11)
  }
  t.box(0, 4.41, 13.24, 5.56, 1.14, .19, 0x182536)
  t.print('rail', 0, 4.39, 13.349, 5.38, 1.03)
  for (let k = -8; k <= 8; ++k) {
    t.pole(k * 2.12, .1, 18.67, .79, .109, 0x33404a, 6)
    t.pole(k * 2.12, .79, 18.67, .12, .121, amber, 6, .121, lit, true)
  }
}

function planterBench(t: Town, x: number, z: number) {
  t.at(x, z, 0, () => {
    t.box(0, .53, -.63, 7.3, .76, 1.34, 0xb8ae96)
    for (const a of [-1, 1]) palm(t, a * 2.81, -.63, 7.12)
    t.shadow(0, -.38, 9.35, 3.54)
    for (let k = -3; k <= 3; ++k) cluster(t, k, 1.22, -.63, .94, 1.63)
    t.box(0, .61, .27, 5.51, .21, .66, 0x845739)
    for (const s of [-1, 1]) t.box(s * 2.36, .32, .26, .22, .48, .48, 0x374451)
  })
}

export function landmarks(t: Town) {
  graphics(t)
  t.at(-30, 30, pi / 2, () => college(t))
  t.at(-90, -90, pi / 2, () => temple(t))
  t.at(90, -90, -pi / 2, () => pond(t))
  t.at(150, 90, -pi / 2, () => station(t))
}

const waterTime = {value: 0}, waterNight = {value: 0}
let surface: THREE.MeshStandardMaterial | undefined

/** Only the surface normals move. Walkable boards and the two basins stay static. */
export function buildWater(scene: THREE.Scene) {
  surface = new THREE.MeshStandardMaterial({
    color: 0x296972, roughness: .215, metalness: .14, envMapIntensity: .32
  })
  surface.onBeforeCompile = shader => {
    shader.uniforms.waterTime = waterTime
    shader.vertexShader = 'varying vec2 waterXZ;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nwaterXZ = (modelMatrix * vec4(position,1.)).xz;')
    shader.fragmentShader = 'varying vec2 waterXZ; uniform float waterTime;\n' + shader.fragmentShader.replace(
      '#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec2 p = waterXZ;
      float tick = waterTime;
      vec2 chop = vec2(sin(p.x * 6.5 + tick * 1.3 + cos(p.y * 3.3)),
                       cos(p.y * 8.1 - tick * 1.2 + sin(p.x * 3.2)));
      chop += .56 * sin(p * 18.4 + cos(p.yx * 7.1 + tick) + tick * vec2(-2., 1.7));
      chop += .24 * cos(p * 38.2 + p.yx * 8.1 + tick * 3.65);
      if (p.x < 0.) {
        vec2 radial = p - vec2(-27.6, 30.);
        chop += 1.8 * normalize(radial + .001) * sin(length(radial) * 19. - 6.2 * tick);
      }
      normal = normalize(normal + mat3(viewMatrix) * vec3(chop.x, 0., chop.y) * .085);
      `)
  }
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(29.47, 29.47).rotateX(-pi / 2), surface)
  lake.position.set(90, .165, -90)
  const pool = new THREE.Mesh(new THREE.CircleGeometry(4.024, 64).rotateX(-pi / 2), surface)
  pool.position.set(-27.6, .687, 30)
  const core = new THREE.Mesh(new THREE.SphereGeometry(.62, 36, 24), new THREE.MeshStandardMaterial({
    color: 0xffb847, roughness: .21, metalness: .81, emissive: 0x5c3008
  }))
  core.position.set(-27.6, 2.81, 30)
  core.castShadow = true
  lake.receiveShadow = pool.receiveShadow = true
  scene.add(lake, pool, core)

  const drops = 12 * 248
  const origins = new Float32Array(drops * 3)
  for (let i = 0; i < drops; ++i) {
    const a = i % 12 * pi / 6
    origins[i * 3] = Math.cos(a)
    origins[i * 3 + 1] = Math.sin(a)
    origins[i * 3 + 2] = i / drops
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(origins, 3))
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 4.36)
  const spray = new THREE.Points(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {waterTime, waterNight},
    vertexShader: `
      varying float brightness;
      uniform float waterTime;
      void main(){
        float seed = position.z * 1743.92;
        float t = fract(position.z + waterTime * .932);
        float spread = .013 + .14 * t * t;
        vec2 offset = vec2(sin(seed), cos(seed * 4.1)) * spread;
        float lift = 1.28 + .13 * sin(position.x * 6. + waterTime * 1.7) + .07 * cos(seed);
        float h = mix(.77, .64, t) + 4. * lift * t * (1. - t);
        vec2 point = position.xy * mix(3.42, 1.54, t) + offset;
        vec4 mv = modelViewMatrix * vec4(point.x, h, point.y, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((22. + 13. * t) / max(.1, -mv.z), .7, 15.);
        brightness = .21 + .13 * cos(seed * 1.7);
      }`,
    fragmentShader: `
      varying float brightness;
      uniform float waterNight;
      void main(){
        float edge = 1. - smoothstep(.13, .5, length(gl_PointCoord - .5));
        vec3 tint = mix(vec3(.61,.87,1.),vec3(.19,.57,.85),waterNight);
        gl_FragColor = vec4(tint, edge * brightness);
      }`
  }))
  spray.position.copy(pool.position)
  spray.position.y = 0
  scene.add(spray)
}
export function updateWater(seconds: number, night = 0) {
  waterTime.value = seconds
  waterNight.value = night
  if (surface) surface.envMapIntensity = .41 - .342 * night
}


