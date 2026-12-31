import * as THREE from 'three'
import {Town,type Point,ink,pavement,lit,font} from './streetsKit'
import {scienceHall} from './ncuLakeTower'
import {floralAtlas,grove,fallingPetals} from './ncuLakeNature'
import {lakeWater,flock,type LakeMirror} from './ncuLakeWater'

export type LakeObstacle={x:number,z:number,w:number,d:number,water?:boolean}
const pi=Math.PI
const islandX=182,islandZ=-213,islandR=6.5
const startZ=-233.3,endZ=-216.3
const deck=(z:number)=>{
  const u=(z-startZ)/(endZ-startZ)
  return .84*u+7.2*u*(1-u)
}
export function lakeHeight(x:number,z:number):number|undefined {
  if(Math.abs(x-islandX)<6 && z>=-193.8 && z<=-187.1) return .099
  if (x<175.4 || x>188.6 || z<startZ || z>-206.4) return
  if (Math.abs(x-islandX)<=1.57 && z<=endZ) return deck(z)
  const distance=Math.hypot(x-islandX,z-islandZ)
  if(distance<=islandR) return .84*Math.min(1,(islandR-distance)/1.77)
}

const shore=new THREE.CatmullRomCurve3([
  [158,-211],[161,-220],[165,-225],[175,-231],[183,-232],[193,-230],
  [205,-228],[216,-222],[221,-214],[220,-206],[218,-202],[210,-194],
  [203,-191],[196,-190],[184,-190],[173,-193],[165,-197],[161,-203]
].map(([x,z])=>new THREE.Vector3(x,0,z)),true)
const outline=shore.getSpacedPoints(216).slice(0,-1).map(p=>new THREE.Vector2(p.x,p.z))
/** Shoreline in campus coordinates, shared with the lotus beds. */
export const lakeOutline=outline
export const lakeIsland={x:islandX,z:islandZ,r:islandR,deck:[startZ,endZ]}

// Intersect scan lines with the rendered shoreline and subtract the accessible
// areas. This also leaves the tongue of land under the bridge completely solid.
function waterBlocks(){
  const blocks:LakeObstacle[]=[]
  for(let z=-232;z<-189.5;z+=.5) {
    const edges:number[]=[]
    outline.forEach((p,i)=>{
      const q=outline[(i+1)%outline.length]
      if((p.y<=z)!==(q.y<=z)) edges.push(p.x+(q.x-p.x)*(z-p.y)/(q.y-p.y))
    })
    if(edges.length<2) continue
    const l=Math.min(...edges),r=Math.max(...edges)
    const inside=Math.abs(z-islandZ)
    let gap=inside<islandR ? Math.sqrt(islandR**2-inside**2) : 0
    if(z<=endZ) gap=Math.max(1.42,gap)
    if(z>=-193.75) gap=5.88
    const push=(a:number,b:number)=>{if(b>a)blocks.push({x:(a+b)/2,z,w:b-a,d:.501,water:true})}
    if(gap) {
      push(l,islandX-gap)
      push(islandX+gap,r)
    }
    else push(l,r)
  }
  blocks.push({x:islandX-1.5,z:(startZ+endZ)/2,w:.2,d:endZ-startZ},
    {x:islandX+1.5,z:(startZ+endZ)/2,w:.2,d:endZ-startZ})
  return blocks
}

