import * as T from 'three'
import { Interior, type Obstacle, black, cream, steel, tau } from './interiorsKit'

const oak = 0xb88151, walnut = 0x82502f, cocao = 0x543325, brass = 0xd4ab64
const teal = 0x20554d, green = 0x296358, linen = 0xf2eadb, pi = Math.PI, sides = [-1, 1]
const covers = ['#305565', '#943e2a', '#86603d', '#e7d7b4', '#2b7258', '#d49640',
  '#516c90', '#8c4649', '#b7c4ba', '#6b6257', '#eee1cd', '#34435a']
const titles = ['資料結構','臺灣建築','人工智慧','演算法','作業系統','離散數學','計算機概論','統計學',
  '島嶼風土','古典詩詞','世界地理','線性代數','電腦圖學','資訊安全','光學原理','文學選讀',
  '臺灣鳥類','科學史','藝術概論','社會心理','世界通史','深度學習','微積分','語言學']
const sections = ['000　總類與資訊科學', '300　自然科學', '400　應用科學', '500　社會科學', '800　語言文學', '900　藝術']
const ceiling = 4.32

/** A distant campus elevation and a canopy of sunlit leaves seen through frosted glass. */
function garden(r: Interior, arch: boolean) {
  r.tile(arch ? 'gardenArch' : 'garden', 990, 760, (g, w, h) => {
    if (arch) {
      g.beginPath()
      g.arc(w / 2, w / 2, w / 2 - 2, pi, tau)
      g.lineTo(w, h)
      g.lineTo(0, h)
      g.closePath()
      g.clip()
    }
    const sky = g.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#96c9ed')
    sky.addColorStop(.64, '#f9fcfc')
    sky.addColorStop(.77, '#c4d8b5')
    sky.addColorStop(1, '#94b866')
    g.fillStyle = sky
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#e3dfd7'
    g.fillRect(0, 325, w, 274)
    for (let i = 0; i < 3; i++) {
      const y = 356 + i * 82
      for (let j = 0; j < 16; j++) {
        const x = 4 + j * 65
        g.fillStyle = '#7a99a0'
        g.fillRect(x, y, 53, 51)
        g.fillStyle = '#c2cfcf'
        g.fillRect(x, y + 15, 54, 3)
        g.fillRect(x + 25, y, 2, 52)
      }
      g.fillStyle = '#c1bfb6'
      g.fillRect(0, y - 6, w, 8)
    }
    const leaves = ['#6c904a', '#a0bb64', '#9aaa5d', '#497244', '#425e3b', '#bdd571', '#c5e589']
    for (let i = 0; i < 7; i++) {
      const x = i * 190 - 50
      g.lineCap = 'round'
      for (let j = 0; j < 9; j++) {
        const a = x + r.rng() * 340 - 170, b = 80 + r.rng() * 352
        g.strokeStyle = '#6c684d'
        g.lineWidth = 4 + r.rng() * 13
        g.beginPath()
        g.moveTo(x, 668)
        g.quadraticCurveTo(x + 20, 395, a, b)
        g.stroke()
        for (let k = 0; k < 195; k++) {
          const angle = r.rng() * tau, dist = 100 * r.rng()
          g.fillStyle = r.choice(leaves)
          g.globalAlpha = .35 + r.rng() * .57
          g.beginPath()
          g.ellipse(a + dist * Math.cos(angle), b + dist * Math.sin(angle), 5 + 17 * r.rng(), 4 + r.rng() * 9, angle, 0, tau)
          g.fill()
        }
      }
    }
    g.globalAlpha = 1
    const wash = g.createLinearGradient(0, 0, w * .4, h)
    wash.addColorStop(0, '#fffbddd8')
    wash.addColorStop(.34, '#fffbea4d')
    wash.addColorStop(1, '#f3f6ec8e')
    g.fillStyle = wash
    g.fillRect(0, 0, w, h)
  })
}

