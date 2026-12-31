import * as THREE from 'three'
import { leafTexture, ambientTexture } from './streetsFoliage'
import pavingSrc from './streets_brick_pavement_03.jpg'
import brickSrc from './streets_red_brick_03.jpg'
import concreteSrc from './assets/concrete.jpg'
import barkSrc from './assets/bark.jpg'

export type Point = [number, number, number]
type UV = [number, number, number, number]
type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number) => void
const tau = Math.PI * 2
const full: UV = [0, 0, 1, 1]
const palette = new Map<number, THREE.Color>()

export const ink = 0, pavement = 1, lit = 2, decal = 3, tiled = 4
export const foliage = 5, brickwork = 6, bark = 7, contact = 8, blossom = 9
export const font = '"Microsoft JhengHei","Noto Sans TC","PingFang TC",sans-serif'

/** A single packed sheet holds all of the hand-lettered signs and asphalt stencils. */
class Sheet {
  canvas = document.createElement('canvas')
  ctx = this.canvas.getContext('2d')!
  x = 3
  y = 3
  row = 0
  coords = new Map<string, UV>()
  constructor() { this.canvas.width = this.canvas.height = 2048 }
  add(key: string, w: number, h: number, draw: Paint) {
    if (this.coords.has(key)) return
    const size = this.canvas.width
    if (this.x + w + 3 > size) {
      this.x = 3
      this.y += this.row + 6
      this.row = 0
    }
    if (this.y + h + 3 > size) throw new Error('Street atlas is too small for ' + key)
    this.row = Math.max(this.row, h)
    const ctx = this.ctx
    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.clip()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    draw(ctx, w, h)
    if (key === 'slow' || key === 'scoot' || key === 'arrow') {
      let seed = w
      ctx.globalCompositeOperation = 'source-atop'
      const next = () => ((seed = Math.imul(1664525, seed) + 1013904223 | 0) >>> 0) / 4294967296
      for (let j = 0; j < 6800; ++j) {
        ctx.fillStyle = 'rgba(35,32,29,' + next() * .52 + ')'
        ctx.fillRect(w * next(), h * next(), 1 + .81 * next(), .3 + 1.5 * next())
      }
    }
    ctx.restore()
    this.coords.set(key, [this.x / size, 1 - (this.y + h) / size, (this.x + w) / size, 1 - this.y / size])
    this.x += w + 6
  }
}

class Batch {
  vertices: number[] = []
  colors: number[] = []
  uv: number[] = []
  indices: number[] = []
  constructor(readonly kind: number) {}
  emit(a: Point, b: Point, c: Point, d: Point | null, color: number, shade: number, uv: UV) {
    const n = this.vertices.length / 3
    const projected = this.kind < lit || this.kind === bark || this.kind === brickwork
    if (projected) {
      const scale = this.kind === bark ? 1.16 : this.kind === brickwork ? 2.61 : 3.31
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
      const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx)
      const i = nx > nz && nx > ny ? 2 : 0, j = ny > nx && ny > nz ? 2 : 1
      this.uv.push(a[i] / scale, a[j] / scale, b[i] / scale, b[j] / scale, c[i] / scale, c[j] / scale)
      if (d) this.uv.push(d[i] / scale, d[j] / scale)
    }
    let rgb = palette.get(color)
    if (!rgb) {
      rgb = new THREE.Color(color)
      palette.set(color, rgb)
    }
    const r = rgb.r * shade, g = rgb.g * shade, b0 = rgb.b * shade
    this.vertices.push(...a, ...b, ...c)
    this.indices.push(n, n + 1, n + 2)
    this.colors.push(r, g, b0, r, g, b0, r, g, b0)
    if (d) {
      this.vertices.push(...d)
      this.indices.push(n, n + 2, n + 3)
      this.colors.push(r, g, b0)
      if (this.kind >= decal && !projected) {
        this.uv.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3])
      }
    }
  }
  mesh(mat: THREE.Material) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.vertices, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    if (this.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.indices)
    const shaded = this.kind !== lit && this.kind !== decal && this.kind !== contact
    if (shaded) g.computeVertexNormals()
    g.computeBoundingSphere()
    const mesh = new THREE.Mesh(g, mat)
    mesh.name = 'Zhongli / ' + ['architecture', 'lane paint', 'lighting', 'lettering', 'paving', 'foliage', 'brick', 'bark', 'contact', 'blossom'][this.kind]
    mesh.castShadow = this.kind === ink || (this.kind >= foliage && this.kind < contact) || this.kind === blossom
    mesh.receiveShadow = shaded
    return mesh
  }
}

