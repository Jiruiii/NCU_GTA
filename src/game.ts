import {Campus} from './campus'
import {angle, chips, clamp, clear, distance, ease, fwd, mid, p, places, resolve, shops, street, yawTo, type P} from './map'
import {beginJob, chapters, chapterNames, jobs, type Job, type Objective} from './jobs'
import {car, colors, contact, crowds, drive, driveAI, names, pursue, stepCrowd, stopCar, traffic, type Vehicle} from './traffic'
import {Economy,initialAssets} from './economy'
import {StreetLife,type Store} from './life'
import type {RideKind} from './actors'
import {Jianghu} from './wuxia/jianghu'
export type Mode='title'|'play'|'map'|'pause'|'settings'|'guide'|'garage'|'puzzle'|'rhythm'|'account'|'freelance'|'failed'|'complete'|'reset'
export type Cue='click'|'money'|'alarm'|'engine'|'crash'|'pass'|'fail'|'done'|'jump'|'horn'|'notice'|'chip'|'door'|'swing'|'impact'|'thud'|'soar'|'land'|'whoosh'|'palm'|'blade'|'seal'|'scroll'|'vista'|'lantern'
const key='zhongli-after-hours:1'
const profile=()=>({
  assets:initialAssets(),campus:[] as number[],lapBest:0,study:false,chapter:0, money:650, score:0, best:[0,0], jobs:0, chips:[] as number[], 
  owned:['scooter'] as RideKind[], paint:0, level:0, car:'scooter' as RideKind,
  stamps:[] as number[], snacks:0, cooldowns:{} as Record<string,number>, raids:0, haul:0,
  minutes:17*60+36, meters:0, started:false,
  wuxia:wuxiaProfile()
})
const wuxiaProfile=()=>({scrolls:[] as number[],vistas:[] as number[],trials:[0,0],lanterns:0,tips:0})
// Art direction: 0 the original realistic grade, 1 wuxia painterly light, 2 ink wash.
const settings=()=>({sound:.7,music:.32,quality:1,weather:0,camera:0,art:1})
function load<T extends object>(id:string,defaults:T):T {
  try{return {...defaults,...JSON.parse(localStorage.getItem(id)||'{}')}}catch{return defaults}
}
export const price:Record<RideKind,number>={hatch:1200,sport:4200,scooter:0,taxi:1800,van:2200,police:99999}
const tail=[p(62,-58),p(62,-119),p(-61,-119),p(-63,-92)]
export class Game {
  mode:Mode='title'
  data=load(key,profile())
  prefs=load(key+'prefs',settings())
  keys=new Set<string>()
  sound:(cue:Cue)=>void=()=>{}
  flush=()=>{}
  persisted=true
  cars=traffic()
  people=crowds()
  hero={x:4.78,z:28.45,heading:Math.PI,speed:0,jump:0,vy:0}
  campus=new Campus(this)
  street=new StreetLife(this)
  economy=new Economy(this)
  jianghu=(this.data.wuxia={...wuxiaProfile(),...this.data.wuxia},new Jianghu(this))
  car:Vehicle|null=null
  targetVan:Vehicle|null=null
  escapeCar:Vehicle|null=null
  tailIdx=0
  lost=0
  job:Job='story'
  track=0
  sequence:Objective[]=[]
  stage=0
  time=0
  elapsed=0
  limit=0
  onClock=false
  manual:P|Store|undefined
  get destination(){
    return this.manual&&'brand' in this.manual?this.manual:undefined
  }
  stars=0
  evade=0
  arrest=0
  hit=0
  spawnDelay=0
  life=100
  turbo=100
  boosting=false
  skid=0
  view=Math.PI
  pitch=.25
  orbit=0
  t=0
  saveTimer=0
  toast=''
  toastFor=0
  clearView=false
  storyText=''
  storyFor=0
  failReason=''
  tutorial=0
  reset(){
    this.data=profile()
    this.save()
    location.reload()
  }
  save(){
    try{
      localStorage.setItem(key,JSON.stringify(this.data))
      localStorage.setItem(key+'prefs',JSON.stringify(this.prefs))
      this.persisted=true
    }catch{this.persisted=false}
  }
  get active(){return this.mode==='play'}
  get pos(){return this.car??this.hero}
  get task():Objective|undefined{return this.sequence[this.stage]}
  get title(){
    if(this.job==='story')return '第 '+(this.data.chapter+1)+' 章　'+chapterNames[this.data.chapter]
    if(this.job==='race')return this.track?'環城挑戰':'商圈衝刺'
    return jobs[this.job][0]
  }
  get goal():P|undefined{
    if(this.campus.onMission||this.campus.running||(this.job==='free'&&!this.manual&&this.campus.target>=0))return this.campus.destination
    if(this.job==='free')return this.manual
    if(this.job==='tour'){
      let nearest:P|undefined
      chips.forEach((b,i)=>{if(!this.data.chips.includes(i)&&(!nearest||distance(this.pos,b)<distance(this.pos,nearest))) nearest=b})
      return nearest
    }
    if(this.task?.kind==='mount')return this.cars[0]
    if(this.task?.kind==='follow')return this.targetVan??undefined
    return this.task?.at
  }
  get near(){ const a=this.nearCar();return a&&distance(this.pos,a)<(a.kind==='scooter'&&!a.own?2.75:3.6)?a:undefined }
  nearCar(){let a:Vehicle|undefined
    for (const b of this.cars){
      if(b.mode==='cop'||b.mode==='van'||Math.abs(b.speed)>3.5)continue
      if(!a||distance(b,this.pos)<distance(a,this.pos))a=b
    }
    return a
  }
  get within(){return !!this.task?.at && distance(this.pos,this.task.at)<(this.task.radius??(this.task.kind==='trace'?10:6.8))}
  get interact(){
    if(this.street.room)return this.street.interact
    if(this.within&&this.task?.action){
      if(this.street.contactBusy)return '等對方恢復後再交談'
      if(this.task.foot&&this.car)return '下車互動'
      if(this.task.kind==='passenger'&&this.car?.kind==='scooter')return '需要一輛汽車'
      if(this.needsCar&&!this.car)return '先上車'
      if(Math.abs(this.pos.speed)>4)return '減速停車'
      return this.task.action
    }
    const door=this.street.closeDoor
    if(door)return '進入'+door.name
    if(this.life<100&&shops.some(a=>distance(this.pos,a)<6.5))return '買宵夜補體力　$80'
    return ''
  }
  get upcoming(){
    return this.task?.kind==='trace'?this.sequence[this.stage+1]?.at:undefined
  }
  get footZone(){
    const a=this.goal
    return a&&(a.x===-35.25||a.x===86.06)
  }
  get needsCar(){const k=this.task?.kind;return k==='drive'||k==='passenger'||k==='follow'||k==='trace'||k==='escape'}
  change(mode:Mode){
    this.mode=mode;this.keys.clear();this.flush()
  }
  pop(text:string,cue:Cue='notice',delay=3){this.toast=text;this.toastFor=delay;this.sound(cue)}
  start(job:Job){
    this.data.started=true
    this.change('play')
    this.view=Math.PI;this.orbit=0;this.tutorial=45
    if(this.data.car!=='scooter'||this.data.paint!==0){
      const original=this.cars[0],custom=car(this.data.car,original.x,original.z,original.heading,colors[this.data.paint])
      custom.own=true
      this.cars[0]=custom
    }
    this.setJob(job)
    this.save()
  }
  clearSpecial(){
    if(this.escapeCar&&this.car===this.escapeCar){
      const v=this.car
      Object.assign(this.hero,fwd(v,v.heading+Math.PI/2,1.9),{heading:v.heading,speed:0,jump:0,vy:0})
      resolve(this.hero,.41)
      this.car=null
    }
    this.cars=this.cars.filter(v=>v.mode!=='van'&&v!==this.escapeCar)
    this.targetVan=null;this.escapeCar=null
    this.lost=0;this.tailIdx=0
  }
  setJob(job:Job,track=0,manual?:P){
    this.campus.target=-1;this.campus.lapIndex=-1
    this.clearView=false
    if(job==='story'&&this.data.chapter>=chapters.length)job='free'
    if(job==='tour'&&this.data.chips.length>=chips.length)job='free'
    this.clearSpecial()
    this.track=track
    this.job=job
    this.sequence=beginJob(job,this.data.chapter,this.data.jobs,track)
    this.manual=manual
    this.stage=this.time=this.elapsed=this.limit=0
    this.onClock=false
    this.storyFor=0
    this.beginStage()
    this.flush()
  }
  beginStage(){
    this.street.refreshContact()
    const obj=this.task
    if(!obj)return
    if(obj.detail){
      this.storyText=obj.detail
      this.storyFor=clamp(obj.detail.length*.2,6,11)
      this.sound('notice')
    }
    if(obj.time){ this.time=this.limit=obj.time;this.elapsed=0;this.onClock=true }
    if(obj.kind==='follow'){
      if(this.car){
        stopCar(this.car);this.car.x=62.6;this.car.z=32;this.car.heading=Math.PI;this.view=Math.PI;this.orbit=0
      }
      const v=car('van',62.6,20,Math.PI,0xe83726)
      v.mode='van';this.cars.push(v);this.targetVan=v
      this.tailIdx=0
    }
    if(obj.heat){this.clearWanted();this.alert(obj.heat)}
  }
  action(){
    if(!this.car&&!this.street.room&&this.campus.room<0&&!(this.within&&this.task?.action)&&this.jianghu.action())return
    if(this.campus.active&&(!this.within||!this.task?.action||this.campus.room>=0)){this.campus.action();return}
    if(this.street.room){this.street.buy();return}
    const ob=this.task
    if(ob?.action&&this.within){
      if(this.street.contactBusy){this.pop('對方暫時無法交談');return}
      if(ob.foot&&this.car){this.toggleRide();return}
      if(this.needsCar&&!this.car){
        if(this.near)this.toggleRide()
        else this.pop('先找輛車，或按 G 呼叫座車')
        return
      }
      if(ob.kind==='passenger'&&this.car?.kind==='scooter'){this.pop('旅客帶著大件行李，需要汽車');return}
      if(Math.abs(this.pos.speed)>4){this.pop('停穩再互動');return}
      if(ob.kind==='puzzle'){this.change('puzzle');return}
      if(ob.kind==='heist'){
        const v=car('van',3.5,151,Math.PI,0xf1efdf)
        this.cars.push(v);this.mount(v);this.escapeCar=v
      }
      if(this.job==='race'&&this.stage===0&&this.car){
        const start=ob.at!
        this.car.x=start.x;this.car.z=start.z
        this.car.heading=this.track?Math.PI/2:0
        this.view=this.car.heading;this.orbit=0
        stopCar(this.car);this.turbo=100
      }
      this.advance()
      return
    }
    if(this.street.closeDoor){this.street.door();return}
    if(shops.some(a=>distance(this.pos,a)<6.5)){
      if(this.life>=100){this.pop('體力全滿');return}
      if(this.spend(80,'宵夜')){this.life=100;this.pop('雞排配紅茶　體力已恢復','money')}
    }
  }
  advance(){
    const ob=this.task
    if(!ob)return
    const isLast=this.stage===this.sequence.length-1
    let earned=ob.pay||0,record=false
    if(this.job==='food'&&isLast)earned+=Math.round(this.time*6)
    if(this.job==='taxi'&&isLast)earned+=Math.round(this.time*4)
    if(this.job==='race'&&isLast){
      const best=this.data.best[this.track]
      if(!best||best>this.elapsed){
        this.data.best[this.track]=this.elapsed;record=true;earned+=500
      }
    }
    if(isLast&&((this.job==='food'&&this.economy.has('box'))||(this.job==='taxi'&&this.economy.has('meter'))))earned=Math.round(earned*1.25)
    this.credit(earned,this.title)
    if(isLast)this.economy.settle()
    if(ob.kind==='follow')this.clearSpecial()
    if(this.sequence[this.stage+1]?.kind!=='trace'){this.onClock=false;this.time=0}
    this.stage++
    this.storyFor=0
    if(isLast){
      const old=this.job
      if(old==='story')this.data.chapter++
      else this.data.jobs++
      this.data.score++
      const end=old==='story' && this.data.chapter===chapters.length
      this.setJob(old==='story'&&!end?'story':'free')
      if(end)this.change('complete')
      this.pop((old==='story'?'章節完成':old==='race'?(record?'個人新紀錄 ':'完賽 ')+this.dataTime+' s':'委託完成')+'　+$'+earned,'done',4.5)
    }else{
      this.sound('pass')
      this.beginStage()
    }
    this.save()
  }
  dataTime=''
  fail(message:string){
    if(!this.active)return
    this.clearView=false
    this.failReason=message+(this.street.carry?'　失去未入帳的 $'+this.street.carry+'。':'')
    this.street.carry=0
    this.street.cancel()
    this.change('failed');this.sound('fail')
  }
  respawn(retry:boolean){
    this.campus.room=-1;this.campus.drone=false;this.campus.lapIndex=-1
    this.street.reset()
    this.clearWanted()
    this.clearSpecial()
    if(this.car){stopCar(this.car);this.car.mode='park';this.car=null}
    this.life=100;this.turbo=100;this.hit=0;this.boosting=false;this.skid=0
    this.hero={x:4.75,z:28.5,heading:Math.PI,speed:0,jump:0,vy:0}
    this.jianghu.move.reset();this.jianghu.trial=null;this.jianghu.meditating=false
    this.view=Math.PI;this.orbit=0;this.pitch=.25
    this.summon(this.data.car,true)
    this.change('play')
    this.setJob(retry?this.job:'free',this.track)
  }
  credit(n:number,label:string){
    if(!Number.isSafeInteger(n)||n<1)return
    if(this.jianghu.blessing>0)n=Math.round(n*1.1)
    this.data.money+=n;this.economy.record(n,label)
  }
  spend(n:number,label='消費'){
    if(!Number.isSafeInteger(n)||n<0)return false
    if(this.data.money<n){this.pop('現金不足　還差 $'+(n-this.data.money));return false}
    this.data.money-=n;this.economy.record(-n,label);this.save();return true
  }
  summon(kind:RideKind,reset=false){
    if(this.street.room){this.pop('請先離開店家');return false}
    if(!reset&&(this.escapeCar||this.stars||this.onClock||this.task?.kind==='follow')){
      this.pop('追逐或計時期間無法叫車');return false
    }
    const here=this.pos,road=street(here)
    const horiz=Math.abs(road.z-mid(road.z))<.1&&Math.abs(road.x-mid(road.x))>.1
    const theta=horiz?(Math.sin(this.view)<0?-1:1)*Math.PI/2:Math.cos(this.view)<0?Math.PI:0
    const spawn=reset?p(6.1,27.6):fwd(here,theta,4.1)
    if(!reset&&here.x< -188){
      if(this.campus.room>=0||this.campus.running){this.pop('請先離開室內或結束計時');return false}
      Object.assign(spawn,here)
      resolve(spawn,1.48)
    }else if(!reset){
      if(horiz)spawn.z=mid(road.z)+(here.z>=road.z?5.7:-5.7)
      else spawn.x=mid(road.x)+(here.x>=road.x?5.7:-5.7)
      spawn.x=clamp(spawn.x,-186,186);spawn.z=clamp(spawn.z,-186,186)
      resolve(spawn,2.45)
    }
    if(this.car){stopCar(this.car);this.car.mode='park';this.car=null}
    const old=this.cars[0]
    for(const v of this.cars){
      if(v!==old&&distance(spawn,v)<4.5){Object.assign(v,fwd(v,theta,7));resolve(v,2.1)}
    }
    const v=car(kind,spawn.x,spawn.z,theta,colors[this.data.paint])
    this.data.car=kind
    v.own=true; this.cars[0]=v
    if(!reset)this.mount(v)
    this.save()
    return true
  }
  mount(a:Vehicle){
    if(this.car){stopCar(this.car);this.car.mode='park'}
    if(a.kind==='taxi'&&this.job==='taxi'&&a.mode==='park'){a.skin=1}
    else if(a.mode==='ai'||a.kind==='police')this.alert(2)
    else if(!a.own && a.mode==='park' && !a.skin && a!==this.escapeCar && this.task?.kind!=='heist'){
      a.skin=1;this.alert(1)
    }
    a.mode='drive';this.car=a
    this.hero.jump=0;this.hero.vy=0
    this.view=a.heading;this.orbit=0
    this.pop(names[a.kind]+'　已上車','engine',1.7)
  }
  toggleRide(){
    if(this.campus.active){
      if(this.campus.room>=0||this.campus.running){this.pop('請先離開室內或結束計時');return}
      if(!this.car&&!this.near){this.campus.borrow();return}
    }
    if(this.street.room){this.street.door();return}
    if(this.car){
      const a=this.car
      if(Math.abs(a.speed)>7){this.pop('減速到 25 km/h 以下再下車');return}
      if(this.escapeCar||this.task?.kind==='follow'||this.task?.kind==='escape'||this.onClock&&this.needsCar){
        this.pop('這段任務需要留在車上');return
      }
      let spot=fwd(a,a.heading+Math.PI/2,1.65)
      for(const side of [1,-1,2,0]){
        const c=fwd(a,a.heading+side*Math.PI/2,side===2||side===0?3:1.65)
        if(!resolve(c,.48)&&!this.cars.some(v=>v!==a&&distance(v,c)<1.2)){spot=c;break}
      }
      resolve(spot,.46)
      Object.assign(this.hero,spot,{heading:a.heading,speed:0,jump:0,vy:0})
      stopCar(a);a.mode='park';this.car=null
      this.boosting=false;this.skid=0;this.sound('click')
    }else{
      const a=this.near
      if(this.hero.jump>1.2){this.pop('先從高處下來再上車');return}
      if(!a){this.pop('靠近停放的車，或按 G 呼叫座車');return}
      this.mount(a)
    }
  }
  alert(n:number){
    if(!this.stars)this.sound('alarm')
    this.stars=clamp(Math.max(this.stars,n),1,3)
    this.evade=0
  }
  clearWanted(){
    this.street.cops=[]
    this.cars=this.cars.filter(v=>v.mode!=='cop')
    this.stars=this.arrest=this.evade=this.spawnDelay=0
  }
  police(dt:number){
    if(!this.stars)return
    let count=0,nearest=999
    for(const v of this.cars){
      if(v.mode!=='cop')continue
      count++
      pursue(v,this.pos,dt,this.stars)
      if(clear(v,this.pos)){
        const d=distance(v,this.pos)
        nearest=Math.min(nearest,d)
        if(d<11)this.street.meetPolice(v)
      }
    }
    this.spawnDelay-=dt
    if(count<this.stars&&this.spawnDelay<=0){
      const a=street(this.pos)
      const options:P[]=[]
      for(let x=-180;x<=180;x+=60)for(let z=-180;z<=180;z+=60){
        const b=p(x,z),d=distance(a,b)
        if(d>=32&&d<=85&&this.cars.every(v=>v.mode!=='cop'||distance(v,b)>10))options.push(b)
      }
      const loc=options.sort((u,v)=>distance(u,fwd(this.pos,this.pos.heading,-48))-distance(v,fwd(this.pos,this.pos.heading,-48)))[0]
      if(loc){
        const cop=car('police',loc.x,loc.z,yawTo(loc,a))
        cop.mode='cop';this.cars.push(cop);this.spawnDelay=2.8
      }
    }
    for(const officer of this.street.cops)nearest=Math.min(nearest,distance(officer,this.pos))
    const stopped=this.car?nearest<5.8&&Math.abs(this.pos.speed)<6:this.street.arrested
    this.arrest=clamp(this.arrest+(stopped?dt/(this.car?4:5):-dt*.45))
    if(this.arrest>=1){this.fail('被攔下了。保持車速，轉過街角甩開追捕。');return}
    this.evade=clamp(this.evade+(nearest>30&&count>=1?dt/(6+this.stars*2):-.17*dt))
    if(this.evade>=1){
      this.clearWanted();if(!this.street.bank())this.pop('已甩開追捕','done')
      if(this.task?.kind==='escape')this.advance()
    }
  }