function artwork(r: Interior) {
  garden(r, false)
  garden(r, true)
  for (let i = 0; i < titles.length; i++) {
    r.tile('spine' + i, 62, 296, (g, w, h) => {
      const pale = [3, 5, 8, 10].includes(i % covers.length)
      const text = pale ? '#283b48' : '#fff2cf'
      g.fillStyle = covers[i % covers.length]
      g.fillRect(0, 0, w, h)
      const curved = g.createLinearGradient(0, 0, w, 0)
      curved.addColorStop(0, '#150c07ae')
      curved.addColorStop(.17, '#ffdeba28')
      curved.addColorStop(.74, '#fffef300')
      curved.addColorStop(1, '#160d09a4')
      g.fillStyle = curved
      g.fillRect(0, 0, w, h)
      g.fillStyle = text
      g.fillRect(6, 21, w - 12, 2)
      g.fillRect(6, 193, w - 12, 2)
      for (let k = 0; k < titles[i].length; k++) r.text(g, titles[i][k], w / 2, 49 + k * 29, 33, 26, text)
      g.fillStyle = '#f4f1df'
      g.fillRect(3, 208, 56, 58)
      r.text(g, String(300 + i * 13), 31, 224, 44, 17, '#213444')
      r.text(g, String(7012 - i * 32), 31, 246, 44, 16, '#213444')
      g.fillStyle = '#26151575'
      g.fillRect(0, h - 7, w, 7)
    })
  }
  r.tile('wood', 760, 325, (g, w, h) => {
    const glow = g.createRadialGradient(w * .53, h * .3, 10, w * .53, h * .3, w * .46)
    glow.addColorStop(0, '#e8be80')
    glow.addColorStop(1, '#af7343')
    g.fillStyle = glow
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 5800; i++) {
      const x = r.rng() * w, y = r.rng() * h
      g.globalAlpha = r.rng() * .1
      g.fillStyle = i % 2 ? '#310e03' : '#ffdbab'
      g.fillRect(x, y, w * r.rng() * .26, r.rng() * 1.23)
    }
  })
  r.tile('notes', 244, 325, (g, w, h) => {
    g.fillStyle = '#fffbed'
    g.fillRect(0, 0, w, h)
    r.text(g, '計算機圖學', w / 2, 22, w - 24, 19, '#303b4e')
    for (let j = 0; j < 26; j++) {
      g.fillStyle = j === 4 || j === 17 ? '#e3b446' : '#70777b'
      g.fillRect(18, j * 10 + 43, w - 37 - r.rng() * 40, 3)
    }
    g.fillStyle = '#e5e7da'
    g.fillRect(126, 110, 104, 88)
    g.strokeStyle = '#277c76'
    g.lineWidth = 3
    for (let i = 0; i < 2; i++) g.strokeRect(145 + i * 15, 122 + i * 16, 47, 46)
  })
  r.tile('screen', 450, 290, (g, w, h) => {
    g.fillStyle = '#152333'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#344456'
    g.fillRect(0, 0, w, 29)
    r.text(g, 'NCU  /  Computer Graphics', w / 2, 15, w - 60, 15, '#dee7de')
    for (let k = 0; k < 18; k++) {
      r.text(g, String(k + 1), 16, 43 + k * 13, 22, 11, '#9db4cd')
      let x = 39 + (k % 4) * 16
      for (let j = 0; j < 5; j++) {
        const width = 10 + r.rng() * 70
        g.fillStyle = r.choice(['#d68873', '#8dd3cf', '#679cc6', '#e4b975', '#bac2cd'])
        g.fillRect(x, 41 + k * 13, width, 5)
        x += width + 8
      }
    }
  })
  for (const title of [...sections, '總圖書館　閱覽室', '出口　EXIT', '請保持安靜', '自習席　03']) {
    r.tile(title, 476, 104, (g, w, h) => {
      g.fillStyle = title === '出口　EXIT' ? '#16754e' : '#164541'
      g.fillRect(0, 0, w, h)
      g.strokeStyle = '#e7be76'
      g.lineWidth = 3
      g.strokeRect(7, 7, w - 14, h - 14)
      r.text(g, title, w * .5, h * .52, w - 41, 54, '#ffedc7')
    })
  }
}

