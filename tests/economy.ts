import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {bags,outfits} from '../src/outfits'
import {distance,p} from '../src/map'
import {product,type Store} from '../src/life'
import {gear,homes,homeSpots,homeStore,furniture,period,workPay} from '../src/economy'

const chicken:Store={id:'9,-30',brand:1,x:9,z:-30,yaw:Math.PI/2,name:'小林鹽酥雞',category:'food'}
const other:Store={...chicken,id:'9,-22.4',z:-22.4}
const mart:Store={...chicken,id:'9,-14.8',z:-14.8,brand:10,name:'鄰家便利店',category:'mart'}
const garage:Store={...chicken,id:'9,30',z:30,brand:0,name:'阿昌機車行',category:'repair'}
const gearId=(id:string)=>gear.findIndex(it=>it.id===id)
const decorId=(id:string)=>furniture.findIndex(it=>it.id===id)
const approx=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6,`${a} differs from ${b}`)
function frames(g:Game,n:number){
  for(let i=0;i<n;i++)g.step(1/90)
}
function counter(g:Game,shop:Store){
  Object.assign(g.hero,p(shop.x,shop.z))
  g.street.door()
  assert.equal(g.economy.shopHere,shop)
  Object.assign(g.street.me,p(0,-1.98))
  assert.equal(g.economy.locationBonus,shop.id)
}
function homeSpot(g:Game,id:string){
  Object.assign(g.street.me,homeSpots.find(s=>s.id===id)!.at)
}

