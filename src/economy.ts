import type {Game} from './game'
import type {Store} from './life'
import {distance, p, resolve} from './map'
import {bags,outfits} from './outfits'

export const homes=[
  {name:'中大學區套房',price:2200,x:9,z:37.6,place:'鐘樓廣場對街 ‧ 2 樓',desc:'從第一張書桌開始接案。回家睡一覺，恢復全部體力與耐力。'},
  {name:'站前陽光公寓',price:6200,x:129,z:97.6,place:'中壢車站旁 ‧ 6 樓',desc:'市區的第二個落腳處。採光充足的工作空間，接案報酬提高 20%。'},
  {name:'青塘湖景樓中樓',price:15800,x:129,z:-90,place:'青塘公園東側 ‧ 12 樓',desc:'挑高客廳和專屬工作區。接案報酬提高 40%，每次回家都能欣賞湖景。'}
]
export const furniture=[
  {id:'pc',name:'三螢幕工作站',price:1200,desc:'在家解鎖進階接案，基本酬勞 $650。',icon:'pc'},
  {id:'sofa',name:'家庭劇院',price:850,desc:'在沙發看電影休息，體力全滿，耐力回充加快 3 分鐘。',icon:'sofa'},
  {id:'plants',name:'窗邊植栽',price:180,desc:'把綠意帶進房間，替讀書角落換個心情。',icon:'leaf'},
  {id:'hifi',name:'黑膠音響',price:580,desc:'在家切換三套背景配樂，出門繼續聽。',icon:'disc'},
  {id:'neon',name:'中壢夜行霓虹燈',price:420,desc:'掛上專屬霓虹字，替夜裡的房間打光。',icon:'neon'},
  {id:'rack',name:'收藏展示櫃',price:750,desc:'在家查看收藏和里程碑。',icon:'star'}
]
export const gear=[
  {id:'shoes',name:'輕量跑鞋',price:420,desc:'戶外按住 Shift，奔跑速度提高 18%。',icon:'shoe'},
  {id:'box',name:'保溫外送箱',price:760,desc:'完成深夜外送，含時間獎金的報酬再加 25%。',icon:'box'},
  {id:'meter',name:'車用接單平板',price:980,desc:'完成末班接送，含時間獎金的報酬再加 25%。',icon:'meter'},
  {id:'book',name:'進階演算法講義',price:1600,desc:'搭配三螢幕工作站，解鎖基本酬勞 $1,050 的高階接案。',icon:'book'},
  {id:'battery',name:'高容量電池組',price:1380,desc:'所有車輛的加速能量消耗降低 25%。',icon:'battery'},
  {id:'shocks',name:'強化避震組',price:1750,desc:'所有車輛的碰撞車損降低 35%。',icon:'suspension'}
]
export const categories={outfits,bags,gear,homes,furniture}
export type Category=keyof typeof categories
export type Purchase=Category|'branch'|'expand'
export type Panel=Category|'shops'|'records'|'desk'
export const trackNames=['中大路黃昏','末班慢車','霓虹高架橋']
export const workNames=['入門程式委託','進階程式委託','高階程式委託']
export const workPay=[350,650,1050]
type Receipt={label:string,amount:number,time:number}
export type Branch={id:string;name:string;cost:number;upgraded:boolean;balance:number;progress:number}
type Milestone={name:string;target:number;amount:number;reward:number;label:string}
export function initialAssets(){
  return {
    outfits:[0],bags:[0],outfit:0,bag:0,properties:[] as number[],gear:[] as string[],decor:[] as string[],
    branches:[] as Branch[],income:0,spent:0,dividends:0,orders:0,royalties:0,
    records:[] as Receipt[],claims:[] as number[],trackId:0,goalItem:'homes:0'
  }
}
export const maxBags=[8,10,12,16]
export const period=120
export const homeSpots=[
  {at:p(0,-3.35),name:'電腦接案',radius:1.45,id:'desk'},
  {at:p(-3.6,-1),name:'睡到早上',radius:1.52,id:'bed'},
  {at:p(3.54,-1.4),name:'打開衣櫥',radius:1.32,id:'closet'},
  {at:p(-1.85,1.94),name:'看電影放鬆',radius:1.28,id:'sofa'},
  {at:p(1.84,2.4),name:'切換唱片',radius:1.32,id:'hifi'},
  {at:p(2.98,-3.9),name:'查看成就',radius:1.18,id:'rack'}
]
export function investment(s:Store){
  return ['food','tea'].includes(s.category)?2400:['mart','service'].includes(s.category)?3800:5600
}
export const dividend=(b:Branch)=>Math.round(b.cost*(b.upgraded?.12:.075))
export const maxIncome=(b:Branch)=>dividend(b)*(b.upgraded?12:6)
export const homeStore=(i:number):Store=>({...homes[i],id:'home-'+i,brand:-1-i,yaw:Math.PI/2,category:'home'})
export const cash=(n:number)=>'$'+n.toLocaleString('en-US')
export class Economy{
  page:Panel='outfits'
  workLevel=0
  message=''
  constructor(public g:Game){}
  get a(){return this.g.data.assets}
  get capacity(){return maxBags[this.a.bag]}
  has(id:string){return this.a.gear.includes(id)}
  record(amount:number,label:string){
    if(!amount)return
    const a=this.a
    if(amount>0)a.income+=amount
    else a.spent-=amount
    a.records.unshift({label,amount,time:Math.floor(this.g.data.minutes)})
    a.records.length=Math.min(a.records.length,24)
  }
  get goal(){
    const [key,id]=this.a.goalItem.split(':')
    const item=categories[key as Category]?.[+id]
    if(!item||this.owns(key as Category,+id))return
    return {item,key:key as Category,index:+id}
  }
  wish(key:Category,i:number){
    const id=key+':'+i
    this.a.goalItem=this.a.goalItem===id?'':id
    this.g.save()
  }
  owns(kind:Category,i:number){
    switch(kind){
      case 'homes':return this.a.properties.includes(i)
      case 'gear':return this.has(gear[i].id)
      case 'furniture':return this.a.decor.includes(furniture[i].id)
      default:return this.a[kind].includes(i)
    }
  }
  get shopHere(){
    const r=this.g.street.room
    return r&&r.home===undefined?r.store:undefined
  }
  status(id:string){return this.a.branches.find(b=>b.id===id)}
  cooling(id:string){return (this.g.data.cooldowns[id]||0)>Date.now()}
  get pending(){return this.a.branches.reduce((x,b)=>x+b.balance,0)}
  get locationBonus(){return this.shopHere&&this.g.street.atTill?this.shopHere.id:''}
  private earn(b:Branch){
    if(this.cooling(b.id))return
    b.balance=Math.min(maxIncome(b),b.balance+dividend(b))
  }
  settle(){for(const b of this.a.branches)this.earn(b)}
  tick(dt:number){
    for(const b of this.a.branches){
      if(b.balance>=maxIncome(b)||this.cooling(b.id))continue
      b.progress+=dt
      if(b.progress>=period){b.progress-=period;this.earn(b)}
    }
  }
  private fail(msg:string){this.message=msg;return false}
  private ok(msg:string){
    this.message=msg
    this.g.save();this.g.sound('money')
    return true
  }
  collect(index:number){
    const b=this.a.branches[index]
    if(!b||!b.balance)return this.fail('目前沒有待領分紅')
    const amount=Math.round(b.balance*(b.id===this.locationBonus?1.25:1))
    this.g.credit(amount,b.name+' 分紅')
    b.balance=0;this.a.dividends+=amount
    return this.ok('分紅已入帳　+'+cash(amount))
  }
  invest(store:Store){
    const g=this.g
    if(!g.street.stores.includes(store))return this.fail('找不到這間店')
    if(this.status(store.id))return this.fail('已經持有這間分店')
    if(this.a.branches.length>=3)return this.fail('目前最多持有三間分店')
    if(this.cooling(store.id)||g.stars)return this.fail('店家停業或通緝時無法簽約')
    const cost=investment(store)
    if(!g.spend(cost,'入股'+store.name))return this.fail(g.toast)
    this.a.branches.push({id:store.id,name:store.name,cost,upgraded:false,balance:0,progress:0})
    return this.ok('已入股'+store.name+'，開始累積分紅')
  }
  release(index:number){
    const b=this.a.branches[index]
    if(!b)return this.fail('找不到分店')
    const amount=Math.floor(b.cost*(b.upgraded?.75:.5))
    if(b.balance)this.collect(index)
    this.g.credit(amount,'轉讓'+b.name)
    this.a.branches.splice(index,1)
    return this.ok('已轉讓　+'+cash(amount)+'，剩餘分紅已結清')
  }
  expand(index:number){
    const b=this.a.branches[index]
    if(!b||b.upgraded)return this.fail('無法再次擴店')
    if(!this.g.spend(b.cost/2,b.name+' 擴店'))return this.fail(this.g.toast)
    b.upgraded=true
    return this.ok('擴店完成　每期分紅 '+cash(dividend(b)))
  }
  buy(key:Category,i:number){
    const it=categories[key]?.[i],g=this.g,a=this.a
    if(!it)return this.fail('找不到商品')
    const owned=this.owns(key,i)
    if(owned&&key!=='bags'&&key!=='outfits')return this.fail('已經擁有')
    if(key==='furniture'&&!a.properties.length)return this.fail('先購入一間住家再添購家電')
    if(key==='bags'&&g.data.snacks>maxBags[i])return this.fail('先用掉多出的補給，再換小背包')
    if(!owned&&!g.spend(it.price,it.name))return this.fail(g.toast)
    if(!owned){
      switch(key){
        case 'homes':a.properties.push(i);break
        case 'gear':a.gear.push(gear[i].id);break
        case 'furniture':a.decor.push(furniture[i].id);break
        default:a[key].push(i)
      }
    }
    if(key==='bags')a.bag=i
    if(key==='outfits')a.outfit=i
    if(a.goalItem===key+':'+i)a.goalItem=''
    return this.ok((owned?'換上了':key==='homes'?'已交屋　':key==='furniture'?'已送到住家　':'已購入　')+it.name)
  }
  get milestones():Milestone[]{
    const d=this.g.data,a=this.a
    return [
      {name:'外快入袋',amount:d.jobs,target:3,reward:200,label:'完成支線委託'},
      {name:'中壢食客',amount:d.stamps.length,target:12,reward:400,label:'集滿不同品牌章'},
      {name:'自己的鑰匙',amount:a.properties.length,target:1,reward:260,label:'擁有住家'},
      {name:'獨立開發者',amount:a.orders,target:5,reward:800,label:'完成電腦接案'},
      {name:'專題救星',amount:d.chapter,target:6,reward:1200,label:'通過主線章節'},
      {name:'中壢小老闆',amount:a.dividends,target:3000,reward:900,label:'累積店家分紅'},
      {name:'全城收藏',amount:d.chips.length,target:12,reward:1100,label:'回收晶片'},
      {name:'衣櫃爆滿',amount:a.outfits.length+a.bags.length,target:10,reward:1250,label:'收藏服裝與背包'}
    ]
  }
  claim(i:number){
    const m=this.milestones[i]
    if(!m||m.amount<m.target||this.a.claims.includes(i))return this.fail('尚無可領取的獎金')
    this.a.claims.push(i);this.g.credit(m.reward,m.name)
    return this.ok('成就獎金　+'+cash(m.reward))
  }
  get atHome(){return this.g.street.room?.home!==undefined}
  get nearbyHome(){
    const g=this.g
    if(g.street.room||g.car)return
    return this.a.properties.find(i=>distance(g.hero,homes[i])<3.65)
  }
  get spot(){
    if(!this.atHome||this.g.street.room?.height)return
    const me=this.g.street.me
    return homeSpots.filter((s,i)=>(i<3||this.a.decor.includes(s.id))&&distance(me,s.at)<s.radius)
      .sort((a,b)=>distance(a.at,me)-distance(b.at,me))[0]
  }
  get canTravel(){
    const g=this.g
    return !g.campus.active&&!g.car&&!g.stars&&!g.onClock&&!g.targetVan&&!g.escapeCar&&!this.shopHere&&!g.street.robbery
  }
  open(page?:Panel){
    this.page=page??(this.shopHere?'shops':this.atHome?'furniture':'outfits')
    this.message=''
    this.g.change('account')
  }
  visit(i:number){
    const g=this.g,s=g.street,h=homes[i]
    if(!this.a.properties.includes(i)||!h)return this.fail('尚未擁有這間房子')
    if(!this.canTravel)return this.fail('請先離店、下車，並結束追逐或計時任務')
    s.motion=undefined;s.target=null;s.contactFlash=s.buffered=0
    Object.assign(g.hero,p(h.x,h.z),{heading:-Math.PI/2,speed:0,jump:0,vy:0})
    resolve(g.hero,.41,true)
    if(g.destination?.id===homeStore(i).id)g.manual=undefined
    s.room={home:i,store:homeStore(i),hero:{x:0,z:3.65,heading:Math.PI,speed:0,jump:0,vy:0},people:[],fixtures:[],alarm:0,incident:false}
    g.view=Math.PI;g.pitch=.19;g.orbit=g.storyFor=g.toastFor=0;g.clearView=false
    s.transition=.3;g.sound('door');g.change('play')
    return true
  }
  homeAction(){
    const g=this.g,s=g.street,spot=this.spot
    if(s.atExit){s.leave();return}
    if(!spot){g.pop(s.room?.height?'請從樓梯下樓':'走近電腦、床或衣櫃，再按 E');return}
    switch(spot.id){
      case 'desk':this.open('desk');return
      case 'closet':this.open('outfits');return
      case 'rack':this.open('records');return
      case 'bed':
        g.data.minutes=480;g.life=s.stamina=g.turbo=100
        g.pop('睡到早上八點　狀態全滿','done');break
      case 'sofa':
        g.life=100;s.opportunity=180;g.data.minutes=(g.data.minutes+95)%1440
        g.pop('電影散場　回充速度提升 180 秒','done');break
      case 'hifi':
        this.a.trackId=(this.a.trackId+1)%trackNames.length
        g.pop('♫　'+trackNames[this.a.trackId],'click');break
    }
    g.save()
  }
  get workBonus(){return [1,1.2,1.4][this.g.street.room?.home??0]}
  get workTier(){return this.a.decor.includes('pc')?this.has('book')?2:1:0}
  startWork(level:number){
    const g=this.g
    if(this.spot?.id!=='desk'||!this.atHome)return this.fail('請在家裡的電腦前接案')
    if(g.onClock||g.stars)return this.fail('先完成目前的追逐或計時任務')
    if(!Number.isInteger(level)||level<0||level>this.workTier)return this.fail('尚未解鎖此委託')
    this.workLevel=level;g.change('freelance');return true
  }
  finishWork(amount:number){
    const g=this.g
    if(g.mode!=='freelance'||amount!==workPay[this.workLevel])return
    const reward=Math.round(amount*this.workBonus)+(g.data.study?200:0)
    g.data.study=false
    this.a.orders++;this.a.royalties+=reward
    g.credit(reward,workNames[this.workLevel]);this.settle()
    g.save();g.change('play');g.pop('接案完成　+'+cash(reward),'done',3.5)
  }
}