function room(r: Interior) {
  r.box(0, ceiling + .09, 0, 16.4, .18, 18.4, linen)
  for (let i = 0; i < 4; i++) {
    const side = !!(i % 2), a = i * pi / 2, radius = side ? 8 : 9, w = side ? 18 : 16
    r.at(-Math.sin(a) * radius, -Math.cos(a) * radius, a, () => {
      r.box(0, 2.17, -.08, w + .15, 4.41, .16, 0xf3eee0)
      r.box(0, .33, .016, w, .67, .054, walnut)
      r.box(0, .067, .05, w, .135, .065, cocao)
      r.box(0, .68, .064, w, .069, .089, oak)
      r.box(0, 4.09, .066, w, .17, .16, walnut)
      r.lamp(0, 4.03, .153, w, .031, .024, 0xffdd9e, 1.4)
      if (side) for (const x of [-5.85, 0, 5.85]) r.at(x, 0, 0, () => {
        r.print('garden', 0, 2.22, .048, 4.66, 2.97, 1.18)
        for (let k = -3; k <= 3; k++) {
          const edge = Math.abs(k) === 3
          r.box(k * .77, 2.22, .099, edge ? .14 : .047, 3.05, .107, edge ? walnut : 0x4a5555)
        }
        for (const y of [.76, 1.44, 3.23, 3.67]) r.box(0, y, .101, 4.69, .057, .113, 0x4a5555)
        r.box(0, .73, .167, 4.99, .122, .364, oak)
        r.box(0, 3.76, .124, 4.95, .21, .259, walnut)
        for (let k = 0; k < 6; k++) r.mesh('box', 0, 3.62 - k * .08, .21, 4.66, .026, .115, cream, 1, .42)
        for (const s of sides) r.tube(s * 1.83, 3.45, .2, .004, .63, black)
      })
      if (i === 0) {
        const radius = 2.14, spring = 1.86
        r.print('gardenArch', 0, 2.355, .069, 4.28, 3.29, 1.34)
        for (let j = 0; j < 36; j++) {
          const a = (j + .5) * pi / 36
          r.mesh('box', radius * Math.cos(a), spring + radius * Math.sin(a), .162,
            .195, .17, .196, walnut, 1, 0, a + pi / 2)
          r.mesh('metal', (radius - .098) * Math.cos(a), spring + (radius - .098) * Math.sin(a), .249,
            .186, .023, .035, brass, 1, 0, a + pi / 2)
        }
        for (const s of sides) r.box(s * radius, 1.26, .158, .169, 1.23, .191, walnut)
        for (let j = -2; j <= 2; j++) {
          const x = j * .706, top = spring + Math.sqrt(radius * radius - x * x)
          r.box(x, (top + .71) / 2, .156, .063, top - .71, .084, cocao)
        }
        for (const y of [spring, 2.68]) r.box(0, y, .134, y > spring ? 3.91 : 4.27, .076, .108, walnut)
        r.box(0, .71, .163, 4.76, .135, .36, oak)
      }
      if (i === 2) {
        r.box(0, 1.39, .052, 3.06, 2.78, .118, cocao)
        for (const s of sides) {
          r.box(.72 * s, 1.31, .139, 1.409, 2.57, .156, walnut)
          r.box(.72 * s, 1.68, .224, 1.096, 1.28, .034, 0x739497)
          r.box(.72 * s, 1.71, .251, 1.108, .052, .037, brass, 'metal')
          r.tube(.16 * s, 1.11, .31, .022, .61, brass)
          for (const y of [.88, 1.35]) r.box(.16 * s, y, .27, .042, .041, .091, brass)
        }
        r.box(0, 2.91, .071, 1.26, .35, .18, cocao)
        r.print('出口　EXIT', 0, 2.91, .166, 1.19, .285, 1.56)
      }
    })
  }
  // Ceiling baffles and rows of linear luminaires.
  for (let k = -9; k <= 9; k++) r.box(k * .82, 4.309, 0, .013, .033, 18, 0xbcb8af)
  for (let k = -10; k <= 10; k++) r.box(0, 4.309, k * .82, 16, .014, .017, 0xbcb8af)
  for (const x of [-6.6, -3.4, 0, 3.4, 6.6]) {
    for (const s of sides) r.box(x + s * .27, 4.142, 0, .091, .379, 18, oak)
    for (const z of [-6.4, -2.13, 2.13, 6.4]) {
      r.box(x, 4.181, z, .32, .2, 3.62, 0xcac5b9)
      r.lamp(x, 4.055, z, .268, .056, 3.52, 0xffedca, 1.74)
    }
  }
  for (const s of sides) r.tube(s * 1.017, 3.772, -.74, .008, .88, brass)
  r.box(0, 3.13, -.74, 2.91, .624, .14, cocao)
  r.print('總圖書館　閱覽室', 0, 3.13, -.662, 2.78, .553, 1.12)
  r.at(0, -.74, pi, () => r.print('請保持安靜', 0, 3.13, .078, 2.78, .553, 1.12))
}

