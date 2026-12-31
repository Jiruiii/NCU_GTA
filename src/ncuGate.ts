import * as T from 'three'
import { Town, type Point, bark, decal, font, ink, lit, pavement, tiled } from './streetsKit'
import { cluster, tree } from './streetsTrees'

type Obstacle = { x: number, z: number, w: number, d: number }
const gateZ = 33.5, PI = Math.PI
const ivory = 0xfff5db, stone = 0xe5ddcd, coping = 0xc4bbaa
const cream = 0xfffcf3, yellow = 0xffcd41, vermilion = 0xca5941
const calligraphy = '"DFKai-SB", "BiauKai", "KaiTi", "Kaiti TC", ' + font

/** The main gate is faced in courses of cut stone. The dark bed behind the
 * panels stays visible as fine recessed joints, even in oblique light. */
function portal(t: Town, walls: Obstacle[]) {
  t.sheet.add('gate', 1800, 240, (g, w, h) => {
    g.font = 'bold 176px ' + calligraphy
    g.lineJoin = 'round'
    for (const [i, letter] of [...'國立中央大學'].entries()) {
      g.save()
      g.translate((i + .5) * w / 6, h * .54)
      g.rotate([-.035, .025, -.045, .018, .025, -.025][i])
      g.transform(1, 0, -.09, 1, 0, 0)
      g.translate(5, 7)
      g.fillStyle = '#746250'
      g.strokeStyle = '#746250'
      g.lineWidth = 6
      g.strokeText(letter, 0, 0)
      g.fillText(letter, 0, 0)
      g.translate(-5, -7)
      g.fillStyle = '#201a15'
      g.strokeStyle = '#281e17'
      g.lineWidth = 2
      g.strokeText(letter, 0, 0)
      g.fillText(letter, 0, 0)
      g.restore()
    }
  })

  t.at(0, gateZ, 0, () => {
    const courses = [0xfff5df, 0xfdf2dd, 0xfdf3df, 0xf9efdb, 0xfdf2d8]
    const panelColor = () => courses[Math.floor(t.rand() * courses.length)]
    for (const side of [-1, 1]) {
      const x = side * 7.76
      walls.push({ x, z: gateZ, w: 2.24, d: 2.66 })
      t.shadow(x, 0, 4.8, 5.1, .112)
      t.box(x, 3.07, 0, 2.07, 6.2, 2.38, 0xb9ad9c)
      for (let i = 0; i < 8; i++) {
        const h = .77, y = h * (i + .5)
        for (let j = -1; j <= 1; j += 2) {
          t.box(x + j * .533, y, 0, 1.054, h - .012, 2.45, panelColor())
          t.box(x + j * 1.056, y, 0, .023, h - .012, 2.425, panelColor())
        }
      }
      // Stepped bases, thin band mouldings and a continuous return around the opening.
      t.box(x, .68, 0, 2.2, 1.36, 2.58, stone)
      t.box(x, .16, 0, 2.3, .32, 2.69, coping)
      t.box(x, 1.39, 0, 2.31, .10, 2.68, coping)
      t.box(x, 1.465, 0, 2.24, .05, 2.62, ivory)
      for (let k = 0; k < 3; k++) {
        t.box(side * (6.685 + k * .056), 3.79, 0, .049, 4.61, 2.53 - .031 * k, stone)
      }
      // Upturned floodlight on the roof.
      const px = side * 5.95
      t.pole(px, 9.005, 1.15, .22, .031, 0x4b4f4d)
      t.beam([px, 9.25, 1.1], [px, 9.19, 1.4], .099, 0x867e73, 8, .115, ink, true)
    }
    t.box(0, 6.95, 0, 17.64, 1.64, 2.38, 0xb7aa96)
    for (let j = -1; j <= 1; j++) {
      const h = j === 0 ? .872 : .377
      for (let i = -6; i <= 6; i++) {
        t.box(1.358 * i, 6.968 + j * .638, 0, 1.346, h, 2.45, panelColor())
      }
    }
    for (let k = 0; k < 3; k++) {
      t.box(0, 6.134 - .059 * k, 0, 13.66 - k * .126, .052, 2.47 + k * .035, stone)
    }
    t.box(0, 7.857, 0, 17.78, .14, 2.54, stone)
    t.box(0, 7.794, 0, 17.79, .048, 2.55, 0xb7a991)
    t.box(0, 7.952, 0, 18.1, .065, 2.79, coping)
    t.box(0, 8.017, 0, 18.28, .068, 2.96, ivory)
    // Thirteen pale stone piers alternating with recessed opal light panels.
    t.box(0, 8.32, 0, 16.75, .56, 1.95, 0x68635e)
    for (let k = -6; k <= 6; k++) {
      t.box(k * 1.34, 8.32, 0, .482, .55, 2.45, ivory)
      if (k < 6) {
        t.box((k + .5) * 1.34, 8.32, 0, .79, .445, 2.02, k % 2 ? 0xd3daff : 0xfff7e2, lit)
      }
    }
    t.box(0, 8.646, 0, 18.61, .12, 3.05, coping)
    t.box(0, 8.59, 0, 18.58, .043, 3.06, 0xa99b89)
    t.box(0, 8.79, 0, 19.12, .17, 3.44, stone)
    t.box(0, 8.926, 0, 19.56, .103, 3.73, ivory)
    t.box(0, 8.996, 0, 19.62, .04, 3.79, 0x948a75)
    for (const rot of [0, PI]) {
      t.at(0, 0, rot, () => t.print('gate', 0, 6.968, 1.253, 8.05, 1.071))
    }
  })
}

