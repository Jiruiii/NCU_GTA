import * as T from 'three'
import {CampusView,ground} from './campusView'
import {JOIN,toCampus,plaza,westCollision} from './world'
import {camber,elevation,lakeLevel,slope} from './terrain'
import {worldRoute} from './campusMap'
import {Mirrors} from './mirrors'
import {Film} from './post'
import {buildCity,updateCity,storefronts} from './city'
import {shops as brands} from './cityAtlas'
import {ShopView} from './shopView'
import {buildStreets,updateSignals} from './streets'
import {makePerson,makeRide} from './actors'
import {buildWater,updateWater} from './streetsLandmarks'
import {groundHeight,walkZone,walkCameraCollision} from './walk'
import {places,p,footPath} from './map'
import {Atmosphere,radial} from './sky'
import {angle,chips,clamp,distance,ease,fwd,offRoad,resolve,route,yawTo,type P} from './map'
import type {Game} from './game'
import type {Ped,Vehicle} from './traffic'
import type {Motion} from './actorsMotion'
import {Stage} from './wuxia/stage'
import {bakeHeights} from './wuxia/bake'
import {heightField,setGround,standAt,topAt} from './wuxia/field'
import {NO_MIRROR,castShadows,freeze,nextFrame,ownDepth,singlePass,skipMirror} from './perf'

type Human=ReturnType<typeof makePerson>
type Ride=ReturnType<typeof makeRide>
const v3=()=>new T.Vector3()
// Scratch objects for the per-frame decal and marker matrices.
const tilt=new T.Euler(0,0,0,'YXZ'),size=new T.Vector3()
const pi=Math.PI
export const height=(pos:P)=>{
  if(pos.x<=JOIN){const q=toCampus(pos);return ground(q.x,q.z)}
  if(pos.x< -189)return elevation(pos.x,pos.z)+(Math.abs(pos.z)>6.5?.098:0)
  return elevation(pos.x,pos.z)+(groundHeight(pos)??(offRoad(pos)?.1:0))
}
setGround(height)
const grade=(p:P,yaw:number)=>Math.atan(slope(p.x,p.z,yaw,1.16))

function arrowMesh(){
  const shape=new T.Shape()
  shape.moveTo(0,.44);shape.lineTo(.81,-.13);shape.lineTo(.81,-.42)
  shape.lineTo(0,.075);shape.lineTo(-.81,-.42);shape.lineTo(-.81,-.13)
  const m=new T.InstancedMesh(new T.ShapeGeometry(shape).rotateX(-pi/2).rotateY(pi),new T.MeshBasicMaterial({
    color:0xffdf41,transparent:true,opacity:.84,side:T.DoubleSide,depthWrite:false
  }),22)
  m.frustumCulled=false
  return m
}
function waypoint(){
  const group=new T.Group()
  const mat=new T.MeshBasicMaterial({color:0xffcf36,transparent:true,side:T.DoubleSide,depthWrite:false})
  const ring=new T.Mesh(new T.RingGeometry(2.23,2.48,48).rotateX(-pi/2),mat)
  const geo=new T.CylinderGeometry(2.48,2.48,1.75,48,1,true)
  const wall=new T.Mesh(geo,new T.ShaderMaterial({
    vertexShader:'varying float fade;void main(){fade=1.-uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float fade;void main(){gl_FragColor=vec4(1.,.62,.08,.23*fade*fade);}',
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending
  }))
  wall.position.y=.875;group.add(wall,ring)
  return group
}
function chipModel(){
  const group=new T.Group()
  const core=new T.Mesh(new T.BoxGeometry(.62,.62,.13),new T.MeshBasicMaterial({color:0x21ecba}))
  const die=new T.Mesh(new T.BoxGeometry(.39,.39,.15),new T.MeshBasicMaterial({color:0x0c484b}))
  group.add(core,die)
  for(const sign of [-1,1])for(let i=-1;i<=1;i++){
    const pin=new T.Mesh(new T.BoxGeometry(.12,.065,.07),core.material)
    pin.position.set(.36*sign,.16*i,0)
    const pin2=pin.clone();pin2.rotation.z=pi/2;pin2.position.set(.16*i,.36*sign,0)
    group.add(pin,pin2)
  }
  return group
}