/** The catalogue numbers and book jackets share a texture, but every book has its own depth. */
function stack(r: Interior, x: number, z: number, section: number, wall = false) {
  const w = wall ? 4.32 : 3.96, d = wall ? .419 : .675, n = wall ? 7 : 5
  const h = n * .36 + .18, pitch = (w - .06) / 4
  r.at(x, z, 0, () => {
    r.solid(0, 0, w + .059, d + .037)
    r.box(0, .076, 0, w - .04, .154, d - .029, cocao)
    r.box(0, h / 2, wall ? -.181 : 0, w, h, .047, 0x39231b)
    for (let k = -2; k <= 2; k++) r.box(k * pitch, h / 2, 0, .063, h, d, walnut)
    for (let j = 0; j < n; j++) {
      r.box(0, .146 + .36 * j, 0, w, .043, d, oak)
      for (const s of wall ? [1] : sides) r.at(0, 0, s === 1 ? 0 : pi, () => {
        for (let i = -2; i <= 1; i++) {
          let left = i * pitch + .038
          const gap = r.rng() * (j % 3 === 0 ? .246 : .085)
          const end = (i + 1) * pitch - .031 - gap
          let index = Math.floor(r.rng() * titles.length)
          while (left + .036 < end) {
            const bw = Math.min(end - left, .027 + r.rng() * .046)
            const bh = .21 + r.rng() * .101, bd = .159 + .086 * r.rng()
            const x = left + bw / 2, y = .17 + j * .36 + bh / 2
            const f = d / 2 - .019 - r.rng() * .057
            r.box(x, y, f - bd * .5, bw - .002, bh, bd, covers[index % covers.length])
            r.print('spine' + index, x, y, f + .001, bw - .002, bh, .67 + r.rng() * .236)
            left += bw
            if (r.rng() > .29) index = Math.floor(r.rng() * titles.length)
          }
        }
      })
    }
    r.box(0, h, 0, w + .076, .12, d + .078, walnut)
    r.box(0, h + .072, 0, w + .071, .027, d + .077, brass, 'metal')
    for (const s of wall ? [1] : sides) r.at(0, 0, s === 1 ? 0 : pi, () => {
      r.box(0, h + .161, d / 2, 1.63, .387, .072, cocao)
      r.print(sections[section], 0, h + .161, d / 2 + .04, 1.571, .335, 1.05)
      r.lamp(0, h - .062, d / 2, w - .13, .021, .044, 0xffda96, 1.36)
    })
  })
}

