import * as T from 'three'
import { Interior, type Obstacle, tau, black, iron, steel, cream } from './interiorsKit'
import { ambientTexture, leafTexture } from './streetsFoliage'

const ink = 0x202932, slate = 0x46525d, wall = 0xf6ead6, white = 0xeeeae1, oak = 0xc48c57
const blue = 0x285769, teal = 0x237873, brass = 0xe6ac5c, charcoal = 0x141b21
const sides = [-1, 1]
const fonts = '"Microsoft JhengHei","Noto Sans TC",sans-serif'
const covers = [0x284961, 0xc88d49, 0x1c736f, 0x993e30, 0x968c78, 0x6c8190, 0xe4d6b6]
const notes = [0xffc069, 0xffe796, 0xf1998d, 0x85cebb]

class Lab extends Interior {
  private shadows:T.Matrix4[]=[]
  contact(x:number,y:number,z:number,w:number,d:number) {
    this.shadows.push(new T.Matrix4().makeScale(w,1,d).setPosition(...this.world(x,y+.002,z)))
  }
  finish() {
    const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({map:ambientTexture(),transparent:true,opacity:.55,depthWrite:false}),this.shadows.length)
    this.shadows.forEach((m,i)=>shadows.setMatrixAt(i,m))
    this.scene.add(shadows)
    return super.finish()
  }
}

/** Original screen art. The program, planning board and demo all describe
 * a student visualisation of paths between buildings on the campus. */
