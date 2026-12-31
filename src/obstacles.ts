type Position = {x: number, z: number}
type Prop = Position & {r: number}

// A fixed spatial grid keeps character, vehicle and camera queries inexpensive.
const size = 8, stride = 64
const grid: (Prop[] | undefined)[] = new Array(stride * stride)
const cell = (x: number) => Math.floor(x / size) + stride / 2
let largest = 0

export function resetProps() {
  grid.fill(undefined)
  largest = 0
}

export function registerProp(x: number, z: number, r: number) {
  const index = cell(x) + cell(z) * stride
  ;(grid[index] ??= []).push({x, z, r})
  largest = Math.max(r, largest)
}

/** Resolve the strongest contact in the same format as map.resolve. */
export function resolveProp(a: Position, r: number): Position | null {
  const reach = r + largest
  const x0 = cell(a.x - reach), x1 = cell(a.x + reach)
  const z0 = cell(a.z - reach), z1 = cell(a.z + reach)
  let depth = 0, nx = 0, nz = 0
  for (let row = z0; row <= z1; ++row) {
    for (let col = x0; col <= x1; ++col) {
      const bucket = grid[row * stride + col]
      if (!bucket) continue
      for (const b of bucket) {
        const dx = a.x - b.x, dz = a.z - b.z, d2 = dx * dx + dz * dz
        const extent = r + b.r
        if (d2 >= extent * extent) continue
        const d = Math.sqrt(d2)
        if (extent - d <= depth) continue
        depth = extent - d
        if (d > 1e-6) {
          nx = dx / d
          nz = dz / d
        } else {
          // A teleported actor at the very center is pushed toward the street.
          const sideX = 60 * Math.round(b.x / 60) - b.x
          const sideZ = 60 * Math.round(b.z / 60) - b.z
          const alongZ = Math.abs(sideX) <= Math.abs(sideZ)
          nx = alongZ ? Math.sign(sideX) || 1 : 0
          nz = alongZ ? 0 : Math.sign(sideZ) || 1
        }
      }
    }
  }
  if (depth <= 1e-7) return null
  a.x += nx * depth
  a.z += nz * depth
  return {x: nx, z: nz}
}