function planter(r: Interior, x: number, z: number, scale = 1) {
  r.at(x, z, 0, () => {
    r.solid(0, 0, .57 * scale, .57 * scale)
    r.mesh('pot', 0, .24 * scale, 0, .281 * scale, .48 * scale, .281 * scale, 0xefe9db)
    r.tube(0, .472 * scale, 0, .288 * scale, .056 * scale, brass)
    r.tube(0, .507 * scale, 0, .259 * scale, .015, cocao)
    for (let i = 0; i < 27; i++) {
      const a = 2.4 * i, h = (.39 + r.rng() * .87) * scale, bend = .36 + r.rng() * .79
      const pigment = r.choice([0x2a5c37, 0x466d32, 0x679337, 0x2a7446])
      r.at(0, 0, a, () => {
        r.mesh('drum', 0, h * .33 + scale * .47, h * .066, .008, h * .741, .008, pigment, 1, .19)
        r.mesh('round', 0, .49 * scale + h * (.67 + .4 * Math.cos(bend)), h * (.137 + Math.sin(bend) * .36),
          .102 * scale, h * .46, .021 * scale, pigment, 1, bend, .16)
      })
    }
  })
}

function chair(r: Interior, x: number, z: number, yaw: number) {
  r.at(x, z, yaw, () => {
    r.solid(0, .01, .53, .56)
    r.box(0, .426, 0, .475, .066, .467, walnut)
    r.box(0, .477, 0, .46, .056, .43, teal)
    for (const s of sides) {
      r.mesh('box', s * .197, .217, -.188, .043, .436, .04, walnut, 1, .077)
      r.mesh('box', s * .197, .451, .206, .043, .9, .04, walnut, 1, .011)
    }
    r.mesh('box', 0, .795, .222, .484, .237, .051, oak, 1, .071)
  })
}

function bankerLamp(r: Interior, x: number, z: number) {
  r.tube(x, .817, z, .112, .033, cocao)
  r.tube(x, .842, z, .084, .028, brass)
  r.tube(x, 1.021, z, .017, .357, brass)
  r.tube(x, 1.188, z, .035, .048, brass)
  for (const s of sides) r.box(x + .202 * s, 1.239, z, .009, .094, .009, brass, 'metal')
  r.box(x, 1.198, z, .413, .014, .014, brass, 'metal')
  r.mesh('round', x, 1.292, z, .207, .087, .094, 0x116a53)
  r.box(x, 1.265, z, .344, .081, .154, green, 'metal')
  r.lamp(x, 1.22, z, .323, .018, .139, 0xffe7b1, 1.42)
  r.tube(x + .156, 1.154, z + .031, .0023, .143, brass)
  r.mesh('round', x + .156, 1.084, z + .031, .009, .014, .009, brass)
}

function openBook(r: Interior, x: number, z: number, yaw: number) {
  r.at(x, z, yaw, () => {
    r.box(0, .811, 0, .429, .017, .304, 0x954a37)
    for (const s of sides) {
      r.box(.106 * s, .838, 0, .202, .041, .289, linen)
      r.print('notes', .106 * s, .86, 0, .201, .286, 1.04, true)
    }
    r.box(.027, .863, .094, .013, .006, .137, 0x9f2422)
    r.mesh('box', .274, .809, 0, .013, .013, .164, black, 1, 0, 0, -.31)
  })
}

function books(r: Interior, x: number, z: number, n: number) {
  for (let i = 0; i < n; i++) r.at(x, z, r.rng() * .45 - .23, () => {
    const color = r.choice(covers), y = .825 + i * .05
    r.box(0, y, 0, .259, .043, .18, 0xeee0c0)
    for (const s of sides) r.box(0, y + s * .021, 0, .272, .0064, .19, color)
    r.box(0, y, .094, .271, .047, .008, color)
    r.box(-.08, y, .103, .039, .039, .002, cream)
  })
}

function laptop(r: Interior, x: number, z: number) {
  r.box(x, .812, z, .385, .024, .261, steel, 'metal')
  r.box(x, .948, z - .123, .385, .263, .017, black)
  r.print('screen', x, .948, z - .113, .359, .232, 1.24)
  r.box(x, .826, z + .094, .131, .003, .059, 0xb8bcb9, 'metal')
  for (let i = 0; i < 6; i++) r.box(x, .826, z - .087 + i * .024, .348, .003, .018, black)
}