function screens(r: Lab) {
  r.tile('editor', 1056, 594, (g, w, h) => {
    g.textAlign = 'left'
    const rect = (x:number, y:number, w:number, h:number, c:string) => {
      g.fillStyle = c
      g.fillRect(x,y,w,h)
    }
    const text = (s:string, x:number, y:number, c:string, size=17) => {
      g.fillStyle = c
      g.font = size + 'px Consolas, monospace,' + fonts
      g.fillText(s,x,y)
    }
    rect(0,0,w,h,'#131e2f')
    rect(0,0,202,h,'#1b2939')
    rect(0,0,w,37,'#293d52')
    for (const [i,c] of ['#fa8471','#ffd481','#7ad9bc'].entries()) {
      g.fillStyle = c
      g.beginPath()
      g.arc(22 + i*20, 19, 6, 0, tau)
      g.fill()
    }
    text('工程五館   /   松濤地圖   /   src   /   route.ts',280,19,'#c7d7e8')
    text('NCU  •  CAMPUS',22,69,'#7ee4db',18)
    rect(0,209,202,28,'#314762')
    const file = ['⌄  src', '   ◇  app.ts', '   ◇  camera.ts', '   ◇  map.ts', '   ◇  route.ts', '   ◇  render.ts', '›  assets', '›  tests', '   ▤  README.md']
    file.forEach((s,i) => text(s,21,105+i*29,i===4?'#faffff':'#b1c7de'))
    rect(202,37,166,38,'#22364b')
    rect(202,37,166,3,'#6ad2ce')
    text('TS  route.ts   ×',219,56,'#97ebe0',16)
    text('TS  map.ts',395,56,'#839cb4',16)
    const lines = [
      '// 由校門出發，畫出到資工系的路線',
      'import { graph, drawPath } from "./map"',
      '',
      'export function routeToLab() {',
      '  const start = graph.node("正門圓環")',
      '  const goal  = graph.node("工程五館")',
      '  const path  = graph.shortestPath(start, goal)',
      '',
      '  for (const segment of path) {',
      '    drawPath(segment, "#70ebd1")',
      '  }',
      '  return path.length',
      '}'
    ]
    rect(203,263,853,27,'#233748')
    lines.forEach((s,i) => {
      const y=94+i*26
      text(String(i+1).padStart(2),221,y,'#65809a')
      let x=271
      for(const tok of s.split(/("[^"]*"|\s+|[(),.{}])/)) {
        const col=i===0?'#74b69b':/^(import|from|export|function|for|of|const|return)$/.test(tok)?'#dc94ef':
          tok.startsWith('"')?'#ecd184':/routeToLab|shortestPath|drawPath|node/.test(tok)?'#73d6fe':'#d5e8f7'
        text(tok,x,y,col,20)
        x+=g.measureText(tok).width
      }
    })
    for(let i=0;i<67;i++) rect(959+r.rng()*32,91+i*3,11+r.rng()*30,1.65,i%3?'#4c6c89':'#907492')
    rect(203,432,w,4,'#344759')
    text('終端機       輸出       測試',226,456,'#c3dbeb',16)
    text('> npm run test',226,489,'#c2deee',18)
    text('✓  pathfinding    12 passed     38 ms',226,518,'#71e4c8',18)
    text('✓  build complete',226,546,'#71e4c8',18)
    rect(0,564,w,30,'#17677c')
    text('⑂  main      CSIE    /    專題實作',16,580,'#e4fafa',16)
    text('Ln 7, Col 44      UTF-8     TypeScript',698,580,'#e4fafa',15)
  })

  r.tile('paths', 912, 513, (g, w, h) => {
    g.fillStyle='#12333f'
    g.fillRect(0,0,w,h)
    for(let i=0;i<34;i++){
      g.fillStyle='#1d4551'
      g.fillRect(i*28,0,1,h)
      g.fillRect(0,i*28,w,1)
    }
    g.textAlign='left'
    r.text(g,'校園路徑視覺化',42,52,650,40,'#fff0cd')
    r.text(g,'NCU    /    CAMPUS GRAPH    •    03',43,95,430,19,'#74d5c6')
    g.lineWidth=3
    for(let i=0;i<9;i++)for(let j=0;j<5;j++){
      const x=56+i*72,y=141+j*67
      g.fillStyle=i===6&&j===2?'#629a9c':'#396674'
      g.fillRect(x+12,y+12,25+r.rng()*26,32+r.rng()*12)
      g.strokeStyle='#8ba0a2'
      g.beginPath()
      g.moveTo(x,y+67);g.lineTo(x,y);g.lineTo(x+72,y);g.stroke()
    }
    const route=[[1,4],[2,4],[2,3],[4,3],[4,1],[7,1],[7,0],[8,0]]
    g.lineWidth=7
    g.strokeStyle='#7dffe3'
    g.beginPath()
    route.forEach(([x,y])=>g.lineTo(56+x*72,141+y*67))
    g.stroke()
    for(const [x,y] of route){
      g.fillStyle='#ffd472';g.beginPath();g.arc(56+x*72,141+y*67,9,0,tau);g.fill()
    }
    for(const [i,s] of ['正門圓環','總圖書館','大禮堂','工程五館'].entries()){
      g.fillStyle=i===3?'#ffe794':'#7fe4d0'
      g.fillRect(743,163+i*82,13,13)
      r.text(g,s,770,169+i*82,125,23,'#eef7f3')
    }
  })
  r.tile('whiteboard',1152,386,(g,w,h)=>{
    g.fillStyle='#f1f1e6';g.fillRect(0,0,w,h)
    g.textAlign='left'
    g.font='bold 41px DFKai-SB, KaiTi,'+fonts
    g.fillStyle='#233855';g.fillText('期末專題   /   最短路徑',51,52)
    g.fillStyle='#345977'
    g.font='30px DFKai-SB, KaiTi,'+fonts
    g.fillText('1. 建立校園節點',58,142)
    g.fillText('2. 比較搜尋時間',58,201)
    g.fillText('3. 路線動畫 & 測試',58,260)
    g.fillStyle='#a24c46';g.fillText('週五  16:00   Demo !',55,333)
    g.strokeStyle='#ab4d42';g.lineWidth=4
    g.beginPath();g.moveTo(53,85);g.lineTo(526,81);g.stroke()
    const nodes=[[485,211],[616,133],[639,292],[813,115],[857,249],[1050,180]]
    for(const [a,b,cost] of [[0,1,3],[0,2,7],[1,2,2],[1,3,7],[2,4,3],[3,4,5],[3,5,6],[4,5,2]]){
      const [x,y]=nodes[a],[u,v]=nodes[b]
      g.strokeStyle=cost>3?'#465c77':'#be5d56'
      g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
      g.fillStyle='#263849';g.fillText(String(cost),(x+u)/2+5,(v+y)/2-13)
    }
    nodes.forEach(([x,y],i)=>{
      g.strokeStyle='#205668';g.fillStyle='#e1f1ed'
      g.beginPath();g.ellipse(x,y,34,33,.15*i,0,tau);g.fill();g.stroke()
      g.fillStyle='#205668';g.fillText('ABCDEF'[i],x-9,y+1)
    })
  })
  r.tile('board',824,462,(g,w,h)=>{
    g.fillStyle='#aa714a';g.fillRect(0,0,w,h)
    for(let i=0;i<3100;i++){
      g.fillStyle=r.rng()<.5?'#46291d28':'#ffe3be39'
      g.fillRect(r.rng()*w,r.rng()*h,1+r.rng()*5,1+r.rng()*3)
    }
    const memos=['專題發表','實驗室值日','系學會','校園徵才','論文導讀','讀書會','借用登記','期末聚餐']
    memos.forEach((name,i)=>{
      g.save();g.translate(108+i%4*201,118+Math.floor(i/4)*219);g.rotate((r.rng()-.5)*.16)
      const dark=i===0||i===5
      g.fillStyle='#38271744';g.fillRect(-77,-88,167,199)
      g.fillStyle=dark?'#21485e':i%3?'#f5efe3':'#ffd494';g.fillRect(-81,-94,163,196)
      r.text(g,name,0,-51,138,25,dark?'#ffe498':'#234352')
      for(let j=0;j<8;j++){
        g.fillStyle=dark?'#96bec5':'#6b7176'
        g.fillRect(-63,-17+j*12,65+r.rng()*59,2.4)
      }
      g.fillStyle=i%2?'#da563e':'#358581';g.beginPath();g.arc(0,-82,7,0,tau);g.fill()
      g.restore()
    })
  })
}

function labels(r: Lab) {
  r.tile('lab',1320,164,(g,w,h)=>{
    g.fillStyle='#123e47';g.fillRect(0,0,w,h)
    g.fillStyle='#e3b461';g.fillRect(0,0,18,h);g.fillRect(328,27,3,109)
    r.text(g,'NCU',172,61,248,71,'#fff4d7',800)
    r.text(g,'C  S  I  E',171,121,228,34,'#acd8d1')
    r.text(g,'資 訊 工 程 學 系　專 題 實 驗 室',829,60,917,63,'#f8efdc')
    r.text(g,'DEPARTMENT OF COMPUTER SCIENCE  &  INFORMATION ENGINEERING',825,122,914,25,'#b0e2db')
  })
  r.tile('door',624,164,(g,w,h)=>{
    g.fillStyle='#184f57';g.fillRect(0,0,w,h)
    r.text(g,'工程五館　專題教室',312,60,577,57,'#fff2cf')
    r.text(g,'CSIE   /   PROJECT LAB',312,123,523,31,'#98d4c5')
  })
  r.tile('console',640,360,(g,w,h)=>{
    g.fillStyle='#1e252a';g.fillRect(0,0,w,h)
    g.fillStyle='#40555d';g.fillRect(0,0,w,36)
    g.textAlign='left'
    r.text(g,'松濤地圖    /    編譯紀錄',21,19,507,20,'#eff7ee')
    for(let j=0;j<13;j++) {
      const y=52+j*23
      g.fillStyle=j%3?'#64cba7':'#f3b463'
      g.fillRect(22,y,56,8)
      g.fillStyle='#96a7af'
      g.fillRect(92,y,59+r.rng()*205,8)
      if(j%2)g.fillRect(316,y,52+r.rng()*180,8)
    }
  })
  r.tile('poster',420,530,(g,w,h)=>{
    g.fillStyle='#183146';g.fillRect(0,0,w,h)
    g.lineWidth=4
    for(let i=0;i<21;i++){
      g.strokeStyle=i%4?'#529993':'#edb770'
      g.beginPath();g.ellipse(182,319,86,176,i*.12,0,tau);g.stroke()
    }
    r.text(g,'資工專題展',w/2,62,362,59,'#ffedc7')
    r.text(g,'CSIE    /    PROJECT SHOWCASE',w/2,115,361,20,'#d0e5dc')
    r.text(g,'工程五館     •     歡迎參觀',w/2,488,344,27,'#ffdf9e')
  })
  r.tile('notes',410,534,(g,w,h)=>{
    g.fillStyle='#faf5df';g.fillRect(0,0,w,h)
    g.strokeStyle='#a3bdbf';g.lineWidth=2
    for(let i=0;i<15;i++){
      g.beginPath();g.moveTo(18,59+i*32);g.lineTo(391,59+i*32);g.stroke()
      g.fillStyle='#495f72';g.fillRect(32,41+i*32,117+r.rng()*203,5)
    }
    g.strokeStyle='#b94739';g.lineWidth=6;g.strokeRect(20,350,321,67)
  })
  r.tile('terminal',498,276,(g,w,h)=>{
    g.fillStyle='#092834';g.fillRect(0,0,w,h)
    for(let i=0;i<17;i++){
      g.fillStyle='#1d485b';g.fillRect(16+i*29,58,1,h-85)
      g.fillRect(16,58+i*14,w-32,1)
    }
    r.text(g,'CPU    /    MEMORY    /    NETWORK',w/2,29,w-32,20,'#bddde0')
    for(let j=0;j<3;j++){
      g.strokeStyle=['#42dcb3','#f7b660','#a29deb'][j];g.lineWidth=3
      g.beginPath()
      for(let i=0;i<60;i++)g.lineTo(21+i*7.7,92+j*61+Math.sin(i*.52+j)*13+32*(r.rng()-.5))
      g.stroke()
    }
  })
  r.label('出口   EXIT','#19724b','#edffe5',4.3)
  r.label('專題進度','#155361','#fff3d1',4)
  r.label('佈　告　欄','#155361','#fff3d1',4)
  r.label('機房設備','#243d4a','#e7d9b8',4)
}

/** Large ceramic tiles, indirect shadows under furniture and warm window light
 * are baked once. The room stays readable on machines with shadows disabled. */
function flooring(r: Lab) {
  const canvas = document.createElement('canvas')
  canvas.width=1536; canvas.height=1728
  const g=canvas.getContext('2d')!
  const scale=96
  g.fillStyle='#a09e92';g.fillRect(0,0,canvas.width,canvas.height)
  for(let i=0;i<20;i++)for(let j=0;j<23;j++){
    const col=Math.floor(r.rng()*9)
    g.fillStyle='rgb('+(192+col)+','+(184+col)+','+(166+col)+')'
    g.fillRect(76.8*i+.38,76.8*j+.38,76.02,76.02)
  }
  for(let i=0;i<97000;i++){
    g.fillStyle=r.rng()>.52?'#f6e9d232':'#56443828'
    g.fillRect(r.rng()*1536,r.rng()*1728,.46+r.rng()*2.6,.43+r.rng()*1.8)
  }
  g.translate(768,864);g.scale(scale,scale)
  const glow=g.createLinearGradient(-8,0,-1.7,0)
  glow.addColorStop(0,'#fff1cb94');glow.addColorStop(1,'#fff0cb00')
  g.fillStyle=glow;g.fillRect(-8,-9,6.3,18)
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const z=-8.25+j*4.5+i*.83
    g.fillStyle='#fff1c758'
    g.beginPath();g.moveTo(-7.08,z);g.lineTo(-3.91,z+.87)
    g.lineTo(-3.91,z+1.61);g.lineTo(-7.08,z+.74);g.fill()
  }
  g.fillStyle='#101623'
  g.shadowOffsetX=2048
  for (const {x,z,w,d} of [...r.obstacles,{x:0,z:-9,w:16,d:.08},{x:0,z:9,w:16,d:.08},
      {x:-8,z:0,w:.09,d:18},{x:8,z:0,w:.09,d:18}]) {
    for(const blur of [42,12]){
      g.shadowBlur=blur;g.shadowColor=blur>20?'#211e2985':'#201e293c'
      if(w<1&&d<1){
        g.beginPath();g.ellipse(x-2048/scale,z,w*.5,d*.5,0,0,tau);g.fill()
      }else g.fillRect(x-w/2-2048/scale,z-d/2,w,d)
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const mesh=new T.Mesh(new T.PlaneGeometry(16.04,18.04).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map,roughness:.53}))
  mesh.receiveShadow=true;r.scene.add(mesh)
}

