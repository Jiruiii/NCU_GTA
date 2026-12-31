import * as THREE from 'three'

// The same signs, storefront interiors and window details are shared by every
// block. All dimensions below are in atlas pixels, from the top left corner.
export type Tile = [x: number, y: number, width: number, height: number]
export const AW = 4096, AH = 2048
export const shopTile = (n: number): Tile => [n % 8 * 512 + 4, (n >> 3) * 256 + 4, 408, 84]
export const doorTile = (n: number): Tile => [n % 8 * 512 + 4, (n >> 3) * 256 + 92, 408, 160]
export const bladeTile = (n: number): Tile => [n % 8 * 512 + 416, (n >> 3) * 256 + 4, 92, 248]
export const paneTile = (n: number): Tile => [n * 256 + 4, 1540, 248, 248]
export const posterTile: Tile = [2052, 1540, 248, 248]
export const decalTile = (n:number): Tile => [2308 + n*64, 1540, 56, 141]
export const warningTile: Tile = [2308, 1690, 248, 98]
export const wallTile = (n: number): Tile => [n * 512 + 4, 1796, 504, 248]
export const acTile: Tile = [2052, 1796, 376, 248]
export const gateTile: Tile = [2440, 1796, 304, 248]
export const openTile = (warm:boolean):Tile => [2752, warm?1924:1796, 196, 120]
export const menuTile: Tile = [2956, 1796, 148, 248]
export const glintTile: Tile = [3120, 1796, 248, 248]
export const dotTile: Tile = [3392, 1796, 24, 24]
export const lanternTile: Tile = [3432, 1796, 144, 248]
export const archTile: Tile = [3588, 1796, 504, 248]