function desk(r: Interior, x: number, z: number, w: number, d: number) {
  r.at(x, z, 0, () => {
    r.solid(0, 0, w, d)
    r.box(0, .758, 0, w, .084, d, oak)
    r.print('wood', 0, .802, 0, w - .024, d - .023, 1.02, true)
    r.box(0, .661, 0, w - .206, .121, d - .257, walnut)
    for (const s of sides) for (const side of sides) {
      const lx = (w / 2 - .13) * s, lz = side * (d / 2 - .16)
      r.box(lx, .337, lz, .096, .674, .094, walnut)
      r.box(lx, .045, lz, .102, .09, .102, brass, 'metal')
    }
  })
}

function reading(r: Interior) {
  desk(r, 0, -6.19, 3.35, 1.38)
  chair(r, 0, -7.03, pi)
  openBook(r, -.073, -5.84, .096)
  bankerLamp(r, -.68, -6.18)
  books(r, -1.18, -5.91, 5)
  books(r, .893, -6.42, 3)
  laptop(r, .62, -5.89)
  r.box(1.232, .898, -5.736, .578, .168, .035, walnut)
  r.print('自習席　03', 1.232, .898, -5.714, .554, .143, 1.08)
  r.box(1.232, .813, -5.736, .63, .026, .162, brass, 'metal')
  r.tube(-.397, .865, -6.36, .048, .128, teal)
  for (let i = 0; i < 8; i++) r.mesh('box', -.432 + i * .009, .94, -6.36, .009, .164, .009, r.choice(covers), 1, .1, (3 - i) * .06)
  for (const s of sides) {
    const x = 4.34 * s
    stack(r, x, .62, s < 0 ? 0 : 1)
    stack(r, x, -2.51, s < 0 ? 2 : 3)
    stack(r, 5.08 * s, -8.65, s < 0 ? 4 : 5, true)
    planter(r, s * 2.37, -7.74, 1.2)
    planter(r, s * 6.94, 7.72, 1.13)
    desk(r, x, 4.66, 4.47, 1.47)
    desk(r, 5.09 * s, -5.858, 3.76, 1.17)
    for (const dz of sides) for (let j = -1; j <= 1; j++) {
      const a = x + 1.418 * j
      chair(r, a, 4.66 + dz * .993, dz === 1 ? 0 : pi)
      if (dz > 0) bankerLamp(r, a, 4.66)
      r.at(a, 4.66 + dz * .37, dz === 1 ? 0 : pi, () => {
        if (j === dz) laptop(r, .06, 0)
        else openBook(r, .036, 0, (r.rng() - .5) * .44)
        if (r.rng() > .31) books(r, -.387, -.089, 1 + Math.floor(r.rng() * 4))
      })
    }
    for (const dir of sides) {
      const a = 5.09 * s + dir * .934
      chair(r, a, -5.08, 0)
      bankerLamp(r, a - .29, -6.08)
      openBook(r, a, -5.66, -.115)
      books(r, a + .54, -6.01, 3)
    }
    // New arrival tables flank the entrance. Each displays covers and stacked copies.
    r.at(4.23 * s, 8.503, pi, () => {
      r.solid(0, 0, 3.74, .763)
      r.box(0, .41, 0, 3.74, .82, .763, walnut)
      r.box(0, .821, 0, 3.83, .093, .798, oak)
      r.box(0, 1.45, -.31, 3.76, 1.19, .105, cocao)
      for (let i = -4; i <= 4; i++) {
        const a = i * .391
        r.box(a, 1.163, -.118, .278, .534, .043, r.choice(covers))
        const title = titles[9 + i + 4]
        const label = r.tile('cover' + title, 128, 201, (g, w, h) => {
          g.fillStyle = covers[(9 + i) % covers.length]
          g.fillRect(0, 0, w, h)
          g.fillStyle = '#fff2cf'
          g.fillRect(10, 15, w - 20, 48)
          r.text(g, title, w / 2, 38, w - 27, 22, '#1e302c')
          g.strokeStyle = '#edd7a4'
          g.lineWidth = 1.7
          for (let j = 0; j < 7; j++) {
            g.beginPath()
            g.arc(47 + j * 6, 112 + 6 * j, 32, 0, tau)
            g.stroke()
          }
        })
        r.print(label, a, 1.163, -.092, .278, .534, 1.07)
      }
      r.print(r.label('新書展示', '#245452', '#fff2d6'), 0, 1.773, -.249, 1.46, .344, 1.1)
    })
  }
}