/** Smoothly faceted granite spheres between the recessed lantern pillars. */
function stoneBall(t: Town, x: number, z: number) {
  t.shadow(x, z, 1.12, 1.12, .111)
  const at = (i: number, j: number): Point => {
    const az = i * PI / 5, el = j * PI / 6
    return [x + .284 * Math.cos(az) * Math.sin(el), .365 + .284 * Math.cos(el), z + .284 * Math.sin(az) * Math.sin(el)]
  }
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 6; j++) {
      t.face(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), 0xd4cbb8, ink, 1.02 - j * .06)
    }
  }
}

function bollards(t: Town, walls: Obstacle[]) {
  for (const sign of [-1, 1]) {
    const x = sign * 6.927
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = gateZ + dir * (2.35 + i * 1.92)
        t.shadow(x, z, 1.23, 1.31, .108)
        t.box(x, 1.53, z, .414, 2.92, .46, 0xd0c6b5)
        for (const dz of [-.174, .174]) {
          t.box(x, 1.57, z + dz, .512, 2.96, .17, stone)
        }
        t.box(x - sign * .218, 2.17, z, .052, .921, .18, 0x625947)
        t.box(x - sign * .25, 2.17, z, .032, .852, .124, 0xffedb5, lit)
        t.box(x, .18, z, .55, .18, .558, coping)
        t.box(x, 3.061, z, .514, .031, .52, ivory)
        stoneBall(t, sign * 6.87, z + dir * .91)
      }
      walls.push({ x, z: gateZ + dir * 5.89, w: .51, d: 7.84 })
    }
  }
}

const asphalt = 0x555659
const curb = 0xb9b3a5
const walkway = 0xcfcabc
const straight = 42

function line(t: Town, x: number, z: number, endX: number, endZ: number, color: number, width = .105, y = .017) {
  t.at((x + endX) / 2, (z + endZ) / 2, Math.atan2(endX - x, endZ - z),
    () => t.floor(0, y, 0, width, Math.hypot(endX - x, endZ - z), color))
}

/** Swept section for road surfaces, vertical kerbs and the curved clipped hedge. */
function arc(t: Town, x: number, z: number, from: number, to: number, r: number, y: number,
  endR: number, endY: number, color: number) {
  const point = (dist: number, h: number, angle: number): Point =>
    [x + dist * Math.cos(angle), h, z + dist * Math.sin(angle)]
  if (Math.abs(endR-r)>2) {
    const mid=(r+endR)/2, level=(y+endY)/2
    arc(t,x,z,from,to,r,y,mid,level,color)
    arc(t,x,z,from,to,mid,level,endR,endY,color)
    return
  }
  const steps = Math.ceil(Math.abs(from - to) * 16)
  for (let i = 0; i < steps; i++) {
    const a = from + (to - from) * i / steps, b = from + (to - from) * (i + 1) / steps
    t.face(point(r, y, b), point(endR, endY, b), point(endR, endY, a),
      point(r, y, a), color, pavement)
  }
}