function embankment(t:Town) {
  const count=outline.length
  const vec=(i:number,offset:number,h:number):Point=>{
    const p=outline[i%count],q=outline[(i+1)%count],r=outline[(i+count-1)%count]
    const dx=q.x-r.x,dz=q.y-r.y,len=Math.hypot(dx,dz)
    return [p.x+offset*dz/len,h,p.y-offset*dx/len]
  }
  for(let i=0;i<count;i++) {
    const k=i+1
    const strip=(a:number,b:number,y:number,h:number,col:number,type:number)=>{
      t.face(vec(i,a,y),vec(k,a,y),vec(k,b,h),vec(i,b,h),col,type,.94+.116*t.rand())
    }
    strip(1.41,4.09,.002,.002,0xc3ad93,pavement)
    strip(1.25,1.42,.01,.01,0x7d796e,pavement)
    strip(4.08,4.25,.01,.01,0x7d796e,pavement)
    const near=Math.abs(outline[i].x-islandX)
    if(near<(outline[i].y>-196?6.6:2.3)) continue
    strip(-.06,.03,.009,.11,0x6a6758,ink)
    strip(.03,.44,.11,.107,0xa9a799,ink)
    strip(.44,.48,.107,-.03,0x78756b,ink)
    if(i%3===0 || i%22<4) {
      for(let j=0;j<3;j++) {
        const [x,,z]=vec(i,-t.rand()*.47,0)
        const s=.175+.3*t.rand()
        t.oval(x+t.rand()*.38,.019,z+t.rand()*.38,s,s*.64,s*.9,0x867e67,5,.58)
      }
    }
    if(i%23<6) {
      const [x,,z]=vec(i,-t.rand()*.44,0)
      for(let j=0;j<28;j++) {
        const a=j*2.4,w=.021+t.rand()*.032,dx=Math.cos(a),dz=Math.sin(a)
        const xx=x+t.rand()*.47,zz=z+t.rand()*.47
        t.face([xx-dx*w,.01,zz-dz*w],[xx+dx*w,.01,zz+dz*w],
          [xx+dz*.34,.33+t.rand()*.67,zz+dx*.34],null,j%2 ? 0x77863a : 0x657c43,ink,.65+t.rand()*.6)
      }
      if(i%23<3) for(let j=0;j<11;j++) {
        const a=t.rand()*pi*2,r=.09+t.rand()*.14
        const [px,py,pz]=vec(i,-.59-t.rand()*1.73,.019+t.rand()*.015)
        const lx=px+.54*Math.sin(a),lz=pz+.54*Math.cos(a)
        t.pole(lx,py,lz,.007,r,j%2?0x516837:0x687e3e,8,r,ink,true)
        if(j===0) {
          t.pole(lx,py,lz,.19,.012,0x25532c)
          for(let k=0;k<6;k++){
            const a=k*pi/3
            t.beam([lx,.186,lz],[lx+.076*Math.sin(a),.272,lz+.076*Math.cos(a)],.042,0xefadb6,4,0)
          }
        }
      }
    }
  }
  t.floor(182,.008,-175.6,4.2,25.6,0xb2a493,pavement)
  t.floor(224,.008,-169.3,4.2,13,0xb2a493,pavement)
  t.floor(182,.009,-238.1,3.4,11.8,0xb2a493,pavement)
  t.floor(144.5,.008,-211,22.4,3.56,0xb2a493,pavement)
  t.at(205,-181.7,-.86,()=>t.floor(0,.008,0,17.2,3.48,0xb2a493,pavement))
  t.floor(214,.008,-173.9,9.2,3.42,0xb2a493,pavement)
}

// Slightly cambered stone bridge with individually spaced coping blocks,
// voussoirs and pierced balustrades. Its deck and lakeHeight share one curve.
function bridge(t:Town) {
  t.at(islandX,0,0,()=>{
    const grey=0xbab8ac,stone=0xd2cfc1
    const arch=(z:number)=>1.79*Math.sqrt(Math.max(0,1-((z+224.3)/4.68)**2))
    const point=(x:number,z:number,h=0):Point=>[x,deck(z)+h,z]
    for(let i=0;i<48;i++){
      const a=startZ+(endZ-startZ)*i/48,b=startZ+(endZ-startZ)*(i+1)/48
      const ya=arch(a),yb=arch(b)
      t.face(point(-1.56,a),point(-1.56,b),point(1.56,b),point(1.56,a),i%2?0xa6a498:0xb1ac9f,pavement)
      t.face([-1.56,ya,a],[1.56,ya,a],[1.56,yb,b],[-1.56,yb,b],0x746f60)
      for(const side of [-1,1]){
        const x=side*1.56
        t.face([x,ya,a],[x,yb,b],point(x,b),point(x,a),grey,ink,.92+.08*t.rand())
        const edge=side*1.58
        t.face(point(edge,a,-.13),point(edge,b,-.13),point(edge,b,.02),point(edge,a,.02),0x878475)
        if(ya||yb)t.face([edge,ya,a],[edge,yb,b],[edge,yb+.202,b],[edge,ya+.202,a],i%2?stone:grey)
      }
    }
    for(const s of [-1,1]){
      const x=1.444*s
      for(let k=0;k<=12;k++){
        const z=startZ+(endZ-startZ)*k/12
        const a=deck(z)
        t.box(x,a+.52,z,.261,1.14,.263,stone)
        t.box(x,a+1.034,z,.298,.118,.298,grey)
        t.oval(x,a+1.17,z,.147,.148,.147,stone,8)
        if(k===12)continue
        const f=z+(endZ-startZ)/12
        for(const h of [.15,.76,.914]){
          t.beam(point(x,z,h),point(x,f,h),h===.914?.097:.087,stone,4)
        }
        for(let j=1;j<=4;j++){
          const u=z+(f-z)*j/5
          t.box(x,deck(u)+.423,u,.109,.64,.134,grey)
        }
      }
    }
  })
}