/** Contact occlusion and sunlight are baked onto the oak floor to keep the room inexpensive. */
function parquet(r: Interior) {
  const c = document.createElement('canvas')
  c.width = 1536
  c.height = 1728
  const g = c.getContext('2d')!, px = 96
  g.fillStyle = '#b38458'
  g.fillRect(0, 0, c.width, c.height)
  for (let x = 0; x < c.width; x += 18) {
    const offset = Math.floor(156 * r.rng())
    for (let y = offset - 156; y < c.height; y += 156) {
      g.fillStyle = r.choice(['#eac194', '#dcb282', '#cca272', '#d4a77b', '#cfa578'])
      g.fillRect(x, y, 17.48, 155)
      for (let j = 0; j < 27; j++) {
        g.fillStyle = j % 2 ? '#67401e13' : '#f8eec11f'
        g.fillRect(x + r.rng() * 16, y + r.rng() * 114, .8, r.rng() * 40)
      }
    }
  }
  g.fillStyle = '#49695d'
  g.fillRect(c.width / 2 - 147, 3.62 * px, 294, c.height - 3.62 * px)
  for (let i = 0; i < 45000; i++) {
    g.fillStyle = i % 2 ? '#23342b36' : '#d8cc9f22'
    g.fillRect(c.width / 2 - 145 + 290 * r.rng(), 3.64 * px + r.rng() * c.height, 1, 1.8)
  }
  for (const s of sides) {
    g.fillStyle = '#c8a367'
    for (const x of [129, 135]) g.fillRect(c.width / 2 + s * x, 3.62 * px, x === 129 ? 1 : 3, c.height)
  }
  g.save()
  g.filter = 'blur(13px)'
  g.fillStyle = '#ffffd876'
  for (let i = -2; i <= 2; i++) {
    g.beginPath()
    g.moveTo(c.width / 2 + i * 67 - 31, 2)
    g.lineTo(c.width / 2 + i * 67 + 31, 2)
    g.lineTo(c.width / 2 + i * 72 + 146, 632)
    g.lineTo(c.width / 2 + i * 72 + 87, 632)
    g.fill()
  }
  for (const s of sides) for (const bay of [-5.85, 0, 5.85]) for (let j = -2; j <= 2; j++) {
    g.fillRect(s < 0 ? 0 : c.width - 402, (9 + bay + j * .77) * px, 402, 61)
  }
  g.restore()
  g.shadowOffsetX = 2 * c.width
  g.fillStyle = '#251407'
  const edge: Obstacle[] = [{x: 8, z: 0, w: .18, d: 18}, {x: -8, z: 0, w: .18, d: 18},
    {x: 0, z: 9, w: 16, d: .18}, {x: 0, z: -9, w: 16, d: .18}]
  for (const { x, z, w, d } of [...edge, ...r.obstacles]) {
    const broad = d > 1 && w > 1
    for (let k = 0; k < 2; k++) {
      g.shadowColor = broad ? '#23160967' : k ? '#2716098c' : '#271609a1'
      g.shadowBlur = broad ? 49 : k ? 13 : 51
      g.fillRect((x - w / 2 - 24) * px, (9 + z - d / 2) * px, w * px, d * px)
    }
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  const floor = new T.Mesh(new T.PlaneGeometry(16.01, 18.01).rotateX(-pi / 2),
    new T.MeshStandardMaterial({ map: tex, roughness: .69 }))
  floor.receiveShadow = true
  r.scene.add(floor)
}

export function buildLibrary(scene: T.Scene): Obstacle[] {
  const roomKit = new Interior(0)
  roomKit.scene = scene
  artwork(roomKit)
  room(roomKit)
  reading(roomKit)
  parquet(roomKit)
  return roomKit.finish().obstacles
}