// Brand, projecting placard, trade line, paint, tube colour, window treatment.
type Shop = [string, string, string, string, string, 'repair'|'food'|'tea'|'mart'|'service'|'fun'|'warehouse']
export const shops: Shop[] = [
  ['阿昌機車行', '機車行', 'A-CHANG   •   快速保養   道路救援', '#c92e2c', '#fff3cd', 'repair'],
  ['小林鹽酥雞', '鹽酥雞', '九層塔 ‧ 雞排 ‧ 甜不辣', '#ffba35', '#6c1425', 'food'],
  ['橘町茶事', '手搖茶', 'ORANGE   TEA   CLUB', '#17655e', '#ffefaf', 'tea'],
  ['二手電子商場', '電子城', 'DIGI  2ND   /   電腦・零件・維修', '#202951', '#56fff3', 'repair'],
  ['南區倉庫', '貨運', 'SOUTH  LINE   /   24H  DELIVERY', '#1c5888', '#ffdf74', 'warehouse'],
  ['中大影印社', '影印', '講義裝訂 ‧ 海報大圖輸出', '#f0d8af', '#7c2427', 'service'],
  ['六點半早餐', '早餐店', '手工粉漿蛋餅 ‧ 豆漿紅茶', '#ff8444', '#402431', 'food'],
  ['山嵐咖啡', '咖啡', 'MOUNTAIN   ROASTERS', '#1a383d', '#ffe3aa', 'tea'],
  ['旺角牛肉麵', '牛肉麵', '紅燒半筋半肉 ‧ 手工水餃', '#ae2332', '#fff6ba', 'food'],
  ['一心藥局', '藥局', 'PHARMACY  +  健保特約', '#007e73', '#f8ffde', 'mart'],
  ['鄰家便利店', '便利店', 'HELLO  MART     24 HRS', '#ffefca', '#00796f', 'mart'],
  ['銀河遊戲廳', '電玩', 'GALAXY   ARCADE    •    B1', '#52266b', '#ff91de', 'fun'],
  ['壢新眼鏡', '眼鏡', 'OPTICAL    /    專業驗光', '#1e445a', '#d8fbff', 'service'],
  ['桃仔炸物', '炸雞排', 'TAO   FRIED   CHICKEN', '#ffc63c', '#9b202a', 'food'],
  ['貳樓理髮', '理髮', 'BARBER  CLUB    /    2F', '#235373', '#fff3d8', 'service'],
  ['聽雨唱片', '唱片', 'TINY   RECORDS   •   1997', '#342347', '#ffc2b3', 'fun'],
  ['龍記滷肉飯', '滷肉飯', '古早味 ‧ 焢肉 ‧ 虱目魚', '#751e24', '#ffd17b', 'food'],
  ['壢山大旅社', '大旅社', 'HOTEL    LI-SHAN    3F', '#942957', '#ffe387', 'service'],
  ['四季水果行', '水果', 'SEASONS   FRUIT   MARKET', '#417d41', '#ffffb3', 'mart'],
  ['心電感應', '卡拉OK', 'K T V    •    量販式歡唱', '#392459', '#fd67af', 'fun'],
  ['小日子花店', '花店', 'PETAL   /   FLORIST', '#ffbfb3', '#174e51', 'tea'],
  ['中平書局', '書局', '文具 ‧ 禮品 ‧ 圖書', '#236691', '#ffefcc', 'mart'],
  ['新時代通訊', '通訊', 'MOBILE   LAB     手機快修', '#093e6d', '#9efff2', 'repair'],
  ['阿霞餛飩麵', '餛飩麵', '客家小炒 ‧ 粄條 ‧ 米苔目', '#dd503c', '#fff2ca', 'food'],
  ['天晴自助洗', '洗衣', 'LAUNDRY    24 HOURS', '#8fdedd', '#12384b', 'service'],
  ['深夜豆花', '豆花', '花生 ‧ 芋圓 ‧ 黑糖剉冰', '#274559', '#ffbc92', 'tea'],
  ['麒麟五金', '五金', 'TOOLS   /   家庭生活百貨', '#dc432b', '#fff69e', 'mart'],
  ['金和鐘錶', '鐘錶', 'WATCHES    /    EST. 1988', '#1c3347', '#fcd385', 'service'],
  ['北方麵館', '水餃', '鍋貼 ‧ 酸辣湯 ‧ 炒手', '#f0ce94', '#9c362b', 'food'],
  ['原色照相館', '照相', 'COLOR    LAB    /    FILM', '#10685a', '#ffe8cf', 'service'],
  ['春水溫體牛', '牛肉湯', '每日現宰   本土黃牛', '#571e2c', '#ffa75c', 'food'],
  ['大吉彩券', '彩券', 'GOOD   LUCK   LOTTERY', '#fae358', '#b32837', 'service'],
  ['壢仔冰城', '剉冰', 'ICE     /     鮮果 ‧ 雪花冰', '#305990', '#aafff6', 'tea'],
  ['露台小酒館', '酒館', 'LUNE    BISTRO   •   2F', '#561a46', '#ff9c98', 'fun'],
  ['黑輪伯', '關東煮', '米血糕 ‧ 蘿蔔 ‧ 魚板', '#e7e1bf', '#9a251f', 'food'],
  ['太空網咖', '網咖', 'SPACE    /    GAMING   24H', '#20274b', '#8fcfff', 'fun'],
  ['阿梅蔥油餅', '蔥油餅', '現揉現煎 ‧ 加蛋加起司', '#bf3924', '#fff593', 'food'],
  ['海派熱炒', '熱炒', '生猛海鮮    平價快炒', '#0d5763', '#fff4c0', 'food'],
  ['大碗公麵線', '麵線', '蚵仔 ‧ 大腸 ‧ 肉羹', '#ffac46', '#73232e', 'food'],
  ['月台紅茶', '紅茶', 'SINCE   1977   •   古早味', '#992c33', '#fff0be', 'tea'],
  ['滿福甜甜圈', '甜甜圈', 'PUFF   DONUTS', '#e6818d', '#4f2039', 'tea'],
  ['大園建材', '建材行', '建築材料 ‧ 水電工程', '#337274', '#fff3be', 'warehouse'],
  ['玖壹車業', '車業', '91   GARAGE   /   本店附設保養廠', '#273854', '#f7ae4c', 'repair'],
  ['光明電器行', '電器', '冷氣 ‧ 冰箱 ‧ 洗衣機', '#254274', '#ffe6bb', 'repair'],
  ['霓虹撞球館', '撞球', 'BILLIARDS    /    3F', '#1a393b', '#8afeaa', 'fun'],
  ['轉角麵包店', '烘焙', 'BAKERY   /   每日出爐', '#ffce89', '#6a3327', 'tea'],
  ['日日便當', '便當', '招牌排骨飯 ‧ 雞腿飯', '#294453', '#fff7c7', 'food'],
  ['老闆搬家', '搬家', '專業搬運   /   貨車出租', '#c44026', '#fff6cc', 'warehouse'],
]

