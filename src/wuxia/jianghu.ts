import type {Game} from '../game'
import {clamp,distance,fwd,type P} from '../map'
import {groundAt,heightField,peakNear,roofLevel} from './field'
import {Qinggong} from './qinggong'
import {courses,milestones,scrolls,vistas} from './places'

export type FxKind='soar'|'vault'|'wall'|'land'|'dash'|'splash'|'palm'|'sword'|'seal'|'zen'|'scroll'|'vista'|'lantern'|'ring'
export type Fx={kind:FxKind,x:number,y:number,z:number,yaw:number}
export type Skill={id:'palm'|'sword'|'seal'|'zen',name:string,cost:number,cool:number,need:number}
export const skills:Skill[]=[
  {id:'palm',name:'推雲掌',cost:22,cool:1.1,need:0},
  {id:'sword',name:'流光劍氣',cost:28,cool:1.5,need:4},
  {id:'seal',name:'定身訣',cost:40,cool:7,need:8},
  {id:'zen',name:'打坐調息',cost:0,cool:.6,need:0},
]
type Blade={x:number,y:number,z:number,yaw:number,run:number,hit:Set<object>}
export type Point3=P&{y:number}

/** The martial side of the game: inner energy, skills, scrolls, look-outs and trials. */
export class Jianghu{
  qi=100
  fx:Fx[]=[]
  blades:Blade[]=[]
  cooldown=[0,0,0,0]
  meditating=false
  vistaTime=0
  vistaId=-1
  blessing=0
  pending:{at:number,run:()=>void}[]=[]
  trial:{course:number,index:number,time:number}|null=null
  sealed=new Map<object,number>()
  move:Qinggong
  private seats:Point3[]|null=null
  private looks:Point3[]|null=null
  private rings:Point3[][]|null=null
  constructor(readonly g:Game){this.move=new Qinggong(this)}
  get data(){return this.g.data.wuxia}
  get count(){return this.data.scrolls.length}
  get qiMax(){return 100+10*this.data.vistas.length+(this.count>=12?50:0)}
  get airJumps(){return this.count>=2?2:1}
  get wallReach(){return this.count>=6?64:26}
  get walksOnWater(){return this.count>=10}
  get thrifty(){return this.count>=16?.5:1}
  unlocked(i:number){return this.count>=skills[i].need}
  emit(kind:FxKind,at:P,y:number,yaw=0){
    if(this.fx.length<64)this.fx.push({kind,x:at.x,y,z:at.z,yaw})
  }
  spend(n:number){
    n*=this.thrifty
    if(this.qi<n)return false
    this.qi-=n;return true
  }
  drain(n:number){this.qi=Math.max(0,this.qi-n*this.thrifty)}
  /** Scroll positions sit on the roofs that were baked when the view loaded. */
  get scrollSpots(){
    if(this.seats)return this.seats
    const list=scrolls.map(s=>{
      const p=peakNear(s.at.x,s.at.z,s.r)
      return {x:p.x,z:p.z,y:p.y+1.15}
    })
    if(heightField())this.seats=list
    return list
  }
  get vistaSpots(){
    if(this.looks)return this.looks
    const list=vistas.map((v,i)=>{
      if(i===3&&heightField()){
        // The tallest tower downtown is chosen from the baked roofs.
        let best={x:v.at.x,z:v.at.z,y:-Infinity}
        for(let x=-150;x<=150;x+=60)for(let z=-150;z<=150;z+=60){
          if(Math.abs(x+30)<1&&Math.abs(z-30)<1)continue
          const q=peakNear(x,z,7)
          if(q.y>best.y)best={x:q.x,z:q.z,y:q.y}
        }
        return best
      }
      const p=peakNear(v.at.x,v.at.z,v.r)
      return {x:p.x,z:p.z,y:p.y}
    })
    if(heightField())this.looks=list
    return list
  }
  ringSpots(course:number){
    if(this.rings)return this.rings[course]
    const list=courses.map(c=>c.rings.map(r=>({x:r.x,z:r.z,y:roofLevel(r.x,r.z,6)+2.7})))
    if(heightField())this.rings=list
    return list[course]
  }
  /** Forget cached positions after the roofs are re-baked. */
  rebake(){this.seats=this.looks=this.rings=null}
  get onFoot(){
    const g=this.g
    return !g.car&&!g.street.room&&g.campus.room<0&&!g.campus.running
  }
  get feet(){return groundAt(this.g.hero)+this.g.hero.jump}
  /** Scrolls, look-outs and trials need the baked roofs; headless tests have none. */
  get ready(){return !!heightField()}
  get vistaHere(){
    if(!this.ready||!this.onFoot||this.move.air)return -1
    const h=this.g.hero,feet=this.feet
    return this.vistaSpots.findIndex(v=>Math.hypot(v.x-h.x,v.z-h.z)<3.2&&Math.abs(v.y-feet)<1.6)
  }
  get trialHere(){
    if(!this.ready||!this.onFoot||this.trial||this.move.air)return -1
    const h=this.g.hero
    return courses.findIndex(c=>distance(c.start,h)<3.2&&this.g.hero.jump<.5)
  }
  get prompt(){
    if(this.vistaTime>0)return ''
    const v=this.vistaHere
    if(v>=0)return (this.data.vistas.includes(v)?'登高望遠　':'登高望遠　悟出新境　')+vistas[v].name
    const t=this.trialHere
    if(t>=0)return '輕功挑戰「'+courses[t].name+'」'+(this.data.trials[t]?'　最佳 '+this.data.trials[t].toFixed(1)+' 秒':'')
    return ''
  }
  /** Handles E when standing on a look-out or at the start of a trial. */
  action(){
    const g=this.g
    if(this.vistaTime>0)return true
    const v=this.vistaHere
    if(v>=0){this.contemplate(v);return true}
    const t=this.trialHere
    if(t>=0&&g.job==='free'||t>=0&&!g.task?.action){
      if(g.stars||g.onClock){g.pop('先解除通緝或結束計時');return true}
      this.trial={course:t,index:0,time:0}
      this.qi=this.qiMax
      g.pop('「'+courses[t].name+'」開始　依序穿過金環','pass',2.4)
      return true
    }
    return false
  }
  contemplate(i:number){
    const g=this.g,d=this.data
    this.vistaId=i;this.vistaTime=8.5;this.meditating=false
    g.hero.speed=0
    const first=!d.vistas.includes(i)
    if(first){
      d.vistas.push(i)
      g.credit(200,'登高望遠 · '+vistas[i].name)
      g.save()
    }
    this.qi=this.qiMax;g.life=100
    const at=this.vistaSpots[i]
    this.emit('vista',at,at.y,0)
    g.sound('vista')
    if(first)g.pop('悟出新境　內力上限 +10　+$200','done',3)
  }
  cast(i:number){
    const g=this.g,s=g.street,h=g.hero,sk=skills[i]
    if(!sk)return
    if(g.car){g.pop('下車後才能施展武學','click',1.2);return}
    if(s.room||g.campus.room>=0){g.pop('室內施展不開','click',1.2);return}
    if(!this.unlocked(i)){g.pop(sk.name+'　需要 '+sk.need+' 卷武學殘卷','click',1.6);return}
    if(sk.id==='zen'){this.toggleZen();return}
    if(this.move.air||this.move.wall){g.pop('落地後再出招','click',.9);return}
    if(this.cooldown[i]>0||s.motion||s.robbery)return
    if(!this.spend(sk.cost)){g.pop('內力不足　按 4 打坐調息','click',1.2);return}
    this.meditating=false
    this.cooldown[i]=sk.cool
    const yaw=g.view,feet=this.feet
    h.heading=yaw;h.speed=0
    s.motion={kind:sk.id==='sword'?'slash':'palm',phase:0,duration:sk.id==='seal'?.7:.56,landed:true}
    g.sound(sk.id==='sword'?'blade':sk.id==='seal'?'seal':'palm')
    if(sk.id==='palm'){
      this.later(.16,()=>{
        const at=fwd(h,yaw,.9)
        this.emit('palm',at,feet+1.15,yaw)
        const n=s.blast(h,yaw,7,1.5,3.4)
        g.hit=Math.max(g.hit,.22)
        if(n)g.pop('推雲掌　擊退 '+n+' 人','click',1.1)
      })
    }else if(sk.id==='sword'){
      this.later(.2,()=>{
        const at=fwd(h,yaw,1)
        this.blades.push({x:at.x,z:at.z,y:feet+1.2,yaw,run:0,hit:new Set()})
        this.emit('sword',at,feet+1.2,yaw)
      })
    }else{
      this.later(.25,()=>{
        this.emit('seal',h,feet,yaw)
        const who=s.freeze(h,11,6.5)
        for(const a of who)this.sealed.set(a,g.t+6.5)
        g.pop(who.length?'定身訣　定住 '+who.length+' 人':'四下無人，定身訣落空','click',1.3)
      })
    }
  }
  toggleZen(){
    const g=this.g
    if(this.meditating){this.meditating=false;return}
    if(this.move.air||this.move.wall||Math.abs(g.hero.speed)>1.2){g.pop('停下腳步才能打坐','click',1);return}
    if(g.stars){g.pop('追兵在後，無法靜心','click',1.2);return}
    const v=this.vistaHere
    if(v>=0){this.contemplate(v);return}
    this.meditating=true;g.hero.speed=0
    this.emit('zen',g.hero,this.feet,0)
    g.sound('seal')
  }
  /** Releases a sky lantern at night. */
  lantern(){
    const g=this.g,hr=g.data.minutes/60
    if(!this.onFoot||this.move.air){g.pop('站穩後才能放天燈','click',1.2);return}
    if(hr<18.6&&hr>5.4){g.pop('天燈要等入夜才看得見','click',1.4);return}
    if(!g.spend(30,'天燈祈福'))return
    this.data.lanterns++
    this.blessing=180
    const h=g.hero
    this.emit('lantern',fwd(h,h.heading,.6),this.feet+1.3,h.heading)
    g.sound('lantern')
    g.pop('天燈冉冉升起　祈福：三分鐘內收入 +10%','done',3)
    g.save()
  }
  dash(){
    const g=this.g
    if(!this.onFoot||g.street.motion||this.meditating)return
    if(!this.spend(14)){g.pop('內力不足','click',.8);return}
    if(this.move.startDash()){
      this.emit('dash',g.hero,this.feet,g.hero.heading)
      g.sound('whoosh')
    }
  }
  private later(t:number,run:()=>void){this.pending.push({at:this.g.t+t,run})}
  private collect(i:number){
    const g=this.g,d=this.data
    if(d.scrolls.includes(i))return
    d.scrolls.push(i)
    const n=d.scrolls.length
    const unlock=milestones.find(m=>m[0]===n)
    g.credit(120,'武學殘卷 · '+scrolls[i].name)
    const at=this.scrollSpots[i]
    this.emit('scroll',at,at.y,0)
    g.sound('scroll')
    this.qi=Math.min(this.qiMax,this.qi+40)
    g.pop(unlock?'領悟「'+unlock[1]+'」　'+unlock[2]:'武學殘卷 '+n+' / '+scrolls.length+'　'+scrolls[i].name+'　+$120','done',unlock?4.2:2.6)
    g.save()
  }
  tick(dt:number){
    const g=this.g,h=g.hero,d=this.data
    this.cooldown=this.cooldown.map(c=>Math.max(0,c-dt))
    this.blessing=Math.max(0,this.blessing-dt)
    for(const p of this.pending.slice())if(g.t>=p.at){this.pending.splice(this.pending.indexOf(p),1);p.run()}
    for(const [who,until] of this.sealed)if(g.t>until)this.sealed.delete(who)
    const q=this.move
    // Inner energy recovers quickest standing still, slowest in flight.
    if(this.meditating){
      this.qi=Math.min(this.qiMax,this.qi+dt*36)
      g.life=Math.min(100,g.life+dt*7)
      g.street.stamina=Math.min(100,g.street.stamina+dt*30)
      const k=g.keys
      if(k.has('KeyW')||k.has('KeyA')||k.has('KeyS')||k.has('KeyD')||k.has('Space')||g.car||g.street.room)this.meditating=false
    }else if(!q.wall&&!q.glide&&!(q.dash>0)){
      this.qi=Math.min(this.qiMax,this.qi+dt*(q.air?3:q.skim?0:11))
    }
    if(this.vistaTime>0){
      this.vistaTime-=dt
      g.hero.speed=0
      if(this.vistaTime<=0)this.vistaId=-1
    }
    // Sword qi travels in a straight line and topples everyone it passes.
    for(const b of this.blades.slice()){
      const step=dt*27
      b.x+=Math.sin(b.yaw)*step;b.z+=Math.cos(b.yaw)*step;b.run+=step
      const n=g.street.slash(b,1.3,b.hit)
      if(n)g.hit=Math.max(g.hit,.12)
      if(b.run>34)this.blades.splice(this.blades.indexOf(b),1)
    }
    if(g.car||g.street.room||g.campus.room>=0){this.meditating=false;return}
    if(!this.ready)return
    // Scrolls: reach them from any direction, they float a metre above the roof.
    const feet=this.feet
    const spots=this.scrollSpots
    for(let i=0;i<spots.length;i++){
      if(d.scrolls.includes(i))continue
      const s=spots[i]
      if(Math.abs(s.x-h.x)<1.7&&Math.abs(s.z-h.z)<1.7&&Math.abs(s.y-(feet+1))<1.9)this.collect(i)
    }
    const t=this.trial
    if(t){
      const c=courses[t.course],ring=this.ringSpots(t.course)[t.index]
      t.time+=dt
      const center={x:h.x,z:h.z,y:feet+.95}
      if(Math.hypot(center.x-ring.x,center.z-ring.z,center.y-ring.y)<2.9){
        t.index++
        this.emit('ring',ring,ring.y,0)
        if(t.index>=c.rings.length){
          const best=d.trials[t.course]
          const record=!best||t.time<best
          const first=!best
          if(record)d.trials[t.course]=t.time
          const pay=first?600:record?380:200
          g.credit(pay,'輕功挑戰 · '+c.name)
          g.pop((record?'新紀錄　':'完成　')+'「'+c.name+'」 '+t.time.toFixed(1)+' 秒　+$'+pay,'done',4.5)
          this.trial=null
          g.save()
        }else g.sound('pass')
      }else if(t.time>c.limit||distance(h,ring)>260){
        this.trial=null
        g.pop('「'+c.name+'」超時　回到起點再試一次','fail',3)
      }
    }
  }
  /** Ring that the trial expects next, plus the one after it. */
  get nextRings(){
    const t=this.trial
    if(!t)return []
    return this.ringSpots(t.course).slice(t.index,t.index+2)
  }
  get qiRatio(){return clamp(this.qi/this.qiMax)}
}