function pavilion(t:Town,blocks:LakeObstacle[]) {
  t.at(islandX,islandZ,0,()=>{
    t.pole(0,.002,0,.838,islandR,0x858547,40,4.73,ink,true)
    for(let i=0;i<43;i++){
      const a=i*pi*2/43
      t.oval(Math.sin(a)*6.44,.013,Math.cos(a)*6.44,.51,.205,.51,0x897e6c,5,.56)
    }
    t.pole(0,.765,0,.079,3.2,0xb3ab94,8,3.2,ink,true)
    const pos=(i:number,r:number,h:number):Point=>[Math.sin(i*pi/4+pi/8)*r,h,Math.cos(i*pi/4+pi/8)*r]
    const roof=(s:number,h:number)=>{
      for(let i=0;i<8;i++) {
        t.beam(pos(i,3.39*s,h),pos(i+1,3.39*s,h),.11,0xb8a17f,5)
        for(let j=0;j<3;j++){
          const a=3.4-j*1.07,b=a-1.07
          const y=h+.17*j*j
          const z=h+.17*(j+1)*(j+1)
          t.face(pos(i,a*s,y),pos(i+1,a*s,y),pos(i+1,b*s,z),pos(i,b*s,z),0x965641)
          t.beam(pos(i,a*s,y+.07),pos(i,b*s,z+.07),.093,0xc78a6b,6)
          for(let k=1;k<5;k++) {
            const v=(r:number,hh:number):Point=>{
              const p=pos(i,r*s,hh),q=pos(i+1,r*s,hh)
              return [p[0]+(q[0]-p[0])*k/5,hh+.021,p[2]+(q[2]-p[2])*k/5]
            }
            t.beam(v(a,y),v(b,z),.033,0xb8795d,4)
          }
        }
      }
    }
    for(let i=0;i<8;i++){
      const [x,,z]=pos(i,2.47,0)
      t.pole(x,.83,z,3.14,.132,0xd9d1ba,10)
      t.pole(x,.83,z,.45,.211,0xa5a091,10)
      t.pole(x,3.45,z,.35,.16,0xaf9981,10,.24)
      t.beam(pos(i,2.47,3.7),pos(i+1,2.47,3.7),.162,0xdfd5c1,4)
      blocks.push({x:x+islandX,z:z+islandZ,w:.3,d:.3})
      if(i%2===0)t.beam(pos(i,2.47,1.25),pos(i+1,2.47,1.25),.24,0xa2967b,4)
    }
    roof(1,3.93)
    t.pole(0,5.37,0,.49,.193,0xa88f6d,10,.046)
    t.oval(0,5.91,0,.16,.152,.16,0xb89355,9)
    t.oval(0,3.71,0,.237,.22,.237,0xffe6af,7,0,lit)
  })
}

function bench(t:Town,x:number,z:number,a:number,w:number,blocks:LakeObstacle[]) {
  t.at(x,z,a,()=>{
    for(const s of [-1,1]) {
      t.box(s*(w/2-.28),.21,0,.21,.43,.56,0x8e887b)
      t.beam([s*(w/2-.28),.31,-.21],[s*(w/2-.28),.896,-.35],.041,0x524d41)
    }
    for(let j=-2;j<=2;j++) t.box(0,.46,j*.113,w,.077,.101,0x905537)
    for(let j=0;j<3;j++) t.box(0,.61+j*.11,-.24-.027*j,w,.09,.074,0x905537)
    t.shadow(0,0,w*1.47,1.39,.124)
  })
  blocks.push({x,z,w:Math.abs(Math.cos(a))*w+.42,d:Math.abs(Math.sin(a))*w+.42})
}
function platform(t:Town,blocks:LakeObstacle[]) {
  // Ironwood slats and a low L-shaped granite seat, open towards the lake.
  t.box(182,.048,-190.45,12,.092,6.71,0x4b3630)
  for(let j=0;j<38;j++){
    t.floor(182,.099,-193.68+j*.175,11.93,.161,0x9b6954,ink)
  }
  for(const s of [-1,1]) {
    t.box(182+s*5.94,.096,-190.48,.26,.06,6.68,0xb3aa94)
    bench(t,182+s*5.2,-191.46,-s*pi/2,3.37,blocks)
    bench(t,182+s*3.88,-189.39,pi,3.16,blocks)
    for(let j=0;j<3;j++){
      t.box(182+s*5.23,.102,-189.45+j*.94,1.33,.032,.87,0x968a74)
    }
  }
  t.sheet.add('lake',442,118,(g,w,h)=>{
    g.fillStyle='#314338';g.fillRect(0,0,w,h)
    g.fillStyle='#e8e2cb'
    g.font='bold 61px "DFKai-SB",'+font
    g.fillText('中 大 湖',w/2,45)
    g.font='19px '+font;g.fillText('ZHONGDA  LAKE    /    玄 武 湖',w/2,92)
    g.strokeStyle='#c0b384';g.lineWidth=2;g.strokeRect(5,5,w-10,h-10)
  })
  t.at(177.9,-187.6,0,()=>{
    t.box(0,.14,0,3.88,.28,.72,0x645c4e)
    t.box(0,.77,0,3.63,1.21,.6,0xa9a28d)
    t.print('lake',0,.816,.31,3.26,.876)
    t.shadow(0,0,5.83,1.97,.12)
  })
  blocks.push({x:177.9,z:-187.6,w:3.88,d:.72})
  bench(t,157.2,-221,1.07,2.6,blocks)
  bench(t,191,-236,.19,2.78,blocks)
  bench(t,223,-211,-pi/2,2.75,blocks)
  bench(t,166,-190,2.5,2.72,blocks)
}

