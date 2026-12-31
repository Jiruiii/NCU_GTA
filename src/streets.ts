import type { Scene } from 'three'
import { Town, font, lit, pavement, tiled, type Point } from './streetsKit'
import { tree, planter, cluster } from './streetsTrees'
import { landmarks } from './streetsLandmarks'
import { chips } from './map'
import { trafficPhase } from './signals'
import { registerProp, resetProps } from './obstacles'

export const lamps: {x: number, y: number, z: number}[] = []
const signals: {x: number, z: number, alongX: boolean, state: number, apply: (n: number) => void}[] = []
export function updateSignals(t: number) {
  for (const signal of signals) {
    const phase = trafficPhase(signal.x, signal.z, signal.alongX, t)
    if (phase === signal.state) continue
    signal.state = phase
    signal.apply(phase)
  }
}
const PI = Math.PI
const roads = [-180, -120, -60, 0, 60, 120, 180]
const names = [
  ['環西路', 'Huanxi Rd.'], ['民權路', 'Minquan Rd.'], ['新明路', 'Xinming Rd.'],
  ['中大路', 'Zhongda Rd.'], ['青塘路', 'Qingtang Rd.'], ['站前路', 'Zhanqian Rd.'], ['環東路', 'Huandong Rd.'],
  ['環北路', 'Huanbei Rd.'], ['青塘北路', 'Qingtang N. Rd.'], ['新生路', 'Xinsheng Rd.'],
  ['中正路', 'Zhongzheng Rd.'], ['中央西路', 'Zhongyang W. Rd.'], ['復興路', 'Fuxing Rd.'], ['環南路', 'Huannan Rd.']
]

