import { Town, font, lit, pavement } from './streetsKit'
import type { LakeObstacle } from './ncuLake'

// The inward-facing laboratory wings shelter the lake. Modelled from the
// institute's 2024 view: astro.ncu.edu.tw/about/img/S4N-2024.jpg
const stone = 0xe1dfd0, seam = 0xbab5a9, tile = 0xcda79b, dark = 0x40494b
const pi = Math.PI
const top = 30.2

function windows(t: Town, width: number, count: number, court: boolean) {
  const span = width / count
  t.panel(0, top / 2, .01, width, top, tile)
  t.box(0, top - .29, .17, width, .99, .46, stone)
  t.box(0, top - .78, .26, width, .093, .45, seam)
  for (let floor = 0; floor < 10; floor++) {
    const y = 1.8 + floor * 2.94
    t.panel(0, y - 1.08, .026, width, .29, seam)
    t.box(0, y - .83, .089, width, .23, .23, stone)
    for (let i = 0; i < count; i++) {
      const x = -width * .5 + (i + .5) * span
      const open = floor > 0 && t.rand() < .23
      t.panel(x, y, .04, span - .27, 1.57, 0x363d43)
      const pane = (span - .4) / 3
      for (let k = -1; k <= 1; k++) {
        const hue = open ? 0xffdfa0 : [0x32434a,0x4e676e,0x4d5b61,0x677472,0x32424d][Math.floor(t.rand()*5)]
        t.panel(x + k * pane, y, .053, pane - .039, 1.45, hue, open ? lit : undefined)
      }
      t.panel(x, y + .4, .058, span - .37, .044, seam)
      if ((court || t.rand() < .55) && floor && t.rand() < .44) {
        const ax = x - span * .24
        t.box(ax, y - .94, .32, .82, .55, .39, 0xd2cebf)
        t.panel(ax - .066, y - .94, .52, .47, .47, dark)
        for (let j = -2; j <= 2; j++) t.panel(ax - .066, y - .94 + j * .084, .526, .47, .022, seam)
      }
    }
  }
  for (let i = 0; i <= count; i++) {
    const x = -width / 2 + i * span
    t.box(x, top * .5, .22, i % 3 ? .31 : .53, top, court ? .87 : .64, stone)
    if (court) t.panel(x, top * .5, .659, .039, top, seam)
  }
}

function rooftop(t: Town) {
  // Ribbed parabolic dish with the feed suspended over the focal point.
  const dish = (angle: number, r: number): [number,number,number] => {
    const y = r * r * .114
    const z = Math.sin(angle) * r
    return [Math.cos(angle) * r, top + 4.4 + .936 * y - .352 * z, .352 * y + .936 * z]
  }
  t.pole(0, top, 0, 1.3, 1.57, dark, 20, 1.16)
  t.pole(0, top + 1.1, 0, 3.13, .85, stone, 16)
  t.pole(0, top + 2, 0, .31, 1.22, seam, 24)
  t.box(0, top + 3.51, 0, 1.91, 1.48, 1.53, seam)
  for (let side = 0; side < 32; side++) {
    const a = side * pi / 16, b = a + pi / 16
    for (let j = 0; j < 4; j++) {
      const r = .79 * j, R = r + .79
      t.face(dish(a, r), dish(b, r), dish(b, R), dish(a, R), 0xf6f7ed)
    }
    t.beam(dish(a, 3.16), dish(b, 3.16), .056, dark)
    if (!(side % 2)) t.beam([0,top + 3.15,0], dish(a, 3.13), .05, dark)
    if (!(side % 8)) t.beam([0,top + 7.1,1.01], dish(a, 2.84), .048, seam)
  }
  t.pole(0,top + 6.69,1.01,.52,.18,0x424b50)
  t.pole(0,top + 7.08,1.01,.77,.045,stone)
  // Sliding white shell over the observatory drum.
  t.at(-17.3,12.8,-.74,()=>{
    const r = 3.45
    t.pole(0, top, 0, 3.33, r, stone, 36)
    t.pole(0, top + 2.95, 0, .45, r + .18, dark, 36)
    const point = (i:number,j:number): [number,number,number] => {
      const a = i * pi / 18, lat = j * pi / 20
      return [r * Math.sin(a) * Math.cos(lat),top + 3.4 + r * Math.sin(lat),r * Math.cos(a) * Math.cos(lat)]
    }
    for (let i = -18; i < 18; i++) for (let j = 0; j < 10; j++) {
      const slit = i >= -2 && i < 2
      t.face(point(i,j), point(i + 1,j), point(i + 1,j + 1), point(i,j + 1), slit ? 0x374751 : 0xf2f2eb)
      if (!(i % 2)) t.beam(point(i,j),point(i,j + 1),Math.abs(i) === 2 ? .1 : .032, seam, 4)
    }
    t.beam([0,top + 4.22,1.7], [0,top + 5.86,3.32],.56,stone,16,.61)
    t.beam([0,top + 5.86,3.32],[0,top + 5.94,3.4],.61,dark,16,.61,undefined,true)
  })
}