function lanterns(t:Town,scene:THREE.Scene,blocks:LakeObstacle[]) {
  const lights=[[175.25,-188.6],[189,-188.6],[163.6,-194.7],[156.54,-210.5],[164,-227.2],
    [179.9,-233.44],[184.1,-233.44],[203,-229.7],[218.7,-221.5],[222,-206],[207,-190],
    [213,-180],[179.2,-176.5],[184.8,-176.5]]
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const g=canvas.getContext('2d')!,grad=g.createRadialGradient(48,48,0,48,48,48)
  grad.addColorStop(0,'white');grad.addColorStop(.16,'rgba(255,216,152,.54)')
  grad.addColorStop(.49,'rgba(255,193,110,.17)');grad.addColorStop(1,'rgba(255,190,89,0)')
  g.fillStyle=grad;g.fillRect(0,0,96,96)
  const tex=new THREE.CanvasTexture(canvas)
  const glow=new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
  const spill=new THREE.InstancedMesh(new THREE.PlaneGeometry(8,8).rotateX(-pi/2),
    new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),lights.length)
  scene.add(spill)
  lights.forEach(([x,z],i)=>{
    t.pole(x,.003,z,.26,.181,0x484639,8,.131)
    t.pole(x,.211,z,2.94,.082,0x373b31,7,.055)
    t.pole(x,3.04,z,.14,.09,0x635748,8,.247)
    t.pole(x,3.18,z,.45,.226,0xffe0ac,10,.257,lit,true)
    t.pole(x,3.63,z,.16,.344,0x384339,10,.112)
    t.pole(x,3.781,z,.093,.094,0x434134,8,.019)
    for(const a of [0,pi/2,pi,pi*1.5]) t.pole(x+.24*Math.sin(a),3.13,z+.24*Math.cos(a),.51,.017,0x41392d)
    blocks.push({x,z,w:.19,d:.19})
    const aura=new THREE.Sprite(glow)
    aura.position.set(x,3.416,z)
    aura.scale.setScalar(3.84)
    scene.add(aura)
    spill.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,.139,z))
  })
  return (night:number)=>{
    glow.opacity=.033+.44*night
    spill.material.opacity=.233*night
    spill.visible=night>.035
  }
}

export function buildLake(scene:THREE.Scene,mirror?:LakeMirror) {
  const t=new Town()
  t.sheet.canvas.width=t.sheet.canvas.height=1024
  const obstacles=waterBlocks()
  scienceHall(t,obstacles)
  embankment(t)
  bridge(t)
  pavilion(t,obstacles)
  platform(t,obstacles)
  floralAtlas(t)
  const trees=grove(t,obstacles)
  const petals=fallingPetals(scene,trees)
  const geese=flock(scene)
  const water=lakeWater(scene,outline,mirror)
  const lamps=lanterns(t,scene,obstacles)
  const first=scene.children.length
  t.finish(scene)
  let bulbs:THREE.MeshBasicMaterial|undefined
  for(const mesh of scene.children.slice(first) as THREE.Mesh[]) {
    if(mesh.name.endsWith('lettering')) {
      // Use lit cutouts for the flowers and weeping willows on the atlas.
      const basic=mesh.material as THREE.MeshBasicMaterial
      mesh.material=new THREE.MeshLambertMaterial({
        map:basic.map,vertexColors:true,side:THREE.DoubleSide,alphaTest:.32
      })
      mesh.geometry.computeVertexNormals()
      mesh.castShadow=mesh.receiveShadow=true
      basic.dispose()
    }
    if(mesh.name.endsWith('lighting')) bulbs=mesh.material as THREE.MeshBasicMaterial
    if(mesh.name.endsWith('lane paint')) (mesh.material as THREE.Material).side=THREE.FrontSide
    mesh.name=mesh.name.replace('Zhongli','NCU Zhongda Lake')
  }
  const update=(time:number,night:number)=>{
    lamps(night)
    geese(time,night)
    petals(time,night)
    water(time,night)
    if(bulbs) bulbs.color.setScalar(.25+night*1.89)
  }
  update(0,0)
  return {obstacles,update}
}