function roundabout(t: Town, hedge: Hedge) {
  for (const sign of [-1, 1]) {
    // Each semicircle has its own local frame. Leave a gap on the axis for
    // pedestrians crossing the lawn towards the administration building.
    t.at(sign * straight, 0, sign < 0 ? PI : 0, () => {
      const band = (r: number, y: number, R: number, Y: number, color: number) =>
        arc(t, 0, 0, -PI / 2, PI / 2, r, y, R, Y, color)
      band(9, .002, 15, .002, asphalt)
      band(9.08, .017, 9.2, .017, vermilion)
      band(14.79, .017, 14.91, .017, vermilion)
      band(15, -.04, 15, .088, curb)
      band(15, .088, 16.78, .088, walkway)
      band(16.78, -.04, 16.78, .088, curb)
      band(8.75, .073, 9, .073, curb)
      band(9, -.04, 9, .073, curb)
      const rim = (r: number, j: number) => {
        const a = (j / 26 - .5) * PI
        return t.world([r * Math.cos(a), .44, r * Math.sin(a)])
      }
      for (let j = 0; j < 26; j++) {
        hedge.face([rim(7.18, j + 1), rim(7.93, j + 1), rim(7.93, j), rim(7.18, j)])
        hedge.edge(rim(7.18, j), rim(7.18, j + 1))
        hedge.edge(rim(7.93, j + 1), rim(7.93, j))
        const a = ((j + .5) / 26 - .5) * PI
        cluster(t, 7.55 * Math.cos(a), .37, 7.55 * Math.sin(a), .62, .49, 1.94, 0xffd343)
        cluster(t, 8.39 * Math.cos(a), .16, 8.39 * Math.sin(a), .33, .54, .93)
      }
    })

    t.floor(0, .002, sign * 12, straight * 2, 6, asphalt)
    t.floor(0, .017, sign * 9.14, straight * 2, .12, vermilion)
    for(let i=-42;i<42;i+=1.5)t.box(i+.75, .0165, sign * 8.875, 1.5, .113, .25, curb, pavement)
    for (const side of [-1, 1]) {
      const split = sign > 0 ? 15 : 5, span = straight - split
      const x = side * (straight + split) / 2
      t.floor(x, .017, sign * 14.85, span, .12, vermilion)
      for(let j=0;j<span;j++)t.box(side*(split+j+.5), .024, sign * 15.89, 1, .128, 1.78, walkway, pavement)
      const edge = (x: number, z: number): Point => [side * x, .56, sign * z]
      hedge.edge(edge(1.8, 7.18), edge(1.8, 7.93))
      for(let j=0;j<30;j++){
        const l=1.8+1.34*j,r=l+1.34
        hedge.face([edge(l, 7.93), edge(r, 7.93), edge(r, 7.18), edge(l, 7.18)])
        hedge.edge(edge(l, 7.93), edge(r, 7.93))
        hedge.edge(edge(r, 7.18), edge(l, 7.18))
      }
      for (let j = 0; j < 42; j++) {
        const sx = side * (2.25 + j * .953)
        cluster(t, sx, .37, sign * 7.55, .6, .48, 1.94, 0xffd343)
        cluster(t, sx, .16, sign * 8.39, .35, .52, .93)
      }
    }
    // One-way arrows point east along the near edge and west along the far edge.
    for (const x of [-26, 23]) {
      t.at(x, sign * 11.85, sign > 0 ? PI : 0, () => {
        t.floor(0, .025, 0, 2.64, .193, cream)
        t.face([-1.9, .025, 0], [-.68, .025, -.49], [-.96, .025, 0], [-.68, .025, .49], cream, pavement)
      })
    }
  }
  for (const x of [-28.5, -10.64]) {
    for (let j = -2; j <= 2; j++) {
      t.floor(x + j * .184, .022, 11.02, .081, 3.48, cream)
    }
  }
  t.floor(0, .003, -17.04, 10, 4.08, asphalt)
  // Box junction at the inner checkpoint.
  for (const sign of [-1, 1]) {
    t.floor(0, .027, -12 + 2.5 * sign, 10, .089, yellow)
    t.floor(sign * 5, .027, -12, .089, 5, yellow)
    for (let x = -9; x < 6; x += 2.5) {
      const dx = Math.max(-5, x), ex = Math.min(5, x + 5)
      if (dx < ex) line(t, dx * sign, -9.5 - dx + x, ex * sign, -9.5 - ex + x, yellow, .082, .026)
    }
  }
}