function plant(r:Lab, x:number, y:number, z:number, size:number){
  r.at(x,z,0,()=>{
    const color=r.choice([0xc8764e,white,0x927b62])
    r.contact(0,y,0,.61*size,.61*size)
    r.mesh('pot',0,y+.145*size,0,.162*size,.29*size,.162*size,color)
    r.tube(0,y+.288*size,0,.175*size,.042*size,color)
    r.tube(0,y+.31*size,0,.157*size,.009*size,0x453632)
    for(let j=0;j<12;j++){
      const h=(.25+r.rng()*.41)*size
      r.at(0,0,j*2.4,()=>{
        const k=.32+.89*r.rng()
        r.mesh('round',0,y+.31*size+h*.52*Math.cos(k),h*.5*Math.sin(k),.081*size,h*.55,.022*size,
          r.choice([0x446e40,0x365d46,0x609657,0x90a354]),1,k)
      })
    }
    if(y<.1)r.solid(0,0,size*.4,size*.4)
  })
}
function books(r:Lab,x:number,y:number,z:number,n:number) {
  for(let j=0;j<n;j++){
    const w=.031+r.rng()*.046,h=.201+r.rng()*.124
    r.box(x+w/2,y+h/2,z,w-.002,h,.197,r.choice(covers))
    r.box(x+w/2,y+h*.82,z+.099,w*.93,.022,.004,cream)
    if(j%3) r.box(x+w/2,y+h*.21,z+.099,w*.94,.01,.004,steel)
    x+=w
  }
}
function cup(r:Lab,x:number,y:number,z:number) {
  r.contact(x,y,z,.23,.225)
  r.mesh('pot',x,y+.076,z,.05,.152,.05,r.choice([0xc69665,white,0x8eae93]))
  r.tube(x,y+.153,z,.054,.009,white)
  r.mesh('drum',x+.009,y+.2,z,.006,.107,.006,r.choice([0xdd795b,teal,iron]),1,0,-.124)
  r.tube(x,y+.089,z,.048,.043,r.choice([teal,0xd48c44,0xc36345]))
}
function chair(r:Lab,x:number,z:number,yaw:number,color:number) {
  r.at(x,z,yaw,()=>{
    r.tube(0,.235,0,.041,.355,iron)
    r.tube(0,.323,0,.027,.197,steel)
    for(let j=0;j<5;j++){
      r.at(0,0,j*tau/5,()=>{
        r.mesh('box',0,.094,.147,.042,.043,.313,black,1,.132)
        r.mesh('drum',0,.041,.288,.039,.039,.039,charcoal,1,0,Math.PI/2)
      })
    }
    r.box(0,.414,0,.448,.081,.411,black)
    r.mesh('round',0,.463,0,.302,.079,.286,color)
    r.mesh('box',0,.72,.225,.415,.479,.062,black,1,.106)
    r.mesh('round',0,.743,.184,.266,.265,.067,color,1,.106)
    for(const side of sides){
      r.box(side*.236,.543,.015,.035,.238,.044,slate)
      r.box(side*.236,.671,.014,.069,.038,.252,black)
    }
    r.box(0,.586,.267,.076,.263,.045,iron)
    r.box(0,.794,.271,.377,.038,.031,slate)
    r.solid(0,0,.587,.58)
  })
}
function desk(r:Lab,w:number,d:number,primary=false){
  r.box(0,.746,0,w,.055,d,primary?oak:0xe3bf8a)
  r.box(0,.733,d/2,w-.008,.033,.012,primary?0x9a623d:0xbe8a55)
  r.box(0,.535,-d*.364,w-.19,.322,.052,primary?blue:iron)
  r.box(0,.692,0,w-.12,.065,.232,slate)
  r.box(0,.783,-d*.436,w-.39,.02,.069,slate)
  for(const s of sides){
    const x=s*(w*.5-.129)
    for(const k of sides){
      const z=k*(d*.5-.077)
      r.box(x,.379,z,.069,.721,.074,steel,'metal')
      r.box(x,.021,z,.084,.039,.097,black)
    }
    r.box(x,.163,0,.061,.064,d-.124,iron)
  }
  r.solid(0,0,w,d)
}
function monitor(r:Lab,x:number,z:number,w:number,art:string,angle=0,raised=false){
  r.at(x,z,angle,()=>{
    const y=raised?1.42:1.103, h=w*.5625
    r.contact(0,.775,0,w*1.22,.426)
    r.box(0,.788,0,w*.455,.024,.172,slate,'metal')
    r.box(0,(y+.801)*.5,-.014,.075,y-.78,.073,iron,'metal')
    r.box(0,y-.006,.018,w+.037,h+.057,.054,charcoal)
    r.box(0,y-.01,-.031,w*.511,h*.534,.068,black)
    r.print(art,0,y,.046,w,h,1.29)
    r.box(0,y-h/2-.018,.046,.052,.008,.004,steel)
    r.lamp(w*.465,y-h/2-.017,.048,.009,.003,.003,0x83ffd9,2.4)
    if(raised){
      r.box(0,y+h/2+.052,.021,.124,.052,.057,black)
      r.mesh('drum',0,y+h/2+.052,.054,.018,.016,.018,iron,1,Math.PI/2)
      r.lamp(.045,y+h/2+.052,.052,.006,.006,.006,0x9affa6)
      r.box(w*.37,y-h/2-.06,.052,.118,.117,.005,notes[1])
      for(let i=0;i<3;i++)r.box(w*.37,y-h/2-.039-.021*i,.055,.074-i*.01,.005,.001,slate)
    }
  })
}
function keyboard(r:Lab,x:number,z:number,main=false) {
  r.at(x,z,0,()=>{
    const col=main?0xe7e1cf:0x3b4650
    r.box(.05,.776,0,main?1.12:.756,.004,main?.394:.29,main?0x164652:0x30393e)
    r.box(-.049,.789,0,.425,.021,.154,main?blue:black)
    for(let row=0;row<5;row++){
      for(let j=0;j<16;j++){
        if(row===4&&j>3&&j<10)continue
        const space=row===4&&j===3
        const key=main&&j===0&&row===0?0xd7745d:main&&j===15?0x5cb2af:col
        r.box(-.24+.0254*(space?6:j),.806,(row-2)*.0275,space?.174:.0222,.017,.024,key)
      }
    }
    r.mesh('round',.269,.797,.012,.038,.031,.067,main?white:iron)
    r.box(.269,.824,-.013,.009,.009,.028,black)
    r.contact(.269,.778,.012,.134,.193)
    if(main)r.box(-.049,.793,.122,.423,.025,.064,0x9b643d)
  })
}
function tower(r:Lab,x:number,y:number,z:number,show=false) {
  r.box(x,y+.241,z,.236,.471,.46,black)
  r.box(x,y+.241,z+.233,.209,.435,.015,charcoal)
  for(const k of [-.101,.071]){
    r.mesh('drum',x,y+.225+k,z+.243,.077,.009,.077,show?teal:slate,1,Math.PI/2)
    r.mesh('drum',x,y+.225+k,z+.251,.065,.009,.065,charcoal,1,Math.PI/2)
    if(show)for(let j=0;j<6;j++){
      const a=j*tau/6
      r.mesh('box',x+.038*Math.sin(a),y+.225+k+.038*Math.cos(a),z+.258,.016,.051,.006,iron,1,0,-a+.33)
    }
  }
  r.lamp(x+.071,y+.432,z+.242,.021,.008,.009,0x58ffe9)
  if(show){
    r.contact(x,y,z,.524,.744)
    for(const k of sides)r.lamp(x+k*.097,y+.222,z+.25,.004,.375,.002,0x4bd5c8,1.4)
  }
}