export function testEconomy(clearSaves:()=>void){
  function start(cash=30000){
    clearSaves()
    const g=new Game()
    g.start('free')
    g.cars=[g.cars[0]];g.people=[]
    g.street.stores=[chicken,other,mart,garage]
    g.data.money=cash
    return g
  }
  {
    clearSaves()
    localStorage.setItem('zhongli-after-hours:1',JSON.stringify({
      chapter:4,money:921,snacks:6,stamps:[1,2,15],owned:['scooter','sport'],started:true
    }))
    const g=new Game(),e=g.economy
    assert.deepEqual([g.data.chapter,g.data.money,g.data.snacks,g.data.owned],[4,921,6,['scooter','sport']])
    assert.deepEqual(g.data.stamps,[1,2,15])
    assert.deepEqual([e.capacity,e.a.outfit,e.a.bag,e.a.orders,e.a.income,e.a.spent],[8,0,0,0,0,0])
    assert.equal(e.goal?.item,homes[0])
    assert.ok(!e.buy('homes',0)&&!e.buy('furniture',0)&&!e.buy('gear',-1))
    assert.equal(g.data.money,921)
    assert.equal(e.a.records.length,0)
    e.wish('bags',1)
    assert.equal(new Game().economy.goal?.item,bags[1])
    e.wish('bags',1);assert.equal(new Game().economy.goal,undefined)
    e.wish('outfits',1);assert.ok(e.buy('outfits',1))
    assert.equal(new Game().economy.goal,undefined)
    assert.ok(e.buy('outfits',0)&&e.buy('outfits',1))
    assert.equal(g.data.money,921-outfits[1].price,'owned clothing charged twice')
    assert.deepEqual(new Game().economy.a.outfits,[0,1])
    assert.equal(new Game().economy.a.outfit,1)
    assert.equal(new Game().data.money,g.data.money)
  }
  {
    const g=start(),e=g.economy
    counter(g,chicken)
    for(let i=1;i<bags.length;i++){
      const before=g.data.money
      assert.ok(e.buy('bags',i))
      assert.equal(g.data.money,before-bags[i].price)
      assert.equal(e.capacity,[8,10,12,16][i])
      g.data.snacks=e.capacity-1
      g.action();g.action()
      assert.equal(g.data.snacks,e.capacity)
      assert.equal(g.data.money,before-bags[i].price-product(chicken).cost)
      assert.ok(!e.buy('bags',0),'switched to smaller bag with too much inventory')
      assert.equal(e.a.bag,i)
    }
    const saved=new Game()
    assert.equal(saved.economy.capacity,16)
    assert.equal(saved.data.snacks,16)
    g.data.snacks=8;assert.ok(e.buy('bags',0))
    assert.equal(e.capacity,8)
  }
  console.log('OK  Legacy wallet, savings goals, wardrobe and bag limits')

  function settle(job:'food'|'taxi',upgrade?:string){
    const g=start(),e=g.economy
    if(upgrade)assert.ok(e.buy('gear',gearId(upgrade)))
    assert.ok(e.invest(chicken))
    const balance=g.data.money
    g.setJob(job)
    assert.ok(g.summon('hatch'))
    Object.assign(g.pos,g.goal);g.action()
    assert.ok(g.onClock)
    assert.equal(e.pending,0,'half-finished job triggered dividends')
    g.time=17
    Object.assign(g.pos,g.goal);g.action()
    assert.equal(g.job,'free')
    assert.equal(e.pending,180,'final delivery did not settle a single dividend')
    assert.equal(e.a.income,g.data.money-balance)
    return e.a.income
  }
  {
    const food=450+17*6,taxi=650+17*4
    assert.equal(settle('food','meter'),food)
    assert.equal(settle('food','box'),Math.round(food*1.25))
    assert.equal(settle('taxi','box'),taxi)
    assert.equal(settle('taxi','meter'),Math.round(taxi*1.25))
  }
  function run(upgrade:boolean){
    const g=start()
    if(upgrade)assert.ok(g.economy.buy('gear',gearId('shoes')))
    Object.assign(g.hero,p(0,0));g.keys.add('KeyW');g.keys.add('ShiftLeft')
    frames(g,90)
    return g.hero.speed
  }
  function drive(upgrade:boolean){
    const g=start(),e=g.economy,v=g.cars[0]
    if(upgrade){
      assert.ok(e.buy('gear',gearId('battery')))
      assert.ok(e.buy('gear',gearId('shocks')))
      assert.ok(!e.buy('gear',gearId('shocks')))
    }
    g.mount(v)
    Object.assign(v,p(0,0),{speed:9,vz:-9})
    g.keys.add('KeyW');g.keys.add('ShiftLeft')
    frames(g,90)
    const energy=100-g.turbo
    g.keys.clear()
    Object.assign(v,p(0,-188.2),{heading:Math.PI,speed:17,vx:0,vz:-17})
    frames(g,12)
    assert.ok(v.health<100,'collision test never made contact')
    return {energy,damage:100-v.health}
  }
  approx(run(true),run(false)*1.18)
  const standard=drive(false),modified=drive(true)
  approx(standard.energy,24)
  approx(modified.energy,standard.energy*.75)
  approx(modified.damage,standard.damage*.65)
  console.log('OK  Gear effects on food, taxi, sprinting, boost and collision damage')

  {
    const g=start(),e=g.economy
    assert.ok(!e.visit(0)&&!e.startWork(0))
    assert.ok(e.buy('homes',0)&&!e.buy('homes',0))
    assert.ok(!e.goal,'owned property left in savings tracker')
    const before=g.data.money
    assert.ok(e.claim(2)&&!e.claim(2))
    assert.equal(g.data.money,before+260)
    assert.ok(!e.startWork(0),'started contract away from desk')
    g.toggleRide();assert.ok(g.car&&!e.visit(0));g.toggleRide()
    g.alert(1);assert.ok(!e.visit(0));g.clearWanted()
    g.onClock=true;assert.ok(!e.visit(0));g.onClock=false
    counter(g,chicken)
    assert.ok(!e.visit(0),'travel escaped shop room')
    g.street.leave()
    g.setJob('free',0,homeStore(0))
    assert.ok(e.visit(0)&&e.atHome&&!g.manual)
    assert.equal(e.shopHere,undefined)
    assert.ok(g.street.atExit&&!e.startWork(0))
    assert.ok(!g.street.atTill&&!g.street.victim)
    homeSpot(g,'bed')
    g.life=12;g.turbo=7;g.street.stamina=4
    g.action()
    assert.deepEqual([g.data.minutes,g.life,g.turbo,g.street.stamina],[480,100,100,100])
    homeSpot(g,'closet');g.action()
    assert.deepEqual([g.mode,e.page],['account','outfits'])
    g.change('play')
    homeSpot(g,'sofa');assert.ok(!e.spot,'unowned upgrade interactive')
    for(const id of ['sofa','hifi','rack']){
      const i=decorId(id)
      assert.ok(e.buy('furniture',i)&&!e.buy('furniture',i))
      homeSpot(g,id);assert.equal(e.spot?.id,id)
      g.action()
    }
    assert.deepEqual([g.street.opportunity,e.a.trackId,e.page],[180,1,'records'])
    g.change('play')
    Object.assign(g.street.me,p(0,3.7));g.action()
    assert.ok(!g.street.room&&distance(g.hero,homes[0])<1&&e.nearbyHome===0)
    assert.deepEqual(new Game().economy.a.properties,[0])
  }
  {
    const g=start(50000),e=g.economy
    assert.ok(e.invest(chicken))
    for(let tier=0;tier<3;tier++){
      assert.ok(e.buy('homes',tier)&&e.visit(tier))
      homeSpot(g,'desk')
      assert.equal(g.interact,e.spot?.name)
      g.action();assert.deepEqual([g.mode,e.page],['account','desk'])
      assert.ok(!e.startWork(-1)&&!e.startWork(.2)&&!e.startWork(tier+1))
      if(tier>0)assert.ok(!e.startWork(tier))
      if(tier===1)assert.ok(e.buy('furniture',decorId('pc')))
      if(tier===2)assert.ok(e.buy('gear',gearId('book')))
      assert.equal(e.workTier,tier)
      assert.ok(e.startWork(tier))
      const before=g.data.money,expected=[350,780,1470][tier]
      e.finishWork(workPay[tier]+10)
      assert.equal(g.mode,'freelance')
      assert.equal(g.data.money,before)
      e.finishWork(workPay[tier]);e.finishWork(workPay[tier])
      assert.equal(g.mode,'play')
      assert.equal(g.data.money,before+expected,'desk reward or duplicate payout')
      assert.equal(e.pending,180*(tier+1),'contract did not settle exactly once')
      assert.equal(new Game().economy.a.orders,tier+1)
    }
    assert.equal(new Game().economy.a.royalties,2600)
    assert.equal(new Game().economy.workTier,2)
    e.open('desk');e.startWork(2);g.change('play');e.finishWork(1050)
    assert.equal(e.a.orders,3,'aborted work paid out')
  }
  console.log('OK  Home travel, furniture, freelance unlocks, payout and duplicate prevention')

  {
    const g=start(),e=g.economy
    g.alert(1)
    assert.ok(!e.invest(chicken));g.clearWanted()
    g.data.cooldowns[chicken.id]=Date.now()+60000
    assert.ok(!e.invest(chicken))
    delete g.data.cooldowns[chicken.id]
    assert.ok(!e.invest(homeStore(0)))
    assert.ok(e.invest(chicken)&&!e.invest(chicken))
    assert.ok(e.invest(mart)&&e.invest(garage))
    assert.ok(!e.invest(other),'exceeded three investments')
    assert.equal(g.data.money,30000-2400-3800-5600)
    const b=e.status(chicken.id)!
    b.progress=period-.025
    g.change('pause');frames(g,5);assert.equal(e.pending,0)
    g.change('play');frames(g,5)
    assert.equal(b.balance,180)
    assert.ok(e.collect(0)&&!e.collect(0))
    assert.equal(new Game().economy.a.dividends,180)
    assert.ok(e.expand(0)&&!e.expand(0))
    const progress=b.progress
    g.data.cooldowns[b.id]=Date.now()+60000
    frames(g,30);e.settle()
    approx(b.progress,progress)
    assert.deepEqual(e.a.branches.map(branch=>branch.balance),[0,285,420])
    g.data.cooldowns[b.id]=Date.now()-100
    e.settle()
    assert.equal(b.balance,288)
    counter(g,other)
    assert.ok(e.collect(0))
    assert.equal(e.a.dividends,180+288,'another branch incorrectly provided counter bonus')
    g.street.leave();frames(g,90)
    counter(g,chicken)
    e.settle()
    assert.ok(e.collect(0))
    assert.equal(e.a.dividends,180+288+360,'missing counter bonus')
    for(let n=0;n<24;n++)e.settle()
    assert.deepEqual(e.a.branches.map(branch=>branch.balance),[288*12,285*6,420*6])
    const before=g.data.money
    assert.ok(!e.release(4)&&e.release(0))
    assert.equal(g.data.money,before+1800+288*12*1.25)
    assert.equal(e.pending,285*6+420*6)
    assert.equal(e.status(chicken.id),undefined)
    assert.deepEqual(new Game().economy.a.branches,e.a.branches)
    assert.ok(e.release(0)&&e.release(0))
    assert.equal(e.pending,0)
    assert.equal(g.data.money,before+1800+288*12*1.25+1900+285*6+2800+420*6)
    assert.equal(e.a.spent,2400+3800+5600+1200)
    assert.equal(e.a.income-e.a.spent,g.data.money-30000)
  }
  console.log('OK  Branch purchases, caps, cooldowns, counter bonus, withdrawals and transfer')

  {
    const g=start(80),e=g.economy
    for(const n of [-10,2.5,Infinity,NaN]){assert.ok(!g.spend(n));g.credit(n,'invalid')}
    assert.ok(!g.spend(81)&&!e.invest(chicken)&&!e.claim(0))
    assert.equal(e.a.records.length,0)
    g.data.jobs=3
    assert.ok(e.claim(0)&&!e.claim(0))
    assert.equal(g.data.money,280)
    assert.ok(!new Game().economy.claim(0))
    g.data.minutes=68.9
    for(let i=1;i<=30;i++)g.credit(i,'案 '+i)
    assert.ok(g.spend(31,'車資'))
    const saved=new Game().economy.a
    assert.deepEqual(saved.claims,[0])
    assert.equal(saved.records.length,24)
    assert.deepEqual(saved.records[0],{amount:-31,label:'車資',time:68})
    assert.deepEqual(saved.records[1],{amount:30,label:'案 30',time:68})
    assert.equal(saved.records.at(-1)?.amount,8)
    assert.deepEqual([saved.income,saved.spent],[665,31])
    assert.equal(g.data.money,80+saved.income-saved.spent)
  }
  {
    const g=start(),e=g.economy
    assert.ok(!e.claim(7))
    for(let i=1;i<outfits.length;i++)assert.ok(e.buy('outfits',i))
    for(let i=1;i<bags.length;i++)assert.ok(e.buy('bags',i))
    const before=g.data.money
    assert.ok(e.claim(7))
    assert.equal(g.data.money,before+1250)
    assert.ok(!new Game().economy.claim(7))
  }
  console.log('OK  Ledger validation, trophy payouts, record order and persisted totals')
}
