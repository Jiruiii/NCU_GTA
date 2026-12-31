import * as THREE from 'three'
import {
  AW, AH, type Tile, makeAtlas, shops, shopTile, doorTile, bladeTile, paneTile,
  wallTile, acTile, gateTile, menuTile, glintTile, dotTile, lanternTile, archTile,
  posterTile, decalTile, warningTile, openTile
} from './cityAtlas'
import { random } from './map'
import { agingMap, exterior, glazing } from './citySurface'

const PI = Math.PI, Q = PI/2
const white = 0xffffff, metal = 0x394654, ink = 0x222c3c, led = 0xffe8bd
type Paint = THREE.ColorRepresentation
const tones = new Map<Paint, THREE.Color>()
function tone(c: Paint){
  if (!tones.has(c)) tones.set(c,new THREE.Color(c))
  return tones.get(c)!
}

// Shared atlas geometry. A quad's horizontal and vertical basis vectors are
// half-extents in world space, so signs can be mounted at arbitrary angles.
class Panels {
  xyz: number[] = []
  rgb: number[] = []
  uv: number[] = []
  index: number[] = []
  add(x:number,y:number,z:number, ax:number,ay:number,az:number,
      bx:number,by:number,bz:number, tile: Tile, paint: Paint, gain: number) {
    const first = this.xyz.length/3
    const [u,v,w,h] = tile
    const a=(u+1.25)/AW,b=1-(v+h-1.25)/AH,d=(u+w-1.25)/AW,e=1-(v+1.25)/AH
    this.uv.push(a,b,d,b,d,e,a,e)
    this.xyz.push(
      x-ax-bx,y-ay-by,z-az-bz, x+ax-bx,y+ay-by,z+az-bz,
      x+ax+bx,y+ay+by,z+az+bz, x-ax+bx,y-ay+by,z-az+bz)
    const c = tone(paint)
    for(let i=0;i<4;i++) this.rgb.push(c.r*gain,c.g*gain,c.b*gain)
    this.index.push(first,first+1,first+2, first,first+2,first+3)
  }
  mesh(mat: THREE.Material){
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.xyz,3))
    geo.setAttribute('color',new THREE.Float32BufferAttribute(this.rgb,3))
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2))
    geo.setIndex(this.index)
    if(!mat.transparent) geo.computeVertexNormals()
    const mesh = new THREE.Mesh(geo,mat)
    mesh.receiveShadow = mat instanceof THREE.MeshPhongMaterial
    geo.computeBoundingSphere()
    return mesh
  }
}

const cube = new THREE.BoxGeometry()
const matrix = new THREE.Matrix4()
const axes = new THREE.Euler(0,0,0,'YXZ')
const scale = new THREE.Vector3()
class Cubes {
  transforms: number[] = []
  colors: number[] = []
  add(x:number,y:number,z:number,w:number,h:number,d:number, paint: Paint, yaw:number, pitch:number,roll:number){
    matrix.makeRotationFromEuler(axes.set(pitch,yaw,roll)).scale(scale.set(w,h,d)).setPosition(x,y,z)
    matrix.toArray(this.transforms,this.transforms.length)
    tone(paint).toArray(this.colors,this.colors.length)
  }
  mesh(mat: THREE.Material,cast: boolean) {
    const m = new THREE.InstancedMesh(cube,mat,this.colors.length/3)
    m.instanceMatrix.array.set(this.transforms)
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.colors),3)
    m.castShadow = cast
    m.receiveShadow = true
    m.computeBoundingSphere()
    return m
  }
}

type Block = {x:number,z:number,group:THREE.Group, facade:THREE.Mesh, lamps:THREE.Mesh,
  glow:THREE.Mesh, contact:THREE.Mesh, fine:THREE.Mesh, mass:THREE.Mesh}
const blocks: Block[] = []
let shine: THREE.MeshBasicMaterial
let light: THREE.MeshBasicMaterial
let dark: {value:number}

export function updateCity(camera: THREE.Camera, night: number){
  if (!shine) return
  shine.opacity = .27 + night*.31
  light.color.setScalar(.93+night*.19)
  dark.value=night
  for(const b of blocks){
    const dx = b.x-camera.position.x, dz = b.z-camera.position.z
    const d2 = dx*dx+dz*dz
    b.group.visible = d2 < 260*260
    b.fine.visible = d2 < 87*87
    b.glow.visible = d2 < 80*80
    b.contact.visible = d2 < 108*108
    b.mass.castShadow = d2 < 91*91
    b.facade.visible = d2 < 185*185
    b.lamps.visible = d2 < 213*213
  }
}

