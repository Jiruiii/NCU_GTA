import {loftMove} from './loft'
import type {Motion} from './actorsMotion'
import type {Game} from './game'
import {angle,clamp,distance,ease,fwd,p,places,resolve,yawTo,type P} from './map'

export type Store = P & { id:string; yaw:number; brand:number; name:string; category:string }
export type Fixture = P & {w:number;d:number}
export type Person=P & {heading:number;speed:number;variant:number;controlled?:boolean;fear?:number;role?:'officer'|'cashier'|'customer'|'contact'}
type Hero=P & {heading:number;speed:number;jump:number;vy:number}

type Action=Motion & {duration:number;landed:boolean}
type Reaction={recoil?:P;hp:number;attack:number;anger:number;panic:number;act?:Action;empty:boolean;frozen?:number}
type ShopRoom={
  home?:number;height?:number;store:Store; hero:Hero; people:Person[]; fixtures:Fixture[]; alarm:number; incident:boolean;
}
type Product={item:string;cost:number;effect:'snack'|'rest'|'tune'|'boost'|'ticket'|'rhythm'}
const counter=p(0,-2.85)
const stock=[
  '座車保養','雞排加九層塔','珍珠奶茶','車載電池','車況整備','專題海報','蛋餅豆漿','冰美式',
  '紅燒牛肉麵','急救包','御飯糰','節奏街機','鏡框清潔','炸雞排','洗剪造型','黑膠節奏賽',
  '滷肉飯','休息三小時','水果盒','節拍挑戰','小束鮮花','演算法筆記','行動電源','鮮蝦餛飩',
  '外套快洗','花生豆花','車用修補包','腕錶保養','水餃十顆','沖洗相片','牛肉湯','刮刮樂',
  '八寶剉冰','招牌無酒精特調','黑輪湯','音樂遊戲','蔥油餅','炒飯','蚵仔麵線','古早味紅茶',
  '甜甜圈','車用修補包','座車保養','車載電池','球桌挑戰','菠蘿麵包','排骨便當','車況整備'
]
export function product(store:Pick<Store,'brand'>):Product{
  const i=store.brand,item=stock[i]??'店家特餐'
  if([0,4,26,41,42,47].includes(i))return {item,cost:120,effect:'tune'}
  if(i===17)return {item,cost:250,effect:'rest'}
  if([11,15,19,35].includes(i))return {item,cost:60,effect:'rhythm'}
  if([31,44].includes(i))return {item,cost:60,effect:'ticket'}
  if([5,12,14,20,21,22,24,27,29,3,43].includes(i))return {item,cost:80,effect:'boost'}
  return {item,cost:i===9?100:[2,6,10,25,34,36,39,40].includes(i)?45:75,effect:'snack'}
}
function act(kind:Motion['kind'],duration:number):Action{return {kind,duration,phase:0,landed:false}}
export function roomCollision(a:P,r:number,objects:Fixture[]){
  for(let pass=0;pass<3;pass++){
    a.x=clamp(a.x,r-5.35,5.35-r);a.z=clamp(a.z,r-5.65,5.65-r)
    for(const o of objects){
      const dx=a.x-o.x,dz=a.z-o.z,x=o.w*.5,z=o.d*.5
      const rx=dx-clamp(dx,-x,x),rz=dz-clamp(dz,-z,z)
      const d=Math.hypot(rx,rz)
      if(d>=r)continue
      if(d>.0001){a.x+=rx*(r-d)/d;a.z+=rz*(r-d)/d}
      else if(x-Math.abs(dx)<z-Math.abs(dz))a.x=o.x+Math.sign(dx||1)*(x+r)
      else a.z=o.z+Math.sign(dz||1)*(z+r)
    }
  }
}
function person(x:number,z:number,variant:number,role:Person['role'],heading=0):Person{
  return {x,z,variant,role,heading,speed:0}
}
export class StreetLife{
  stores:Store[]=[]
  room:ShopRoom|null=null
  contact:Person|null=null
  cops:Person[]=[]
  counters=new WeakMap<Person,Reaction>()
  motion?:Action
  target:Person|null=null
  robbery:{victim:Person;timer:number;register:boolean}|null=null
  buffered=0
  heavy=false
  stamina=100
  regen=0
  carry=0
  combo=0
  lastHit=0
  contactFlash=0
  damageFlash=0
  exitCooldown=0
  transition=0
  chaseDelay=0
  opportunity=0
  constructor(public g:Game){}
  get me(){return this.room?.hero??this.g.hero}
  get hudTarget(){return this.target&&this.contactFlash>0?this.target:null}
  nearestStores(){
    const nearest=new Map<number,Store>()
    for(const s of this.stores){
      const prev=nearest.get(s.brand)
      if(!prev||distance(this.g.pos,s)<distance(this.g.pos,prev))nearest.set(s.brand,s)
    }
    return Array.from(nearest.values()).sort((a,b)=>distance(this.g.pos,a)-distance(this.g.pos,b))
  }
  get closeDoor(){
    if(this.room||this.g.car||this.exitCooldown>0)return
    const a=this.g.hero
    let closest:Store|undefined,dist=3.65
    for(const s of this.stores){
      if(Math.abs(s.x-a.x)>3.65||Math.abs(s.z-a.z)>3.65)continue
      const d=distance(a,s)
      if(d<dist){dist=d;closest=s}
    }
    return closest
  }
  get atExit(){const a=this.me;return !!this.room&&!this.room.height&&a.z>3.05&&Math.abs(a.x)<2.63}
  get atTill(){const a=this.me;return !!this.room&&this.room.home===undefined&&Math.abs(a.x)<2.15&&Math.abs(a.z-counter.z)<2.05}
  get cooling(){
    const id=this.room?.store.id
    return id?Math.max(0,Math.ceil(((this.g.data.cooldowns[id]??0)-Date.now())/1000)):0
  }
  get blocking(){return !this.g.car&&!this.motion&&!this.robbery&&this.g.keys.has('KeyL')&&this.stamina>1}
  get heroMotion():Motion|undefined{
    if(this.motion)return this.motion
    if(this.robbery)return {kind:'take',phase:this.progress}
    if(this.blocking)return {kind:'guard',phase:(this.g.t%1)}
  }
  get progress(){return this.robbery?clamp(this.robbery.timer/(this.robbery.register?2.35:1.5)):0}
  get interact(){
    if(!this.room)return ''
    if(this.atExit)return '回到街上'
    if(this.room.home!==undefined)return this.g.economy.spot?.name??''
    if(!this.atTill)return ''
    if(this.room.incident||this.cooling)return ''
    const q=product(this.room.store)
    return q.item+'　$'+q.cost
  }
  get victim(){
    if(this.g.car)return null
    if(this.room&&this.atTill)return this.cooling?null:this.room.people[0]
    return this.nearest(2.06,true)
  }
  get persons():Person[]{
    if(this.room)return this.room.people
    return this.contact?[...this.g.people,...this.cops,this.contact]:[...this.g.people,...this.cops]
  }
  status(a:Person){
    let state=this.counters.get(a)
    if(!state){state={hp:100,anger:0,attack:0,panic:0,empty:false};this.counters.set(a,state)}
    return state
  }
  name(a:Person){
    return a.role==='officer'?'巡警':a.role==='cashier'?'店員':a.role==='customer'?'客人':a.role==='contact'?'委託人':'路人'
  }
  reset(){
    this.room=null;this.cops=[];this.motion=undefined;this.robbery=null;this.target=null
    this.combo=this.carry=this.lastHit=this.contactFlash=this.buffered=this.exitCooldown=0
    this.transition=this.damageFlash=this.chaseDelay=this.regen=this.opportunity=0
    this.stamina=100;this.counters=new WeakMap()
    this.g.people.forEach(a=>{a.controlled=false})
  }
  get contactBusy(){
    return !!this.contact&&!!this.actorMotion(this.contact)
  }
  refreshContact(){
    this.contact=null
    const g=this.g,obj=g.task,at=obj?.at
    if(!at||!obj?.action||obj.kind==='heist'||g.job==='race')return
    const buddy=at===places.water?3:at===places.market?7:at===places.tech?12:at===places.station?1:at===places.gate?8:at===places.snacks?9:6
    const sign=(at.x/60-Math.round(at.x/60))>0?1:-1
    const q=at.x===-35.25?p(-35.56,31.32):p(at.x+sign*(at===places.gate?.87:2),at.z+1.37)
    resolve(q,.39,true)
    this.contact=person(q.x,q.z,buddy,'contact',yawTo(q,g.pos))
  }
  door(){
    const g=this.g
    if(g.car){g.pop('先停車，按 F 下車後再進店');return}
    if(this.room){
      if(!this.atExit){g.pop('回到玻璃門前再按 E 離開');return}
      this.leave();return
    }
    const store=this.closeDoor
    if(!store){g.pop('走到掛有「營業中」的店門前');return}
    if(g.hero.jump>.05||this.motion?.kind==='hit')return
    this.cancel()
    this.motion=undefined;this.target=null;this.buffered=this.contactFlash=0
    g.hero.speed=g.hero.jump=g.hero.vy=0
    Object.assign(g.hero,p(store.x,store.z))
    if(g.destination?.id===store.id)g.manual=undefined
    this.room={store,hero:{x:0,z:3.65,heading:Math.PI,speed:0,jump:0,vy:0},fixtures:[{...counter,w:3.42,d:.88}],
      people:[person(0,-3.94,1+(store.brand*7+2)%14,'cashier'),person(store.brand%2===0?-1.42:1.42,.45,1+(store.brand*3+5)%14,'customer',store.brand%2===0?-1.2:1.2)],
      alarm:g.stars?8:0,incident:false}

    g.view=Math.PI;g.pitch=.215;g.orbit=0;g.keys.clear()
    g.storyFor=0;g.toastFor=0;g.clearView=false;g.sound('door');this.transition=.3
  }
  leave(){
    if(!this.room)return
    const s=this.room.store,g=this.g
    this.cancel()
    this.room=null
    this.motion=undefined;this.target=null;this.contactFlash=this.buffered=0
    const dest=fwd(s,s.yaw,-.38)
    resolve(dest,.41,true)
    Object.assign(g.hero,dest,{heading:s.yaw+Math.PI,speed:0,vy:0,jump:0})
    g.view=g.hero.heading;g.orbit=0;g.pitch=.238
    g.keys.clear();g.sound('door');this.exitCooldown=.76;this.transition=.29
    if(g.stars){this.chaseDelay=2.2;g.arrest=0;g.pop(this.carry?'攜帶 $'+this.carry+'　解除通緝後入帳':'正在被追捕','alarm',2.6)}
    else g.pop('已離開'+s.name,'click',1.4)
  }
  snack(){
    const g=this.g
    if(!g.data.snacks){g.pop('背包空了，到餐飲店或便利店補給');return}
    if(g.life>=100&&this.stamina>=99){g.pop('體力和耐力已滿');return}
    g.data.snacks--;g.life=Math.min(100,g.life+48);this.stamina=100
    g.pop('補給完成　背包剩 '+g.data.snacks+' 份','money')
    g.save()
  }
  buy(){
    const g=this.g,r=this.room
    if(!r)return
    if(r.home!==undefined){g.economy.homeAction();return}
    if(this.atExit){this.leave();return}
    if(!this.atTill){g.pop('請到櫃檯前互動');return}
    if(this.motion&&this.motion.kind!=='take')return
    if(r.incident||this.cooling||this.robbery){g.pop('店員暫停服務');return}
    const q=product(r.store)
    if(q.effect==='snack'&&g.data.snacks>=g.economy.capacity){g.pop('背包已滿　按 Z 使用補給');return}
    if(q.effect==='rhythm'&&(g.stars||g.onClock)){
      g.pop('追逐與計時期間無法開啟節奏遊戲');return
    }
    if(!g.spend(q.cost,r.store.name+' · '+q.item))return
    let note=''
    switch(q.effect){
      case 'snack':g.data.snacks++;note='補給放進背包　Z 使用';break
      case 'rest':g.life=this.stamina=g.turbo=100;g.data.minutes=(g.data.minutes+180)%1440;note='休息三小時　狀態全滿';break
      case 'tune':g.cars[0].health=g.turbo=100;this.opportunity=150;note='座車修復　加速回充提升 150 秒';break
      case 'boost':this.opportunity=100;this.stamina=g.turbo=100;note='耐力與加速回充提升 100 秒';break
      case 'ticket':{
        const value=[0,30,50,80,100,180][Math.floor(Math.random()*6)]
        g.credit(value,'店內活動獎金');note=value?'活動獎金　$'+value:'這回沒有獎金';break
      }
    }
    if(!g.data.stamps.includes(r.store.brand)){
      g.data.stamps.push(r.store.brand)
      if(g.data.stamps.length%6===0){g.credit(500,'集章獎金');note+='　集章獎金 +$500'}
    }
    if(q.effect==='rhythm'){
      g.save();g.change('rhythm');return
    }
    g.pop(note,'money',2.5)
    this.motion=act('take',.59)
    g.save()
  }
  private nearest(range:number,rob=false):Person|null{
    const me=this.me
    let chosen:Person|null=null,best=Infinity
    for(const a of this.persons){
      const d=distance(me,a)
      if(d>range)continue
      const state=this.status(a)
      if(state.act?.kind==='down'||rob&&(state.empty||a.role==='officer'||a.role==='cashier'))continue
      const diff=Math.abs(angle(yawTo(me,a)-this.g.view))
      if(diff>2.35&&d>1.24)continue
      const score=d+.53*diff
      if(score<best){best=score;chosen=a}
    }
    return chosen
  }
  private incident(n:number){
    const g=this.g
    g.alert(n)
    if(this.room){
      this.room.incident=true
      if(!this.room.alarm)this.room.alarm=10.5
    }
    for(const a of this.persons){
      if(a.role==='officer'||distance(a,this.me)>9)continue
      const b=this.status(a)
      if(b.anger<=0)b.panic=3+Math.random()*2
    }
  }
  punch(heavy=false){
    const g=this.g
    if(!g.active||g.car||this.me.jump>.3)return
    this.buffered=.27;this.heavy=heavy;this.cancel()
    this.beginStrike()
  }
  private beginStrike(){
    if(this.motion||this.me.jump>.05||this.buffered<=0)return
    const cost=this.heavy?27:13
    if(this.stamina<cost){this.buffered=0;this.g.pop('耐力不足，稍等一下','click',.9);return}
    this.buffered=0;this.stamina-=cost;this.regen=.57
    const a=this.nearest(2.18),g=this.g
    this.target=a
    this.combo=this.lastHit>0&&g.t-this.lastHit<1.25?(this.combo+1)%3:0
    this.lastHit=g.t
    const finisher=this.heavy||this.combo===2
    this.motion=act(finisher?'heavy':this.combo===1?'right':'left',finisher?.58:.42)
    this.me.heading=a?yawTo(this.me,a):g.view
    this.me.speed=0;g.sound('swing')
  }
  private bound(a:P,r:number){
    if(this.room){
      if(this.room.home===2&&a===this.me){
        this.room.height=loftMove(a,this.room.height??0,r,this.room.fixtures)
        if(this.room.height>0)return
      }
      roomCollision(a,r,this.room.fixtures)
    }
    else resolve(a,r,true)
  }
  private impact(a:Person,heavy:boolean){
    const g=this.g,b=this.status(a),me=this.me
    if(b.act?.kind==='down')return
    const damage=heavy?48:31
    const agitated=b.anger>0
    b.hp=Math.max(0,b.hp-damage)
    b.attack=.4+Math.random()*.4;b.panic=0
    b.act=b.hp?act('hit',.37):act('down',7.2)
    a.heading=yawTo(a,me)
    b.recoil=fwd(p(0,0),a.heading,heavy?-.46:-.21)
    const retaliate=agitated||a.role==='officer'||(!a.role&&a.variant%3!==0)||a.role==='customer'
    b.anger=b.hp&&retaliate?8:0;b.panic=!b.anger?4:0
    a.controlled=true
    this.incident(a.role==='officer'?3:b.hp?1:2)
    this.contactFlash=1.55;this.damageFlash=heavy?.14:.08
    g.sound(heavy?'thud':'impact')
    if(!b.hp)g.pop(this.name(a)+'暫時倒地','click',1.25)
  }
  /** Palm wind: knock down everyone inside a cone in front of `from`. */
  blast(from:P,yaw:number,range:number,arc:number,push:number){
    let n=0
    for(const a of this.persons){
      const d=distance(from,a)
      if(d>range)continue
      if(d>.8&&Math.abs(angle(yawTo(from,a)-yaw))>arc*.5)continue
      if(this.topple(a,yawTo(from,a),push*(1-d/range*.45)))n++
    }
    if(n)this.incident(2)
    return n
  }
  /** Sword qi passing through: hits each person once. */
  slash(at:P,radius:number,hit:Set<object>){
    let n=0
    for(const a of this.persons){
      if(hit.has(a)||distance(at,a)>radius)continue
      hit.add(a)
      if(this.topple(a,yawTo(at,a),1.6))n++
    }
    if(n)this.incident(2)
    return n
  }
  freeze(from:P,range:number,seconds:number){
    const caught:Person[]=[]
    for(const a of this.persons){
      if(distance(from,a)>range)continue
      const b=this.status(a)
      if(b.act?.kind==='down')continue
      b.frozen=seconds;b.anger=0;b.panic=0;b.attack=seconds
      a.controlled=true
      caught.push(a)
    }
    if(this.robbery&&caught.includes(this.robbery.victim))this.cancel()
    return caught
  }
  private topple(a:Person,yaw:number,push:number){
    const g=this.g,b=this.status(a)
    if(b.act?.kind==='down')return false
    b.frozen=0
    b.hp=0;b.act=act('down',5.5)
    a.heading=yaw+Math.PI
    b.recoil=fwd(p(0,0),yaw,push)
    b.anger=0;b.panic=4;a.controlled=true
    this.contactFlash=1.2;this.target=a
    g.sound('thud')
    return true
  }
  cancel(){
    if(!this.robbery)return
    const b=this.status(this.robbery.victim)
    if(b.act?.kind==='yield')b.act=undefined
    this.robbery=null
  }
  private holdup(dt:number){
    const g=this.g,me=this.me
    if(!g.keys.has('KeyH')||g.car||this.motion||me.jump>.05){this.cancel();return}
    if(!this.robbery){
      const a=this.victim
      if(!a)return
      const register=!!this.room&&this.atTill
      this.robbery={victim:a,timer:0,register}
      this.target=a;this.incident(register?2:1)
      const state=this.status(a)
      state.anger=0
      a.heading=yawTo(a,me)
      if(state.act?.kind!=='down')state.act=act('yield',4.2)
      a.controlled=true
      me.heading=yawTo(me,register?counter:a)
      g.sound('alarm')
    }
    const r=this.robbery,b=this.status(r.victim)
    if(r.register?!this.atTill:distance(me,r.victim)>2.25){this.cancel();return}
    r.timer+=dt
    if(this.progress<1)return
    const amount=r.register?390+Math.floor(Math.random()*480):65+Math.floor(Math.random()*135)
    this.carry+=amount
    if(r.register&&this.room){
      g.data.cooldowns[this.room.store.id]=Date.now()+240000
      const branch=g.economy.status(this.room.store.id)
      if(branch)branch.balance=branch.progress=0
      g.data.raids++
      this.room.incident=true
    }
    b.empty=true;b.panic=6;b.anger=0
    this.cancel();g.keys.delete('KeyH')
    g.pop('取得 $'+amount+'　'+(this.room?'從玻璃門離開':'解除通緝後入帳'),'money',3.35)
    g.save()
  }
  bank(){
    if(!this.carry)return false
    const g=this.g
    g.credit(this.carry,'街頭所得');g.data.haul+=this.carry
    g.pop('成功脫身　+$'+this.carry,'done',3.7);this.carry=0;g.save();return true
  }