function graphics(t: Town) {
  const atlas = t.sheet
  names.forEach(([title, en], i) => {
    atlas.add('rd' + i, 362, 112, (g, w, h) => {
      g.fillStyle = '#05735e'
      g.fillRect(0, 0, w, h)
      g.strokeStyle = g.fillStyle = '#f1fff2'
      g.lineWidth = 3
      g.beginPath()
      g.roundRect(4, 4, w - 8, h - 8, 11)
      g.stroke()
      g.font = 'bold 54px ' + font
      g.fillText(title, w / 2, 39)
      g.font = 'bold 24px Arial'
      g.fillText(en, w / 2, 84)
      for (const side of [-1, 1]) {
        const p = w / 2 + side * 155
        g.beginPath()
        g.moveTo(p + 10 * side, 55)
        g.lineTo(p - 8 * side, 39)
        g.lineTo(p - 8 * side, 71)
        g.fill()
        g.fillRect(p - 20 - side * 17, 52, 30, 7)
      }
    })
  })
  atlas.add('slow', 143, 148, (g) => {
    g.font = 'bold 138px ' + font
    g.fillStyle = '#fefef1'
    g.fillText('慢', 71, 78)
  })
  atlas.add('scoot', 180, 128, (g) => {
    g.strokeStyle = g.fillStyle = 'white'
    g.lineWidth = 10
    g.lineJoin = g.lineCap = 'round'
    for (const x of [38, 141]) {
      g.beginPath()
      g.arc(x, 93, 22, 0, 2 * PI)
      g.stroke()
    }
    g.beginPath()
    g.moveTo(40, 93)
    g.lineTo(99, 93)
    g.lineTo(124, 52)
    g.lineTo(141, 93)
    g.lineTo(114, 33)
    g.lineTo(99, 33)
    g.stroke()
    g.beginPath()
    g.moveTo(13, 67)
    g.lineTo(24, 51)
    g.lineTo(75, 49)
    g.lineTo(88, 89)
    g.lineTo(33, 92)
    g.fill()
    g.lineWidth = 15
    g.beginPath()
    g.moveTo(75, 25)
    g.lineTo(69, 50)
    g.lineTo(91, 63)
    g.lineTo(84, 87)
    g.moveTo(74, 27)
    g.lineTo(108, 34)
    g.stroke()
    g.beginPath()
    g.arc(81, 12, 11, 0, 2 * PI)
    g.fill()
  })
  atlas.add('arrow', 104, 160, (g) => {
    g.fillStyle = 'white'
    g.fillRect(40, 43, 24, 111)
    g.beginPath()
    g.moveTo(52, 4)
    g.lineTo(99, 69)
    g.lineTo(52, 52)
    g.lineTo(5, 69)
    g.fill()
  })
  atlas.add('drain', 166, 166, g => {
    g.strokeStyle = '#1b2024'
    g.fillStyle = '#454f50'
    g.lineWidth = 6
    g.translate(83, 83)
    g.beginPath()
    g.arc(0, 0, 79, 0, PI * 2)
    g.fill()
    g.stroke()
    for (let k = 0; k < 32; ++k) {
      g.fillStyle = '#21282c'
      g.fillRect(-4, -66, 8, 16)
      g.fillStyle = '#667071'
      g.fillRect(-4, -68, 8, 2)
      g.rotate(PI / 16)
    }
    for (const radius of [71, 47]) {
      g.lineWidth = 2
      g.beginPath()
      g.arc(0, 0, radius, 0, PI * 2)
      g.stroke()
    }
    g.fillStyle = '#858481'
    g.font = 'bold 29px ' + font
    g.fillText('中壢', 0, -11)
    g.font = 'bold 17px ' + font
    g.fillText('雨水', 0, 16)
  })
  atlas.add('grate', 162, 82, (g,w,h) => {
    g.fillStyle = '#303134'
    g.fillRect(0,0,w,h)
    g.fillStyle = '#575a59'
    g.fillRect(3,3,w-6,h-6)
    for (let i = 0; i < 11; ++i) {
      g.fillStyle = '#212326'
      g.fillRect(7 + 14 * i, 9, 9, 61)
      g.fillStyle = '#808480'
      g.fillRect(7 + 14 * i, 70, 9, 2)
    }
    g.fillStyle = '#55585a'
    g.fillRect(3, 39, w - 6, 4)
  })
  atlas.add('power', 72, 103, (g, w, h) => {
    g.fillStyle = '#1b4d71'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = g.fillStyle = '#fff3da'
    g.strokeRect(3,3,w-6,h-6)
    g.font = 'bold 16px ' + font
    g.fillText('中正幹', 36, 21)
    g.font = 'bold 28px Arial'
    g.fillText('051', 36, 51)
    g.font = 'bold 16px Arial'
    g.fillText('K-211', 36, 84)
  })
  for (const state of [0, 1, 2]) {
    atlas.add(['red', 'amber', 'green'][state], 216, 72, (g, w, h) => {
      g.fillStyle = '#1b2324'
      g.fillRect(0, 0, w, h)
      for (let j = 0; j < 3; ++j) {
        const on = j === state
        g.fillStyle = on ? ['#ff4535', '#ffba38', '#32ffaf'][j] : ['#532629', '#544025', '#123f32'][j]
        g.shadowColor = g.fillStyle
        g.shadowBlur = on ? 14 : 0
        g.beginPath()
        g.arc(36 + j * 72, 36, 26, 0, PI * 2)
        g.fill()
      }
    })
  }
  for (const walk of [true, false]) {
    atlas.add(walk ? 'walk' : 'stop', 70, 100, (g, w, h) => {
      g.fillStyle = '#161e23'
      g.fillRect(0, 0, w, h)
      g.fillStyle = g.strokeStyle = walk ? '#39ffe0' : '#ff3832'
      g.translate(35, walk ? 75 : 23)
      g.lineWidth = 5
      g.lineCap = 'round'
      g.beginPath()
      g.arc(0, -14, 5, 0, PI * 2)
      g.fill()
      for (const side of [-1, 1]) {
        g.beginPath()
        g.moveTo(side * (walk ? 10 : 4), 17)
        g.lineTo(0, 4)
        g.lineTo(0, -6)
        g.lineTo(side * 9, walk ? 1 - side * 6 : 3)
        g.stroke()
      }
    })
  }
  atlas.add('warning', 178, 55, (g, w, h) => {
    g.fillStyle = '#ffe346'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#252627'
    for (let x = 0; x < w + 30; x += 45) {
      g.beginPath()
      g.moveTo(x - 23, 0)
      g.lineTo(x, 0)
      g.lineTo(x - 33, h)
      g.lineTo(x - 56, h)
      g.fill()
    }
  })
  atlas.add('speed', 122, 122, (g) => {
    g.fillStyle = '#ffffe8'
    g.strokeStyle = '#eb4231'
    g.lineWidth = 11
    g.beginPath()
    g.arc(61, 61, 52, 0, PI * 2)
    g.fill()
    g.stroke()
    g.fillStyle = '#18222e'
    g.font = 'bold 67px Arial'
    g.fillText('40', 61, 65)
  })
}

