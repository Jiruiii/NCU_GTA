import type { Game } from './game'
import { angle, clamp, distance, ease, fwd, yawTo, places, resolve, type P } from './map'
import { JOIN, buildings, toCampus, toCity, yawOffset } from './world'
import { car, type Vehicle } from './traffic'
import { lap, spots, type Blocker } from './campusPlan'
const runnerPath=[spots[13],...lap]
type WalkRoute=[number,number,number,number]
const routes:WalkRoute[]=[
 [-8.58,55,-8.58,23],[8.58,50,8.58,24],[-52,-27,53,-27],[-32,-26,-32,-143],
 [32,-26,32,-220],[33,-57,33,-211],[-116,-69,131,-69],[-118,-108,130,-108],
 [-115,-143,130,-143],[131,-32,131,-312],[-119,-32,-119,-329],
 [-108,-332,125,-332],[-110,-349,68,-349],[-84,-348,-32,-348],
 [45,-163,112,-190],[48,-203,111,-166],[32,-223,116,-223],
 [-32,-193,32,-193],[-190,-153,-118,-153],[-187,-204,-119,-204],
 [125,-161,228,-161],[135,-180,178,-180],[175,-185,187,-185],
 [-32,-230,-32,-242],[-110,-176,-32,-176]
]
export function occupied(b:Blocker,pos:P,r:number){
  return Math.abs(pos.x-b.x)<b.w/2+r&&Math.abs(pos.z-b.z)<b.d/2+r
}
export class Campus {
  constructor(readonly g:Game){}
  get active(){return this.g.pos.x<=JOIN}
  get pawn(){
    const p=this.g.pos
    return {...toCampus(p),heading:p.heading-yawOffset,speed:p.speed,jump:this.g.hero.jump}
  }
  people=Array.from({length:routes.length*3+6},(_,i)=>({x:0,z:0,heading:0,speed:0,id:i}))
  obstacles:Blocker[]=[...buildings]
  loan?:Vehicle
  get ride(){return !!this.g.car}
  target=-1
  lapTime=0
  lapIndex=-1
  drone=false
  boost=0
  lastBurst=-1
  strikes=0
  room=-1
  inside={x:0,z:6.9,speed:0,heading:Math.PI,jump:0,vy:0}
  furniture=new Map<number,Blocker[]>()
  get actor(){return this.room>=0?this.inside:this.pawn}
  get door(){
    if(this.room>=0)return this.room
    if(this.running||this.g.car)return -1
    const a=this.pawn
    return [4,14,16].find(i=>{
      const s=spots[i]
      return Math.abs(s.x-a.x)<5.1&&a.z<=s.z+4.2&&a.z>=s.z-12
    })??-1
  }
  get stall(){return this.room===16&&Math.abs(this.inside.x)>2.58?Math.sign(this.inside.x):0}
  get atDesk(){return this.room>=0&&distance(this.inside,{x:5.24*this.stall,z:-4.85})<2.55}
  get meal(){return this.stall===-1?'香酥雞腿飯　$95':this.stall===1?'高山青茶　$35':'熱湯麵　$55'}
  get canBurst(){return this.running&&distance(this.pawn,this.goal)<8.9&&this.lapIndex!==this.lastBurst}
  burst(){
    if(!this.running||this.lastBurst===this.lapIndex)return
    if(this.canBurst){
      this.boost=1.56;this.strikes++;this.g.sound('chip')
    }else this.g.pop('等到光圈變綠再按空白鍵','click',.84)
    this.lastBurst=this.lapIndex
  }
  doorAction(){
    const id=this.door,g=this.g
    if(g.car||g.onClock||g.stars){g.pop(g.car?'請先停車再下車':'請先完成追逐或計時');return}
    if(id===-1){g.pop('到總圖、工程五館或松苑餐廳入口再按 T');return}
    if(this.room>=0){
      this.room=-1;g.view=g.hero.heading=yawOffset;g.pitch=.15
    }else{
      this.room=id;this.drone=false;g.hero.speed=0
      Object.assign(this.inside,{x:0,z:6.1,speed:0,heading:Math.PI,jump:0,vy:0})
      g.view=Math.PI;g.pitch=.13
    }
    g.keys.clear();g.toastFor=0;g.sound('door')
  }
  get running(){return this.lapIndex>=0}
  get nearGate(){return distance(this.g.pos,places.gate)<17}
  get onMission(){return this.g.job==='story'&&this.g.task?.at?.x===-35.25}
  get stamps(){return this.g.data.campus}
  get nearest(){
    const a=this.pawn
    let id=-1,d=Infinity
    spots.forEach((spot,i)=>{const next=distance(a,spot);if(next<d){d=next;id=i}})
    return id
  }
  get at(){const i=this.nearest;return distance(this.pawn,spots[i])<4.3?i:-1}
  get goal(){return this.running?lap[this.lapIndex]:spots[this.onMission?14:this.target]}
  get destination(){return this.goal?toCity(this.goal):undefined}
  get hint(){
    const i=this.at
    if(this.room>=0){
      if(this.atDesk)return this.room===14?(this.onMission?this.g.task!.action!:'電腦接案'):this.room===4?'自習兩小時':this.meal
      if(this.inside.z>5.1&&Math.abs(this.inside.x)<2.6)return '走出'+spots[this.room].name
      return ''
    }
    if(this.running)return '放棄計時'
    if(i<0)return this.door!==-1?'進入'+spots[this.door].name:''
    if(this.g.car)return '停車後下車互動'
    if(i===14&&this.onMission)return this.g.task!.action!
    if(!this.stamps.includes(i))return spots[i].name+' 打卡　+$60'
    if(i===13)return '開始一圈計時'
    if(this.door!==-1)return '進入'+spots[this.door].name
    if(i===11)return '等到入夜觀星'
    if(i===8||i===9)return '休息到隔天早上'
    if(i===0)return '導航回中壢街區'
    return '看看附近'
  }
  // Navigation never changes the player's position. Fast travel is a
  // separate, explicitly selected convenience for pedestrians on free roam.
  navigateHome(){
    const g=this.g
    if(this.running||g.onClock||g.stars||g.street.room||this.room>=0){g.pop('請先離開室內並結束計時或追逐');return}
    if(g.job!=='free'){g.pop('請跟隨目前任務，或按 M 切換到自由探索');return}
    this.target=-1;g.manual=places.garage
    g.pop('沿中大路回中壢街區','pass')
  }
  jumpTo(x:number,z:number,heading:number){
    const g=this.g
    this.drone=false
    Object.assign(g.hero,toCity({x,z}),{heading:heading+yawOffset,speed:0,jump:0,vy:0})
    resolve(g.hero,.38,true)
    g.view=g.hero.heading;g.pitch=.13
  }
  visit(i:number,fast:boolean){
    if(!spots[i])return
    const g=this.g
    g.change('play')
    const matching=this.onMission&&i===14||g.task?.at===places.gate&&i===0
    if(matching&&!fast){g.pop('繼續前往'+spots[i].name,'pass');return}
    if(this.running||g.onClock||g.stars||g.targetVan||g.escapeCar||g.street.room){
      g.pop('請先離開室內並結束計時或追逐');return
    }
    if(fast&&g.car){g.pop('請先下車，或點地名開啟導航');return}
    if(this.room>=0)this.doorAction()
    if(!matching&&g.job!=='free')g.setJob('free')
    g.manual=undefined
    if(fast){
      const s=spots[i]
      this.jumpTo(s.x,s.z,s.yaw??Math.PI)
      g.sound('door');g.toastFor=0
    }
    this.target=matching?-1:i
    if(!fast)g.pop('導航至'+spots[i].name,'pass',2)
  }
  borrow(){
    const g=this.g
    if(this.room>=0||this.running||g.hero.jump||g.stars||g.onClock||g.car)return
    if(!this.loan){
      this.loan=car('scooter',g.hero.x,g.hero.z,g.hero.heading,0x318578)
      this.loan.skin=1;g.cars.push(this.loan)
    }
    Object.assign(this.loan,g.hero,{speed:0,heading:g.view,vx:0,vz:0,health:100})
    g.mount(this.loan)
    g.pop('借用校園電動車　可沿中大路騎回市區','click',2)
  }
  action(){
    const i=this.room>=0?this.room:this.at,g=this.g,d=g.data
    if(g.car){g.pop('先減速，按 F 下車互動');return}
    if(this.room>=0&&!this.atDesk){
      if(this.hint)this.doorAction()
      else g.pop('沿中間走道前進，到亮圈裡按 E 互動')
      return
    }
    if(this.running){this.lapIndex=-1;g.pop('已結束計時');return}
    if(i<0){if(this.door>=0)this.doorAction();else g.pop('在地標的光圈裡按 E 打卡，按 M 選擇目的地');return}
    if(this.onMission&&i===14){
      if(g.task?.kind==='puzzle'){g.change('puzzle');return}
      if(g.task?.pay&&this.room>=0)this.doorAction()
      g.advance()
      if(this.onMission)g.pop('拿到記憶卡了，按 E 拼接資料','pass')
      return
    }
    if(this.room===-1&&!this.stamps.includes(i)){
      this.stamps.push(i)
      const all=this.stamps.length===spots.length
      g.credit(60,'校園打卡 · '+spots[i].name)
      if(all)g.credit(900,'中大校園全制霸')
      g.save()
      this.target=g.job==='free'?spots.findIndex((_,j)=>!this.stamps.includes(j)):-1
      g.pop(all?'完成校園巡禮　+$960':spots[i].name+'　打卡成功　+$60',all?'done':'chip',2)
      return
    }
    if(this.room===-1&&this.door!==-1){this.doorAction();return}
    if(i===0){this.navigateHome();return}
    if(i===13){
      if(g.onClock||g.stars){g.pop('請先結束計時或追逐');return}
      this.lapIndex=0;this.lapTime=0;this.boost=this.strikes=0;this.lastBurst=-1;g.orbit=0
      this.jumpTo(8,-309,Math.PI/2)
      g.pop('起跑！按住 Shift 衝刺，依序穿過光圈','pass',2);return
    }
    if(i===14){g.economy.workLevel=g.economy.workTier;g.change('freelance');return}
    if(i===16){
      if(this.stall===-1){
        if(d.snacks+2>g.economy.capacity){g.pop('雞腿飯需要 2 格背包空間');return}
        if(g.spend(95,'松苑雞腿飯')){d.snacks+=2;g.save();g.pop('雞腿飯外帶　背包補給 +2','money')}
        return
      }
      if(this.stall===1){
        if(g.spend(35,'山嵐高山青茶')){
          g.street.opportunity=100;g.street.stamina=g.turbo=100
          g.pop('高山青茶　100 秒內加快回充','money')
        }
        return
      }
      const takeout=g.life>=100&&g.street.stamina>99
      if(takeout&&d.snacks>=g.economy.capacity){g.pop('體力已滿，背包也裝滿了');return}
      if(!g.spend(55,'松苑熱湯麵'))return
      if(takeout){d.snacks++;g.save();g.pop('外帶一碗　背包補給 +1','money')}
      else{g.life=g.street.stamina=100;g.pop('吃飽了，體力全滿','money')}
      return
    }
    if(i===4||i===8||i===9||i===11){
      d.minutes=i===4?(d.minutes+120)%1440:i===11?1215:495
      if(i===4)d.study=true
      g.life=g.street.stamina=100;g.save()
      g.pop(i===4?'自習結束　下次接案額外 +$200':i===11?'晚上八點一刻　抬頭看看天文台':'早安，松濤之城','pass')
      return
    }
    g.pop(spots[i].tip,'click',4)
  }
  resolve(){
    if(this.room<0){resolve(this.g.hero,.36,true);return}
    const a=this.inside,r=.36
    a.x=clamp(a.x,-7.5,7.5);a.z=clamp(a.z,-8.5,8.5)
    for(const b of this.furniture.get(this.room)??[]){
      const dx=a.x-b.x,dz=a.z-b.z,px=b.w*.5+r-Math.abs(dx),pz=b.d*.5+r-Math.abs(dz)
      if(px>0&&pz>0){
        if(px<pz)a.x+=dx<0?-px:px
        else a.z+=dz<0?-pz:pz
      }
    }
  }
  movePeople(){
    const t=this.g.t
    for(const h of this.people){
      const i=h.id
      if(i>=routes.length*3){
        const k=(t*(.206+.014*(i%4))+i*3.47)%lap.length
        const a=runnerPath[Math.floor(k)],b=runnerPath[Math.floor(k)+1]
        h.x=a.x+(b.x-a.x)*(k%1);h.z=a.z+(b.z-a.z)*(k%1)+1.5
        h.heading=yawTo(a,b);h.speed=3.8;continue
      }
      const [x,z,xx,zz]=routes[i%routes.length]
      const d=Math.hypot(xx-x,zz-z),speed=1.14+.12*(i%4)
      const f=(t*speed/d+i*.47213)%2,k=1-Math.abs(f-1)
      h.x=x+k*(xx-x)+(zz-z)/d*((i%3)-1)*.86;h.z=z+k*(zz-z)-(xx-x)/d*((i%3)-1)*.86
      h.heading=Math.atan2(xx-x,zz-z)+(f>1?Math.PI:0);h.speed=speed
    }
  }
  step(dt:number){
    const g=this.g,a=this.room>=0?this.inside:g.hero,held=(k:string)=>+g.keys.has(k)
    if(this.room<0)this.movePeople()
    this.boost=Math.max(0,this.boost-dt)
    if(this.running&&g.orbit<=0&&!held('KeyA')&&!held('KeyD')){
      g.view+=angle(yawTo(a,this.destination!)-g.view)*Math.min(1,dt*4.5)
    }
    const dz=held('KeyW')-held('KeyS'),dx=held('KeyA')-held('KeyD')
    const move=!!(dx||dz),sprint=held('ShiftLeft')
    const speed=this.room>=0?(sprint?4.85:2.65):this.ride?(sprint?13:7.8):
      (sprint?(g.economy.has('shoes')?7.91:6.7):2.9)+(this.running&&this.boost>0?2.38:0)
    a.speed=ease(a.speed,move?speed:0,this.ride?6:16,dt)
    if(move){
      const yaw=g.view+Math.atan2(dx,dz)
      a.heading+=angle(yaw-a.heading)*Math.min(1,dt*(this.ride?7:15))
    }
    if(a.speed>.01){
      const b=fwd(a,a.heading,a.speed*dt)
      a.x=b.x;a.z=b.z;this.resolve()
    }
    if(!this.ride&&!this.running&&this.room<0&&held('Space')&&!a.jump){a.vy=5.7;g.sound('jump')}
    a.vy-=16*dt;a.jump=Math.max(0,a.jump+a.vy*dt)
    if(!a.jump)a.vy=0
    g.street.stamina=Math.min(100,g.street.stamina+dt*18)
    g.street.opportunity=Math.max(0,g.street.opportunity-dt)
    if(!this.running)return
    this.lapTime+=dt
    if(distance(a,this.destination!)<4.8){
      this.lapIndex++
      if(this.lapIndex===lap.length){
        this.lapIndex=-1
        const best=!g.data.lapBest||this.lapTime<g.data.lapBest
        const money=(best?450:180)+this.strikes*10
        if(best)g.data.lapBest=this.lapTime
        g.credit(money,'田徑場一圈計時');g.save()
        g.pop((best?'個人新紀錄　':'完賽　')+this.lapTime.toFixed(2)+' 秒　+$'+money,'done',5)
      }else g.sound('pass')
    }
  }
}