export function scienceHall(t: Town, blocks: LakeObstacle[]) {
  const wing = (x:number,z:number,a:number,width:number,depth:number,count:number) => {
    const sideways = Math.abs(Math.sin(a)) > .5
    blocks.push({x,z,w:sideways ? depth : width,d:sideways ? width : depth})
    t.at(x,z,a,()=>{
      t.box(0, top * .5, 0, width, top, depth, stone)
      t.box(0, top + .11, 0, width + .28, .23, depth + .28, seam)
      for (const s of [-1,1]) {
        t.at(0,s*depth/2,s>0 ? 0 : pi,()=>windows(t,width,count,s>0))
        t.at(s*width/2,0,s*pi/2,()=>{
          t.box(0, (top + .63)/2, .34, 3.8, top + .63, .82, stone)
          t.panel(0,top/2,.764,1.3,top - 1.18,0x667073)
          for (let k=0;k<10;k++) {
            t.panel(0,1.75 + k * 2.94,.78,1.22,1.34,dark)
            t.panel(0,1.75 + k * 2.94,.79,.046,1.34,seam)
          }
        })
      }
      for(let k=-1;k<=1;k++){
        t.box(k * width * .39,top+.9,0,2.26,1.76,3.1,stone)
        t.pole(k * width * .39,top+1.6,0,1.4 + t.rand()*1.6,.044,dark)
      }
      t.shadow(0,0,width*1.43,depth*2.4,.054)
    })
  }
  wing(223,-181.3,pi,29,10.2,10)
  wing(232.3,-195,-pi/2,17.1,10.4,6)
  t.at(215,-181,pi,()=>rooftop(t))
  // Open service galleries in the corner, as seen from the opposite shore.
  for (let k=1;k<=10;k++){
    const y=k*2.94
    t.box(225.2,y,-188.2,4.29,.28,4.26,stone)
    for (const j of [.18,.69,.87]) {
      t.beam([223.08,y+j,-186.37],[223.08,y+j,-190.31],.035,dark)
      t.beam([223.08,y+j,-190.31],[227.1,y+j,-190.31],.035,dark)
    }
  }
  t.box(223.23,14.9,-190.15,.36,29.8,.36,stone)
  blocks.push({x:225.25,z:-188.35,w:4.4,d:4.3})
  t.sheet.add('science',512,96,(g,w,h)=>{
    g.fillStyle='#2e4547';g.fillRect(0,0,w,h)
    g.fillStyle='#f0dcaa';g.font='bold 50px '+font;g.fillText('科 學 四 館',w/2,34)
    g.font='18px '+font;g.fillText('SCIENCE  BUILDING  IV',w/2,76)
  })
  t.at(224,-176.15,0,()=>{
    t.floor(0,.021,2.95,16.4,6.4,0xaaa394,pavement)
    t.box(0,1.67,.41,7.14,3.45,1.04,dark)
    for(let i=-2;i<=2;i++){
      t.panel(i*1.21,1.31,.94,1.16,2.74,0x4c6368)
      t.panel(i*1.21,1.11,.95,1.16,.054,seam)
    }
    t.box(0,3.47,1.63,9.64,.42,3.6,stone)
    for(const s of [-1,1]){
      t.box(s*4.16,1.71,2.93,.55,3.39,.55,stone)
      blocks.push({x:224+s*4.16,z:-173.22,w:.55,d:.55})
      t.box(s*2.37,3.22,1.98,1.67,.06,.24,0xffe6a7,lit)
    }
    t.box(0,3.71,3.46,6.88,1.26,.19,dark)
    t.print('science',0,3.71,3.57,6.86,1.22)
  })
  blocks.push({x:224,z:-175.72,w:7.14,d:1.04})
}