/** One side of one intersection. The arriving right-hand lane is at positive X. */
function paint(t: Town, main: boolean, idx: number) {
  const white = 0xeae6d6
  for (const side of [-1, 1]) {
    t.floor(side * .165, .012, 20.5, .145, 19, 0xffc236)
    if (main) t.floor(side * 5.05, .013, 23, .14, 14, white)
    else {
      for (let i = 0; i < 3; ++i) t.floor(side * 4.9, .014, 17.4 + i * 5, .115, 2.2, white)
    }
  }
  // Taiwan's motorcycle waiting area and the staggered white crossing bars.
  for (let i = -6; i <= 6; ++i) t.floor(i * 1.08, .014, 9.22, .565, 2.7, white)
  t.floor(3.65, .014, 11.25, 6.83, .32, white)
  if (main || idx % 2) {
    t.floor(3.65, .014, 15.75, 6.83, .35, white)
    t.floor(7, .014, 13.5, .135, 4.18, white)
    t.print('scoot', 3.6, .022, 13.55, 2.25, 2.32, true, 0xc5c5b7)
  }
  if (!main && idx % 3 === 0) t.print('slow', 2.75, .017, 23, 1.91, 3.45, true, 0xccc7b6)
  else if (idx % 3) t.print('arrow', 2.7, .017, 22, 1.55, 4, true, 0xc7c8bf)
  if (idx % 2) t.print('drain', -5.93, .017, 20, .82, .82, true)
  if (idx % 4 === 0) t.print('drain', 1.87, .017, 26.61, .78, .78, true)
  if (main && idx % 4 === 2) t.print('slow', 6.13, .017, 23.3, 1.39, 3.06, true, 0xc6c5b8)
}

function signal(t: Town, x: number, centerZ: number, crossRoad: number, alongX: boolean, sign: boolean) {
  const steel = 0x556769
  const z = -8.07
  obstacle(t, 8.06, z, .115)
  t.shadow(8.06, z, 1.71, 1.71)
  t.pole(8.06, .1, z, 5.87, .127, steel, 6, .08)
  t.pole(8.06, .1, z, .69, .19, 0x34434d, 6, .17)
  t.beam([8.13, 5.66, z], [3.54, 5.66, z], .086, steel)
  t.beam([8.08, 4.71, z], [6.72, 5.66, z], .045, steel)
  t.box(3.62, 5.6, z + .22, 1.74, .64, .39, 0x2a353b)
  const light = t.switchable(['red', 'amber', 'green'], 3.62, 5.6, z + .424, 1.66, .555)
  t.box(3.62, 5.9, z + .53, 1.76, .064, .27, 0x202c32)
  for (const off of [-.294, .294]) {
    t.box(3.62 + off, 5.62, z + .498, .034, .49, .18, 0x181e21)
    t.box(3.62 + off * 2, 5.59, z + .024, .061, .633, .102, 0x4d5055)
  }
  t.box(8.06, 2.64, z + .17, .44, .64, .26, 0x21292f)
  const pedestrian = t.switchable(['stop', 'stop', 'walk'], 8.06, 2.64, z + .314, .39, .59)
  signals.push({x, z: centerZ, alongX, state: -1, apply(state) { light(state); pedestrian(state) }})
  if (sign) {
    t.box(6.125, 5.52, z + .16, 2.9, .935, .166, 0x3f5355)
    t.print('rd' + crossRoad, 6.125, 5.52, z + .252, 2.85, .90)
    for (const dx of [-1.06, 1.06]) t.box(6.125 + dx, 5.52, z - .031, .071, .916, .176, 0x68757a)
  }
}