function stations(r: Lab) {
  const pages=['editor','paths','console','editor','terminal','editor','console','terminal','editor','paths','editor','console']
  let id=0
  for(const side of sides)for(const z of [-2.66,.41,3.47]){
    r.at(3.91*side,z,0,()=>{
      desk(r,3.84,.94)
      for(const k of sides){
        const x=k*.93, i=id++
        monitor(r,x,-.172,.662,pages[i],(r.rng()-.5)*.11)
        keyboard(r,x,.224)
        tower(r,x-.598,.029,-.054)
        r.box(x-.598,.021,-.054,.291,.042,.512,iron)
        chair(r,x+.04*r.rng(),.891+.24*r.rng(),(r.rng()-.5)*.49,i%3?blue:slate)
        if(i%3!==0)cup(r,x+.565,.775,.127)
        if(i%2){
          books(r,x-.804,.774,-.188,5)
          r.at(x-.569,.184,.139,()=>r.print('notes',0,.778,0,.174,.234,.75,true))
        }else{
          r.box(x-.55,.794,.08,.252,.04,.31,r.choice(covers))
          r.box(x-.551,.792,.091,.244,.024,.298,cream)
          r.box(x-.536,.818,.091,.081,.006,.076,r.choice(notes))
        }
      }
    })
  }
  r.at(0,-6.29,0,()=>{
    desk(r,3.47,1.262,true)
    monitor(r,0,-.153,1.337,'editor',0,true)
    monitor(r,-1.092,-.006,.749,'paths',.368)
    keyboard(r,-.046,.336,true)
    tower(r,1.451,.774,-.15,true)
    cup(r,.708,.775,.386)
    plant(r,-1.534,.776,.19,.59)
    r.at(-.952,.412,.087,()=>r.print('notes',0,.779,0,.225,.285,.91,true))
    r.box(-.75,.785,.398,.013,.011,.197,blue)
    r.box(.946,.796,.284,.241,.043,.311,0x9d554a)
    r.box(.946,.796,.298,.237,.034,.294,cream)
    r.box(.958,.837,.284,.209,.033,.273,teal)
    // Articulated reading lamp and a slim light bar.
    r.tube(1.066,.787,-.304,.104,.021,black)
    r.mesh('drum',1.06,1.114,-.32,.011,.681,.011,brass,1,-.145)
    r.mesh('round',1.06,1.445,-.365,.031,.031,.031,black)
    r.mesh('drum',.963,1.59,-.269,.012,.403,.012,black,1,.55,.498)
    r.box(.88,1.749,-.171,.448,.043,.073,slate)
    r.lamp(.88,1.725,-.171,.401,.007,.058,0xffe0b1,2.94)
  })
  // Pulled off to the side so the player can walk up to the keyboard.
  chair(r,2.201,-5.405,1.102,0x31716b)
}

