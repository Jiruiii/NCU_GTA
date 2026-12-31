import * as T from 'three'
import type {View} from './view'
import {loftBlocked} from './loft'
import {makeHome} from './homes'
import {makeShop} from './interiors'
import {makePerson} from './actors'
import {radial} from './sky'
import {clamp,distance,fwd,type P} from './map'
import type {StreetLife} from './life'
import {NO_MIRROR} from './perf'

// Indoor coordinates run from the doorway at +Z to the counter at -Z.
// Only the occupied branch owns a scene. Reuse rigs and the view through the glass.
export class ShopView {
  room:StreetLife['room']=null
  shop?:ReturnType<typeof makeShop>
  camera=new T.PerspectiveCamera(64,1,.075,540)
  outside=(()=>{const c=new T.PerspectiveCamera(66,1.5,.075,540);c.layers.enable(NO_MIRROR);return c})()
  rt=new T.WebGLRenderTarget(640,420,{type:T.HalfFloatType})
  glass=new T.Mesh(new T.PlaneGeometry(4.45,2.91),new T.MeshBasicMaterial({map:this.rt.texture}))
  figures=new Map<number,ReturnType<typeof makePerson>>()
  layer=new T.Group()
  shadow=new T.MeshBasicMaterial({color:0x1f1721,map:radial(),transparent:true,opacity:.92,depthWrite:false})
  shadows=Array.from({length:4},()=>new T.Mesh(new T.PlaneGeometry(1.55,1.26).rotateX(-Math.PI/2),this.shadow))
  last=-1
  decorKey=''
  constructor(){
    this.glass.position.set(0,1.423,5.79);this.glass.rotation.y=Math.PI
    this.layer.add(this.glass,...this.shadows)
  }
  leave(){
    if(!this.shop)return
    this.layer.removeFromParent()
    this.shop.dispose()
    this.shop=undefined;this.room=null
  }
  figure(key:number,kind:number){
    let actor=this.figures.get(key)
    if(!actor){
      actor=makePerson(kind)
      this.figures.set(key,actor);this.layer.add(actor.root)
    }
    return actor
  }
  // Off-axis projection with the near plane at the shop front. The view of the
  // actual street moves with the indoor camera, including cars passing outside.
  street(view:View){
    const c=this.camera,store=this.room!.store,g=view.g
    const eye=c.position,dist=Math.max(.2,5.79-eye.z),yaw=store.yaw+Math.PI
    const cam=this.outside,world=fwd(fwd(store,yaw,-dist),yaw+Math.PI/2,eye.x)
    const r=view.renderer,road=view.world.roadInfo
    const wet=road.wet.value
    cam.position.set(world.x,eye.y+.1,world.z)
    cam.rotation.set(0,store.yaw,0)
    cam.near=dist
    cam.projectionMatrix.makePerspective(eye.x-2.225,eye.x+2.225,2.878-eye.y,-.032-eye.y,dist,540)
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    cam.updateMatrixWorld()
    road.wet.value=0
    r.setRenderTarget(this.rt)
    r.render(view.scene,cam)
    r.setRenderTarget(null)
    road.wet.value=wet
    this.last=g.t
  }
  render(view:View,dt:number){
    const g=view.g,s=g.street,room=s.room!
    const night=g.data.minutes<360||g.data.minutes>=1110
    const key=room.home===undefined?'':g.data.assets.decor.join()+String(night)
    if(room!==this.room||key!==this.decorKey){
      this.leave()
      this.room=room;this.decorKey=key
      this.shop=room.home===undefined?makeShop(room.store.brand):makeHome(room.home,g.data.assets.decor,night)
      room.fixtures=this.shop.obstacles
      this.shop.scene.add(this.layer)
      this.shop.scene.environment=view.scene.environment
      this.shop.scene.environmentIntensity=.19
      this.last=-1
    }
    const h=room.hero,cam=this.camera,yaw=g.view+(g.keys.has('KeyC')?Math.PI:0)
    const first=g.prefs.camera===3,y=room.height??0
    const q=fwd(h,yaw+Math.PI/2,first?0:.38)
    const offset=first?.12:-(g.prefs.camera===1?3.6:g.prefs.camera===2?1.72:2.66)
    let point:P=q
    for(let i=1;i<=24;i++){
      const a=fwd(q,yaw,offset*i/24)
      if(Math.abs(a.x)>5.14||Math.abs(a.z)>5.44)break
      const eyeY=y+(first?1.65:1.54+distance(a,h)*Math.tan(g.pitch))
      if(room.home===2&&loftBlocked(a,eyeY))break
      if(!first&&!y&&room.fixtures.some(o=>Math.abs(a.x-o.x)<o.w/2+.12&&Math.abs(a.z-o.z)<o.d/2+.12))break
      point=a
    }
    const d=distance(point,h)
    const shake=g.hit*.095+Math.max(0,s.damageFlash)*.25
    cam.position.set(clamp(point.x,-5.13,5.13)+shake*(Math.random()-.5),
      first?1.65+y:clamp(1.54+y+d*Math.tan(g.pitch),y+.73,room.home===2?5.5:3.33)+shake*Math.random(),clamp(point.z,-5.4,5.4))
    const target=fwd(q,yaw,first?5:2.15)
    cam.lookAt(target.x,y+(first?1.65-(g.pitch-.16)*5:1.43-(g.pitch-.215)*1.85),target.z)
    cam.near=first?.18:.075
    cam.aspect=view.camera.aspect;cam.fov=(first?74:64)+Math.max(0,1.48-cam.aspect)*17
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    for(const actor of this.figures.values())actor.root.visible=false
    for(const m of this.shadows)m.visible=false
    const player=this.figure(0,0)
    player.setOutfit(g.data.assets.outfit,g.data.assets.bag)
    player.root.position.set(h.x,y,h.z);player.root.rotation.y=h.heading
    const hands=first&&!g.keys.has('KeyC')&&!!s.heroMotion
    player.root.visible=hands||!first&&d>.67
    if(player.root.userData.head)player.root.userData.head.scale.setScalar(hands?.001:1)
    player.update(h.speed,'walk',g.t,dt,s.heroMotion)
    this.shadows[0].visible=true
    this.shadows[0].position.set(h.x,y+.02,h.z)
    room.people.forEach((b,i)=>{
      const a=this.figure((i+1)*100+b.variant,b.variant)
      a.root.visible=true;a.root.position.set(b.x,0,b.z);a.root.rotation.y=b.heading
      a.update(s.actorSpeed(b),'walk',g.t+i*.83,dt,s.actorMotion(b))
      const m=this.shadows[i+1];m.position.set(b.x,.02,b.z);m.visible=true
    })
    if(this.last<0||Math.cos(yaw)>-.6&&g.t-this.last>(view.quality?.06:.14))this.street(view)
    view.renderer.shadowMap.needsUpdate=true
    view.film.render(view.renderer,this.shop!.scene,cam,false,g.t,0,false)
  }
}