let autumnSheet: THREE.Texture | undefined
const autumnLeaves = () => autumnSheet ??= leafTexture(true)
function materialMap(url: string) {
  const t = new THREE.TextureLoader().load(url)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Local south-facing (+Z) coordinate frames are baked into shared spatial batches. */
export class Town {
  // Bake grades once in local coordinates. Terrain-following quads need
  // enough samples for painted lines and walks to match the underlying road.
  surface?: (x:number,z:number)=>number
  pad?:number
  level(x:number,z:number,fn:()=>void){
    const saved=this.pad
    this.pad=this.surface?.(x,z)
    fn()
    this.pad=saved
  }
  private raised(v:Point){
    const p=this.world(v)
    if(this.surface)p[1]+=this.pad??this.surface(p[0],p[2])
    return p
  }
  sheet = new Sheet()
  private signUV?: THREE.BufferAttribute
  private seed = 808012
  private batches = new Map<number, Batch>()
  private x = 0
  private z = 0
  private cos = 1
  private sin = 0
  rand() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  at(x: number, z: number, angle: number, fn: () => void) {
    const ox = this.x, oz = this.z, oc = this.cos, os = this.sin
    const c = Math.cos(angle), s = Math.sin(angle)
    this.x += oc * x + os * z
    this.z += oc * z - os * x
    this.cos = oc * c - os * s
    this.sin = oc * s + os * c
    fn()
    this.x = ox
    this.z = oz
    this.cos = oc
    this.sin = os
  }
  world([x, y, z]: Point): Point {
    return [this.x + this.cos * x + this.sin * z, y, this.z + this.cos * z - this.sin * x]
  }
  face(a: Point, b: Point, c: Point, d: Point | null, color: number, kind = ink, shade = 1, uv = full) {
    const p = this.raised(a)
    // Only the shadow casters are dense enough to warrant individual district culling.
    const key = kind !== ink && kind !== foliage ? kind :
      kind * 100 + 50 + Math.sign(Math.round(p[0] / 132)) + 3 * Math.sign(Math.round(p[2] / 132))
    let batch = this.batches.get(key)
    if (!batch) {
      batch = new Batch(kind)
      this.batches.set(key, batch)
    }
    batch.emit(p, this.raised(b), this.raised(c), d && this.raised(d), color, shade, uv)
  }
  panel(x: number, y: number, z: number, w: number, h: number, color: number, kind = ink, uv = full) {
    const l = x - w / 2, r = x + w / 2, t = y + h / 2, b = y - h / 2
    this.face([l, b, z], [r, b, z], [r, t, z], [l, t, z], color, kind, 1, uv)
  }
  floor(x: number, y: number, z: number, w: number, d: number, color: number, kind = pavement, uv = full) {
    const l = x - w / 2, r = x + w / 2, t = z - d / 2, b = z + d / 2
    if(this.surface && this.pad===undefined && (w>2 || d>2)){
      const step=kind===contact?3:w*d>7200?6:1.5
      const cols=Math.ceil(w/step),rows=Math.ceil(d/step)
      const u=(i:number)=>uv[0]+(uv[2]-uv[0])*i/cols
      const v=(j:number)=>uv[1]+(uv[3]-uv[1])*j/rows
      for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
        const a=l+i*w/cols,b0=a+w/cols,c=b-j*d/rows,d0=c-d/rows
        this.face([a,y,c],[b0,y,c],[b0,y,d0],[a,y,d0],color,kind,1,[u(i),v(j),u(i+1),v(j+1)])
      }
      return
    }
    this.face([l, y, b], [r, y, b], [r, y, t], [l, y, t], color, kind, 1, uv)
  }
  shadow(x: number, z: number, w: number, d: number, y = .128) {
    this.floor(x, y, z, w, d, 0xffffff, contact)
  }
  print(key: string, x: number, y: number, z: number, w: number, h: number, flat = false, color = 0xffffff) {
    const uv = this.sheet.coords.get(key)!
    if (!uv) throw new Error('Missing road graphic ' + key)
    if (flat) this.floor(x, y, z, w, h, color, decal, uv)
    else this.panel(x, y, z, w, h, color, decal, uv)
  }
  /** Change a lamp's atlas coordinates in place without allocating new materials. */
  switchable(keys: string[], x: number, y: number, z: number, w: number, h: number) {
    const offset = this.batches.get(decal)?.uv.length ?? 0
    this.print(keys[0], x, y, z, w, h)
    const coords = keys.map(key => {
      const [a, b, c, d] = this.sheet.coords.get(key)!
      return [a, b, c, b, c, d, a, d]
    })
    return (state: number) => {
      if (!this.signUV) return
      this.signUV.array.set(coords[state], offset)
      this.signUV.needsUpdate = true
    }
  }
  box(x: number, y: number, z: number, width: number, height: number, depth: number, color: number, kind = ink) {
    const l = x - width / 2, r = x + width / 2, n = z - depth / 2, f = z + depth / 2
    const lo = y - height / 2, hi = y + height / 2
    const a: Point = [l, lo, f], b: Point = [r, lo, f], c: Point = [r, hi, f], d: Point = [l, hi, f]
    const e: Point = [l, lo, n], g: Point = [r, lo, n], i: Point = [r, hi, n], j: Point = [l, hi, n]
    this.face(a, b, c, d, color, kind)
    this.face(g, e, j, i, color, kind)
    this.face(e, a, d, j, color, kind)
    this.face(b, g, i, c, color, kind)
    this.face(d, c, i, j, color, kind)
    if (lo > .11) this.face(e, g, b, a, color, kind)
  }
  /** A tapered prism between arbitrary end points. */
  beam(a: Point, b: Point, radius: number, color: number, sides = 5, end = radius, kind = ink, cap = false) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
    const length = Math.hypot(dx, dy, dz)
    if (length < 1e-5) return
    const horizontal = Math.hypot(dx, dz)
    const ux = horizontal ? dz / horizontal : 1, uz = horizontal ? -dx / horizontal : 0
    const vx = uz * dy / length, vy = (ux * dz - uz * dx) / length, vz = -ux * dy / length
    let p: Point = [a[0] + ux * radius, a[1], a[2] + uz * radius]
    let q: Point = [b[0] + ux * end, b[1], b[2] + uz * end]
    for (let k = 1; k <= sides; ++k) {
      const c = Math.cos(k * tau / sides), s = Math.sin(k * tau / sides)
      const nx = c * ux + s * vx, ny = s * vy, nz = c * uz + s * vz
      const r: Point = [a[0] + radius * nx, a[1] + radius * ny, a[2] + radius * nz]
      const t: Point = [b[0] + end * nx, b[1] + end * ny, b[2] + end * nz]
      this.face(p, r, t, end ? q : null, color, kind)
      if (cap) {
        this.face(p, a, r, null, color, kind)
        if (end) this.face(q, t, b, null, color, kind)
      }
      p = r
      q = t
    }
  }
  pole(x: number, bottom: number, z: number, h: number, radius: number, color: number, sides = 6, top = radius, kind = ink, cap = false) {
    this.beam([x, bottom, z], [x, bottom + h, z], radius, color, sides, top, kind, cap)
  }
  /** Globes, stone and lanterns. */
  oval(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: number, sides = 6, noise = 0, kind = ink) {
    const angle = noise ? this.rand() * tau : 0
    const base: Point = [x, y - ry, z], tip: Point = [x, y + ry, z]
    const lo: Point[] = [], hi: Point[] = []
    for (let i = 0; i < sides; ++i) {
      const a = angle + i * tau / sides, b = a + .5 * Math.PI / sides
      const s = .87 + noise * (this.rand() - .5), t = .82 + noise * (this.rand() - .5)
      lo.push([x + rx * Math.cos(a) * s, y + ry * (-.43 + s - .87), z + rz * Math.sin(a) * s])
      hi.push([x + rx * Math.cos(b) * t, y + ry * (.48 + t - .82), z + rz * Math.sin(b) * t])
    }
    for (let i = 0; i < sides; ++i) {
      const k = (i + 1) % sides
      const shade = noise ? .80 + .36 * this.rand() : 1
      this.face(lo[i], lo[k], base, null, color, kind, shade * .76)
      this.face(lo[i], hi[i], hi[k], lo[k], color, kind, shade)
      this.face(hi[i], tip, hi[k], null, color, kind, shade * 1.08)
    }
  }
  finish(scene: THREE.Scene) {
    const atlas = new THREE.CanvasTexture(this.sheet.canvas)
    atlas.colorSpace = THREE.SRGBColorSpace
    atlas.anisotropy = 8
    const concrete = materialMap(concreteSrc)
    const setup = {vertexColors: true, side: THREE.DoubleSide}
    const mats = [
      new THREE.MeshLambertMaterial({ ...setup, map: concrete, color: new THREE.Color(1.62, 1.63, 1.91) }),
      new THREE.MeshLambertMaterial({ ...setup, map: concrete, color: new THREE.Color(1.45, 1.47, 1.78) }),
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      new THREE.MeshBasicMaterial({ vertexColors: true, map: atlas, alphaTest: .37, side: THREE.DoubleSide }),
      new THREE.MeshLambertMaterial({ vertexColors: true, map: materialMap(pavingSrc), color: new THREE.Color(1.47, 1.48, 1.58) }),
      new THREE.MeshLambertMaterial({ ...setup, map: leafTexture(), alphaTest: .315 }),
      new THREE.MeshLambertMaterial({ ...setup, map: materialMap(brickSrc), color: new THREE.Color(1.62, 1.19, .97) }),
      new THREE.MeshLambertMaterial({ ...setup, map: materialMap(barkSrc) }),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: .68, depthWrite: false, map: ambientTexture() }),
      new THREE.MeshLambertMaterial({ ...setup, map: autumnLeaves(), alphaTest: .315 })
    ]
    for (const batch of this.batches.values()) {
      const mesh = batch.mesh(mats[batch.kind])
      if (batch.kind === decal) this.signUV = mesh.geometry.getAttribute('uv') as THREE.BufferAttribute
      scene.add(mesh)
    }
    this.batches.clear()
  }
}