function front(r: Lab) {
  r.at(0,-9,0,()=>{
    r.box(0,3.257,.053,6.84,.878,.105,brass)
    r.print('lab',0,3.257,.112,6.776,.827,.97)
    const framed=(x:number,y:number,w:number,h:number,art:string,light:number)=>{
      r.box(x,y,.032,w+.086,h+.086,.085,iron,'metal')
      r.print(art,x,y,.079,w,h,light)
    }
    framed(0,1.801,5.51,1.836,'whiteboard',.727)
    framed(-5.451,1.984,3.498,1.974,'board',.925)
    framed(5.419,1.984,3.498,1.974,'paths',1.16)
    for(const side of sides){
      const txt=side>0?'專題進度':'佈　告　欄'
      r.print(r.label(txt,'#155361','#fff3d1',4),side*5.44,3.263,.029,1.62,.397,.89)
    }
    r.box(0,.842,.098,5.61,.046,.137,iron)
    for(let i=0;i<4;i++)r.box(-1.87+i*.277,.878,.113,.177,.028,.028,[blue,teal,black,0xb6634c][i])
    for(const s of sides){
      r.at(5.457*s,.313,0,()=>{
        r.box(0,.433,0,3.47,.794,.61,0xcebb97)
        r.box(0,.852,0,3.53,.06,.672,oak)
        r.box(0,.06,0,3.38,.12,.578,slate)
        for(let k=0;k<6;k++){
          const x=(k-2.5)*.57
          r.box(x,.472,.318,.562,.693,.024,white)
          r.box(x,.69,.349,.129,.017,.032,iron,'metal')
        }
        books(r,-1.421,.882,0,8)
        plant(r,1.248,.882,0,.73)
        r.solid(0,0,3.53,.672)
      })
    }
  })
}

