import { resolveProp } from './obstacles'

type Position = { x: number, z: number }
// The school faces east and the park faces west. Both use local +Z as the entrance.
type Bounds = [number, number, number, number]
const bounds = (x: number, z: number, w: number, d: number): Bounds =>
  [x - w / 2, z - d / 2, x + w / 2, z + d / 2]
function perimeter(halfGate: number): Bounds[] {
  return [
    bounds(0, -18.64, 37.82, .47),
    bounds(-18.64, 0, .47, 37.82), bounds(18.64, 0, .47, 37.82),
    [-18.87, 18.39, -halfGate, 18.9], [halfGate, 18.39, 18.87, 18.9]
  ]
}

export const schoolGate = 3.85, parkGate = 2.7, bridgeHalf = 14.72, bridgeCenter = 3.94
const schoolTall = [
  bounds(0, -13.12, 34.53, 8.8),
  bounds(0, -9.91, 7.16, 6.51),
  bounds(-13.82, -.8, 8.08, 13.56),
  bounds(13.78, -3.9, 7.96, 8.02),
  bounds(4.94, 14.31, 1.96, .38),
]
const school = [...perimeter(schoolGate), ...schoolTall]
for (const side of [-1, 1]) {
  const pillar = bounds(side * 7.24, 17.73, 1.65, 2.11)
  schoolTall.push(pillar)
  school.push(pillar)
  school.push(bounds(side * 13.25, 16.98, 10.46, 2.91))
  school.push(bounds(side * 10.62, 8.65, .82, 3.1))
}
const parkSign = bounds(-6.16, 18.64, 6.19, .51)
const parkTall = [parkSign]
for (const x of [2.36, 7.64]) for (const z of [-8.37, -3.03]) parkTall.push(bounds(x, z, .73, .73))
const pond = [
  ...perimeter(parkGate),
  [-14.8, -14.8, 14.8, bridgeCenter - 1.665] as Bounds,
  [-14.8, bridgeCenter + 1.665, 14.8, 14.8] as Bounds,
  parkSign
]

export function walkZone(a: Position, r: number): boolean {
  const span = 19 + r
  return (Math.abs(a.x + 30) <= span && Math.abs(a.z - 30) <= span) ||
    (Math.abs(a.x - 90) <= span && Math.abs(a.z + 90) <= span)
}

/** Circle against an axis-aligned obstacle, including rounded corners and embedded spawns. */
function push(p: Position, box: Bounds, r: number) {
  const [l, n, right, f] = box
  if (p.x <= l - r || p.x >= right + r || p.z <= n - r || p.z >= f + r) return
  const dx = p.x - Math.max(l, Math.min(p.x, right))
  const dz = p.z - Math.max(n, Math.min(p.z, f))
  const d2 = dx * dx + dz * dz
  if (d2 >= r * r) return
  if (d2 > 0) {
    const amount = r / Math.sqrt(d2) - 1
    p.x += dx * amount
    p.z += dz * amount
  } else {
    const nearest = Math.min(p.x - l, right - p.x, p.z - n, f - p.z)
    if (nearest === p.x - l) p.x = l - r
    else if (nearest === right - p.x) p.x = right + r
    else if (nearest === p.z - n) p.z = n - r
    else p.z = f + r
  }
}

/** Mutates only on contact, returning a world-space unit normal as map.resolve does. */
export function walkCollision(a: Position, r: number): Position | null {
  return resolveWalk(a, r, false)
}

/** Cameras can look over handrails, low walls and the lip of the fountain. */
export function walkCameraCollision(a: Position, r: number): Position | null {
  return resolveWalk(a, r, true) ?? resolveProp(a, r)
}

function resolveWalk(a: Position, r: number, camera: boolean): Position | null {
  if (!walkZone(a, r)) return null
  const campus = a.x < 0
  const x = campus ? 30 - a.z : a.z + 90
  const z = campus ? a.x + 30 : 90 - a.x
  const p = {x, z}
  const obstacles = campus ? (camera ? schoolTall : school) : (camera ? parkTall : pond)
  // A corner correction can push into the adjacent section of wall.
  for (let pass = 0; pass < 3; ++pass) {
    const startX = p.x, startZ = p.z
    for (const box of obstacles) push(p, box, r)
    if (p.x === startX && p.z === startZ) break
  }
  if (campus) {
    const dx = p.x, dz = p.z - 2.4
    const d = Math.hypot(dx, dz)
    const distance = (camera ? 2.24 : 4.44) + r
    if (d < distance) {
      p.x = d ? dx * distance / d : 0
      p.z = 2.4 + (d ? dz / d : 1) * distance
    }
  }
  const dx = campus ? p.z - z : z - p.z, dz = campus ? x - p.x : p.x - x
  const distance = Math.hypot(dx, dz)
  if (distance < 1e-7) return null
  a.x += dx
  a.z += dz
  return {x: dx / distance, z: dz / distance}
}

export function spanHeight(k: number) {
  return .235 + 2.255 * Math.cos(k * Math.PI / 16)
}

export function groundHeight(a: Position): number | undefined {
  if (Math.abs(a.x + 30) <= 18.76 && Math.abs(a.z - 30) <= 18.76) return .13
  const u = Math.abs(a.z + 90), v = 90 - a.x
  if (u > 18.76 || Math.abs(v) > 18.76) return undefined
  if (u < bridgeHalf && Math.abs(v - bridgeCenter) <= 1.77) {
    // Match the sixteen straight mesh segments exactly, including the crest.
    const i = u / (bridgeHalf / 8), k = Math.floor(i)
    return spanHeight(k) + (spanHeight(k + 1) - spanHeight(k)) * (i - k)
  }
  if (u < parkGate && v > 17.62) return .1 + .135 * (18.76 - v) / 1.14
  return .235
}