function lamp(t: Town, sign: boolean) {
  const steel = 0x526a70
  obstacle(t, 0, 0, .107)
  t.shadow(0, 0, 1.43, 1.43)
  t.pole(0, .1, 0, 5.86, .091, steel, 6, .064)
  t.pole(0, .1, 0, .54, .143, 0x43484c)
  t.beam([0, 5.89, 0], [-.74, 6.52, 0], .079, steel, 5, .058)
  t.beam([-.74, 6.52, 0], [-2.6, 6.61, 0], .059, steel)
  t.box(-2.68, 6.56, 0, 1.16, .15, .52, 0x23323e)
  t.box(-2.68, 6.445, 0, 1.02, .102, .45, 0xffe4a1, lit)
  const [x, y, z] = t.world([-2.68, 6.38, 0])
  lamps.push({ x, y, z })
  if (sign) t.print('speed', 0, 3.16, .12, .92, .92)
}

/** Concrete poles with a transformer, ceramic insulators and sagging distribution lines. */
function utilities(t: Town, last: boolean, tall: boolean) {
  const y = tall ? 10.3 : 9.05
  const x = 8.1
  for (const z of [12.65, 47.35]) {
    obstacle(t, x, z, .18)
    t.shadow(x, z, 1.68, 1.68)
    t.pole(x, .1, z, y, .168, 0x938e83, 7, .107)
    t.pole(x, .1, z, 1.45, .177, 0x22292b, 6)
    for (let i = 0; i < 10; ++i) {
      const point = (j: number, y0: number): Point => [
        x + Math.cos(j * PI / 5) * .19, y0 + j * .043, z + Math.sin(j * PI / 5) * .19
      ]
      for (let k = 0; k < 3; ++k) {
        const b = .19 + k * .43
        t.face(point(i, b), point(i, b + .19), point(i + 1, b + .19), point(i + 1, b), 0xf5ae39)
      }
    }
    t.pole(x, 1.53, z, .063, .19, 0x727777, 8)
    t.pole(x, 2.45, z, .06, .186, 0x495457, 8)
    t.at(x, z, -PI / 2, () => t.print('power', 0, 1.96, .162, .218, .313))
    t.pole(x + .12, 1.44, z + .12, y - 2.81, .024, 0x222732, 4)
    t.box(x, y - .45, z, 1.8, .105, .16, 0x4e4642)
    for (const s of [-.75, .75]) t.pole(x + s, y - .4, z, .24, .077, 0x52473e, 5)
    if (z > 30) {
      t.box(x, y - 1.49, z, 1.33, .08, .24, 0x414c50)
      t.pole(x + .4, y - 1.4, z, .7, .2, 0x8d9c9c, 7, .2, undefined, true)
      t.box(x - .34, 1.22, z, .46, .76, .36, 0x697e7f)
    }
    if (last && z > 30) continue
    const span = z > 30 ? 25.3 : 34.7
    for (const s of [-.75, .75, 0]) {
      const top = y - (s === 0 ? 1.49 : .16)
      let p: Point = [x + s, top, z]
      for (let i = 1; i <= 4; ++i) {
        const u = i / 4
        const q: Point = [x + s, top - u * (1 - u) * (s === 0 ? 5.4 : 3.9), z + u * span]
        t.beam(p, q, s ? .024 : .038, 0x262a32, 3, s ? .024 : .038, pavement)
        p = q
      }
    }
  }
}

function obstacle(t: Town, x: number, z: number, r: number) {
  const [wx, , wz] = t.world([x, 0, z])
  if (Math.max(Math.abs(wx), Math.abs(wz)) < 190) registerProp(wx, wz, r)
}

function free(t: Town, x: number, z: number) {
  const [wx, , wz] = t.world([x, 0, z])
  return !chips.some(c => Math.hypot(wx - c.x, wz - c.z) < 1.4)
}

function street(t: Town, position: number, start: number, horizontal: boolean) {
  const main = Math.abs(position) <= 60
  const wires = horizontal ? [-120, 60].includes(position) : [-120, 0, 120].includes(position)
  const intro = !horizontal && position === 0 && start === 0
  paint(t, main, 100 + start / 60 + 2 * position / 60)
  t.at(0, 60, PI, () => paint(t, main, 99 - start / 60 + position / 60))
  if (wires) utilities(t, start === 120, horizontal)
  if (free(t, -8.1, 14.7)) t.at(-8.1, 14.7, PI, () => lamp(t, t.rand() < .16))
  if ((main || t.rand() < .36) && free(t, 8.1, 39.85)) t.at(8.1, 39.85, 0, () => lamp(t, t.rand() < .22))
  if ((intro || t.rand() < .69) && free(t, 8.19, 18.87)) planter(t, 8.19, 18.87, .82 + .16 * t.rand())
  if ((intro || t.rand() < .65) && free(t, -8.17, 43.45)) planter(t, -8.17, 43.45, .84 + .14 * t.rand())
  if (intro) planter(t, -8.25, 19.5, .96)
}