function windows(r: Lab) {
  r.at(-8,0,Math.PI/2,()=>{
    r.box(0,.487,-.07,18,.974,.14,wall)
    r.box(0,3.626,-.07,18,.589,.14,wall)
    r.box(0,.972,.024,18,.087,.413,oak)
    for(let j=-2;j<=2;j++) r.box(j*4.5,2.132,-.019,.54,2.379,.211,wall)
    for(const x of [-6.75,-2.25,2.25,6.75]){
      r.box(x,2.16,-.043,3.986,2.329,.012,0xb9eafe,'glass')
      for(let j=-2;j<=2;j++){
        r.box(x+j*.99,2.162,-.015,.048,2.326,.092,iron,'metal')
        r.box(x+j*.99+.015,2.162,.037,.01,2.326,.015,steel)
      }
      for(const y of [1.071,1.624,2.833,3.307]) r.box(x,y,.013,3.97,.045,.069,iron)
      r.box(x,3.364,.103,4.22,.123,.158,white)
      const drops=5+Math.floor(r.rng()*6)
      for(let j=0;j<drops;j++)r.mesh('box',x,3.25-.069*j,.132,3.972,.032,.092,cream,1,.48)
      r.tube(x+1.853,2.579,.143,.005,1.51,iron)
      plant(r,x-1.433,1.017,.112,.482)
    }
    // A courtyard lies beyond the actual window openings, with independent
    // depth for the nearby foliage and the opposite teaching block.
    r.lamp(0,3,-24,120,56,.12,0xcee5f9,2.74)
    r.box(0,-4.7,-12,96,.11,24,0x87a862)
    r.box(0,-.54,-16,92,12.6,2,0xf1e5cc)
    for(let j=-1;j<=1;j++){
      const y=j*3.46+1.49
      r.box(0,y,-14.956,90,1.928,.151,0x638088)
      r.box(0,y+1.121,-14.729,90,.22,.729,cream)
      r.box(0,y+.55,-14.83,90,.048,.074,steel)
    }
    for(let i=-24;i<=24;i++)r.box(i*1.92,.23,-14.798,i%3===0?.35:.069,10.57,.26,white)
    const leaves=leafTexture()
    leaves.repeat.set(.498,.498)
    leaves.offset.set(.001,.501)
    const foliage=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
      map:leaves,alphaTest:.31,side:T.DoubleSide
    }),7*10*3)
    let index=0
    for(let j=-3;j<=3;j++){
      const x=j*5.74+1.66,z=-5.45-r.rng()*4
      const y=r.rng()*2.1+.82
      r.tube(x,(y-4.7)/2,z,.147,y+4.7,0x796047)
      for(let k=0;k<10;k++){
        const a=k*2.4, dx=Math.cos(a), dz=Math.sin(a)
        const h=k<5?y-.84+r.rng():y+.62+r.rng()
        r.mesh('drum',x+.6*dx,h-.64,z+.6*dz,.053,1.88,.053,0x775c41,1,.74,0,Math.PI/2-a)
        for(let layer=0;layer<3;layer++){
          const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(.7*r.rng()-.3,layer*1.047+a,.21*r.rng(),'YXZ'))
          m.scale(new T.Vector3(3.82+r.rng(),3.16+r.rng(),1))
          m.setPosition(...r.world(x+dx,h,z+dz))
          foliage.setMatrixAt(index,m)
          foliage.setColorAt(index++,new T.Color(0xfff6c8).multiplyScalar(1.17+r.rng()))
        }
      }
    }
    r.scene.add(foliage)
  })
}