function approach(t: Town) {
  t.floor(0, .002, 40, 13, 50, asphalt)
  for (const sign of [-1, 1]) {
    t.floor(.117 * sign, .017, 44.25, .118, 41.5, yellow)
    t.floor(4.12 * sign, .017, 44.25, .109, 41.5, cream)
    t.floor(6.34 * sign, .017, 44.25, .117, 41.5, vermilion)
    for(let i=0;i<30;i++){
      const d=41.5/30,z=23.5+(i+.5)*d
      t.box(6.621 * sign, .025, z, .242, .15, d, curb, pavement)
      t.box(8.5 * sign, .004, z, 3.52, .154, d, walkway, pavement)
    }
    t.floor(8.5 * sign, .098, 44.25, 3.52, 41.5, 0xe4dbc7, tiled, [0, 0, 1.25, 14.7])
    // Pavement drain grates and narrow joints.
    for (let i = 0; i < 6; i++) {
      const z = 26 + i * 7
      t.floor(6.095 * sign, .013, z, .31, .657, 0x33353b)
      for (let j = -4; j <= 4; j++) t.floor(6.095 * sign, .021, z + j * .069, .31, .026, 0x797679)
    }
    t.at(15 * sign, 23.5, 0, () => {
      const from = sign < 0 ? -PI / 2 : -PI, to = from + PI / 2
      const band = (r: number, y: number, R: number, Y: number, color: number) =>
        arc(t, 0, 0, from, to, r, y, R, Y, color)
      band(8.5, .002, 8.5, .093, curb)
      band(8.5, .093, 6.72, .093, walkway)
      band(6.72, .093, 6.72, -.04, curb)
      band(8.596, .017, 8.714, .017, vermilion)
      // Extend a fillet between the straight road and the roundabout.
      const p = (i: number): Point => {
        const a = from + i * PI / 26
        return [8.5 * Math.cos(a), .002, 8.5 * Math.sin(a)]
      }
      for (let i = 0; i < 13; i++) t.face([-8.5 * sign, .002, -8.5], p(i), p(i + 1), null, asphalt, pavement)
    })
    line(t, 0, 12.99, 17 * sign, 12.99, yellow)
    let px = 0, pz = 23.5
    for (let j = 1; j <= 36; j++) {
      const a = j / 36 * PI / 2, x = 17 * sign * (1 - Math.cos(a)), z = 23.5 - 10.5 * Math.sin(a)
      line(t, px, pz, x, z, yellow, .122)
      px = x
      pz = z
    }
    // A curved hatched island instead of a solid triangle.
    for (let j = -17; j < 28; j++) {
      const c = j * .602
      const start = Math.max(0, -c)
      let lo = start, hi = Math.min(17 - c, 10.5)
      for (let k = 0; k < 10; k++) {
        const h = .5 * (lo + hi)
        if ((1 - (c + h) / 17) ** 2 + (1 - h / 10.5) ** 2 > 1) lo = h
        else hi = h
      }
      if (lo - start > .05) line(t, (c + start) * sign, 13 + start, (c + lo) * sign, 13 + lo, yellow, .135)
    }
  }
}

/** A single textured mesh for both the lettering and the border. The surface
 * has much finer leaves than the larger sprigs breaking through the top. */
class Hedge {
  private points: number[] = []
  private uv: number[] = []
  private colors: number[] = []
  private indices: number[] = []

  face(poly: Point[], side = false) {
    const begin = this.points.length / 3
    const projectX = Math.abs(poly[1][0] - poly[0][0]) > Math.abs(poly[1][2] - poly[0][2])
    for (const [x, y, z] of poly) {
      this.points.push(x, y, z)
      const brightness = side ? .35 + .85 * y : .95
      this.colors.push(brightness, brightness, brightness)
      this.uv.push((side && !projectX ? z : x) * .77, (side ? y : z) * .77)
    }
    for (let i = 1; i + 1 < poly.length; i++) this.indices.push(begin, begin + i, begin + i + 1)
  }

  edge(p: Point, q: Point) {
    this.face([[p[0], -.04, p[2]], [q[0], -.04, q[2]], q, p], true)
  }

  finish(t: Town, scene: T.Scene) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 384
    const g = canvas.getContext('2d')!
    g.fillStyle = '#626224'
    g.fillRect(0, 0, 384, 384)
    const palette = ['#626520', '#808328', '#99a23a', '#adb539', '#c3ca3c', '#ced34f', '#dfde59', '#e7de7b']
    for (let i = 0; i < 8800; i++) {
      const c = Math.floor(t.rand() * 6.25 + 1.7 * i / 8800)
      const x = t.rand() * 404 - 10, y = t.rand() * 404 - 10
      const a = t.rand() * PI, u = Math.sin(a), v = Math.cos(a), size = 4.7 + t.rand() * 6.2
      g.fillStyle = palette[c]
      g.beginPath()
      g.moveTo(x + u * size, y + v * size)
      g.lineTo(x - v * 3.2, y + u * 3.2)
      g.lineTo(x - u * size * .7, y - v * size * .7)
      g.lineTo(x + v * 3.2, y - u * 3.2)
      g.fill()
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    for(let i=0;i<this.points.length;i+=3)this.points[i+1]+=campusElevation(this.points[i],this.points[i+2])
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ map, side: T.DoubleSide, vertexColors: true }))
    mesh.name = '中央圓環 / 校名花圃'
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
}

/** Trace the edge of a brush stroke at subpixel precision. Fully covered
 * cells use one strip per row, with a separate wall along the perimeter. */
