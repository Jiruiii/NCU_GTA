import * as T from 'three'
import { buildLab } from './ncuLab'
import { buildLibrary } from './ncuLibrary'
import { buildDining } from './ncuDining'
import { makePerson } from './actors'
import { radial } from './sky'
import { fwd,clamp } from './map'
import type { View } from './view'

const pi=Math.PI
export class CampusRoom {
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(65,1,.055,70)
  hero=makePerson(0)
  staff:ReturnType<typeof makePerson>[]=[]
  pins:T.Mesh[]=[]
  spot=new T.Mesh(new T.RingGeometry(.87,.94,56).rotateX(-pi/2),new T.MeshBasicMaterial({
    color:0xffc259,transparent:true,opacity:.8,depthWrite:false
  }))
  shadow=new T.Mesh(new T.PlaneGeometry(1.75,1.42).rotateX(-pi/2),
    new T.MeshBasicMaterial({map:radial(),color:0x0d0b13,transparent:true,opacity:.83,depthWrite:false}))
  constructor(v:View,id:number){
    const sc=this.scene
    sc.background=new T.Color(0x85929a)
    const sun=new T.DirectionalLight(0xffebcd,1.4)
    sun.position.set(4,8,4)
    sc.environment=v.world.scene.environment
    sc.environmentIntensity=.33
    sc.add(new T.HemisphereLight(0xf1f7ff,0xe3caab,1.9),sun)
    for(const z of [-4,4]){
      const light=new T.PointLight(0xffeedb,11,10,1.6)
      light.position.set(0,3.42,z)
      sc.add(light)
    }
    const props=(id===4?buildLibrary:id===14?buildLab:buildDining)(sc)
    v.g.campus.furniture.set(id,props)
    if(id===16){
      for(let i=-1;i<=1;i++){
        const clerk=makePerson(9+i)
        clerk.root.position.set(i*5.24,0,-7.3)
        this.staff.push(clerk)
        sc.add(clerk.root)
      }
    }
    this.spot.position.set(0,.064,-4.47)
    for(const i of id===16?[-1,0,1]:[0]){
      const pin=new T.Mesh(new T.OctahedronGeometry(.112),new T.MeshBasicMaterial({color:0xffbf43}))
      pin.position.set(i*5.24,1.24,-5.36)
      this.pins.push(pin)
      sc.add(pin)
      if(i){
        const ring=this.spot.clone()
        ring.position.x=i*5.24
        ring.scale.setScalar(.81)
        sc.add(ring)
      }
    }
    sc.add(this.hero.root,this.shadow,this.spot)
  }
  render(v:View,dt:number){
    const g=v.g,h=g.campus.inside,fp=g.prefs.camera===3,s=this.scene,c=this.camera
    const yaw=g.view+(g.keys.has('KeyC')?pi:0)
    const reach=fp?0:g.prefs.camera===2?1.86:3.45
    let d=reach
    const base=fwd(h,yaw+pi/2,fp?0:-.31)
    for(let j=.1;j<reach;j+=.11){
      const v=fwd(base,yaw,-j)
      if(Math.abs(v.x)>7.64||Math.abs(v.z)>8.59){d=Math.max(0,j-.1);break}
    }
    const p=fwd(base,yaw,-d),at=fwd(base,yaw,4.5)
    c.aspect=v.camera.aspect;c.fov=d<.8?77:67;c.updateProjectionMatrix()
    c.position.set(p.x,clamp(1.63+.13*d+Math.sin(g.pitch)*d,.51,3.25),p.z)
    c.lookAt(at.x,1.63-4.5*Math.sin(g.pitch-.045),at.z)
    this.hero.root.visible=d>.88
    this.hero.root.position.set(h.x,0,h.z)
    this.hero.root.rotation.y=h.heading
    this.hero.setOutfit(g.data.assets.outfit,g.data.assets.bag)
    this.hero.update(h.speed,'walk',g.t,dt)
    this.shadow.position.set(h.x,.037,h.z)
    this.staff.forEach(a=>a.update(0,'walk',g.t,dt))
    for(const pin of this.pins){
      pin.visible=!g.clearView&&Math.hypot(h.x-pin.position.x,h.z-pin.position.z)>1.65
      pin.position.y=1.46+.093*Math.sin(3*g.t)
      pin.rotation.y=g.t
    }
    this.spot.material.visible=!g.clearView
    this.spot.visible=!g.clearView
    this.spot.material.opacity=.75+.16*Math.sin(g.t*3)
    v.film.render(v.renderer,s,c,false,g.t,0,false)
  }
}