  private stepNPC(a:Person,dt:number){
    const me=this.me,g=this.g,b=this.status(a),officer=a.role==='officer'
    if(b.recoil){
      const k=1-Math.exp(-dt*18)
      a.x+=b.recoil.x*k;a.z+=b.recoil.z*k
      b.recoil.x*=1-k;b.recoil.z*=1-k
      if(Math.hypot(b.recoil.x,b.recoil.z)<.005)b.recoil=undefined
      this.bound(a,.36)
    }
    const dist=distance(me,a)
    if(b.frozen&&b.frozen>0){
      b.frozen-=dt;a.controlled=true;a.speed=0
      a.fear=0
      if(b.act&&b.act.kind!=='down')b.act=undefined
      return
    }
    b.anger=Math.max(0,b.anger-dt);b.panic=Math.max(0,b.panic-dt);b.attack-=dt
    const m=b.act
    if(m){
      if(m.kind==='yield')a.heading+=angle(yawTo(a,me)-a.heading)*Math.min(1,dt*12)
      if(m.kind==='yield'&&this.robbery?.victim===a)m.phase=Math.min(.78,m.phase+dt/m.duration)
      else m.phase+=dt/m.duration
      if(!m.landed&&m.phase>.4&&(m.kind==='left'||m.kind==='right')){
        m.landed=true
        if(!g.car&&dist<1.83&&me.jump<.52){
          const blocking=this.blocking
          if(!blocking&&this.motion?.kind!=='hit'){
            this.cancel()
            this.motion=act('hit',.34)
            g.hit=.35;g.sound('impact')
            g.life=Math.max(0,g.life-(officer?14:9))
            Object.assign(me,fwd(me,yawTo(a,me),.23));this.bound(me,.4)
          }else if(blocking){
            g.sound('thud');this.stamina=Math.max(0,this.stamina-12);this.regen=.45
          }
        }
      }
      if(m.phase>=1){
        if(m.kind==='down'){b.hp=100;b.panic=officer?0:4;b.anger=0}
        b.act=undefined
      }
    }
    const active=!!b.act||officer||b.anger>0||b.panic>0||this.robbery?.victim===a
    a.controlled=active
    if(!active){
      if(a.role){
        a.speed=0
        if(a.role==='cashier'){
          a.x=ease(a.x,0,2,dt);a.z=ease(a.z,-3.94,2,dt)
        }
        if(a.role==='customer'&&this.room&&dist>1.9&&!this.room.incident){
          // Customers browse the clear centre aisle, pausing at either end.
          const wave=Math.sin(g.t*.55+a.variant)
          const side=a.variant%2===0?-1:1
          const to=p(1.38*side,.92+clamp(wave*1.6,-1,1)*1.3)
          const step=Math.min(distance(a,to),dt*.83)
          a.speed=step/dt
          const yaw=step>.001?yawTo(a,to):side*Math.PI/2
          a.heading+=angle(yaw-a.heading)*Math.min(1,dt*5)
          if(step>.001)Object.assign(a,fwd(a,yaw,step))
          this.bound(a,.36)
        }else if(dist<4.2||a.role==='cashier')a.heading+=angle(yawTo(a,me)-a.heading)*dt*5
      }
      return
    }
    const chasing=officer||b.anger>0
    const fixed=a.role==='cashier'||a.role==='contact'
    const face=yawTo(a,me)
    let pace=0
    if(!b.act){
      if(chasing&&!g.car){
        if(dist>1.23)pace=officer?4.65:3.15
        else if(b.attack<=0){
          b.act=act(Math.random()<.5?'left':'right',.58)
          b.attack=officer?1.25:1.65
        }
        a.heading+=angle(face-a.heading)*Math.min(1,dt*12)
      }else if(fixed){
        a.heading=face
        if(b.panic>0)b.act=act('yield',Math.min(2.65,b.panic))
      }else if(b.panic>0){
        const flee=this.room?yawTo(a,p(0,4.65)):angle(face+Math.PI)
        a.heading+=angle(flee-a.heading)*Math.min(1,dt*12)
        pace=this.room&&a.z>4.38?0:4.7
      }
    }
    if(a.role)a.speed=pace
    else if(pace>0)a.fear=.25
    if(pace>0)Object.assign(a,fwd(a,a.heading,pace*dt))
    this.bound(a,.36)
  }
  actorMotion(a:Person):Motion|undefined{return this.counters.get(a)?.act}
  actorSpeed(a:Person){
    if(this.actorMotion(a))return 0
    return a.fear?4.5:a.speed
  }
  get arrested(){return this.cops.some(a=>distance(this.g.pos,a)<1.7&&this.actorMotion(a)?.kind!=='down')}
  meetPolice(arrived:P){
    if(this.cops.length>=Math.min(this.g.stars,2)||this.g.car||this.chaseDelay>0||this.room)return
    const q=fwd(arrived,yawTo(arrived,this.g.pos)+1.45,1.65)
    resolve(q,.38,true)
    this.cops.push(person(q.x,q.z,21,'officer'))
    this.chaseDelay=3.2
  }
  move(dt:number){
    if(!this.room){this.g.jianghu.move.step(dt);return}
    const g=this.g,h=this.me
    const forward=Number(g.keys.has('KeyW'))-Number(g.keys.has('KeyS'))
    const left=Number(g.keys.has('KeyA'))-Number(g.keys.has('KeyD'))
    const active=left||forward,lock=this.motion||this.robbery
    const y=g.view+Math.atan2(left,forward)
    if(active&&!lock)h.heading+=angle(y-h.heading)*Math.min(1,dt*17)
    if(this.blocking)h.heading=g.view
    const normal=this.room?3.62:4.3
    const rate=lock?0:this.blocking?2:g.keys.has('ShiftLeft')?this.room?5.2:g.economy.has('shoes')?9.204:7.8:normal
    h.speed=ease(h.speed,active?rate:0,lock?32:active?10:16,dt)
    if(g.keys.has('Space')&&h.jump<=0&&!lock&&!this.room){h.vy=6;g.sound('jump')}
    h.vy-=dt*17;h.jump=Math.max(0,h.jump+h.vy*dt)
    if(!h.jump)h.vy=0
    if(!lock)Object.assign(h,fwd(h,(this.blocking||this.room)&&active?y:h.heading,h.speed*dt))
    this.bound(h,.4)
  }
  tick(dt:number){
    const g=this.g,me=this.me
    this.exitCooldown-=dt;this.transition-=dt;this.regen-=dt;this.chaseDelay-=dt
    this.contactFlash-=dt;this.damageFlash-=dt;this.buffered-=dt
    this.opportunity=Math.max(0,this.opportunity-dt)
    if(g.car){
      this.cancel();this.motion=undefined;this.target=null
    }
    if(!g.car&&this.buffered<=0&&(g.keys.has('KeyJ')||g.keys.has('KeyK'))&&this.stamina>26){
      this.heavy=g.keys.has('KeyK');this.buffered=.05
    }
    if(this.regen<=0)this.stamina=Math.min(100,this.stamina+dt*(this.opportunity?40:24))
    if(this.motion){
      const a=this.motion
      const previous=a.phase
      a.phase+=dt/a.duration
      if(!a.landed&&['left','right','heavy'].includes(a.kind)){
        const b=this.target
        if(b&&this.persons.includes(b)){
          // Step into range while the arm extends, stopping at walls and counters.
          const gap=distance(me,b)-(a.kind==='heavy'?1.07:.98)
          me.heading=yawTo(me,b)
          if(gap>0&&previous<.4){
            const stride=Math.min(gap,dt*6.3,gap*(a.phase-previous)/(.4-previous))
            Object.assign(me,fwd(me,me.heading,stride));this.bound(me,.4)
          }
          if(a.phase>=.4){
            a.landed=true
            if(distance(me,b)<=(b.role==='cashier'?2.05:1.46))this.impact(b,a.kind==='heavy')
          }
        }else a.landed=true
      }
      if(a.phase>=1)this.motion=undefined
    }
    if(!g.car){this.beginStrike();this.holdup(dt)}
    if(!g.stars)this.cops=[]
    else this.cops=this.cops.filter(a=>distance(a,g.pos)<47)
    if(this.room){
      const r=this.room
      if(r.alarm>0){
        r.alarm-=dt
        if(r.alarm<=0&&g.stars&&!r.people.some(x=>x.role==='officer')){
          r.people.push(person(.28,4.84,21,'officer',Math.PI))
          g.pop('巡警進入店內','alarm')
        }
      }
    }
    for(const a of this.persons){
      const d=distance(me,a)
      if(d>15&&!a.controlled&&!a.role)continue
      this.stepNPC(a,dt)
      if(a.role==='customer'&&this.room?.incident&&a.z>=4.35&&!this.actorMotion(a)&&!this.status(a).anger){
        this.room.people=this.room.people.filter(other=>other!==a)
        if(this.target===a)this.target=null
        continue
      }
      if(!g.car&&d<.72&&this.actorMotion(a)?.kind!=='down'){
        const q=fwd(a,yawTo(a,me),.72)
        Object.assign(me,q);this.bound(me,.4)
      }
    }
    if(this.room){
      const officer=this.room.people.find(a=>a.role==='officer')
      const stopped=officer&&distance(me,officer)<1.7&&this.actorMotion(officer)?.kind!=='down'
      g.arrest=clamp(g.arrest+(stopped?dt/5:-dt*.28))
      if(g.arrest>=1)g.fail('在店裡被逮捕了。')
    }
  }
}
