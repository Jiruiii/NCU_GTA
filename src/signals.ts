/** Adjacent junctions alternate, creating a progression at about 24 km/h.
 * Each half-cycle ends with 1.55 s of amber and 0.65 s when all traffic waits. */
export function trafficPhase(x: number, z: number, alongX: boolean, seconds: number): 0 | 1 | 2 {
  const i = Math.round(x / 60), j = Math.round(z / 60)
  if (Math.abs(i) > 2 || Math.abs(j) > 2) return 2
  const offset = ((i + j + Number(alongX)) & 1) * 9
  const phase = (seconds + offset) % 18
  return phase < 6.8 ? 2 : phase < 8.35 ? 1 : 0
}

export function trafficGreen(x: number, z: number, alongX: boolean, t: number) {
  return trafficPhase(x, z, alongX, t) === 2
}