export function makeAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = AW
  canvas.height = AH
  const c = canvas.getContext('2d')!
  let state = 74911
  const rand = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296)
  const choose = <T>(a: T[]) => a[Math.floor(rand() * a.length)]
  const fill = (style: string|CanvasGradient, x: number, y: number, w: number, h: number) => {
    c.fillStyle = style
    c.fillRect(x, y, w, h)
  }
  const disc = (s: string, x:number, y:number, r:number) => {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fillStyle = s
    c.fill()
  }
  const vertical = (a: string, b: string, from: number, to: number) => {
    const grad = c.createLinearGradient(0, from, 0, to)
    grad.addColorStop(0, a)
    grad.addColorStop(1, b)
    return grad
  }
  function tile([x, y, w, h]: Tile, draw: (w: number, h: number) => void) {
    c.save()
    c.translate(x, y)
    c.beginPath()
    c.rect(0, 0, w, h)
    c.clip()
    draw(w, h)
    c.restore()
  }
  function type(txt:string, x:number, y:number, px:number, color:string, width:number, style=0) {
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    const face = ['"Noto Sans TC","Microsoft JhengHei",sans-serif', '"DFKai-SB","Noto Serif TC",serif', '"Noto Serif TC",serif', 'Arial,"Microsoft JhengHei",sans-serif'][style]
    c.font = '900 ' + px + 'px ' + face
    c.fillStyle = color
    if (px>=28) {
      c.lineJoin='round'
      c.lineWidth = style === 1 ? 1.65 : 1.15
      c.strokeStyle = color
      c.strokeText(txt, x, y, width)
    }
    c.fillText(txt, x, y, width)
  }
  const bright = (hex:string) => new THREE.Color(hex).getHSL({h:0,s:0,l:0}).l > 0.46
  const led = ['#ff684c', '#ffe798', '#a0f7ff', '#ff899c', '#fbffc7', '#d5e9ea']

  shops.forEach(([title, blade, sub, bg, fg, kind], n) => {
    const old = kind === 'food' || kind==='warehouse'
    const face = old ? (n % 2 ? 1 : 2) : n % 4 === 1 ? 2 : 0
    const lit = bright(bg) ? bg : fg
    const dark = lit === bg ? fg : bg
    tile(shopTile(n), (w,h) => {
      fill(bg,0,0,w,h)
      fill(vertical('#ffffff30','#00000022',0,h),0,0,w,h)
      if (n % 3 === 0) {
        for (let i=0;i<5;i++) {
          c.save()
          c.transform(1,0,-0.4,1,0,0)
          fill('#ffffff13', i*18+355,0,8,h)
          c.restore()
        }
      }
      if(n===10) {
        fill('#f3eedf',0,0,w,h)
        for(const x of [0,304]) {
          fill('#196d66',x,14,104,17)
          fill('#ef983d',x,35,104,5)
          fill('#205778',x,44,104,25)
        }
        type('鄰家便利店',204,35,35,'#125045',185)
        type('HELLO   MART     24H',204,63,14,'#205778',186,3)
        return
      }
      if(kind==='tea') {
        fill(bg,0,0,w,h)
        const letters=[...title].join('  ')
        type(letters,200,34,47,fg,270,n===25?1:2)
        type(sub,200,68,12,fg,219,3)
        fill('#b53725',352,16,23,49)
        type('中',364,29,18,'#fff0cb',19,2)
        type('壢',364,51,18,'#fff0cb',19,2)
        fill(fg,25,42,25,1)
        fill(fg,382,42,15,1)
        return
      }
      if(kind==='food'&&n%3!==0) {
        c.strokeStyle=fg
        c.lineWidth=1.25
        c.strokeRect(5,5,w-10,h-10)
        fill(fg,11,10,38,h-20)
        type('招',30,27,25,bg,32,1)
        type('牌',30,56,25,bg,32,1)
        type([...title].join(' '),230,32,54,'#231b243f',326,1)
        type([...title].join(' '),228,30,54,fg,326,1)
        type(sub,230,67,16,fg,321,3)
        return
      }
      if(kind==='fun') {
        c.lineWidth=1
        c.strokeStyle=fg
        c.strokeRect(6,6,w-12,h-12)
        c.shadowColor=fg
        c.shadowBlur=6
        type([...title].join(' '),166,42,44,fg,287)
        c.shadowBlur=0
        fill(fg,322,16,1,52)
        type(n===19?'KTV':n===33?'BAR':n===11?'B1':'2F',363,41,26,fg,65,3)
        return
      }
      if(n===5 || n===21 || n===22 || n===26 || n===31) {
        fill(fg,0,56,w,28)
        type([...title].join(' '),205,29,48,fg,346,0)
        type(sub,204,70,20,bg,358)
        return
      }
      for (const y of [3,h-6]) fill(fg,0,y,w,n%2?1:3)
      disc(fg,46,42,31)
      disc(bg,46,42,29)
      if (kind==='repair' && n!==43) {
        for (let i=0; i<10; i++) {
          c.save()
          c.translate(46,42)
          c.rotate(i*Math.PI/5)
          fill(fg,-4,-26,8,11)
          c.restore()
        }
        disc(fg,46,42,21)
        disc(bg,46,42,15)
        type(n===0?'昌':n===42?'玖':'電',46,43,22,fg,30)
      } else if (kind==='mart' && n===9) {
        fill(fg,39,21,14,42)
        fill(fg,25,35,42,14)
      } else {
        type(title[0],46,43,43,fg,50,old?1:face)
      }
      const headline = [...title].join(title.length < 6 ? ' ' : '')
      type(headline,242,34,49,'#15172b61',302,face)
      type(headline,240,32,49,fg,302,face)
      type(sub,240,68,14,fg,303,3)
    })
    tile(bladeTile(n),(w,h) => {
      fill(dark,0,0,w,h)
      fill(vertical('#f7ffff20','#00000040',0,h),0,0,w,h)
      c.lineWidth = 2
      c.strokeStyle = lit
      c.strokeRect(4,4,w-8,h-8)
      if (n===9) {
        fill(lit,10,8,72,69)
        fill(dark,38,18,16,47)
        fill(dark,22,34,48,16)
        type('藥',46,122,73,lit,78)
        type('局',46,199,73,lit,78)
        return
      } else if(n===10) {
        fill('#ebebd9',0,0,w,h)
        fill('#196d66',0,9,w,24)
        fill('#ef983d',0,36,w,6)
        fill('#205778',0,45,w,13)
        type('便',46,91,56,dark,77)
        type('利',46,145,56,dark,77)
        type('店',46,199,56,dark,77)
        fill('#205778',0,232,w,10)
        return
      } else if (n % 3 === 0) {
        fill(lit,9,10,w-18,25)
        type(n===0?'阿 昌':title.slice(0,2),46,23,19,dark,72)
      } else {
        for (let i=0; i<5; i++) disc(lit,16+i*15,18,2.6)
      }
      const chars = blade.endsWith('OK') ? ['卡','拉','OK'] : [...blade]
      const dy = 181/chars.length
      c.shadowColor=lit
      c.shadowBlur=4.7
      chars.forEach((char,i)=>type(char,46,38+dy*(i+.5),Math.min(66,dy*.92),lit,72,face))
      c.shadowBlur=0
      if(n%2===0) {
        for(let i=0;i<4;i++) fill(lit,15+i*5,220+4*i,62-i*10,2.5)
      } else fill(lit,15,228,62,3)
    })
    tile(doorTile(n),(w,h) => {
      // Draw depth into the rooms behind the separately modelled mullions.
      const top = kind==='fun' ? '#2a224a' : kind==='mart' ? '#61747a' : kind==='repair' ? '#2e3947' : '#623c36'
      const light = kind==='fun' ? lit : kind==='mart' || kind==='repair' ? '#c3f6ff' : '#ffdd98'
      fill(vertical(top,'#18202a',0,142),0,0,w,h)
      fill(vertical('#33404c',top,116,h),0,116,w,44)
      for(let i=0;i<5;i++){
        fill('#00000046',i*87,25,76,88)
        fill(light,i*85+3,15,56,2)
      }
      if(kind==='repair'||kind==='mart'||kind==='tea'){
        for(let j=0;j<5;j++){
          const y=46+j*18
          fill(vertical('#0e1219','#56606c',y-17,y),0,y-17,w,18)
          for(let i=0;i<54;i++) {
            if (rand()<.055 || i>22 && i<30 && kind!=='mart') continue
            const x=3+i*7.42
            const r=6+rand()*8
            const color=choose(led), b=4+rand()*2.74
            fill(color,x,y-r,b,r)
            if(i%5<3) fill('#dfdaba',x+b*.28,y-r-2,b*.49,2)
            fill('#1c263775',x,y-r*.74,b,3)
            fill('#f2f7dd',x+b*.12,y-r*.62,b*.59,1)
            fill('#ffffff35',x+b*.25,y-r,.83,r)
            fill('#0508104a',x+b*.73,y-r,b*.27,r)
          }
          fill('#181c27',0,y,w,3)
          fill('#b9bfc0',0,y,w,1)
          for(let i=0;i<15;i++) fill('#ffdc8e',3+i*27.3,y,9,2)
        }
      }
      if(n===0||n===42) {
        for(let i=0;i<4;i++){
          disc('#111c27',42+92*i,53,29)
          disc('#4d5360',42+92*i,53,19)
          disc('#15212e',42+92*i,53,16)
        }
        fill(bg,178,89,187,44)
        for(let i=0;i<4;i++) fill('#301c2a',184,93+i*10,174,4)
        type('換機油',88,107,24,'#ffda73',120)
      } else if(n===24) {
        for(let i=0;i<6;i++){
          fill('#c4d1cd',i*66+9,50,62,78)
          disc('#415666',i*66+40,91,25)
          disc('#152738',i*66+40,91,17)
          fill('#ef514a',i*66+18,57,14,5)
        }
      } else if(kind==='food'||kind==='tea') {
        for(let j=0;j<8;j++){
          fill('#e7c596',18+j*48,34,39,31)
          const menu = choose(['#be4d31','#95604a','#813f30'])
          const mx = 37+j*48
          if(kind==='tea') {
            fill('#342e39',mx+3,33,2,15)
            fill(menu,mx-5,39,10,15)
            fill('#fff1ce',mx-7,38,14,2)
            fill('#351e30',mx-4,50,8,3)
          } else {
            disc(menu,mx,45,8)
            disc('#fcd8a1',mx,45,6)
            fill('#558055',mx-4,42,5,3)
            fill('#9d4228',mx+1,44,4,4)
          }
          fill('#792531',25+j*48,57,25,3)
        }
        fill('#211f26',30,96,290,33)
        fill('#b57242',22,95,303,4)
        for(let j=0;j<6;j++) {
          const xx=31+49*j
          if (kind==='tea') {
            fill('#196466',xx-9,100,52,28)
            fill('#cea984',xx,81,9,14)
            fill('#fddaba',xx+10,79,9,16)
            fill('#9e6641',xx+21,81,9,14)
          } else {
            fill('#482c28',xx,111,23,32)
            fill('#d04c41',xx-3,109,29,6)
            fill('#fcd6a3',xx+2,83,10,11)
          }
        }
      } else if(kind==='fun'||kind==='service'||n===3) {
        for(let i=0;i<4;i++){
          const x=i*100+12
          fill('#131625',x,55,76,48)
          fill(vertical(lit,top,59,91),x+4,59,68,37)
          fill('#171927',x-5,103,87,12)
          fill('#303146',x+12,93,38,48)
        }
        fill(lit,12,40,w-24,2)
      }
      fill('#09182f53',0,0,w,h)
      c.save()
      c.transform(1,0,-.56,1,0,0)
      for(const x of [45,172,336,405]) {
        fill('#b7e8ff13',x,0,26,h)
        fill('#c8e8ff13',x+30,0,8,h)
      }
      c.restore()
      fill(vertical('#090e1cbd','#0a122800',0,34),0,0,w,34)
      fill(vertical('#15132000','#0b131ba5',126,h),0,126,w,h-126)
      if(n%3===0&&n!==0&&n!==42){
        fill('#f6dfb6',333,43,49,59)
        fill(bg,335,45,45,20)
        type('優惠',357,56,17,fg,45)
        type('特價',357,84,20,'#d23433',43)
      }
      for(let i=0;i<4;i++) fill(light,i*101+20,10,66,2)
    })
  })

  for(let n=0;n<16;n++) {
    if(n===8||n===9) continue
    tile(paneTile(n),(w,h) => {
      const lit = n>9
      const tint = choose(['#698ca1','#69829c','#55778b','#708594','#606d85'])
      const color = lit ? choose(['#fec076','#ffcc95','#ffe197','#aadfe7','#ffc18d']) : tint
      fill(vertical(lit?color:'#202f45',lit?'#835844':'#344756',0,h),0,0,w,h)
      if(!lit){
        fill(vertical(color,'#293a4d',8,h),12,10,w-24,h-23)
        for(let i=0;i<10;i++) {
          const r = 13+rand()*64
          fill('#25364865',i*28,h-r,28,r)
        }
        for(let i=0;i<2;i++) {
          c.save()
          c.transform(1,0,-.4,1,0,0)
          fill('#d7e5ff15',54+146*i,0,44,h)
          fill('#d7e5ff1c',112+146*i,0,13,h)
          c.restore()
        }
      } else {
        for(let i=0;i<5;i++) fill('#ffecb025',28+27*i,19,14,195)
        fill('#34324480',37,183,67,39)
        fill('#180f2560',146,144,73,86)
      }
      if (n%4===1) {
        for(let j=0;j<21;j++) fill('#0e1e3170',14,22+9*j,w-28,3)
      } else if(n%4===0||lit) {
        for(let j=0;j<6;j++) {
          const f = 0.15+rand()*0.2
          fill('rgba(221,200,191,'+f+')',18+10*j,15,10,h-37)
          fill('rgba(221,200,191,'+f+')',w-28-10*j,15,10,h-37)
        }
      }
      for(const x of [0,121,236]) {
        fill('#1d2934',x,0,x===121?7:12,h)
        fill('#bbc5c698',x+2,0,2,h)
      }
      for(const y of [0,237]) fill('#283847',0,y,w,11)
      if(n%3===0) fill('#263545',0,64,w,8)
      if(n===2||n===7||n===14){
        for(let x=15;x<w;x+=23) fill('#202831',x,0,4,h)
        for(let y=22;y<h;y+=66) fill('#293340',0,y,w,3)
      }
      fill(vertical('#0d1a2b72','#0c142700',10,65),0,0,w,67)
      fill('#aaaeba',3,h-4,w-6,4)
    })
  }
  tile(posterTile,(w,h)=>{
    // Screen-printed apartment advertisement on an old PVC tarpaulin.
    fill('#e5dfcd',0,0,w,h)
    fill('#af3029',0,0,w,56)
    type('中大商圈',124,30,44,'#fff5de',222)
    type('套房出租',124,101,60,'#a32324',234)
    fill('#29495a',9,139,230,2)
    type('近校門  •  可開伙',124,164,28,'#1b354c',220)
    fill('#2b4257',0,187,w,61)
    type('一樓洽詢',124,216,41,'#f4db9a',187)
    for(const x of [5,w-5]) for(const y of [5,h/2,h-5]){
      disc('#c4b8a0',x,y,3)
      disc('#4b4131',x,y,1.6)
    }
    for(let j=0;j<16;j++) {
      const x=rand()*w
      fill(vertical('#3e352724','#3e352700',0,rand()*h),x,0,rand()*6,h)
    }
  })
  for(let i=0;i<4;i++) tile(decalTile(i),(w,h)=>{
    fill(['#ecbd47','#e5e2c9','#bb3238','#21555d'][i],0,0,w,h)
    const color = ['#9e2a21','#284869','#fffad2','#f8edbb'][i]
    c.strokeStyle=color
    c.lineWidth=2
    c.strokeRect(4,4,w-8,h-8)
    const txt=['徵人','租屋','外帶','快修'][i]
    type(txt[0],28,40,44,color,43)
    type(txt[1],28,95,44,color,43)
    fill(color,10,122,36,4)
  })
  tile(warningTile,(w,h)=>{
    fill('#232d3d',0,0,w,h)
    for(let y of [0,h-15]){
      c.save()
      c.translate(0,y)
      c.transform(1,0,-.6,1,0,0)
      for(let i=0;i<11;i++) fill('#ffb638',i*25,0,13,15)
      c.restore()
    }
    type('裝卸貨區',124,47,52,'#ffcc4e',226)
  })
  for (let i=0;i<4;i++) tile(wallTile(i),(w,h)=>{
    fill('#f4f4f4',0,0,w,h)
    const sw = [16,25,12,8][i], sh=[8,25,24,8][i]
    for(let j=0;j<h;j+=sh) {
      for(let k=0;k<w;k+=sw){
        const x=k-(i===0 && j/sh%2 ? sw*.5:0)
        fill('rgba(53,59,64,'+rand()*.095+')',x,j,sw,sh)
        fill('#3f485620',x,j,1,sh)
      }
      fill('#3f485626',0,j,w,1)
    }
    for(let j=0;j<35;j++){
      const x=rand()*w, size=rand()*8
      fill(vertical('#22273730','#20273400',0,65),x,0,size,65)
    }
    fill(vertical('#181b2d59','#181b2d00',0,52),0,0,w,53)
    fill(vertical('#1f233400','#181b2d39',h-36,h),0,h-36,w,36)
    for(const x of [0,w-8]) fill('#3e414929',x,0,8,h)
  })
  tile(acTile,(w,h)=>{
    fill('#e1dfd3',0,0,w,h)
    disc('#3b4450',129,124,114)
    disc('#1e2f3a',129,124,108)
    for(let i=0;i<6;i++) {
      c.save()
      c.translate(129,124)
      c.rotate(i*Math.PI/3)
      fill('#768387',-10,13,32,87)
      c.restore()
    }
    disc('#c2c3bf',129,124,22)
    for(let i=0;i<13;i++){
      c.strokeStyle='#b1b5b8'
      c.lineWidth=2.2
      c.beginPath()
      c.arc(129,124,25+i*7,0,Math.PI*2)
      c.stroke()
    }
    fill('#afafa6',251,0,3,h)
    fill('#355975',275,30,84,21)
    for(let j=0;j<9;j++) fill('#94979a',270,155+j*8,89,4)
  })
  tile(gateTile,(w,h)=>{
    fill(vertical('#a3afb1','#768591',0,h),0,0,w,h)
    for(let i=0;i<27;i++){
      fill('#47576a',0,i*10,w,2)
      fill('#b8c3c8',0,i*10+2,w,2)
    }
    fill(vertical('#0710205a','#09142100',0,71),0,0,w,h)
    fill('#2c3742',0,h-9,w,9)
    fill('#334355',w/2-12,h-32,24,9)
  })
  for(const warm of [false,true]) tile(openTile(warm),(w,h)=>{
    const edge=warm?'#ff8d53':'#33dbba',letter=warm?'#ffe799':'#bdfde6'
    fill(warm?'#2b1011':'#09211f',0,0,w,h)
    c.shadowBlur=7
    c.shadowColor=edge
    c.strokeStyle=edge
    c.lineWidth=3.5
    c.beginPath()
    c.roundRect(9,9,w-18,h-18,11)
    c.stroke()
    type('營業中',w/2,46,48,letter,154)
    type('O P E N',w/2,88,25,edge,109,3)
    for(const x of [33,w-33]) disc(edge,x,88,4)
  })
  tile(menuTile,(w,h)=>{
    fill('#1c3431',0,0,w,h)
    c.strokeStyle='#f3dcaa'
    c.lineWidth=3
    c.strokeRect(7,7,w-14,h-14)
    type('今日特餐',74,38,28,'#ffdc96',112,1)
    for(let i=0;i<5;i++) {
      type(['雞排飯','滷肉飯','炒麵','紅茶','豆漿'][i],52,81+i*25,18,'#ffedc3',72)
      type(['85','45','60','20','25'][i],112,81+i*25,19,'#ffab76',42)
    }
    type('歡迎光臨',74,218,21,'#ffcf84',119,1)
  })
  tile(glintTile,(w,h)=>{
    const r = c.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2)
    r.addColorStop(0,'white')
    r.addColorStop(.25,'#ffffff9c')
    r.addColorStop(.6,'#ffffff32')
    r.addColorStop(1,'#ffffff00')
    fill(r,0,0,w,h)
  })
  tile(dotTile,(w,h)=>fill('#fff',0,0,w,h))
  tile(lanternTile,(w,h)=>{
    fill('#fb4821',0,0,w,h)
    for(let i=0;i<17;i++) fill('#c73422',0,i*16,w,3)
    type('食',72,122,122,'#fff2d8',123,1)
  })
  tile(archTile,(w,h)=>{
    fill('#421e39',0,0,w,h)
    fill('#a82d38',6,6,w-12,h-12)
    fill('#451628',11,11,w-22,h-22)
    for(let i=0;i<24;i++){
      disc('#ffe494',22+i*20,21,4)
      disc('#ffe494',22+i*20,h-21,4)
    }
    c.shadowColor='#ff792e'
    c.shadowBlur=12
    type('中壢夜市',252,113,117,'#ffeba1',461,1)
    type('Z H O N G L I    N I G H T   M A R K E T',252,198,23,'#ffb575',449,3)
    c.shadowBlur=0
  })
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