function sideWall(r: Lab) {
  r.at(8,0,-Math.PI/2,()=>{
    for(const x of [-6.08,5.96]){
      r.box(x,3.24,.185,1.368,.442,.386,white)
      r.box(x,3.121,.384,1.229,.118,.028,slate)
      for(const s of sides)r.box(x,3.125+s*.021,.403,1.209,.014,.022,steel)
      r.lamp(x+.494,3.259,.384,.034,.014,.009,0x7afb91)
    }
    // Closed equipment rack with individual trays, status lights and handles.
    r.at(-6.588,.536,0,()=>{
      r.box(0,1.123,0,1.084,2.206,.929,charcoal)
      r.box(0,1.123,.465,.988,2.056,.041,iron,'metal')
      for(let j=0;j<13;j++){
        const y=.21+j*.131
        r.box(0,y,.498,.928,.119,.03,black)
        for(const s of sides)r.box(s*.435,y,.529,.031,.096,.033,steel,'metal')
        for(let k=0;k<5;k++)r.lamp(-.347+.05*k,y,.515,.021,.012,.005,r.rng()<.24?0xeb8f3a:0x5ddfae,1.36)
        r.box(.182,y,.514,.427,.023,.007,iron)
      }
      r.print(r.label('機房設備','#243d4a','#e7d9b8',4),0,1.978,.491,.737,.174)
      r.solid(0,0,1.084,1.032)
    })
    for(const x of [-4.643,4.66]){
      r.at(x,.292,0,()=>{
        r.box(0,1.189,0,1.986,2.31,.495,0xaa8158)
        for(const s of sides)r.box(.961*s,1.187,.031,.076,2.338,.612,oak)
        for(let k=0;k<6;k++){
          const y=.138+k*.436
          r.box(0,y,.032,1.921,.048,.596,0xe6c496)
          if(k===5)break
          books(r,-.868,y+.024,.151,9+Math.floor(r.rng()*7))
          r.box(.559,y+.181,.091,.505,.312,.363,k%2?0x516975:0xc6a376)
          r.box(.559,y+.203,.279,.23,.084,.017,white)
          r.box(.559,y+.281,.283,.087,.018,.018,iron)
        }
        r.solid(0,0,1.993,.662)
      })
    }
    r.box(0,1.969,.041,4.912,1.871,.086,oak)
    r.print('board',0,1.975,.09,4.809,1.779,.824)
    for(const s of sides)r.print('poster',s*3.162,1.89,.079,.897,1.193,.883)
    r.at(0,.42,0,()=>{
      desk(r,4.827,.73)
      for(let j=0;j<4;j++){
        r.box(-1.877+j*.107,.929,0,.081,.311,.257,r.choice(covers))
        r.box(-1.877+j*.107,.972,.132,.058,.12,.005,cream)
      }
      plant(r,1.816,.775,0,.764)
      r.box(.68,.945,0,.79,.342,.527,white)
      r.box(.68,1.128,0,.798,.056,.532,iron)
      r.box(.68,.964,.267,.595,.099,.026,charcoal)
      r.box(.68,.921,.332,.371,.022,.179,white)
      r.lamp(1.003,1.031,.27,.042,.013,.012,0x4dfaca)
      r.print('notes',-.594,.777,.02,.319,.401,.857,true)
    })
  })
}