function topiary(t: Town, hedge: Hedge, letter: string, centerX: number) {
  const canvas = document.createElement('canvas')
  const n = 80
  canvas.width = canvas.height = n
  const g = canvas.getContext('2d')!
  g.font = 'bold 74px ' + calligraphy
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.fillText(letter, n / 2, n / 2 + 2)
  g.lineWidth = letter === '學' ? 1.4 : 2.4
  g.strokeText(letter, n / 2, n / 2 + 2)
  const mask = g.getImageData(0, 0, n, n).data
  const coverage = (x: number, z: number) => mask[(z * n + x) * 4 + 3] - 108
  const pos = (i: number, j: number): Point => [centerX + (i - n / 2) * .157, .47, (j - n / 2) * .145]
  for (let j = 0; j + 1 < n; j++) {
    let start = -1
    for (let i = 0; i + 1 < n; i++) {
      const samples = [coverage(i, j + 1), coverage(i + 1, j + 1), coverage(i + 1, j), coverage(i, j)]
      if (samples.every(s => s > 0)) {
        if (start === -1) start = i
        if (t.rand() < .073) cluster(t, ...pos(i, j), .382, .345, 2.86, 0xffdc51)
        continue
      }
      if (start !== -1) {
        hedge.face([pos(start, j + 1), pos(i, j + 1), pos(i, j), pos(start, j)])
        start = -1
      }
      if (!samples.some(s => s > 0)) continue
      const corners = [pos(i, j + 1), pos(i + 1, j + 1), pos(i + 1, j), pos(i, j)]
      const polygon: Point[] = [], cut: Point[] = []
      for (let k = 0; k < 4; k++) {
        const next = (k + 1) % 4, p = corners[k], q = corners[next]
        if (samples[k] > 0) polygon.push(p)
        if ((samples[k] > 0) === (samples[next] > 0)) continue
        const fraction = samples[k] / (samples[k] - samples[next])
        const edge: Point = [p[0] + (q[0] - p[0]) * fraction, .47, p[2] + (q[2] - p[2]) * fraction]
        cut.push(edge)
        polygon.push(edge)
      }
      hedge.face(polygon)
      if (samples[0] <= 0) cut.push(cut.shift()!)
      for (let k = 0; k < cut.length; k += 2) hedge.edge(cut[k], cut[k + 1])
      if (t.rand() < .28) {
        const [x, , z] = cut[0]
        cluster(t, x, .329, z, .266, .416, 2.49 + t.rand() * .78, 0xffde56)
        t.shadow(x, z, 1.86, 1.77, -.016)
      }
    }
  }
}

function emblem(t: Town, hedge: Hedge) {
  // The lawn reads right to left from the approach. The inset stone mosaic
  // between the words has the old arch and rippling water in muted greys.
  topiary(t, hedge, '學', -31)
  topiary(t, hedge, '大', -15.4)
  topiary(t, hedge, '央', 15.4)
  topiary(t, hedge, '中', 31)
  t.sheet.add('mosaic', 720, 650, (g, w, h) => {
    g.beginPath()
    g.moveTo(2, 2)
    g.lineTo(w - 2, 2)
    g.lineTo(w / 2, h - 3)
    g.closePath()
    g.clip()
    g.fillStyle = '#ddd6bf'
    g.fillRect(0, 0, w, h)
    g.lineWidth = 24
    g.strokeStyle = '#727670'
    g.stroke()
    g.font = 'bold 60px ' + calligraphy
    g.fillStyle = '#635c4b'
    for (const [i, letter] of [...'國立中央大學'].entries()) {
      g.fillText(letter, 140 + 88 * i, 76)
    }
    g.fillStyle = '#69695d'
    g.fillRect(120, 337, 480, 22)
    for (const sign of [-1, 1]) {
      g.fillRect(360 + sign * 149 - 9, 188, 18, 150)
      g.fillRect(360 + sign * 75 - 11, 141, 22, 197)
      g.fillRect(360 + sign * 123 - 43, 200, 86, 18)
    }
    g.fillRect(242, 151, 236, 16)
    g.fillRect(247, 171, 226, 6)
    g.beginPath()
    g.arc(360, 273, 69, PI, PI * 2)
    g.lineWidth = 15
    g.stroke()
    for (let i = 0; i < 8; i++) {
      g.beginPath()
      for (let x = 0; x < w; x += 3) g.lineTo(x, 383 + 31 * i + 5 * Math.sin(x * .084))
      g.stroke()
    }
    for (let j = 0; j < h; j += 8) {
      for (let i = 0; i < w; i += 8) {
        g.fillStyle = t.rand() < .5 ? 'rgba(55,51,45,.14)' : 'rgba(241,244,226,.16)'
        g.fillRect(i, j, 7, 7)
      }
    }
  })
  t.face([-4.15, .049, -4.69], [0, .049, 2.94], [4.15, .049, -4.69], null, coping, pavement)
  t.print('mosaic', 0, .06, -.89, 8.17, 7.38, true, 0xe4e6e2)
}