function sidewalks(t: Town) {
  for (let cx = -150; cx <= 150; cx += 60) {
    for (let cz = -150; cz <= 150; cz += 60) {
      t.floor(cx, .10, cz, 45, 45, 0xffffff, tiled, [0, 0, 17, 17])
      for (let i = 0; i < 4; ++i) {
        t.at(cx, cz, i * PI / 2, () => {
          const color = t.rand() > .15 ? 0xe34537 : 0xffb733
          t.shadow(0, 18.75, 51, 3.21, .111)
          t.panel(0, .04, 22.5, 45, .12, color, pavement)
          t.floor(0, .106, 22.39, 45, .22, 0xb9b4a8)
          t.floor(0, .113, 22.41, 44.81, .115, color)
          t.floor(0, .019, 22.64, 44, .14, 0x494848)
          t.floor(0, .021, 22.74, 44, .135, color)
          t.print('grate', t.rand() < .5 ? 9.82 : 5, .025, 22.81, .96, .469, true)
          t.print('grate', -12.66, .025, 22.81, .96, .469, true)
          for (let k = -7; k <= 7; ++k) t.floor(k * 2.9, .12, 22.39, .021, .22, 0x5d4c46)
        })
      }
    }
  }
}

function outskirts(t: Town,west=false) {
  const edge=(x:number,w:number)=>{
    t.floor(x, .10, 188.78, w, 2.56, 0xffffff, tiled, [0, 0, w*.375, .96])
    t.panel(x, .04, 187.5, w, .12, 0xaf8673, pavement)
    t.box(x, .39, 190.2, w, .68, .43, 0x8c887f, pavement)
    t.box(x, .77, 190.2, w, .1, .52, 0xddd3bf, pavement)
  }
  for(let j=-190;j<190;j+=5)if(!west||j>=10||j< -10)edge(j+2.5,5)
  if(!west)t.floor(0,.09,218,430,56,0x658563)
  for (const x of roads) {
    if(!west||x!==0)t.at(x, 189.94, PI, () => {
      for (const n of [-1, 0, 1]) {
        t.box(n * 3.94, .58, 0, 3.88, .99, .55, 0xa19e97, pavement)
        t.print('warning', n * 3.94, .78, .3, 3.72, .43)
        t.box(n * 3.94, 1.16, 0, .34, .18, .22, 0xff9226, lit)
      }
    })
    if (x === 180) continue
    for (let n = 0; n < 3; ++n) {
      if(west&&Math.abs(x+n*18+10)<21)continue
      tree(t, x + n * 18 + 10, 194 + 6 * t.rand(), 1.5 + .82 * t.rand())
      cluster(t, x + n * 16 + 14, 1.34, 194, 8, 4.5 + t.rand(), .7)
    }
  }
}

import {cityLevel} from './terrain'
export function buildStreets(scene: Scene) {
  lamps.length = 0
  signals.length = 0
  resetProps()
  const t = new Town()
  t.surface=cityLevel
  graphics(t)
  sidewalks(t)
  for (let i = 0; i < 4; ++i) t.at(0, 0, i * PI / 2, () => outskirts(t,i===3))
  for (const x of roads) for (const z of roads) {
    if (z !== 180) t.at(x, z, 0, () => street(t, x, z, false))
    if (x !== 180) t.at(x, z, PI / 2, () => street(t, z, x, true))
    if (Math.abs(x) <= 120 && Math.abs(z) <= 120) {
      for (let i = 0; i < 4; ++i) {
        const ew = i % 2 === 1
        const main = (x === 0 || z === 0 || (x + z) % 120 === 0)
        const road = ew ? x / 60 + 3 : z / 60 + 10
        t.at(x, z, i * PI / 2, () => {
          if (free(t, 8.06, -8.07)) signal(t, x, z, road, ew, main || i === 2)
        })
      }
    }
  }
  landmarks(t)
  t.finish(scene)
  updateSignals(0)
}
