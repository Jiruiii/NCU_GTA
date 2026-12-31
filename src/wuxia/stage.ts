import * as T from 'three'
import type {View} from '../view'
import type {Look} from '../post'
import {Ambience,softDot} from './scenery'
import {Lanterns,Meadow,lotus} from './props'
import {Effects} from './fx'
import {groundAt,type HeightField} from './field'
import {skipMirror} from '../perf'

/** Everything the wuxia art direction adds to the shared outdoor scene. */
export class Stage{
  dot=softDot()
  ambience:Ambience
  lanterns:Lanterns
  fx:Effects
  meadow?:Meadow
  look:Look={art:1,sunUV:new T.Vector2(),sunOn:0,sunCol:new T.Color(),mistCol:new T.Color(),sunDir:new T.Vector3(),mistDensity:.003,mistBase:0,rain:0}
  private sunPoint=new T.Vector3()
  constructor(readonly v:View){
    const sc=v.scene
    this.ambience=new Ambience(sc,this.dot)
    this.lanterns=new Lanterns(sc,this.dot)
    const pond=lotus(sc)
    this.fx=new Effects(sc,v.g.jianghu,this.dot)
    // Drifting particles, mist, lotus pads and effects stay out of the wet-road mirror pass.
    const a=this.ambience
    for(const o of [a.petals.mesh,a.glows.mesh,a.mist.mesh,pond.pads,pond.blooms,this.fx.group])skipMirror(o)
  }
  /** Called once the roofs are baked: the meadow reads the same height map. */
  baked(f:HeightField){
    this.meadow=new Meadow(this.v.scene,f,this.v.g.prefs.quality)
  }
  update(dt:number,title:boolean){
    const v=this.v,g=v.g,w=v.world,c=v.camera,art=g.prefs.art
    const cam=c.position
    const ground=groundAt({x:cam.x,z:cam.z})
    const campus=cam.x< -262
    this.ambience.update(w,{time:g.t,cam,ground,campus,quality:v.quality,art})
    this.lanterns.update(g.t,w.night,art)
    this.meadow?.update(cam,g.t,campus&&v.quality>0&&!g.street.room,art,w.night)
    const showSash=!title&&!g.car&&g.prefs.camera!==3&&!g.street.room&&art>0
    this.fx.update(dt,g.t,art,c,v.hero.root,showSash,who=>{
      const p=who as {x:number,z:number}
      return new T.Vector3(p.x,groundAt(p),p.z)
    })
    // Sun position on screen for the light shafts.
    const L=this.look
    L.art=art
    this.sunPoint.copy(cam).addScaledVector(w.sunDir,400).project(c)
    const inFront=this.sunPoint.z<1&&this.sunPoint.z>-1
    L.sunUV.set((this.sunPoint.x+1)/2,(this.sunPoint.y+1)/2)
    const margin=Math.max(Math.abs(this.sunPoint.x),Math.abs(this.sunPoint.y))
    L.sunOn=inFront?(1-Math.min(1,Math.max(0,(margin-1)/.8)))*(1-w.night)*(1-w.rain*.8):0
    L.sunCol.copy(w.sunCol);L.mistCol.copy(w.mist);L.sunDir.copy(w.sunDir)
    L.mistDensity=w.mistDensity
    L.mistBase=ground-1
    L.rain=w.rain
  }
}