export class View {
  ncu:CampusView
  renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
  scene=new T.Scene()
  film=new Film()
  rear=new Mirrors()
  camera=new T.PerspectiveCamera(58,1,.075,540)
  indoor=new ShopView()
  hero=makePerson(0)
  stage!:Stage
  alt=0
  bank=0
  lastHeading=0
  get focus(){
    const s=this.g.street,b=s.hudTarget
    if(!b)return
    const down=s.actorMotion(b)?.kind==='down'
    const v=new T.Vector3(b.x,(s.room?0:height(b))+(down?.75:1.99),b.z).project(s.room?this.indoor.camera:this.camera)
    if(v.z>0&&v.z<1&&Math.abs(v.x)<.96&&Math.abs(v.y)<1.2)return {x:(1+v.x)*50,y:clamp((1-v.y)*50,14,79),b}
  }
  cars=new Map<Vehicle,Ride>()
  riders=new Map<Vehicle,Human>()
  people=new Map<Ped,Human>()
  contacts=new Map<number,Human>()
  marks=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-pi/2),new T.MeshBasicMaterial({map:radial(),color:0x080415,opacity:.94,transparent:true,depthWrite:false}),240)
  chips:T.Group[]=[]
  world!:Atmosphere
  arrows=arrowMesh()
  waypoint=waypoint()
  beacon=new T.PointLight(0x49bcff,0,9,1.55)
  spot=new T.SpotLight(0xffebc3,0,34,.53,.68,1.26)
  rim=new T.PointLight(0xffedd3,0,5.4,1.8)
  lamp:T.InstancedMesh
  trail:T.InstancedMesh
  trailIndex=0
  lastTrail=new T.Vector3(0,999,0)
  wp={x:0,y:0,show:false,dir:0}
  path:P[]=[]
  studio=new T.WebGLRenderTarget(600,260,{samples:4})
  preview(canvas:HTMLCanvasElement,kind:Vehicle['kind'],paint:number){
    const r=this.renderer,sc=new T.Scene()
    const cam=new T.OrthographicCamera(-2,2,1,-1,.05,40)
    const a=makeRide(kind,paint)
    const sun=new T.DirectionalLight(0xffead7,3.15),rim=new T.DirectionalLight(0xb4e7ff,2.2)
    sun.position.set(1,4,3);rim.position.set(0,3,-5)
    sc.environment=this.scene.environment;sc.environmentIntensity=.29
    sc.add(a.root,new T.HemisphereLight(0xe0ecff,0x999eae,1.54),sun,rim)
    const bounds=new T.Box3().setFromObject(a.root)
    const center=bounds.getCenter(v3())
    cam.position.set(7.4,1.94,4.5).add(center)
    cam.lookAt(center);cam.updateMatrixWorld()
    const span=bounds.applyMatrix4(cam.matrixWorldInverse).getSize(v3())
    const dy=Math.max(span.y,span.x*260/600)*.518
    cam.top=dy;cam.bottom=-dy;cam.left=-dy*600/260;cam.right=-cam.left
    cam.updateProjectionMatrix()
    this.studio.texture.colorSpace=T.SRGBColorSpace
    r.setRenderTarget(this.studio);r.setClearAlpha(0);r.render(sc,cam)
    const buf=new Uint8Array(600*260*4)
    r.readRenderTargetPixels(this.studio,0,0,600,260,buf)
    r.setRenderTarget(null);r.setClearAlpha(1)
    const ctx=canvas.getContext('2d')!,data=ctx.createImageData(600,260)
    for(let i=0;i<260;i++)data.data.set(buf.subarray(i*2400,(i+1)*2400),(259-i)*2400)
    ctx.putImageData(data,0,0)
  }
  capture(){
    const before=this.g.clearView
    this.g.clearView=true
    this.render(0,false)
    this.g.clearView=before
    this.renderer.domElement.toBlob(blob=>{
      if(!blob)return
      const url=URL.createObjectURL(blob),a=document.createElement('a')
      a.href=url;a.download='中壢夜行-'+Date.now()+'.png';a.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),2000)
    })
  }
  quality=-1
  targetFov=55
  tilt=0
  mat=new T.Matrix4()
  elapsed=0
  frames=0
  fps=0
  ema=1/60
  constructor(public g:Game){
    const sc=this.scene,r=this.renderer
    r.domElement.id='world';document.querySelector('#app')!.prepend(r.domElement)
    r.shadowMap.type=T.PCFSoftShadowMap
    r.shadowMap.autoUpdate=false
    buildStreets(sc);buildWater(sc);buildCity(sc)
    const town=sc.children.slice()
    g.street.stores=storefronts.map(s=>({...s,name:brands[s.brand][0],category:brands[s.brand][5]}))
    this.world=new Atmosphere(sc)
    this.ncu=new CampusView(this)
    this.lamp=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-pi/2),this.world.beams,64)
    this.trail=new T.InstancedMesh(new T.PlaneGeometry(.16,1).rotateX(-pi/2),new T.MeshBasicMaterial({transparent:true,opacity:.42,color:0x191020,depthWrite:false}),288)
    this.trail.count=0
    this.trail.frustumCulled=this.marks.frustumCulled=this.lamp.frustumCulled=false
    sc.add(this.hero.root,this.marks,this.lamp,this.trail,this.waypoint,this.arrows,this.beacon,this.spot,this.spot.target,this.rim)
    const model=chipModel()
    for(const c of chips){
      const chip=model.clone(); chip.position.set(c.x,1.23,c.z)
      sc.add(chip);this.chips.push(chip)
    }
    this.resize()
    window.addEventListener('resize',()=>this.resize())
    this.stage=new Stage(this)
    singlePass(sc)
    try{
      const f=bakeHeights(r,sc)
      this.stage.baked(f)
      g.jianghu.rebake()
    }catch(e){console.warn('Roof bake failed; light-body movement stays on the ground.',e)}
    this.meadowMirror()
    ownDepth(sc)
    // From here on render() refreshes matrices once per frame (instead of inside every
    // renderer.render call) and skips hidden top-level groups such as pooled pedestrians.
    freeze(town)
    sc.matrixAutoUpdate=false
    sc.matrixWorldAutoUpdate=false
    this.camera.layers.enable(NO_MIRROR)
    for(const o of [this.marks,this.lamp,this.trail,this.waypoint,this.arrows,...this.chips])skipMirror(o)
  }
  private meadowMirror(){
    const m=this.stage.meadow?.mesh
    if(m)skipMirror(m)
  }
  resize(){
    const w=window.innerWidth,h=window.innerHeight,r=this.renderer,q=this.g.prefs.quality
    this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
    this.quality=q
    r.setPixelRatio(Math.min(devicePixelRatio,[1,1.32,2][q],Math.sqrt([1160e3,2250e3,4140e3][q]/(w*h))))
    r.setSize(w,h)
    r.getDrawingBufferSize(this.world.roadInfo.screen.value)
    const k=q===2?.54:.34
    this.world.rt.setSize(Math.floor(r.domElement.width*k),Math.floor(r.domElement.height*k))
    r.shadowMap.enabled=q>0
    this.film.size(r.domElement.width,r.domElement.height,q)
  }
  cameraTick(dt:number,title:boolean){
    const g=this.g,c=this.camera,now=g.t
    const firstPersonNear=g.car?.kind==='scooter' ? .315 : g.car ? .075 : .18
    c.near=!title&&g.prefs.camera===3 ? firstPersonNear : .075
    if(title){
      const a=Math.sin(now*.16)
      c.position.set(3.82+.2*a,1.12+.04*Math.cos(now*.21),32.3+.12*a)
      c.fov=42+Math.max(0,1.72-c.aspect)*30
      c.lookAt(3.96,1.09,27.4)
      c.updateProjectionMatrix()
      return
    }
    const pos=g.pos, car=g.car,bike=car?.kind==='scooter',speed=Math.abs(pos.speed)
    const yaw=g.view+(g.keys.has('KeyC')?pi:0)
    if(g.campus.drone){
      const q=fwd(pos,yaw,-38)
      c.position.set(q.x,height(pos)+Math.max(52,78/c.aspect)+g.pitch*35,q.z)
      c.lookAt(pos.x,height(pos),pos.z);c.fov=58;c.updateProjectionMatrix()
      return
    }
    const incline=grade(pos,yaw)
    const q=g.jianghu.move,jh=g.jianghu
    if(!car&&jh.vistaTime>0){
      const k=8.5-jh.vistaTime,feet=height(pos)+g.hero.jump
      const a=g.hero.heading+Math.PI+k*.32,r=7.5+k*.9
      c.position.set(pos.x+Math.sin(a)*r,feet+2.4+k*.55,pos.z+Math.cos(a)*r)
      c.lookAt(pos.x,feet+1.4+k*.2,pos.z)
      c.fov=ease(c.fov,62,2,dt);c.updateProjectionMatrix()
      return
    }
    if(g.prefs.camera===3){
      const p=fwd(pos,pos.heading,car?(bike?-.122:car.kind==='van'?1.24:.71):.08)
      const y=car?(bike?1.49:car.kind==='van'?2.14:car.kind==='sport'?1.23:1.52):1.65
      const step=!car&&speed>1?.031*Math.sin(now*13):0
      if(bike&&car)Object.assign(p,fwd(p,car.heading+pi/2,clamp(car.speed/12)*.237*car.steer))
      c.position.set(p.x,height(pos)+y+g.hero.jump+step,p.z)
      const q=fwd(p,yaw,10)
      c.lookAt(q.x,c.position.y-(g.pitch-(bike?.116:.17)-incline)*10,q.z)
      if(car)c.rotateZ(car.steer*clamp(speed/25)*(bike?.12:.04))
      c.fov=ease(c.fov,(bike?78:72)+speed*.3,8,dt)
      c.updateProjectionMatrix()
      return
    }
    const flying=!car&&(q.glide||q.wall!==null)
    const base=(car?bike?5.3:7.3:4.1)*(g.prefs.camera===1?1.29:g.prefs.camera===2?.72:1)*(flying?1.3:1)
    const d=base+clamp(speed/27)*1.25
    const y=car?(bike?1.26:car.kind==='van'?1.68:1.34):1.49
    const lift=car?0:q.elevated?g.hero.jump:g.hero.jump*.48
    this.alt=ease(this.alt,lift,car?30:q.air?5:9,dt)
    if(Math.abs(this.alt-lift)>25)this.alt=lift
    const anchorY=y+height(pos)+this.alt
    let cx=pos.x,cz=pos.z,dist=0
    const side=!car ? .44 : 0
    const x=pos.x+side*Math.cos(yaw),z=pos.z-side*Math.sin(yaw)
    const pitch=g.pitch-.78*incline-(q.wall?.18:0)
    const aloft=!car&&q.elevated&&!!heightField()
    for(let i=1;i<=15;i++){
      const place=fwd({x,z},yaw,-i*d/15)
      if(aloft){
        if(i>1&&topAt(place.x,place.z)>anchorY+i*d/15*Math.tan(pitch)-.4)break
      }else if(i>1&&(place.x< -187?westCollision({...place},.56,true):!car&&walkZone(place,.56)?walkCameraCollision({...place},.56):resolve({...place},.56,!car)))break
      cx=place.x;cz=place.z;dist=i*d/15
    }
    const shake=g.hit*g.hit+Math.max(0,g.street.damageFlash)*2
    const floor=aloft?Math.max(height({x:cx,z:cz}),standAt(cx,cz,anchorY+1)):height({x:cx,z:cz})
    c.position.set(cx+shake*(Math.random()-.5)*.28,Math.max(floor+.45,anchorY+dist*Math.tan(pitch)+shake*Math.random()*.14),cz)
    const to=fwd({x,z},yaw,car?2.55:1.6)
    c.lookAt(to.x,anchorY+(car?.kind==='van'?.14:0)+.23-(pitch-.25)*1.4,to.z)
    this.tilt=ease(this.tilt,car?car.steer*clamp(speed/24)*.042:0,5,dt)
    c.rotateZ(this.tilt)
    this.targetFov=(car?61:57)+clamp(speed/32)*8+(g.boosting?5:0)+(flying?7:0)+(q.dash>0?9:0)
    c.fov=ease(c.fov,this.targetFov,7,dt)
    c.updateProjectionMatrix()
  }
  shadow(a:P,yaw:number,w:number,d:number,y?:number){
    this.mat.makeRotationFromEuler(tilt.set(-grade(a,yaw),yaw,camber(a.x,a.z,yaw))).scale(size.set(w,1,d)).setPosition(a.x,(y??height(a))+.027,a.z)
    this.marks.setMatrixAt(this.marks.count++,this.mat)
  }
  actors(dt:number,title:boolean){
    const g=this.g,t=g.t,sc=this.scene,c=this.camera.position
    const h=this.hero.root,me=g.pos,bike=g.car?.kind==='scooter'
    const riderView=bike&&g.prefs.camera===3&&g.orbit<=0&&!g.keys.has('KeyC')
    h.visible=title||((!g.car||bike)&&g.prefs.camera!==3)||riderView
    const hands=!title&&!g.car&&g.prefs.camera===3&&!g.keys.has('KeyC')&&!!g.street.heroMotion
    if(!g.car&&!title&&distance(me,c)<.58)h.visible=hands
    if(g.street.room)h.visible=false
    if(h.userData.head)h.userData.head.scale.setScalar((riderView||hands) ? .001 : 1)
    h.position.set(me.x,height(me)+g.hero.jump,me.z)
    h.rotation.order='YXZ';h.rotation.y=title?3.69:me.heading
    h.rotation.x=bike?-grade(me,h.rotation.y):0
    h.rotation.z=bike?camber(me.x,me.z,h.rotation.y)+clamp(g.car!.speed/12)*-.165*g.car!.steer:0
    const q=g.jianghu.move,stance=title||g.car||g.street.room?undefined:q.stance
    const turn=angle(me.heading-this.lastHeading)/Math.max(dt,1e-3)
    this.lastHeading=me.heading
    this.bank=ease(this.bank,stance==='glide'?clamp(-turn*.35,-.6,.6):0,4,dt)
    if(stance==='wall'){
      h.rotation.x=-1.08
      h.position.x+=Math.sin(me.heading)*.3;h.position.z+=Math.cos(me.heading)*.3
    }else if(stance==='glide'){
      h.rotation.x=.52;h.rotation.z=this.bank
    }else if(stance==='dash'){
      h.rotation.x=.3
    }else if(stance==='soar'){
      // Somersault around the waist on each air jump.
      const k=1-q.soar/.48,a=-Math.PI*2*(k*k*(3-2*k))
      h.rotation.x=a
      h.position.y+=1-Math.cos(a);h.position.x-=Math.sin(me.heading)*Math.sin(a);h.position.z-=Math.cos(me.heading)*Math.sin(a)
    }
    h.userData.steer=bike&&g.car?g.car.steer*(.055+.155/(1+Math.abs(g.car.speed)*.29)):0
    this.hero.setOutfit(g.data.assets.outfit,g.data.assets.bag)
    let pose:'ride'|'jump'|'walk'=bike?'ride':!title&&!g.car&&(q.air||stance==='dash')?'jump':'walk'
    let heroSpeed=g.hero.speed
    let motion:Motion|undefined=g.street.room?undefined:g.street.heroMotion
    if(stance&&!motion){
      if(stance==='glide'){motion={kind:'glide',phase:(t*.4)%1};heroSpeed=0}
      else if(stance==='soar'){motion={kind:'soar',phase:1-q.soar/.48};heroSpeed=0}
      else if(stance==='dash'){motion={kind:'dash',phase:.5};heroSpeed=0}
      else if(stance==='zen'){motion={kind:'zen',phase:(t*.2)%1};heroSpeed=0;pose='walk'}
      else if(stance==='wall'){heroSpeed=8.5;pose='walk'}
    }
    if(title)pose=bike?'ride':'walk'
    this.hero.update(heroSpeed,pose,t,dt,motion)
    this.marks.count=this.lamp.count=0
    if(!g.car&&!g.street.room){
      const feet=height(me)+g.hero.jump
      this.shadow(me,0,1.76,1.37,heightField()?standAt(me.x,me.z,feet+.1):undefined)
    }
    let closest=999
    this.beacon.intensity=0
    for(const [v,a] of this.cars){
      if(!g.cars.includes(v)){
        sc.remove(a.root);this.cars.delete(v)
        if(this.riders.has(v)){sc.remove(this.riders.get(v)!.root);this.riders.delete(v)}
      }
    }
    for(const v of g.cars){
      const d=distance(v,c)
      const show=d<(this.quality?94:71)||v===g.targetVan
      const scooter=v.kind==='scooter'
      let a=this.cars.get(v)
      if(!a&&show){
        a=makeRide(v.kind,v.color)
        sc.add(a.root);this.cars.set(v,a)
        if(scooter&&v.mode==='ai'){
          const rider=makePerson(v.id%12+1)
          skipMirror(rider.root);ownDepth(rider.root)
          sc.add(rider.root);this.riders.set(v,rider)
        }
      }
      if(!a)continue
      const rider=this.riders.get(v)
      if(rider)rider.root.visible=show&&v.mode==='ai'
      a.root.visible=show&&!(v===g.car&&g.prefs.camera===3&&g.keys.has('KeyC'))
      if(!show)continue
      const yaw=title&&v===g.cars[0]?-1.2:v.heading
      a.root.position.set(v.x,height(v),v.z)
      a.root.rotation.order='YXZ';a.root.rotation.y=yaw
      a.root.rotation.x=-grade(v,yaw)
      a.root.rotation.z=camber(v.x,v.z,yaw)+clamp(Math.abs(v.speed)/12)*v.steer*(scooter?-.165:.032)
      a.update(v.speed,v.steer,v.brake,t,dt)
      if(rider?.root.visible){
        rider.root.position.copy(a.root.position);rider.root.rotation.copy(a.root.rotation)
        rider.update(0,'ride',t,dt)
      }
      this.shadow(v,yaw,scooter?1.72:3.68,scooter?3.2:6.8)
      // Real shadows only near the camera; farther away the blob decal above is enough.
      castShadows(a.root,v===g.car||d<60)
      if(rider)castShadows(rider.root,d<30)
      if(v.mode!=='park'&&d<65){
        const pool=fwd(v,yaw,5)
        this.mat.makeRotationFromEuler(tilt.set(-grade(pool,yaw),yaw,camber(pool.x,pool.z,yaw))).scale(size.set(scooter?4:6,1,10)).setPosition(pool.x,height(pool)+.035,pool.z)
        this.lamp.setMatrixAt(this.lamp.count++,this.mat)
      }
      if(v.mode==='cop'&&d<closest){
        closest=d
        this.beacon.position.set(v.x,height(v)+2.4,v.z)
        this.beacon.color.setHex(Math.sin(t*18)>0?0x0066ff:0xff2244)
        this.beacon.intensity=11
      }
    }
    for(const b of g.people){
      const d=distance(b,c),show=d<(this.quality?56:37)&&(!title||distance(me,b)>4)
      let a=this.people.get(b)
      if(!a&&show){
        a=makePerson(b.variant);skipMirror(a.root);ownDepth(a.root);sc.add(a.root);this.people.set(b,a)
      }
      if(!a)continue
      a.root.visible=show
      if(!show)continue
      a.root.position.set(b.x,height(b),b.z);a.root.rotation.y=b.heading
      a.update(g.street.actorSpeed(b),'walk',t+b.phase,dt,g.street.actorMotion(b))
      this.shadow(b,0,1.55,1.36)
      castShadows(a.root,d<30)
    }
    for(const q of this.contacts.values())q.root.visible=false
    const passenger=g.job==='story'&&g.data.chapter===5&&g.stage===2&&bike
    const humans=g.street.contact?[...g.street.cops,g.street.contact]:g.street.cops
    if(!title)humans.forEach((b,i)=>{
      const seated=passenger&&b===g.street.contact
      if(!seated&&distance(b,c)>55)return
      const variant=seated?3:b.variant,key=b.role==='officer'?100+i:variant
      let a=this.contacts.get(key)
      if(!a){a=makePerson(variant);skipMirror(a.root);ownDepth(a.root);this.contacts.set(key,a);sc.add(a.root)}
      const m=a.root
      m.visible=true
      if(seated){
        const q=fwd(me,me.heading,-.415)
        m.rotation.copy(h.rotation)
        m.position.set(q.x,height(q)+.053,q.z)
        a.update(0,'ride',t,dt)
      }else{
        m.position.set(b.x,height(b),b.z)
        m.rotation.set(0,b.heading,0)
        a.update(g.street.actorSpeed(b),'walk',t,dt,g.street.actorMotion(b))
        this.shadow(b,0,1.55,1.35)
      }
    })
    this.marks.instanceMatrix.needsUpdate=true
    this.lamp.instanceMatrix.needsUpdate=true
    const front=fwd(me,me.heading,bike?1.03:2.23),target=fwd(me,me.heading,12)
    this.spot.intensity=g.car?20+this.world.night*76:0
    this.spot.position.set(front.x,height(front)+1.1,front.z);this.spot.target.position.set(target.x,height(target)+.1,target.z)
    this.rim.position.set(me.x-1.2,height(me)+2.43,me.z+1.5)
    this.rim.intensity=title?1.25:.42
    if(g.car&&g.skid>3&&g.active&&distance(this.lastTrail,me)>.29){
      const back=fwd(me,me.heading,bike?-.6:-1.22)
      for(const side of bike?[0]:[-.78,.78]){
        const q=fwd(back,me.heading+pi/2,side)
        this.mat.makeRotationY(me.heading).setPosition(q.x,height(q)+.02,q.z)
        this.trail.setMatrixAt(this.trailIndex,this.mat)
        this.trailIndex=(this.trailIndex+1)%288;this.trail.count=Math.min(this.trail.count+1,288)
      }
      this.lastTrail.set(me.x,0,me.z)
      this.trail.instanceMatrix.needsUpdate=true
    }
  }
  markers(title:boolean){
    const g=this.g,goal=g.goal,me=g.pos
    this.chips.forEach((m,i)=>{
      m.visible=!title&&!g.data.chips.includes(i)&&distance(me,chips[i])<68
      m.rotation.set(.12,g.t*1.9,.2);m.position.y=height(chips[i])+1.24+.19*Math.sin(g.t*2.9+i)
    })
    this.waypoint.visible=!!goal&&!title&&g.task?.kind!=='mount'&&g.task?.kind!=='follow'
    this.path=[];this.arrows.count=0;this.wp.show=false
    if(!goal||title)return
    const d=distance(me,goal)
    this.path=worldRoute(me,goal,g.campus,me.heading)
    if(groundHeight(me)!==undefined&&!g.footZone){
      const exit=me.x<0?plaza:places.water
      this.path=[me,...footPath(me,false),...worldRoute(exit,goal,g.campus,me.heading)]
    }
    if(g.footZone){
      const school=goal.x<0
      const gate=school?plaza:places.water
      if(groundHeight(me)!==undefined&&(me.x<0)===school){
        this.path=[me,...footPath(me,true)]
      }else{
        const approach=school?p(-12,30):p(71.7,-90)
        this.path=[...worldRoute(me,gate,g.campus,me.heading),...footPath(approach,true)]
      }
    }
    const xyz=size.set(goal.x,height(goal)+(g.task?.kind==='mount'?1.68:3.24)+Math.sin(g.t*3)*.17,goal.z).project(this.camera)
    this.wp.show=xyz.z<1&&xyz.z>0&&Math.abs(xyz.x)<.94&&Math.abs(xyz.y)<.88&&d>2.9
    this.wp.x=(xyz.x+1)*50;this.wp.y=(1-xyz.y)*50
    this.wp.dir=yawTo(me,this.path.find(q=>distance(q,me)>(groundHeight(me)!==undefined?3:8))??goal)-g.view
    this.waypoint.position.set(goal.x,height(goal)+.056,goal.z)
    this.waypoint.rotation.set(-grade(goal,0),0,camber(goal.x,goal.z,0),'YXZ')
    this.waypoint.visible&&=goal.x>JOIN||goal===places.gate
    const scale=g.task?.kind==='trace'?1.86:1
    this.waypoint.scale.set(scale,g.task?.kind==='trace'?1:.65,scale)
    if(d>9){
      let remaining=65,offset=2.8
      const walking=groundHeight(me)!==undefined||me.x<=JOIN
      for(let i=walking?1:2;i<this.path.length-(walking?0:1)&&remaining>0;i++){
        const a=this.path[i-1],b=this.path[i],len=distance(a,b),yaw=yawTo(a,b)
        if(len<.1)continue
        for(;offset<len&&offset<remaining;offset+=(walking?3.65:5.75)){
          const q=fwd(fwd(a,yaw,offset),yaw-pi/2,walking||a.x<=JOIN||groundHeight(a)!==undefined?0:2.52)
          if(distance(q,me)<3||distance(q,goal)<4)continue
          this.mat.makeRotationFromEuler(tilt.set(-grade(q,yaw),yaw,camber(q.x,q.z,yaw))).setPosition(q.x,height(q)+.084,q.z)
          this.arrows.setMatrixAt(this.arrows.count++,this.mat)
        }
        remaining-=len;offset-=len
      }
      this.arrows.instanceMatrix.needsUpdate=true
    }
  }
  render(dt:number,title:boolean){
    const g=this.g,r=this.renderer,c=this.camera,w=this.world
    nextFrame()
    if(this.quality!==g.prefs.quality)this.resize()
    this.elapsed+=dt;this.frames++
    if(this.elapsed>=1){this.fps=Math.round(this.frames/this.elapsed);this.elapsed=this.frames=0}
    if(g.campus.room>=0){this.ncu.indoor(this,dt);return}
    this.cameraTick(dt,title)
    c.updateMatrixWorld()
    w.update(c,dt,g.t,title?1056:g.data.minutes,title?0:g.prefs.weather,this.quality,g.prefs.art)
    const west=clamp((-g.pos.x-70)/166)
    w.fog.density-=west*(.00465+.001*w.rain+(g.campus.drone?.0009:0))
    w.hemi.intensity+=west*(.17+w.night*.45)
    w.sun.intensity*=1-.13*west
    const lake=distance(g.pos,{x:-550,z:-189})<76
    if(g.pos.x< -189&&!lake)w.roadInfo.wet.value=0
    this.ncu.update(this,dt)
    updateSignals(g.t)
    updateWater(g.t,w.night)
    updateCity(c,w.night)
    this.actors(dt,title)
    this.markers(title||g.clearView||!!g.street.room)
    this.stage.update(dt,title)
    for(const o of this.scene.children)o.matrixWorldAutoUpdate=o.visible
    this.scene.updateMatrixWorld()
    this.rear.glass.visible=false
    if(g.street.room){
      r.shadowMap.needsUpdate=true
      this.indoor.render(this,dt)
      return
    }
    this.indoor.leave()
    w.reflect(r,c,lake?lakeLevel:elevation(g.pos.x,g.pos.z))
    if(g.prefs.camera===3&&g.car?.kind==='scooter'&&!g.keys.has('KeyC'))this.rear.render(r,this.scene,this.cars.get(g.car)!.root,this.hero.root,g.car)
    // Refresh the sun's shadow map inside the main pass, so it is drawn once per frame with the
    // main camera's layers; the mirror passes above reuse last frame's map and its matching matrix.
    r.shadowMap.needsUpdate=true
    this.film.render(r,this.scene,c,title,g.t,w.night,g.boosting,this.stage.look)
  }
}