const shell = [0xb9afa0,0xbcc3b9,0xb18f82,0x839399,0xcab69a,0xb7b0aa,0x91a9a5,0xdbd1ba,0xa1978d,0xc6ad9c,0x9c9f9c]
const sheets = [0x5c8a97,0x9b5856,0x6b8d85,0xa1adb1,0x637d90,0x727888]
const special = ['-30,30','90,-90','-90,-90','150,90']

export type Storefront = {id:string, brand:number, x:number, z:number, yaw:number}
export const storefronts:Storefront[]=[]

import {cityLevel} from './terrain'
export function buildCity(scene: THREE.Scene):void {
  blocks.length = 0
  storefronts.length = 0
  const map = makeAtlas()
  const age=agingMap()
  const solid = exterior(age)
  const plaster = exterior(age,map)
  const glass=glazing(age,map)
  light=glass.mat
  dark=glass.night
  shine = new THREE.MeshBasicMaterial({map,vertexColors:true,toneMapped:false,transparent:true,
    depthWrite:false,blending:THREE.AdditiveBlending,opacity:.27})
  const contact = new THREE.MeshBasicMaterial({map,color:0x0e0d15,transparent:true,
    depthWrite:false,opacity:.77})

  for(let cx=-150;cx<=150;cx+=60) for(let cz=-150;cz<=150;cz+=60) {
    if(special.includes(cx+','+cz)) continue
    const rand = random((cx+271)*64127+(cz+437)*9721)
    const pick = <T>(array:T[]) => array[Math.floor(rand()*array.length)]
    const dense = cx>=30 && cx<=90 && cz>=-90 && cz<=90 || cx===150 && Math.abs(cz)<100
    const industrial = cz===150 && Math.abs(cx)<125
    const massing = new Cubes(), detail = new Cubes()
    const tiles = new Panels(), lamps = new Panels(), glows = new Panels(), shadows = new Panels()
    // Set up a frame for the current shop. +z is towards the road, +x is
    // right as seen by the shopper. Each corner has a single shared shell.
    let yaw=0,s=0,c=1,ox=cx,oz=cz
    function face(angle:number, along=0, distance=19){
      yaw=angle
      s=Math.sin(yaw)
      c=Math.cos(yaw)
      ox=cx+distance*s+along*c
      oz=cz+distance*c-along*s
    }
    function box(x:number,y:number,z:number,w:number,h:number,d:number,
      paint:Paint, fine=false, pitch=0, roll=0, turn=0) {
      const target=fine?detail:massing
      target.add(ox+c*x+s*z,y,oz-s*x+c*z,w,h,d,paint,yaw+turn,pitch,roll)
    }
    function panel(list:Panels,tile:Tile,x:number,y:number,z:number,w:number,h:number,
      paint:Paint=white,turn=0,pitch=0,gain=1) {
      const a=yaw+turn, sn=Math.sin(a),cs=Math.cos(a),up=Math.sin(pitch)
      list.add(ox+x*c+z*s,y,oz-x*s+z*c,cs*w*.5,0,-sn*w*.5,
        sn*up*h*.5,Math.cos(pitch)*h*.5,cs*up*h*.5,tile,paint,gain)
    }
    function strip(x:number,y:number,z:number,w:number,h:number,color:Paint=led,turn=0) {
      panel(lamps,dotTile,x,y,z,w,h,color,turn)
    }
    function glow(x:number,y:number,z:number,w:number,h:number,color:Paint,amount:number,turn=0,pitch=0){
      panel(glows,glintTile,x,y,z,w,h,color,turn,pitch,amount)
    }
    function segment(x:number,y:number,x2:number,y2:number,z:number,gauge:number,color:Paint){
      box((x+x2)/2,(y+y2)/2,z,Math.hypot(x2-x,y2-y)+gauge*.4,gauge,gauge,color,true,0,Math.atan2(y2-y,x2-x))
    }
    function cable(x:number,y:number,x2:number,y2:number,z:number,sag:number){
      let px=x,py=y
      for(let n=1;n<=6;n++){
        const t=n/6, nx=x+(x2-x)*t,ny=y+(y2-y)*t-4*sag*t*(1-t)
        segment(px,py,nx,ny,z,.021,0x272828)
        px=nx
        py=ny
      }
    }
    // Low-poly cylindrical silhouettes, including top caps, reuse the same
    // packed texture and material as the wall surfaces.
    function drum(list: Panels,x:number,y:number,z:number,r:number,h:number,color:Paint,k=10) {
      const a=PI/k,w=r*Math.sin(a)*2,d=r*Math.cos(a)
      for(let j=0;j<k;j++){
        const angle=j*PI*2/k
        panel(list,dotTile,x+Math.sin(angle)*d,y,z+Math.cos(angle)*d,w,h,color,angle)
      }
      panel(list,dotTile,x,y+h*.5,z,1.46*r,1.46*r,color,0,-Q)
      panel(list,dotTile,x,y+h*.5+.002,z,1.46*r,1.46*r,color,PI*.25,-Q)
    }
    function lampion(x:number,y:number,z:number, r:number){
      drum(lamps,x,y,z,r,r*2.3,0xff542b,8)
      for(const sign of [-1,1]) {
        box(x,y+sign*r*1.23,z,r*1.44,.07,r*1.42,0x602924,true)
        drum(tiles,x,y+sign*r*.96,z,r*1.015,.021,0x9a3923,8)
      }
      panel(lamps,lanternTile,x,y,z+r,r*1.11,r*1.98)
      glow(x,y,z+r+.02,r*7,r*8,0xff4b1c,.82)
    }
    function planter(x:number,z:number){
      const h=.41+rand()*.37
      box(x,.33,z,.43,.45,.45,0x9e5f46,true)
      box(x,.57,z,.51,.1,.51,0xcd8060,true)
      box(x,.627,z,.44,.025,.44,0x31292c,true)
      for(let j=-1;j<=1;j++) {
        const color=pick([0x559255,0x3f885c,0x2b634c,0x789c4c])
        for(let k=-1;k<=1;k++) {
          box(x+j*.15,h*(.42-.08*Math.abs(k))+.58,z+k*.09,.075,h,.025,color,true,.45*k,-.53*j+.08*k,j+.52*k)
        }
      }
    }
    function repairStand(){
      box(1.92,.57,-.1,1.8,.88,.62,0xb9302b,true)
      box(1.92,1.05,-.1,1.93,.1,.72,metal,true)
      for(let i=0;i<4;i++) box(1.92,.35+i*.18,.226,1.55,.04,.07,0xc6c9c2,true)
      for(let i=0;i<4;i++) {
        box(1.4+.25*i,1.24,-.08,.18,.28,.14,i%2?0xf7bc3b:0x255c99,true)
        box(1.4+.25*i,1.415,-.08,.1,.07,.1,ink,true)
      }
      for(let j=0;j<4;j++) {
        drum(tiles,-2.48,.22+j*.225,-.04,.37,.212,0x212638,12)
        drum(tiles,-2.48,.23+j*.225,-.04,.372,.023,0x47505c,12)
      }
      drum(tiles,-2.48,1.009,-.04,.24,.023,0x101323,12)
      // Service-bay equipment, wheel racks and floor pan.
      box(-1.13,.35,-.36,.51,.33,.39,metal,true)
      for(let j=-1;j<=1;j++){
        box(-1.13+j*.17,.59,-.36,.145,.36,.22,j===0?0xb89d68:0x66624e,true)
        box(-1.13+j*.17,.8,-.36,.081,.051,.106,0x262a2c,true)
      }
      box(.19,.231,-.02,1.19,.058,.54,ink,true)
      box(.19,.27,-.02,1.04,.02,.46,0x37434a,true)
      box(.04,2.89,-.08,5.65,.071,.12,0x87877c,true)
      strip(.04,2.863,-.002,5.57,.046,0xd9f8ff)
      for(const k of [-1,1]) {
        box(k*2.64,2.98,-.08,.038,.23,.04,ink,true)
        box(k*2.98,1.73,-.24,.072,2.61,.09,0xb4ac97,true)
      }
      cable(2.86,2.89,3.04,2.38,-.01,.82)
      cable(-2.97,2.87,-1.88,2.91,-.04,.45)
    }
    function factory(top:number,main:boolean){
      // Clerestory windows punched through the folded metal upper facade.
      const zinc = main?0x738b9c:0x82979e
      box(0,(top+4.42)/2,.07,7.57,top-4.4,.18,zinc)
      for(let m=-12;m<=12;m++){
        box(.296*m,(top+4.42)/2,.18,.055,top-4.4,.056,0x627a89,true)
      }
      box(0,top-.15,.3,7.59,.35,.76,0x244c62)
      box(0,top-1.13,.23,6.55,1.23,.09,metal)
      for(let n=-2;n<=2;n++) panel(lamps,paneTile(1),1.26*n,top-1.12,.285,1.22,1.01,0x8bc4ce)
      box(0,top-1.75,.24,6.63,.15,.28,0x384351)
      if(main) {
        box(-2.06,1.38,-.546,1.76,.73,.08,ink)
        panel(lamps,warningTile,-2.06,1.38,-.489,1.7,.66)
        for(const k of [-1,1]) {
          box(k*3.03,.81,.071,.245,1.41,.32,0xffbb44)
          for(let j=0;j<3;j++) box(k*3.03,.43+j*.41,.071,.25,.182,.33,ink)
          box(k*3.03,1.53,.071,.267,.08,.343,0xc25728)
          strip(k*3.03,2.34,.169,.26,.11,0xffb329)
          glow(k*3.03,2.34,.18,.91,.69,0xff9427,.8)
        }
      }
    }
    function electronics(top:number,brand:number){
      const rgb=brand===3?0x62f6f6:brand===11?0xf578e6:0x9ab7ff
      for(const side of [-1,1]){
        box(3.47*side,(top+4.4)/2,.26,.64,top-4.4,.6,0x263954)
        strip(3.47*side,(top+4.4)/2,.578,.083,top-4.4,rgb)
      }
      for(let h=4.48;h<top;h+=3.12) {
        box(0,h+.22,.2,7.57,.35,.52,0x2b4260)
        strip(0,h+.23,.482,6.22,.047,rgb)
      }
      box(0,top+.22,.27,7.59,.54,.73,0x263452)
      strip(0,top+.21,.65,7.51,.09,rgb)
      if(brand===3) {
        box(0,top+.21,.64,3.29,2.45,.19,0x21304a)
        // LED pixel art of a microchip.
        for(let i=-2;i<=2;i++){
          strip(.3*i,top+.21,.77,.11,2.02,rgb)
          strip(0,top+.21+.3*i,.77,2.02,.11,rgb)
        }
        strip(0,top+.21,.78,1.56,1.56,rgb)
        strip(0,top+.21,.79,1.34,1.34,0x132947)
        strip(0,top+.21,.80,.94,.94,rgb)
        glow(0,top+.21,.83,4.4,3.1,rgb,.37)
      }
    }
    function stall(x:number,brand:number){
      const paint=shops[brand][3]
      box(x,.61,-.15,2.66,1.01,.93,0x94a3a9)
      box(x,1.15,-.15,2.78,.11,1.02,0xd7c6a2)
      box(x,.52,.325,2.45,.58,.04,0x282534,true)
      panel(lamps,shopTile(brand),x,.53,.351,2.39,.52)
      for(const k of [-1,1]) box(x+k*1.26,1.78,.235,.066,1.47,.07,metal,true)
      box(x,2.48,-.11,2.92,.22,1.12,paint)
      for(let j=0;j<9;j++) {
        box(x-1.28+j*.32,2.26,.464,.304,.29,.06,j%2?paint:0xffe3be,true)
        const size=.11+rand()*.13
        const food=pick([0xe3a848,0xc75532,0xffda76,0x943c2a,0x7eaa4c])
        const u=x-1.09+j*.26
        box(u,1.234,.054,.25,.06,.39,0xa3a49d,true)
        for(let k=-1;k<=1;k++) {
          box(u+.035*k,1.266+size*.09,.038+k*.081,.136,size*.44,.082,food,true,.21*k,-.17*k,j*.83)
        }
      }
      for(const k of [-1,1]){
        box(x+k*1.26,1.76,-.5,.052,1.41,.046,0x56616b,true)
        box(x+k*1.28,1.75,.23,.036,1.29,.036,0xbac1c1,true)
      }
      box(x,1.52,.244,2.53,.025,.041,0x9da4a7,true)
      box(x,1.67,.231,2.53,.022,.025,0xb6babd,true)
      strip(x,2.08,.303,2.37,.049)
      glow(x,1.78,.48,3.04,1.73,0xffab46,.51)
    }
    function tower(height:number) {
      face(0,0,0)
      const color=pick([0x42677b,0x4e6879,0x33556c,0x496676,0x637585])
      const size = 12+rand()*7, floor=3.13, top=height*floor
      box(0,top*.5,0,size,top,size,color)
      box(0,top+.25,0,size+.55,.47,size+.55,0x9ca9b2)
      box(.5,top+1.36,0,size*.55,2.27,size*.56,0x697686)
      box(1.65,top+3.3,-1,.18,4,.18,metal)
      const trim=pick([0xa7eef5,0xffa37b,0xffda86,0x7ddff6])
      for(let side=0;side<4;side++) {
        face(side*Q,0,size*.5)
        const n = Math.round(size/2.68)
        for(let k=0;k<n+1;k++){
          box((k/n-.5)*size,top/2,0,.21,top,.47,0x90a3ac)
        }
        for(let j=3;j<height;j++) {
          const base=j*floor
          box(0,base,.04,size+.03,.28,.22,0x7c8f9a)
          for(let k=0;k<n;k++) {
            const i=rand()<.17 ? (10+Math.floor(rand()*6)) : Math.floor(rand()*8)
            panel(lamps,paneTile(i),((k+.5)/n-.5)*size,base+1.58,.12,size/n-.19,2.58,white,0,0,i>9?.77:.47)
          }
        }
        strip(0,top-.17,.255,size,.14,trim)
        strip(size/2,top-3.2,.255,.09,6,trim)
        strip(0,top+2.14,-size*.2,size*.54,.13,trim)
      }
    }
    if(rand() < (dense ? .66 : industrial ? .04 : .22)){
      tower(Math.floor(9+rand()*(dense?11:5)))
    }else{
      face(0,0,0)
      const h=industrial?7.8:11+rand()*8
      box(0,h*.5,0,22.77,h,22.77,pick(shell))
      box(0,h+.2,0,22.8,.4,22.8,pick(sheets))
    }

    type Lot={floors:number, wall:number, trim:number, tile:number, style:number}
    const lots=new Map<number,Lot>()
    const favorites:Record<string,number[]>={
      '30,30,-1':[10,2,0,5,8], '30,-30,-1':[37,25,1,16,39],
      '-90,90,1':[34,38,36,32,13], '90,30,-1':[22,43,3,35,11],
      '30,150,-1':[41,47,4,42,26]
    }
    for(const side of [-1,0,1,2]) {
      const row = favorites[cx+','+cz+','+side]
      const market = cx===-90 && cz===90 && side===1
      const snacks = cx===30 && cz===-30 && side===-1
      const plaza = cx===90 && cz===30 && side===-1
      const used = new Set<number>()
      for(let i=0;i<5;i++){
        face(side*Q,(i-2)*7.6)
        const key = Math.round(ox-s*3.8-cx)*100+Math.round(oz-c*3.8-cz)
        const first=!lots.has(key)
        const shopId=()=>{
          if(row) return row[i]
          let id=-1
          do {
            id = industrial && rand()<.49 ? pick([47,41,42,26,43]):5+Math.floor(rand()*43)
          } while(used.has(id))
          used.add(id)
          return id
        }
        const brand = shopId()
        // +z points out of the shop. The interaction point is on the
        // sidewalk, facing inward, two metres back from the facade.
        storefronts.push({
          id:[cx,cz,side,i].join(','),brand,
          x:cx+21*Math.round(s)+(i-2)*7.6*Math.round(c),
          z:cz+21*Math.round(c)-(i-2)*7.6*Math.round(s),
          yaw:side===-1?Q:side===0?PI:side===1?-Q:0
        })
        const noise=random((cx+348)*1471+(cz+278)*2309+side*83077+i*307381)
        const [, , ,bg,fg,category] = shops[brand]
        const neon = tone(bg).getHSL({h:0,s:0,l:0}).l > .45 ? bg:fg
        const warehouse = industrial && category==='warehouse'
        const venue=brand===0 || brand===1 || brand===3 || brand===4
        if(first) {
          let floors=Math.floor(rand()*(dense?5:4))+1
          if(industrial) floors=Math.floor(rand()*2)+1
          if(warehouse) floors=1
          if(plaza) floors=3
          if(market||snacks) floors=Math.floor(rand()*2)+2
          if(brand===0) floors=3
          lots.set(key,{floors,wall:pick(shell),trim:pick(sheets),tile:Math.floor(rand()*4),style:Math.floor(rand()*5)})
        }
        const lot=lots.get(key)!
        const {floors,wall,trim,tile,style}=lot
        const base=4.43,rise=3.12,top=base+rise*floors
        if(first) {
          // Load-bearing street block, recessed trading floor and parapet.
          box(0,2.24,-3.8,6.24,4.38,6.24,0x39404a)
          box(0,(top+base)*.5,-3.8,7.59,top-base,7.59,wall)
          box(0,top+.19,-3.8,7.56,.38,7.56,trim)
          if(rand()<.48){
            box(.7,top+1.27,-4.5,4.45,1.81,3.72,0x86969e)
            box(.7,top+2.22,-4.5,4.83,.19,4.01,pick(sheets))
          }
          if(rand()<.62){
            const h=1.25+rand()*.62, x=-2.37,z=-1.77
            box(x,top+.81,z,1.69,.09,1.69,metal)
            for(const k of [-1,1]) for(const m of [-1,1]) box(x+k*.58,top+.59,z+m*.58,.08,.44,.08,metal,true)
            drum(tiles,x,top+.85+h/2,z,.79,h,0xb0bdc0)
            for(const k of [.08,.5,.92]) drum(tiles,x,top+.86+k*h,z,.822,.059,0x71828c)
            drum(tiles,x,top+.85+h,z,.64,.23,0x99acb1)
            box(x+.93,top+.68+h/2,z,.063,h+.61,.063,0xe0dbbe,true)
            box(x+.71,top+.96+h,z,.5,.076,.063,0xc3c8be,true)
          }
          if(rand()<.28){
            box(2.45,top+2.15,-2,.065,3.62,.075,metal,true)
            box(2.45,top+3.66,-2,1.61,.065,.07,0x65737a,true)
          }
        }
        // Tiled Taiwanese apartment floors, projecting bays, security bars,
        // air conditioners and the occasional balcony full of laundry.
        if(warehouse) factory(top,brand===4)
        if(plaza) electronics(top,brand)
        for(let j=0;j<floors&&!warehouse;j++) {
          const y=base+j*rise
          panel(tiles,wallTile(tile),0,y+rise*.5,.006,7.57,rise,plaza ? 0x244364:wall)
          const bay = plaza||style===1||style===3
          if(bay||style===2) box(0,y+.04,.12,7.5,.18,.39,trim)
          for(const k of [-1,1]){
            const lit = rand() < .31
            const pane = lit ? 10+Math.floor(rand()*6):Math.floor(rand()*8)
            const w=plaza?3.09:[2.17,2.94,2.52,3.27,2.64][style]
            const winH=plaza?2.12:[1.46,1.81,1.96,2.14,1.68][style]
            const sill=y+1.71-winH*.5, x=k*1.76, z=bay ? .238 : .028
            if(bay) box(x,y+1.71,.123,w+.15,winH+.14,.216,0x626a6b)
            panel(lamps,paneTile(pane),x,y+1.71,z,w,winH,white,0,0,lit ? .73 : .42)
            if(!bay) box(x,sill-.035,.091,w+.19,.092,.242,0x8f948e,true)
            box(x,y+1.71,z+.029,.047,winH,.06,metal,true)
            if(style===0||style===2) box(x,sill+winH+.043,.112,w+.22,.094,.291,trim,true)
            if(plaza) continue
            if(style===3 || style===2 && k===1){
              box(x,y+.19,.48,3.57,.26,.94,trim)
              const half=style===3 ? .57 : .37
              box(x,y+.29+half*.5,.865,3.5,half,.16,wall)
              box(x,y+1.25,.91,3.49,.058,.073,metal,true)
              box(x,y+1.17,.91,3.49,.022,.039,metal,true)
              for (let bar=-5;bar<=5;bar++) box(x+bar*.337,y+.762+half*.5,.91,.022,.91-half,.027,metal,true)
              for (const dx of [-1.68,1.68]) box(x+dx,y+1.25,.495,.043,.042,.808,metal,true)
              if(rand()<.24) {
                box(x,y+2.32,.61,2.68,.04,.04,metal,true)
                for(let a=-1;a<=1;a++) box(x+a*.66,y+1.93,.62,.51,.79,.047,
                  pick([0xe7bcb0,0xdcd9ca,0x658fa6,0x809e9d,0xd5826b]),true,.09,rand()*.14-.07)
              }
            }else if(rand()<.39){
              const ax=x+k*.86, ay=y+.55
              box(ax,ay,.399,1.02,.68,.48,0xc9c4b9,true)
              panel(tiles,acTile,ax,ay,.645,1.02,.68)
              box(ax,ay-.38,.325,1.11,.09,.72,0x495866,true)
              for(const off of [-1,1]) box(ax+off*.38,ay-.515,.249,.053,.052,.61,0x716f68,true,-.64)
              cable(ax,ay,ax+k*.79,ay+.43,.256,.41)
              segment(ax+k*.34,ay-.24,ax+k*.68,ay-.61,.193,.044,0xc6bda9)
            }
            if(style===4) {
              for(let m=-5;m<=5;m++) box(x+.249*m,y+1.71,.14,.023,1.81,.029,metal,true)
              for(const yy of [1.07,1.45,2.48]) box(x,y+yy,.14,w,.027,.044,metal,true)
            }
          }
        }
        box(0,top+.39,.04,7.59,.11,.37,0xc3c6c4)
        if(style!==3) box(3.51,(top+4.4)/2,.108,.1,top-4.4,.12,0x647681,true)
        if(!plaza&&!warehouse&&style!==3){
          box(3.26,(top+4.4)/2,.111,.057,top-4.4,.049,0xc7c3b6,true)
          for(let y=4.81;y<top;y+=rise) box(3.38,y,.148,.51,.053,.078,0x575a58,true)
          if(noise()<.71) {
            cable(-3.56,4.79,3.51,5.02,.74,.29)
            cable(-3.56,4.74,3.51,4.92,.74,.32)
            for(const k of [-1,1]) box(k*3.51,4.79+.11*k,.392,.095,.127,.82,0x303b41,true)
          }
        }
        if(cx===-30 && cz===-30 && side===0 && i===4){
          for(const dy of [-2.31,2.31]) box(0,10.71+dy,1.02,4.88,.067,.065,metal,true)
          panel(tiles,posterTile,0,10.71,1.067,4.59,4.56)
        }

        // The canopy and the floor are aligned to the collision envelope.
        box(0,.156,-.22,7.52,.115,1.02,0x827d78)
        panel(shadows,glintTile,0,.109,.046,12.81,4.11,white,0,-Q)
        box(0,2.17,-.71,7.52,4.09,.19,metal)
        for(const k of [-1,1]){
          box(3.48*k,1.76,-.28,.6,3.34,.86,wall)
          box(3.48*k,.45,-.28,.62,.53,.89,trim,true)
          box(3.48*k,2.85,-.28,.63,.21,.91,trim,true)
          panel(tiles,wallTile(tile),3.48*k,1.734,.154,.58,2.01,wall)
          panel(shadows,glintTile,3.48*k,.116,.12,1.61,1.82,white,0,-Q)
        }
        if(!warehouse&&noise()<.62) {
          box(3.68,1.86,.183,.069,2.9,.062,0x7a807c,true)
          box(3.42,2.01,.247,.43,.62,.173,0x727775,true)
          box(3.42,2.04,.337,.37,.52,.032,0x969993,true)
          for(let j=0;j<4;j++) box(3.42,1.89+j*.036,.362,.28,.014,.014,ink,true)
          box(3.42,2.17,.366,.16,.109,.026,0x313f43,true)
          cable(3.32,1.74,3.67,1.71,.21,.264)
        }
        if(brand===0||brand===42) panel(lamps,decalTile(3),-3.48,1.72,.159,.42,1.04)
        else if(brand===5) panel(lamps,posterTile,2.26,1.79,-.56,1.3,1.3)
        else if(brand%4===1) panel(tiles,decalTile(category==='food'?2:i%2),-3.48,1.83,.164,.33,.76)
        // Industrial units have a glazed pedestrian entrance between
        // corrugated shutters. Every storefront has a usable centre door.
        const shutters=warehouse||(!row&&rand()<.15)
        const warm=category==='food'||category==='tea'||market
        panel(lamps,doorTile(brand),0,1.658,-.589,6.41,2.91)
        for(const k of [-1,1]){
          if(shutters) panel(tiles,gateTile,2.05*k,1.672,-.573,2.32,2.92,warehouse?0xb5bac2:0x8793a0)
          box(.86*k,1.67,-.548,.078,2.88,.083,ink,true)
          box(.08*k,1.38,-.49,.043,.49,.049,0xc1b9a2,true)
        }
        box(0,1.66,-.537,.034,2.87,.045,metal,true)
        box(0,2.74,-.535,6.46,.075,.045,metal,true)
        box(0,.297,-.533,6.42,.166,.067,ink,true)
        if(!shutters && brand!==0 && !market){
          if(category==='mart'){
            strip(0,1.35,-.581,6.35,.132,0xffefd8)
            strip(0,1.374,-.576,6.35,.037,brand===10?0x158479:bg)
            strip(0,1.316,-.576,6.35,.029,brand===10?0x236589:fg)
            panel(lamps,shopTile(brand),2.35,2.23,-.571,1.41,.275)
            panel(lamps,decalTile(0),-2.89,1.85,-.568,.245,.56)
          }
          if(category==='tea'||category==='food') {
            panel(lamps,shopTile(brand),-2.01,1.61,-.57,1.51,.29)
            panel(lamps,decalTile(2),.48,1.64,-.569,.134,.3)
          }
        }
        strip(0,3.024,-.455,5.84,.038,0xfff6d3)
        glow(0,.119,.45,7.49,5.22,neon,.25,0,-Q)
        // Small two-chain lightbox hung at eye level, visible under awnings.
        const signW=venue?1:.8, signY=2.26
        for(const k of [-1,1]) box(k*signW*.32,2.61,-.442,.013,.37,.015,ink,true)
        box(0,signY,-.441,signW+.046,signW*.61+.041,.077,ink,true)
        panel(lamps,openTile(warm),0,signY,-.396,signW,signW*.61,white,0,0,1.47)
        glow(0,signY,-.382,signW*1.65,.91,warm?0xff772b:0x3effce,.21)
        const marquee=market ? .86 : .51+noise()*.19
        box(0,3.74,(marquee-.96)*.5,7.6,1.39,marquee+.76,metal)
        box(0,3.76,marquee-.06,7.41,1.28,.12,bg)
        const faceH=venue||market ? 1.21 : .91+noise()*.27
        const faceW=venue||market ? 7.28 : 6.9+noise()*.38
        panel(lamps,shopTile(brand),0,3.76,marquee+.01,faceW,faceH,white,0,0,shutters ? .74 : .88+noise()*.28)
        for(const k of [-1,1]) {
          box(0,3.76+k*(faceH/2+.024),marquee+.018,faceW+.057,.041,.051,0x655e54,true)
          box(k*(faceW/2+.021),3.76,marquee+.017,.044,faceH+.085,.053,0x5b554e,true)
        }
        glow(0,3.76,marquee+.044,8.27,2.4,neon,.106)
        if(venue||row) strip(0,4.437,.51,7.53,.05,neon)
        if(category==='food'||category==='tea'||category==='mart'||market){
          const color=market?0xc7382d:category==='tea'?0x35635d:bg
          box(0,2.899,.222,6.68,.09,1.54,color,true,.237)
          box(0,2.615,.96,6.71,.237,.081,color,true)
          for(const k of [-1,1]) box(k*3.14,2.748,.407,.046,.052,1.31,metal,true,.32)
          if(rand()<.52||market||snacks){
            for(let a=-4;a<=4;a++) {
              box(a*.744,2.924,.222,.355,.054,1.54,0xf1d6af,true,.237)
              box(a*.744,2.615,.979,.355,.237,.081,0xf1d6af,true)
            }
          }
        }

        if(!shutters && (rand()<.48||row||category==='fun') && !(market && i===2)){
          const height = venue ? 4.78 : category==='fun'?5.22:2.77+rand()*1.25
          const depth = height*.31, x = i===0?-2.99:i===4?2.99:-2.53+rand()*.8
          const bottom=market||snacks ? 5.54 : 4.85+(row ? 0 : rand()*1.4)
          const stand=style===3||style===2&&x>0 ? 1.08 : .69
          const center=bottom+height*.5, z=stand+depth*.5
          box(x,center,z,.31,height+.14,depth+.12,ink)
          for(const sign of [-1,1]) {
            box(x,center+sign*height*.33,stand*.5,.123,.117,stand+.1,metal,true)
            panel(lamps,bladeTile(brand),x+sign*.169,center,z,depth,height,white,sign*Q,0,.97)
            glow(x+sign*.181,center,z,depth*2.17,height*1.45,neon,.17,sign*Q)
          }
          strip(x,center,z+depth*.5+.073,.116,height-.044,neon)
        }
        if(brand===0 || brand===42&&!shutters) repairStand()
        if(market){
          stall(-2.106,brand)
          stall(2.106,brand)
        }else if(snacks) stall(2.106,brand)
        else if(category==='food' && !shutters){
          box(-2.57,.77,.177,.72,1.15,.085,0x9d7047,true,-.13)
          panel(tiles,menuTile,-2.57,.77,.229,.64,1.048,white,0,-.13)
        }
        if(!market && rand()<.42 && !shutters && brand!==0) planter(2.95,.01)
        if(market||snacks||category==='food' && rand()<.48) {
          for(const k of [-1,1]) lampion(k*3,2.21,1.03,.195)
        }
      }
      if (market || snacks) {
        face(side*Q)
        const count=market?32:24
        let px=-18.4, py=5.36+.34*Math.cos(px*.83)
        for(let j=0;j<count;j++){
          const x=-18.4+(j+.5)*36.8/count, y=4.81+.34*Math.cos(x*.83)
          lampion(x,y,1.41,.226)
          box(x,y+.39,1.41,.037,.3,.035,metal,true)
          segment(px,py,x,y+.55,1.41,.034,metal)
          px=x
          py=y+.55
        }
        segment(px,py,18.4,5.36+.34*Math.cos(18.4*.83),1.41,.034,metal)
        for(const k of [-1,1]) box(k*18.4,5.36+.34*Math.cos(18.4*.83),.7,.057,.074,1.54,metal,true)
        if (market) {
          for(const k of [-1,1]) {
            box(k*3.83,6.18,.94,.32,4.11,.47,0xb0352e)
            strip(k*3.83,6.18,1.19,.077,4.09,0xffb438)
          }
          box(0,7.62,1.22,8.55,3.93,.51,0x702d32)
          panel(lamps,archTile,0,7.62,1.5,8.36,3.74)
          glow(0,7.62,1.56,11,6.31,0xf76232,.24)
          for(const k of [-1,1]) box(k*2.21,9.84,1.22,4.7,.23,1.29,0x92432e,false,0,-k*.128)
        }
      }
    }
    const group=new THREE.Group()
    group.name='街廓 '+cx+' / '+cz
    group.position.y=cityLevel(cx,cz)
    group.updateMatrix()
    const block: Block = {
      x:cx,z:cz,group,mass:massing.mesh(solid,true),fine:detail.mesh(solid,false),
      facade:tiles.mesh(plaster),lamps:lamps.mesh(light),glow:glows.mesh(shine),contact:shadows.mesh(contact)
    }
    group.add(block.mass,block.fine,block.facade,block.lamps,block.glow,block.contact)
    group.traverse(o=>o.matrixAutoUpdate=false)
    blocks.push(block)
    scene.add(group)
  }
}