/** Inner gate on the far side of the roundabout, with its narrow inscribed
 * needle, clipped beds and a flat-roofed lodge set back from the crossing. */
function lodge(t: Town, walls: Obstacle[]) {
  t.sheet.add('stele', 192, 1280, (g, w) => {
    g.fillStyle = '#292725'
    g.font = 'bold 141px ' + calligraphy
    for (const [i, letter] of [...'國立中央大學'].entries()) {
      g.fillText(letter, w / 2, 101 + 211 * i)
    }
  })
  const px = -8.2, pz = -17.43
  walls.push({ x: px, z: pz, w: 2.12, d: 1.7 })
  t.at(px, pz, 0, () => {
    t.box(0, .18, 0, 2.12, .46, 1.7, 0x7c7972)
    t.box(0, .53, 0, 1.72, .24, 1.52, 0x585655)
    for (let k = 0; k < 4; k++) {
      t.at(0, 0, k * PI / 2, () => {
        t.face([-.545, .64, .545], [.545, .64, .545], [.355, 8.47, .355], [-.355, 8.47, .355], 0xdedbce)
        t.face([-.355, 8.47, .355], [.355, 8.47, .355], [0, 9.52, 0], null, 0x98958c)
        if (!(k % 2)) {
          t.face([-.32, 3.95, .489], [.32, 3.95, .489], [.32, 8.21, .385], [-.32, 8.21, .385],
            0xffffff, decal, 1, t.sheet.coords.get('stele'))
        }
      })
    }
  })

  const x = 3.15, z = -17.16
  walls.push({ x, z, w: 2.63, d: 3.18 })
  t.at(x, z, 0, () => {
    const frame = 0xc5c3b5, trim = 0x646762
    t.shadow(0, 0, 5.1, 5.4, .046)
    t.box(0, .073, 0, 2.68, .14, 3.26, 0x77746c)
    t.box(0, .575, 0, 2.3, .94, 2.83, frame)
    t.box(0, 1.074, 0, 2.42, .103, 2.94, trim)
    t.box(0, 1.8, 0, 2.168, 1.43, 2.74, 0x30444b)
    t.box(0, 2.205, 0, 2.178, .56, 2.75, 0x638187)
    t.box(0, 1.911, 0, 2.2, .044, 2.77, trim)
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) t.box(s * 1.07, 1.78, j * 1.338, .198, 1.42, .204, frame)
      for (const j of [-1, 0, 1]) t.box(s * 1.091, 1.78, j * .705, .074, 1.42, .045, frame)
      t.box(0, 1.78, s * 1.38, .05, 1.42, .078, frame)
      t.box(s * 1.264, 2.43, 0, .076, .042, 2.35, 0xffeec4, lit)
    }
    t.box(0, 2.561, 0, 2.44, .256, 2.94, frame)
    t.box(0, 2.738, 0, 3.36, .105, 3.42, trim)
    t.box(0, 2.878, 0, 3.51, .185, 3.61, 0xbbb6a9)
    t.box(0, 2.99, 0, 3.72, .066, 3.72, 0x858478)
    t.box(0, .343, 1.54, 2.62, .512, .379, frame)
    t.box(0, .608, 1.54, 2.68, .046, .431, coping)
    for (let i = -2; i <= 2; i++) cluster(t, i * .482, .72, 1.51, .437, .5, 1.1)
    t.box(-1.207, .59, 1.536, .311, 1.02, .38, 0xeab446)
    t.box(-1.207, 1.138, 1.536, .35, .123, .395, trim)
  })
  for (const sign of [-1, 1]) {
    const X = sign * 17.13
    t.box(X, .263, -17.676, 22.78, .6, 1.344, 0x586a2f)
    for (let i = 0; i < 27; i++) {
      const xx = sign * (6.26 + .837 * i)
      cluster(t, xx, .49, -17.55, .863, .82, 1.09, i % 2 ? 0xebe6aa : 0xf2ffd6)
    }
    for (let i = 0; i < 3; i++) {
      const xx = sign * (6.1 + i * .47)
      t.pole(xx, .08, -16.28, .73, .04, stone)
    }
  }
}

