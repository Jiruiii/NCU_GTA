import * as T from 'three'
import { CampusRoom } from './campusRoom'
import { buildGate } from './ncuGate'
import { buildAcademics } from './ncuBuildings'
import { buildLake, lakeHeight } from './ncuLake'
import { buildGround } from './ncuGround'
import { buildApproach } from './approach'
import { makePerson } from './actors'
import { radial } from './sky'
import { distance,clamp } from './map'
import { spots, lap } from './campusPlan'
import { setWestGeometry,yawOffset } from './world'
import { campusElevation, lakeLevel } from './terrain'
import type { View } from './view'
import { freeze,skipMirror } from './perf'

const lakeCentre={x:189,z:-211}

const pi=Math.PI
export const ground=(x:number,z:number)=>campusElevation(x,z)+(lakeHeight(x,z)??(Math.abs(x)>6.5&&Math.abs(x)<10.26&&z>18?.098:0))

/** A transformed district of the same outdoor scene and a single main camera. */
export class CampusView {
  rooms=new Map<number,CampusRoom>()
  root=new T.Group()
  lakeGroup=new T.Group()
  lake:ReturnType<typeof buildLake>
  approach=new T.Group()
  walkers=Array.from({length:16},(_,i)=>makePerson(i+1))
  personIds=new Int16Array(this.walkers.length).fill(-1)
  private mat=new T.Matrix4()
  private tilt=new T.Euler(0,0,0,'YXZ')
  private dists=new Float64Array(0)
  private order:number[]=[]
  private inView=new Set<number>()
  shadows=new T.InstancedMesh(new T.PlaneGeometry(1.96,1.44).rotateX(-pi/2),
    new T.MeshBasicMaterial({color:0x110f19,map:radial(),transparent:true,opacity:.8,depthWrite:false}),20)
  lamps=new T.PointLight(0xffedcf,0,8)
  rings=Array.from({length:spots.length+2},()=>new T.Mesh(new T.RingGeometry(1.33,1.41,64).rotateX(-pi/2),
    new T.MeshBasicMaterial({color:0xe8bb60,side:T.DoubleSide,transparent:true,opacity:.84,depthWrite:false})))
  constructor(v:View){
    const w=v.world,c=v.g.campus
    // Scene builders use scene.add, then their baked batches live under a
    // common transform so all camera, light and vehicle coordinates are shared.
    const batch=new T.Scene()
    const street=buildApproach(batch)
    this.approach.add(...batch.children.slice())
    const obstacles=buildGround(batch,w.glow)
    buildAcademics(batch)
    const gate=buildGate(batch,w.glow)
    const statics=batch.children.slice()
    this.root.add(...statics)
    this.lake=buildLake(batch,w.roadInfo)
    this.lakeGroup.add(...batch.children.slice())
    this.lakeGroup.position.y=lakeLevel
    this.root.position.x=-339;this.root.rotation.y=yawOffset
    c.obstacles.push(...obstacles,...gate,...this.lake.obstacles)
    setWestGeometry(c.obstacles,street)
    this.shadows.frustumCulled=false
    this.root.add(this.lakeGroup,this.lamps,this.shadows,...this.rings)
    this.walkers.forEach(w=>{skipMirror(w.root);this.root.add(w.root)})
    v.scene.add(this.root,this.approach)
    // Buildings, ground, gate and the approach road never move; the root only holds them in place.
    freeze([...statics,this.approach])
    this.root.matrixAutoUpdate=false;this.root.updateMatrix()
  }
  indoor(v:View,dt:number){
    const id=v.g.campus.room
    if(!this.rooms.has(id))this.rooms.set(id,new CampusRoom(v,id))
    this.rooms.get(id)!.render(v,dt)
  }
  update(v:View,dt:number){
    const g=v.g,c=g.campus,h=c.pawn,t=g.t,w=v.world
    this.approach.visible=g.pos.x<47&&g.pos.x> -564
    this.root.visible=g.pos.x< -56
    if(!this.root.visible)return
    c.movePeople()
    this.lamps.position.set(h.x,ground(h.x,h.z)+2.8,h.z)
    this.lamps.intensity=c.active?.54+w.night*6:0
    const near=distance(h,lakeCentre)
    this.lakeGroup.visible=near<235||c.drone
    if(this.lakeGroup.visible)this.lake.update(t,w.night)
    const mat=this.mat
    this.shadows.count=0
    // Nearest walkers first: each distance is measured once (the sort used to re-measure both
    // sides of every comparison) and no arrays are rebuilt per frame. Same order as before.
    const people=c.people,range=c.drone?104:65
    if(this.dists.length<people.length)this.dists=new Float64Array(people.length)
    const dists=this.dists,order=this.order
    order.length=0
    for(let i=0;i<people.length;i++){
      const d=distance(h,people[i])
      dists[i]=d
      if(d<range)order.push(i)
    }
    order.sort((a,b)=>dists[a]-dists[b])
    // Reserve a model for each visible walker so two people passing one
    // another don't swap faces as their order by distance changes.
    const ids=this.personIds
    const idsInView=this.inView
    idsInView.clear()
    for(let k=0;k<order.length&&k<ids.length;k++)idsInView.add(people[order[k]].id)
    for(let i=0;i<ids.length;i++)if(!idsInView.delete(ids[i]))ids[i]=-1
    for(const id of idsInView)ids[ids.indexOf(-1)]=id
    this.walkers.forEach((human,i)=>{
      const p=c.people[ids[i]],root=human.root
      root.visible=root.matrixWorldAutoUpdate=!!p
      if(!p)return
      root.rotation.y=p.heading;root.position.set(p.x,ground(p.x,p.z),p.z)
      human.update(p.speed,'walk',t,dt)
      const dx=(ground(p.x+.6,p.z)-ground(p.x-.6,p.z))/1.2
      const dz=(ground(p.x,p.z+.6)-ground(p.x,p.z-.6))/1.2
      mat.makeRotationFromEuler(this.tilt.set(-Math.atan(dz),0,Math.atan(dx)))
      this.shadows.setMatrixAt(this.shadows.count++,mat.setPosition(p.x,root.position.y+.04,p.z))
    })
    this.shadows.instanceMatrix.needsUpdate=true
    const goal=c.goal
    this.rings.forEach((m,i)=>{
      const spot=i<spots.length?spots[i]:c.running?lap[c.lapIndex+i-spots.length]:undefined
      m.visible=!!spot&&!g.clearView&&(!c.running||i>=spots.length)
      if(!m.visible||!spot)return
      const selected=spot===goal,done=c.stamps.includes(i)
      m.position.set(spot.x,ground(spot.x,spot.z)+.095,spot.z)
      const {x,z}=spot
      m.rotation.set(Math.atan((ground(x,z+1)-ground(x,z-1))*.5)*-1,0,Math.atan((ground(x+1,z)-ground(x-1,z))*.5))
      m.material.color.setHex(selected?(c.canBurst?0x50ffac:0xffce6f):done?0x86d4b9:0x9bfded)
      m.scale.setScalar(c.running?2.61:selected?1.22:1)
      m.material.opacity=selected?.94:done?.35:.71
    })
  }
}
