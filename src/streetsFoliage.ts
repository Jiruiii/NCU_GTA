import * as THREE from 'three'
import { random } from './map'

/** Bake three overlapping branch clusters and a palm frond onto one cutout atlas. */
/** Green canopy sprays; `autumn` paints golden ginkgo, maple red and pale blossom tiles instead. */
export function leafTexture(autumn = false) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const g = canvas.getContext('2d')!, rnd = random(84219)
  const line = (x0: number, y0: number, x1: number, y1: number, color: string, w: number) => {
    g.strokeStyle = color
    g.lineWidth = w
    g.beginPath()
    g.moveTo(x0, y0)
    g.lineTo(x1, y1)
    g.stroke()
  }
  function leaf(x: number, y: number, angle: number, len: number, shade: number, hue: number) {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    const w = (.28 + .19 * rnd()) * len
    const sat = (31 + rnd() * 24) * (autumn ? hue > 300 ? 1.25 : 1.75 : 1)
    const lum = (24 + rnd() * 20) * shade * (autumn ? hue > 300 ? 1.85 : 1.32 : 1)
    g.fillStyle = 'hsl(' + hue + ',' + sat + '%,' + lum + '%)'
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(-w, -.39 * len, -.26 * w, -.68 * len, .17 * w, -len)
    g.quadraticCurveTo(.9 * w, -.21 * len, 0, 0)
    g.fill()
    g.fillStyle = 'rgba(10,29,15,.28)'
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(-w, -.39 * len, -.26 * w, -.68 * len, .17 * w, -len)
    g.fill()
    line(0, 0, w * .14, -len * .82, 'rgba(255,244,187,.23)', .79)
    g.restore()
  }
  function twig(x: number, y: number, angle: number, length: number, shade: number, hue: number) {
    const n = 5 + Math.floor(rnd() * 4)
    for (let k = 0; k < n; ++k) {
      const a = angle + (rnd() - .5) * .59
      const xx = x + Math.sin(a) * length / n, yy = y - Math.cos(a) * length / n
      line(x, y, xx, yy, '#5d5f33', 2.4 - k / n * 1.67)
      for (const side of [-1, 1]) {
        leaf(xx, yy, a + side * (.32 + rnd() * 1.19), 19 + rnd() * 19, shade, hue + rnd() * 21)
      }
      x = xx
      y = yy
    }
    leaf(x, y, angle, 27, shade * 1.26, hue)
  }
  for (let i = 0; i < 3; ++i) {
    g.save()
    g.translate((i % 2) * 512, Math.floor(i / 2) * 512)
    g.beginPath()
    g.rect(4, 4, 504, 504)
    g.clip()
    for (let k = 0; k < 23; ++k) {
      const a = 2.4 * k
      const radius = 68 + rnd() * 78
      const x = 256 + Math.sin(a) * radius
      const y = 248 + Math.cos(a) * radius
      const stem = 254 + (rnd() - .5) * 37
      line(256, 465, stem, 366, '#584537', 4.1)
      line(stem, 366, x, y, '#493623', 2.73)
      const shade = .5 + .65 * k / 23
      for (let j = 0; j < 5; ++j) {
        const tilt = Math.atan2(x - stem, 366 - y) + .68 * (j - 2)
        twig(x + (j - 2) * 4, y + 10, tilt, 59 + 45 * rnd(), shade, autumn ? [40, 10, 352][i] : 70 + i * 14)
      }
    }
    g.restore()
  }
  g.translate(768, 1024)
  line(0, -4, 0, -502, '#98924f', 6)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 57; ++i) {
      const v = i / 57
      const y = -49 - 430 * v
      const x = (92 + 102 * Math.sin(v * Math.PI)) * side * (.8 + rnd() * .3) * (v > .73 ? (1 - v) * 3.7 : 1)
      const dy = (50 + 78 * v) * (1 - v * v)
      g.fillStyle = 'hsl(' + (78 + rnd() * 24) + ',49%,' + (18 + rnd() * 24) + '%)'
      g.beginPath()
      g.moveTo(0, y)
      g.quadraticCurveTo(x * .53, y - dy * .27, x, y - dy)
      g.quadraticCurveTo(x * .41, y - dy * .33 - 14, 0, y - 12)
      g.fill()
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 2
  return texture
}

export function ambientTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const g = canvas.getContext('2d')!
  const ramp = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [r, a] of [[0, .9], [.22, .63], [.54, .23], [1, 0]]) {
    ramp.addColorStop(r, 'rgba(8,8,12,' + a + ')')
  }
  g.fillStyle = ramp
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(canvas)
}
