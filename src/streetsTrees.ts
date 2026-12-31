import { Town, type Point, bark, foliage, pavement, blossom } from './streetsKit'
import { registerProp } from './obstacles'

/** A cluster is built from overlapping leaf sprays at three unrelated inclinations. */
export function cluster(t: Town, x: number, y: number, z: number, r: number, height: number, shade = .9, hue = 0xffffff, kind = foliage, only = -1) {
  const rot = t.rand() * 3.14
  for (let k = 0; k < 3; ++k) {
    t.at(x, z, rot + k * 1.047, () => {
      const pick = Math.floor(t.rand() * 3)
      const tile = only >= 0 ? only : pick
      const w = r * (.97 + .21 * t.rand()), h = height * (.89 + .23 * t.rand())
      const tilt = (t.rand() - .5) * .82 * h
      const lean = (t.rand() - .5) * w * .63
      const u = tile % 2 * .5, v = tile < 2 ? .5 : 0
      const low = y - h * .54, high = y + h * .54
      t.face([-w, low, -tilt], [w, low, -tilt], [w + lean, high, tilt], [-w + lean, high, tilt], hue,
        kind, shade * (.88 + t.rand() * .24), [u + .001, v + .001, u + .499, v + .499])
    })
  }
}

/** Roughly a third of the broadleaf trees turn: golden ginkgo, maple red or pale blossom. */
function season(t: Town, x: number, z: number) {
  const [wx, , wz] = t.world([x, 0, z])
  const n = Math.abs(Math.sin(wx * 12.9898 + wz * 78.233) * 43758.5453) % 1
  return n < .14 ? 0 : n < .25 ? 1 : n < .33 ? 2 : -1
}
export function tree(t: Town, x: number, z: number, scale = 1, urban = false) {
  const h = (.96 + t.rand() * .26) * scale, r = scale * (urban ? 1.79 : 2.31)
  const turn = season(t, x, z)
  const hue = turn >= 0 ? [0xfff4dc, 0xffe6d8, 0xffffff][turn] : [0xf6ffdc, 0xf5f2ca, 0xdcffee, 0xffebb5][Math.floor(t.rand() * 4)]
  if (turn >= 0) t.rand()
  const kind = turn >= 0 ? blossom : foliage
  t.at(x, z, Math.PI * t.rand(), () => {
    const lean = (t.rand() - .5) * .77
    const fork: Point = [lean, 2.24 * h, -.13 * h]
    const heart: Point = [lean * .58, 3.72 * h, .16 * h]
    const trunk = 0xbfb7a9
    t.shadow(0, 0, r * 1.95, r * 1.95, .148)
    t.shadow(0, 0, .97, .97, .15)
    t.beam([0, .07, 0], fork, .164 * scale, trunk, 8, .128 * scale, bark)
    t.beam(fork, heart, .128 * scale, trunk, 6, .064 * scale, bark)
    for (let i = 0; i < 3; ++i) {
      const a = i * 2.12
      t.beam([.26 * Math.cos(a), .119, .26 * Math.sin(a)], [lean * .32, .72, -.047], .103 * scale, 0x86705a, 5, .064 * scale, bark)
    }
    for (let i = 0; i < 5; ++i) {
      const a = i * 2.399 + t.rand() * .33, low = i < 3
      const px = Math.cos(a) * r * (low ? .63 : .49), pz = Math.sin(a) * r * (low ? .63 : .49)
      const y = (3.9 + .48 * t.rand() + (low ? 0 : .91)) * h
      const start = low ? fork : heart
      const joint: Point = [.53 * px + lean * .5, (start[1] + y) * .49, .53 * pz]
      t.beam(start, joint, (low ? .095 : .054) * scale, trunk, 5, .048 * scale, bark)
      t.beam(joint, [px, y, pz], .05 * scale, trunk, 4, .013 * scale, bark)
      t.beam(joint, [px + Math.sin(a) * .42, y - .27, pz - Math.cos(a) * .42], .039 * scale, trunk, 4, .009 * scale, bark)
      cluster(t, px, y, pz, r * .74, 2.38 * h, low ? .83 : 1.16, hue, kind, turn)
    }
    cluster(t, lean, 4.05 * h, 0, r, 2.93 * h, .61, hue, kind, turn)
    cluster(t, 0, 5.19 * h, .12, r * .85, 2.46 * h, 1.27, hue, kind, turn)
  })
}

export function palm(t: Town, x: number, z: number, h: number) {
  t.at(x, z, Math.PI * t.rand(), () => {
    const lean = .045 * h
    const tip: Point = [lean, h, 0]
    t.shadow(0, 0, 3.11, 3.11, .162)
    t.beam([0, .1, 0], tip, .267, 0xddd9c7, 9, .167, bark)
    t.beam([lean * .82, h * .819, 0], tip, .183, 0x6b8051, 8, .238)
    for (let k = 0; k < 17; ++k) {
      const a = k * 2.4
      const r = h * (.32 + .12 * t.rand()) * (k < 4 ? .64 : 1)
      const reach = 2.13 - k * .235 + .4 * t.rand()
      const bend = 2.4 + t.rand() * .77
      const v = (s: number, side: number): Point => [
        lean + r * s * Math.cos(a) + side * Math.sin(a),
        h + s * reach + bend * s * (1 - s) + side * Math.sin(a + 1) * .33,
        r * s * Math.sin(a) - side * Math.cos(a)
      ]
      const w = .89 + t.rand() * .34
      for (let j = 0; j < 4; ++j) {
        const lo = j / 4, hi = (j + 1) / 4
        t.face(v(lo, -w), v(lo, w), v(hi, w), v(hi, -w), k > 13 ? 0xf1b56e : 0xffffff,
          foliage, 1.47, [.501, lo * .498, .999, hi * .498])
      }
    }
  })
}

export function planter(t: Town, x: number, z: number, scale = 1) {
  const [wx, , wz] = t.world([x, 0, z])
  registerProp(wx, wz, .17 * scale)
  t.floor(x, .112, z, 1.18, 1.18, 0x867d70, pavement)
  t.floor(x, .119, z, .92, .92, 0x44382f, pavement)
  tree(t, x, z, scale, true)
}