function lantern(t: Town, x: number, z: number, angle: number) {
  const post = 0xb0b3b1
  t.at(x, z, angle, () => {
    t.pole(0, .08, 0, .52, .217, 0x858789, 8, .15, ink, true)
    t.pole(0, .58, 0, 8.05, .092, post, 8, .038)
    t.beam([0, 7.86, 0], [-1.31, 7.86, 0], .034, post)
    for (const y of [5.88, 6.16, 7.87]) t.pole(0, y, 0, .071, .086, 0x61615e)
    let p: Point = [0, 6.07, 0]
    for (let i = 1; i <= 11; i++) {
      const a = i / 11 * 1.914, q: Point = [1.79 * (Math.cos(a) - 1), 6.075 + 1.79 * Math.sin(a), 0]
      t.beam(p, q, .037, post, 4)
      p = q
    }
    t.beam([0, 8.63, 0], [-.74, 8.41, 0], .021, post, 4)
    t.beam([-.74, 8.41, 0], [-1.31, 7.87, 0], .021, post, 4)
    t.oval(p[0] - .14, p[1] - .036, 0, .324, .119, .181, 0x777571, 7)
    t.oval(p[0] - .16, p[1] - .13, 0, .243, .068, .129, 0xffe1a1, 7, 0, lit)
  })
}

/** The kapok trees along the approach flower before their foliage returns. */
function kapok(t: Town, x: number, z: number, height: number) {
  const trunk = 0xd8c9b4
  t.at(x, z, PI * t.rand(), () => {
    const top: Point = [.42 * (t.rand() - .5), height * .546, .52 * (t.rand() - .5)]
    const crown: Point = [.13, height * .85, -.14]
    t.floor(0, .103, 0, 1.15, 1.15, 0x544433)
    t.shadow(0, 0, 3.1, 3.1, .118)
    t.beam([0, .086, 0], top, .183, trunk, 7, .134, bark)
    t.beam(top, crown, .135, trunk, 6, .071, bark)
    for (let j = 0; j < 8; j++) {
      const a = 2.4 * j + .75 * t.rand(), dx = Math.cos(a), dz = Math.sin(a)
      const h = height * (.58 + .308 * j / 8)
      const b: Point = [dx, h, dz]
      const tip: Point = [1.62 * dx, h + .741 + t.rand(), 1.62 * dz]
      t.beam(j < 5 ? top : crown, b, .089, trunk, 5, .053, bark)
      t.beam(b, tip, .054, trunk, 4, .023, bark)
      for (const sign of [-1, 1]) {
        const end: Point = [tip[0] + dx * .713 + sign * dz * .65, tip[1] + .8 * t.rand(), tip[2] + dz * .713 - sign * dx * .65]
        t.beam(tip, end, .027, trunk, 4, .009, bark)
        const fork: Point = [end[0] - .3, end[1] + .273, end[2] + .33]
        t.beam(tip, fork, .023, trunk, 4, .008, bark)
        if (t.rand() < .62) {
          cluster(t, ...end, .507, .551, 3.21, 0xff5a20)
          t.oval(...fork, .111, .083, .094, 0xff6132, 4)
          t.oval(end[0] + .097, end[1] + .173, end[2] - .08, .135, .098, .124, 0xff6b39, 4)
        } else {
          cluster(t, ...fork, .561, .512, 1.38)
        }
      }
    }
  })
}

function landscaping(t: Town, walls: Obstacle[], lamps: Point[]) {
  for (const side of [-1, 1]) {
    const lampX = side * 8.065
    for (const z of [23.72, 42.55, 60.74]) {
      lantern(t, lampX, z, side < 0 ? PI : 0)
      lamps.push([side * 5.32, .051, z])
      walls.push({ x: lampX, z, w: .253, d: .253 })
    }
    for (const z of [27, 37.86, 46.78, 55.88]) {
      const x = side * 9.241
      kapok(t, x, z, 8.54 + t.rand() * 2.91)
      walls.push({ x, z, w: .345, d: .345 })
    }
    // Boundary plinths return towards the pedestrian side openings.
    t.at(side * 21.3, 43.1, 0, () => {
      t.box(0, .186, 0, 19.7, .42, .735, coping)
      t.box(0, 1.234, 0, 19.55, 1.75, .551, 0xaba395)
      for (let i = -5; i <= 5; i++) {
        for (let k = 0; k < 4; k++) t.box(i * 1.788, .615 + k * .423, 0, 1.774, .413, .58, stone)
      }
      t.box(0, 2.139, 0, 19.77, .169, .729, ivory)
    })
    walls.push({ x: side * 21.3, z: 43.1, w: 19.7, d: .73 })
    for (let j = 0; j < 51; j++) {
      const z = 20.86 + .84 * j
      if (z > 31 && z < 38) continue
      const x = 11.21 * side
      cluster(t, x, .973, z, .973, 2.51, .952)
      cluster(t, x, 1.88, z, .795, 1.43, 1.12)
    }
    for (const [sx, sz] of [
      [14, 20], [15, 27], [25, 23], [33, 19], [43, 20], [51, 17],
      [13, 37], [24, 39], [34, 34], [49, 30], [59, 28],
      [16, 50], [13, 59], [26, 58], [41, 49], [55, 52], [60, 4], [59, -8], [49, -16], [36, -18]
    ]) {
      const x = (sx + t.rand()) * side, z = sz + t.rand()
      const scale = 1.58 + t.rand() * .635
      t.pole(x, -.055, z, .251, .191 * scale, 0x938678, 7, .153 * scale, bark)
      tree(t, x, z, scale)
      walls.push({ x, z, w: .328 * scale, d: .328 * scale })
    }
    // Side walks continue to the dormitories and the management precinct.
    line(t, 55.5 * side, 8, 64 * side, 16, walkway, 4.2, .092)
    line(t, 62.91 * side, 16, 65.18 * side, 16, walkway, 4.2, .093)
  }
}