function entrance(r: Lab) {
  r.at(0,9,Math.PI,()=>{
    for(const s of sides){
      const x=.525*s
      r.box(x,1.176,.061,1.035,2.352,.098,0xa5734a)
      r.box(x,1.571,.123,.738,1.059,.058,slate)
      r.box(x,1.571,.155,.692,1.015,.016,0x92aeb1)
      r.box(x,1.791,.166,.692,.049,.015,steel)
      r.box(x,.27,.125,.997,.315,.018,steel,'metal')
      r.box(s*.136,1.127,.186,.046,.445,.065,steel,'metal')
      r.box(s*1.11,1.193,.068,.122,2.387,.176,iron)
    }
    r.box(0,2.397,.077,2.346,.122,.17,iron)
    r.box(0,2.755,.069,1.17,.306,.136,white)
    r.print(r.label('出口   EXIT','#19724b','#edffe5',4.3),0,2.755,.143,1.09,.254,1.63)
    r.print('door',-2.373,1.741,.038,1.724,.453,.948)
    r.print('poster',2.364,1.739,.044,1.059,1.359,.898)
    r.box(0,.007,.744,2.74,.014,1.212,slate)
    // Lounge and break corner.
    r.at(5.196,.608,0,()=>{
      r.box(0,.293,0,3.526,.455,1.026,blue)
      for(let i=-1;i<=1;i++){
        r.box(i*1.008,.505,.072,.997,.182,.806,0x447787)
        r.mesh('box',i*1.008,.767,-.329,.996,.734,.232,0x376477,1,-.133)
      }
      for(const s of sides)r.box(s*1.61,.561,.02,.257,.45,1.016,blue)
      r.solid(0,0,3.53,1.028)
      r.at(0,1.541,0,()=>{
        r.box(0,.426,0,2.14,.077,.685,oak)
        for(const s of sides)r.box(s*.902,.214,0,.111,.419,.557,slate)
        cup(r,-.622,.466,.013)
        r.print('notes',.37,.469,0,.206,.263,.861,true)
        r.solid(0,0,2.14,.687)
      })
    })
    plant(r,7.382,.01,.638,1.323)
    r.at(-6.673,.439,0,()=>{
      r.box(0,.917,0,1.072,1.776,.814,steel,'metal')
      for(const h of [.691,1.571])r.box(0,h,.432,1.049,h>1?.436:1.257,.088,white)
      r.box(.437,.928,.515,.035,.612,.085,iron)
      r.box(-.232,1.486,.482,.18,.164,.018,notes[2])
      r.solid(0,0,1.07,.935)
      r.box(1.041,.657,.039,.568,1.309,.623,steel)
      r.box(1.041,.942,.354,.445,.362,.021,ink)
      r.box(1.041,.776,.423,.443,.048,.214,iron)
      for(const k of sides)r.box(1.041+k*.097,1.066,.419,.079,.104,.131,k>0?blue:0xba5140)
      r.tube(1.041,1.549,.036,.188,.536,0x6c9eb7)
      r.solid(1.041,.062,.569,.743)
    })
  })
}

function shell(r: Lab) {
  for(const z of [-9.08,9.08])r.box(0,1.936,z,16.175,3.872,.16,wall)
  r.box(8.08,1.936,0,.16,3.872,18,wall)
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2, w=i%2?18:16, d=i%2?8:9
    r.at(-Math.sin(a)*d,-Math.cos(a)*d,a,()=>{
      r.box(0,.423,.011,w,.846,.023,0x9aab9e)
      r.box(0,.867,.025,w,.048,.056,teal)
      r.box(0,.074,.032,w,.148,.063,slate)
      r.box(0,3.772,.054,w,.136,.132,0xc4bbae)
    })
  }
  r.box(0,3.917,0,16.2,.092,18.2,0xf8f3e5)
  for(let i=-7;i<=7;i++)r.box(0,3.861,i*1.2,16,.027,.026,steel)
  for(let i=-13;i<=13;i++)r.box(i*.6,3.86,0,.023,.024,18,steel)
  for(const x of [-5.1,-2.1,2.1,5.1])for(let k=-3;k<=3;k++){
    const z=k*2.4
    r.box(x,3.803,z,.534,.12,1.171,white)
    r.box(x,3.741,z,.484,.024,1.109,steel)
    r.lamp(x,3.726,z,.431,.017,1.062,0xfff2d2,2.42)
    for(const s of sides)r.box(x,3.713,z+s*.206,.459,.023,.015,white)
  }
  for(const z of [-4.78,2.41]){
    r.box(0,3.797,z,1.145,.104,1.136,white)
    for(let k=0;k<8;k++)r.box(0,3.733,z-.383+k*.109,.917,.031,.049,iron)
  }
}

export function buildLab(scene:T.Scene):Obstacle[] {
  const r=new Lab(0)
  r.scene=scene
  scene.background=new T.Color(0xc3e2ec)
  screens(r)
  labels(r)
  shell(r)
  windows(r)
  front(r)
  stations(r)
  sideWall(r)
  entrance(r)
  flooring(r)
  return r.finish().obstacles
}


