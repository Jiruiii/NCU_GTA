import {angle,ease,fwd,resolve,type P} from '../map'
import {JOIN,limits,setWaterWalk,waterAt} from '../world'
import {groundAt,heightField,solidAt,standAt,topAt} from './field'
import type {Jianghu} from './jianghu'

export type Stance='glide'|'wall'|'soar'|'dash'|'air'|'zen'|undefined

// Corridors of the shared world frame: downtown, Zhongda Road and the campus.
function inside(x:number,z:number){
  if(x>-189.6)return x<189.6&&Math.abs(z)<189.6
  if(x>JOIN)return Math.abs(z)<10.4
  return x>limits.west+.4&&z>limits.north+.4&&z<limits.south-.4
}

/**
 * Light-body movement for the hero on foot outdoors. Ground walking keeps the
 * original street collision; once the feet are well above the ground the baked
 * roof map takes over, so the hero can run up walls, cross roofs and glide.
 */
export class Qinggong{
  air=false
  jumps=0
  glide=false
  wall:{yaw:number,start:number}|null=null
  dash=0
  dashYaw=0
  skim=false
  perch=false
  elevated=false
  soar=0
  landed=0
  spaceHeld=false
  lastJump=-9
  lastX=0
  lastZ=0
  splash=0
  airTime=0
  fallFrom=0
  /** Metres climbed on walls since the last landing. */
  climbed=0
  constructor(readonly j:Jianghu){}
  get stance():Stance{
    if(this.j.meditating)return 'zen'
    if(this.wall)return 'wall'
    if(this.dash>0)return 'dash'
    if(this.glide)return 'glide'
    if(this.soar>0)return 'soar'
    if(this.air)return 'air'
  }
  reset(){
    this.air=this.glide=this.perch=this.elevated=this.skim=false
    this.wall=null;this.dash=this.soar=0;this.jumps=0;this.climbed=0
    setWaterWalk(false)
  }
  /** Feet height in world space. */
  feet(h:P&{jump:number}){return groundAt(h)+h.jump}
  /** The baked surface we would land on when descending onto (x,z) from `from`. */
  private below(x:number,z:number,from:number){
    return heightField()?standAt(x,z,from+.06):groundAt({x,z})
  }
  startDash(){
    const g=this.j.g,h=g.hero
    if(this.wall||this.dash>0||g.car||g.street.room)return false
    const k=g.keys,forward=+k.has('KeyW')-+k.has('KeyS'),left=+k.has('KeyA')-+k.has('KeyD')
    this.dashYaw=forward||left?g.view+Math.atan2(left,forward):h.heading
    this.dash=.24;h.heading=this.dashYaw
    return true
  }
  /** Ground-level collision, letting the walker skim across the lake if allowed. */
  ground(h:P){
    setWaterWalk(this.skim)
    const n=resolve(h,.4,true)
    setWaterWalk(false)
    return n
  }
  step(dt:number){
    const j=this.j,g=j.g,h=g.hero,s=g.street,keys=g.keys
    const held=(c:string)=>keys.has(c)
    // Respawns, doors, cars and fast travel teleport the hero: start afresh.
    if(Math.hypot(h.x-this.lastX,h.z-this.lastZ)>6&&this.dash<=0){
      this.reset()
      if(h.jump>0){this.air=true}
    }
    if(!this.air&&!this.wall&&h.jump<=0)this.perch=false
    const field=!!heightField()
    const forward=+held('KeyW')-+held('KeyS'),left=+held('KeyA')-+held('KeyD')
    const active=!!(forward||left)
    const lock=!!(s.motion||s.robbery)||j.meditating||j.vistaTime>0
    const yaw=g.view+Math.atan2(left,forward)
    const sprint=held('ShiftLeft')
    const space=held('Space'),pressed=space&&!this.spaceHeld
    this.spaceHeld=space
    this.soar=Math.max(0,this.soar-dt)
    this.landed=Math.max(0,this.landed-dt)
    const gr=groundAt(h)
    let feet=gr+h.jump
    const before=feet
    // Heading and horizontal speed.
    if(this.wall){
      h.heading=this.wall.yaw;h.speed=0
    }else if(this.dash>0){
      this.dash-=dt
      h.heading=this.dashYaw
      h.speed=this.dash>0?21:Math.min(h.speed,sprint?9:6)
    }else{
      const turn=this.glide?2.4:this.air?7:17
      if(active&&!lock)h.heading+=angle(yaw-h.heading)*Math.min(1,dt*turn)
      if(s.blocking)h.heading=g.view
      const run=g.economy.has('shoes')?9.204:7.8
      const target=lock?0:s.blocking?2:sprint?run:4.3
      if(this.glide){
        if(!active)h.heading+=angle(g.view-h.heading)*Math.min(1,dt*1.3)
        h.speed=ease(h.speed,11.5,1.6,dt)
      }else if(this.air){
        h.speed=active&&!lock?ease(h.speed,Math.max(target,h.speed*.985),2.2,dt):ease(h.speed,0,1.1,dt)
      }else h.speed=ease(h.speed,active?target:0,lock?32:active?10:16,dt)
    }
    // Vertical motion.
    if(this.wall){
      const w=this.wall
      const climbing=held('KeyW')&&j.qi>0
      const ahead=fwd(h,w.yaw,.6)
      if(pressed){
        // Kick off the wall, regaining an air jump.
        this.wall=null;this.air=true;h.vy=7.1;this.jumps=Math.max(0,this.jumps-1)
        h.heading=w.yaw+Math.PI;h.speed=6.5;this.lastJump=g.t;this.soar=.45
        Object.assign(h,fwd(h,h.heading,.25))
        j.emit('soar',h,feet,h.heading);g.sound('soar')
      }else if(!climbing||this.climbed>j.wallReach||!field){
        this.wall=null;this.air=true;h.vy=Math.min(h.vy,.5)
        Object.assign(h,fwd(h,w.yaw+Math.PI,.25))
        if(this.climbed>j.wallReach&&climbing)g.pop('一口氣只能攀這麼高　先落腳再上，或收集殘卷','click',1.6)
      }else{
        feet+=7.4*dt;h.vy=0;this.climbed+=7.4*dt
        j.drain(10.5*dt)
        if(!solidAt(ahead.x,ahead.z,feet,.35)){
          // Vault the parapet onto whatever is up there.
          const top=topAt(ahead.x,ahead.z)
          feet=Math.max(feet,top+.02)
          Object.assign(h,fwd(h,w.yaw,.75))
          this.wall=null;this.air=true;h.vy=3.2;h.speed=3.4
          j.emit('vault',h,feet,w.yaw);g.sound('soar')
        }
      }
    }else if(this.air){
      this.airTime+=dt
      if(pressed&&!lock){
        if(this.jumps<j.airJumps&&j.spend(10)){
          h.vy=7.3;this.jumps++;this.lastJump=g.t;this.soar=.48
          j.emit('soar',h,feet,h.heading);g.sound('soar')
        }else if(this.jumps>=j.airJumps&&j.qi<=1)g.pop('內力耗盡，無法再借力','click',.9)
      }
      this.glide=space&&h.vy<.5&&g.t-this.lastJump>.26&&j.qi>0&&this.dash<=0&&!lock
      if(this.dash>0)h.vy=ease(h.vy,.35,10,dt)
      else if(this.glide){h.vy=ease(h.vy,-1.9,3.2,dt);j.drain(4.2*dt)}
      else h.vy-=17*dt
      feet+=h.vy*dt
    }else{
      this.airTime=0
      if(pressed&&!lock&&!s.room){
        h.vy=6.7;this.air=true;this.jumps=0;this.lastJump=g.t;this.fallFrom=feet
        feet+=h.vy*dt;g.sound('jump')
      }
    }
    // Horizontal movement with collision.
    const moveYaw=this.dash>0?this.dashYaw:(s.blocking&&active?yaw:h.heading)
    const dist=lock&&this.dash<=0?0:h.speed*dt
    const gNow=groundAt(h)
    this.elevated=field&&(feet>gNow+.9||this.perch||this.wall!==null)
    if(dist>0&&!this.wall){
      const nx=h.x+Math.sin(moveYaw)*dist,nz=h.z+Math.cos(moveYaw)*dist
      if(this.elevated){
        const step=this.air?.3:.55
        const free=(x:number,z:number)=>{
          if(!inside(x,z))return false
          if(solidAt(h.x,h.z,feet,step))return true
          return !solidAt(x,z,feet,step)&&!solidAt(x+Math.sin(moveYaw)*.36,z+Math.cos(moveYaw)*.36,feet,step)
        }
        if(free(nx,nz)){h.x=nx;h.z=nz}
        else{
          const wallAhead=!free(h.x+Math.sin(moveYaw)*.4,h.z+Math.cos(moveYaw)*.4)
          if(free(nx,h.z))h.x=nx
          else if(free(h.x,nz))h.z=nz
          if(wallAhead&&forward>0&&!lock&&j.qi>6&&(this.air||sprint))this.climb(h,moveYaw,feet)
        }
      }else{
        h.x=nx;h.z=nz
        this.skim=j.walksOnWater&&j.qi>1&&h.speed>3.4&&g.campus.active
        const n=this.ground(h)
        if(n&&field&&forward>0&&!lock&&j.qi>6&&(sprint||this.air)&&n.x*Math.sin(moveYaw)+n.z*Math.cos(moveYaw)<-.55){
          const probe=fwd(h,moveYaw,.62)
          if(topAt(probe.x,probe.z)>feet+1.6)this.climb(h,moveYaw,feet)
        }
      }
    }else if(!this.elevated&&!this.wall){
      this.skim=j.walksOnWater&&j.qi>1&&h.speed>3.4&&g.campus.active
      this.ground(h)
    }
    // Lake surface: skimming costs qi; stopping or running dry drops you to the bank.
    const wet=g.campus.active&&!this.air&&!this.elevated&&waterAt(h)
    if(wet){
      j.drain(8*dt)
      this.splash-=dt
      if(this.splash<=0){this.splash=.13;j.emit('splash',h,feet,h.heading)}
    }
    // Landing, ceilings and walking off edges.
    const g2=groundAt(h)
    if(this.wall){
      // stays on the wall
    }else if(this.air){
      const floor=this.below(h.x,h.z,before)
      if(h.vy<=0&&feet<=floor){
        const drop=this.fallFrom-floor
        feet=floor;h.vy=0
        this.air=this.glide=false;this.jumps=0;this.landed=.3;this.climbed=0
        this.perch=floor>g2+.5
        if(drop>3.5||this.airTime>1.1){j.emit('land',h,feet,h.heading);g.sound('land')}
        this.airTime=0
      }
      if(this.air&&h.vy>0)this.fallFrom=Math.max(this.fallFrom,feet)
      else if(this.air)this.fallFrom=Math.max(this.fallFrom,feet)
    }else{
      const floor=this.below(h.x,h.z,feet+.5)
      if(floor<feet-.45){
        // Walked off a roof edge.
        this.air=true;h.vy=0;this.jumps=0;this.fallFrom=feet;this.lastJump=g.t-1
      }else feet=floor
      this.perch=feet>g2+.5
    }
    if(!this.air&&!this.wall&&!this.perch)feet=g2
    h.jump=Math.max(0,feet-g2)
    if(h.jump===0&&this.air&&h.vy<=0&&!this.wall){this.air=this.glide=false;this.jumps=0;h.vy=0}
    if(!this.air&&!this.wall)h.vy=0
    this.elevated=field&&(h.jump>.9||this.perch||this.wall!==null)
    this.lastX=h.x;this.lastZ=h.z
  }
  private climb(h:P&{heading:number,speed:number,vy:number},yaw:number,feet:number){
    const j=this.j,g=j.g
    if(this.climbed>j.wallReach)return
    // Square up to the facade: snap to the nearest of the four axes of the street grid.
    const snap=Math.round(yaw/(Math.PI/2))*Math.PI/2
    const face=Math.abs(angle(yaw-snap))<.6?snap:yaw
    this.wall={yaw:face,start:feet}
    this.air=false;this.glide=false
    h.vy=0;h.speed=0;h.heading=face
    j.emit('wall',h,feet,face)
    g.sound('soar')
    if(j.g.data.wuxia.tips<3){j.g.data.wuxia.tips++;g.pop('飛簷走壁　按住 W 向上，空白鍵蹬牆','pass',2.2)}
  }
}