function roadside(t:Town){
  t.sheet.add('circleAhead',192,176,(g,w,h)=>{
    g.lineJoin='round'
    g.strokeStyle='#bf1f24';g.lineWidth=15;g.fillStyle='#fffdf8'
    g.beginPath();g.moveTo(w/2,10);g.lineTo(w-10,h-10);g.lineTo(10,h-10);g.closePath()
    g.fill();g.stroke()
    g.translate(w/2,112)
    for(let i=0;i<3;i++){
      g.lineWidth=11;g.strokeStyle=g.fillStyle='#232428'
      g.beginPath();g.arc(0,0,31,-1.62,-.28);g.stroke()
      g.beginPath();g.moveTo(17,-13);g.lineTo(32,6);g.lineTo(43,-17);g.fill()
      g.rotate(-2*PI/3)
    }
  })
  t.sheet.add('circleStop',160,160,(g)=>{
    g.beginPath();g.arc(80,80,70,0,PI*2);g.fillStyle='#fffdf9';g.fill()
    g.lineWidth=13;g.strokeStyle='#c62222';g.stroke()
    g.font='bold 83px '+font;g.fillStyle='#201e1b';g.fillText('停',80,83)
    g.beginPath();g.moveTo(30,30);g.lineTo(130,130);g.stroke()
  })
  for(const [x,key] of [[-4.2,'circleStop'],[-.94,'circleAhead'],[4.2,'circleStop']] as const){
    t.level(x,8.47,()=>{
      t.pole(x,-.07,8.47,2.5,.04,0x888783,8)
      t.print(key,x,2.36,8.54,key==='circleAhead'?1:.81,key==='circleAhead'?.92:.81)
    })
  }
  // Wind catches the free corner of each pennant on the upper bank.
  const colors=[0xf9b123,0xc74735,0x169a9c,0x2368b5,0xecead9,0xf34460]
  for(const sign of [-1,1]){
    for(let i=0;i<13;i++){
      const x=(4+i*3.1)*sign,z=6.55
      t.level(x,z,()=>{
        t.pole(x,-.09,z,1.61,.016,0xf8efcf,5)
        const cloth=(f:number,b:number):Point=>[x-.54*f,1.49-.31*f-.93*b,z+.12*Math.sin(f*5+b)]
        for(let j=0;j<4;j++)t.face(cloth(j/4,0),cloth(j/4,1),cloth((j+1)/4,1),cloth((j+1)/4,0),colors[(i+(sign>0?1:4))%6])
      })
    }
    for(let i=0;i<19;i++){
      const x=sign*(1.9+i*2.18)
      t.level(x,8.35,()=>cluster(t,x,.34,8.35,.74,.9,.89,0x84b644))
    }
  }
}

import {campusElevation} from './terrain'
export function buildGate(scene: T.Scene, glow?: T.Material) {
  const t = new Town(), hedge = new Hedge(), walls: Obstacle[] = []
  t.surface=campusElevation
  const lamps: Point[] = []
  t.level(0,33.5,()=>portal(t, walls))
  bollards(t, walls)
  approach(t)
  roundabout(t, hedge)
  emblem(t, hedge)
  lodge(t, walls)
  roadside(t)
  landscaping(t, walls, lamps)
  t.finish(scene)
  hedge.finish(t, scene)
  if (glow) {
    const lights = new T.InstancedMesh(new T.PlaneGeometry(13, 14).rotateX(-PI / 2), glow, lamps.length)
    lamps.forEach(([x,y,z], i) => lights.setMatrixAt(i, new T.Matrix4().makeTranslation(x,y+campusElevation(x,z),z)))
    scene.add(lights)
  }
  return walls
}