  step(dt:number){
    const title=this.mode==='title'
    if(!this.active&&!title)return
    this.t+=dt
    if(this.pos.x> -370){
      for(const v of this.cars)if(v.mode==='ai')driveAI(v,this.cars,this.pos,dt,this.t)
      stepCrowd(this.people,dt,this.pos,this.pos.speed)
    }
    if(title)return
    this.saveTimer+=dt
    if(this.saveTimer>12){this.save();this.saveTimer=0}
    this.data.minutes=(this.data.minutes+dt*.88)%1440
    this.toastFor-=dt; this.storyFor-=dt;this.tutorial-=dt
    this.orbit-=dt
    this.hit=Math.max(0,this.hit-dt*1.55)
    if(this.onClock){
      this.time-=dt;this.elapsed+=dt;this.dataTime=this.elapsed.toFixed(2)
      if(this.time<=0){this.fail('超過時限了。看準小地圖上的路線，直路用 Shift 加速。');return}
    }
    if(this.keys.has('KeyQ')){this.view+=dt*2.5; this.orbit=1}
    if(this.keys.has('KeyR')){this.view-=dt*2.5; this.orbit=1}
    this.economy.tick(dt)
    if(this.campus.room>=0||this.campus.running){this.campus.step(dt);return}
    if(!this.campus.active)this.campus.drone=false
    this.street.tick(dt)
    this.jianghu.tick(dt)
    if(!this.active)return
    if(this.street.room){
      this.street.move(dt)
      if(this.life<=0)this.fail('體力耗盡，回到機車行休息一下。')
      return
    }
    const a=this.car,h=this.hero
    if(a){
      this.boosting=this.keys.has('ShiftLeft')&&this.turbo>1&&this.keys.has('KeyW')&&a.speed>2
      this.turbo=clamp(this.turbo+dt*(this.boosting?(this.economy.has('battery')?-18:-24):this.keys.has('ShiftLeft')?0:this.street.opportunity?14:7.5),0,100)
      const result=drive(a,this.keys,this.boosting,this.data.level,dt)
      this.skid=result.skid
      this.data.meters+=result.travel
      a.damageWait-=dt
      let impact=result.impact
      for(const b of this.cars){
        if(b===a||b.mode==='van')continue
        const ownSpeed=Math.abs(a.speed)
        const hit=contact(a,b)
        if(hit>10&&ownSpeed>9&&b.mode==='ai'&&a.damageWait<=0)this.alert(this.stars+1)
        impact=Math.max(impact,hit)
      }
      if(impact>3.8&&a.damageWait<=0){
        this.hit=clamp(impact/24);a.damageWait=.8
        a.health=Math.max(0,a.health-.62*impact*(this.economy.has('shocks')?.65:1))
        this.life=Math.max(0,this.life-.21*impact)
        this.sound('crash')
        if(a.health===0){this.fail('車輛損壞。減速過彎，空檔按 G 進車庫整備。');return}
        if(a.health<30)this.pop('車況不佳　按 G 叫車整備')
      }
      if(this.orbit<=0){
        this.view+=angle(a.heading-this.view)*Math.min(dt*(Math.abs(a.speed)>1?6:2.5),1)
        this.pitch=ease(this.pitch,.265,3,dt)
      }
    }else{
      this.street.move(dt)
      const q=this.jianghu.move
      if(!q.elevated)for(const v of this.cars){
        if(distance(h,v)>3.3)continue
        const bike=v.kind==='scooter'
        if(bike&&h.jump>.87)continue
        for(const r of bike?[-.47,.47]:[-1.18,0,1.18]){
          const b=fwd(v,v.heading,r)
          const d=distance(h,b),radius=bike?.7:1.24
          if(d<radius){
            Object.assign(h,fwd(b,yawTo(b,h),radius))
            if(v.speed>4&&this.hit<=0){
              this.hit=.8;this.life=Math.max(0,this.life-12);this.sound('crash')
            }
          }
        }
      }
      if(!q.elevated)q.ground(h)
    }
    if(this.life<=0){this.fail('體力耗盡，回到機車行休息一下。');return}
    this.police(dt)
    if(!this.active)return
    const van=this.targetVan
    if(van){
      const target=tail[this.tailIdx],dist=distance(this.pos,van)
      van.heading+=clamp(angle(yawTo(van,target)-van.heading),-2.25*dt,2.25*dt)
      van.speed=ease(van.speed,dist>46?3:dist<10?12:8,2,dt)
      Object.assign(van,fwd(van,van.heading,van.speed*dt))
      resolve(van,1.6)
      if(distance(van,target)<5.6)this.tailIdx++
      this.lost=clamp(this.lost+(dist>65?dt/10:-dt*.65))
      if(this.lost>=1){this.fail('跟丟紅車了。留意小地圖，別離開它太遠。');return}
      if(this.tailIdx>=tail.length)this.advance()
    }
    if(this.task?.kind==='mount'&&a)this.advance()
    if(this.task?.kind==='trace'&&this.within&&a)this.advance()
    if(this.manual&&distance(this.pos,this.manual)<(this.destination?this.car?0:3.65:6)){
      const name=this.destination?.name,home=this.destination?.category==='home'
      this.manual=undefined
      this.pop(name?'抵達'+name+'　按 '+(home?'Y':'T')+' 進入':'已抵達目的地','pass')
    }
    chips.forEach((c,i)=>{
      if(this.data.chips.includes(i)||distance(this.pos,c)>3.6||c.x===86.06&&a)return
      this.data.chips.push(i)
      const complete=this.data.chips.length===chips.length
      this.credit(complete?3250:250,'回收專題晶片')
      this.pop(complete?'晶片全數回收　+$3,250':'專題晶片　'+this.data.chips.length+' / '+chips.length+'　+$250','chip')
      if(complete&&this.job==='tour')this.setJob('free')
      this.save()
    })
  }
}
