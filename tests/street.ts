import assert from 'node:assert/strict'
import {shops} from '../src/cityAtlas'
import {Game} from '../src/game'
import {product, type Store} from '../src/life'
import {distance, p, places} from '../src/map'
import {car, type Ped} from '../src/traffic'

// The renderer normally registers the shops. Keep the simulation independent
// of the DOM and use the same brands, door spacing and facing as the street.
function shop(brand:number, z=-30):Store {
  const [name,,,,,category]=shops[brand]
  return {id:'9,'+z,brand,x:9,z,yaw:Math.PI/2,name,category}
}
const chicken=shop(1), nextDoor=shop(16,-22.4)
const tick=(g:Game,seconds:number)=>{
  for(let i=0;i<Math.round(seconds*90);i++)g.step(1/90)
}
function hold(g:Game,key:string,seconds:number){
  g.keys.add(key);tick(g,seconds);g.keys.delete(key)
}
function enter(g:Game,s=chicken){
  g.street.stores=[s]
  Object.assign(g.hero,p(s.x,s.z))
  g.action()
  assert.equal(g.street.room?.store.id,s.id,'E at door did not enter the store')
  return g.street.room!
}
function counter(g:Game,s=chicken){
  const room=enter(g,s)
  Object.assign(room.hero,p(0,-1.98))
  assert.ok(g.street.atTill)
  return room
}
function walker(g:Game,variant=1){
  const a:Ped={...p(0,-1.1),variant,speed:0,heading:0,phase:0,fear:0,
    home:p(0,-1.1),idx:0,path:[p(0,4),p(0,5),p(0,6),p(0,7)]}
  g.people.push(a)
  return a
}
export function testStreet(clearSaves:()=>void){
  function start(reload=false){
    if(!reload)clearSaves()
    const g=new Game()
    g.start('free')
    // Isolate pedestrians under test from unrelated traffic and patrols.
    g.people=[];g.cars=[g.cars[0]];g.spawnDelay=100
    Object.assign(g.hero,p(0,0))
    return g
  }
  {
    clearSaves()
    localStorage.setItem('zhongli-after-hours:1',JSON.stringify({chapter:2,money:812,started:true}))
    const old=new Game().data
    assert.deepEqual([old.chapter,old.money],[2,812],'lost progress on pre-shop save')
    assert.deepEqual([old.stamps,old.snacks,old.raids,old.haul,old.cooldowns],[[],0,0,0,{}])
  }
  {
    const g=start(),s=g.street
    s.stores=[nextDoor,chicken]
    s.door();assert.equal(s.room,null,'entered a distant store')
    Object.assign(g.hero,places.snacks)
    g.mount(g.cars[0]);s.door();s.punch()
    assert.ok(!s.room&&!s.motion&&!s.closeDoor,'can enter or fight from a vehicle')
    g.toggleRide();Object.assign(g.hero,places.snacks)
    assert.equal(s.closeDoor,chicken)
    g.action()
    assert.equal(s.room?.store,chicken)
    assert.ok(s.atExit&&!s.atTill)
    assert.deepEqual(s.persons.map(a=>a.role),['cashier','customer'])
    assert.equal(g.summon('scooter'),false,'summoned a vehicle inside a shop')
    hold(g,'KeyW',2.15)
    assert.ok(s.atTill&&!s.atExit,'W did not reach counter')
    assert.ok(s.me.z>=-2.02,'walked through counter')
    assert.equal(distance(g.hero,chicken),0,'walking inside moved the outdoor player')
    s.door();assert.ok(s.room,'left through the counter')
    hold(g,'KeyS',1.75);assert.ok(s.atExit)
    g.action();assert.ok(!s.room&&distance(g.hero,chicken)<1)
    s.door();assert.ok(!s.room,'exit immediately reopened the same store')
    tick(g,.9);s.door();assert.ok(s.room)
  }
  {
    const g=start()
    g.setJob('story');g.advance()
    g.street.stores=[chicken];Object.assign(g.hero,places.snacks)
    const pickup=g.task
    g.street.door();assert.ok(g.street.room,'explicit shop entry blocked by story objective')
    g.action();assert.ok(!g.street.room&&g.task===pickup,'leaving room advanced objective')
    tick(g,.9);g.action()
    assert.ok(!g.street.room&&g.onClock,'shop intercepted mission pickup')
  }
  console.log('OK  Legacy saves, pedestrian entry, store collisions, exit, overlapping missions')
  {
    for(const i of shops.keys()){
      const q=product(shop(i))
      assert.ok(q.item&&q.item!=='店家特餐'&&q.cost>0,'missing product for '+shops[i][0])
    }
    const g=start(),s=g.street
    counter(g)
    const cost=product(chicken).cost
    g.data.money=cost-1;g.action()
    assert.equal(g.data.snacks,0);assert.equal(g.data.money,cost-1)
    assert.deepEqual(g.data.stamps,[])
    g.data.money=1000;g.action()
    assert.equal(g.data.money,1000-cost);assert.equal(new Game().data.snacks,1)
    s.snack();assert.equal(g.data.snacks,1,'full player wasted a snack')
    g.life=66;s.stamina=38;s.snack()
    assert.deepEqual([g.life,s.stamina,new Game().data.snacks],[100,100,0])
    s.stamina=25;s.snack();assert.equal(s.stamina,25)
    g.data.snacks=7;tick(g,.7);g.action();tick(g,.7);g.action()
    assert.equal(g.data.snacks,8);assert.equal(g.data.money,1000-2*cost)
    assert.deepEqual(new Game().data.stamps,[chicken.brand])
  }
  {
    const g=start()
    g.data.stamps=[1,2,3,4,5];g.cars[0].health=14;g.turbo=9
    counter(g,shop(0,30));g.action()
    assert.deepEqual([g.cars[0].health,g.turbo,g.street.opportunity],[100,100,150])
    assert.equal(new Game().data.money,650-120+500,'sixth distinct stamp bonus')
    tick(g,.7);g.action();assert.equal(g.data.money,650-240+500,'duplicate stamp awarded bonus')
    const rest=start()
    counter(rest,shop(17));rest.data.minutes=1400;rest.life=rest.street.stamina=rest.turbo=30
    rest.action()
    assert.deepEqual([rest.data.minutes,rest.life,rest.street.stamina,rest.turbo],[140,100,100,100])
    const boost=start()
    counter(boost,shop(5));boost.street.stamina=boost.turbo=12;boost.action()
    assert.deepEqual([boost.street.stamina,boost.turbo,boost.street.opportunity],[100,100,100])
    const ticket=start()
    counter(ticket,shop(31));ticket.action()
    assert.ok([0,30,50,80,100,180].includes(ticket.data.money-(650-60)))
  }
  console.log('OK  Shop stock, spending, inventory, stamps, repair, rest, boost, ticket')
  {
    const g=start(),s=g.street,room=counter(g)
    const cash=g.data.money
    g.keys.add('KeyH');tick(g,.9)
    assert.equal(s.robbery?.victim,room.people[0])
    assert.ok(s.progress>0&&s.progress<1&&g.stars>=2)
    g.change('pause');const progress=s.progress;tick(g,3)
    assert.equal(s.progress,progress,'pause advanced register interaction')
    g.change('play');tick(g,.1)
    assert.ok(!s.robbery&&!s.carry&&!s.cooling&&!g.data.raids,'interrupted hold paid out')
    g.action();assert.equal(g.data.money,cash,'cashier sold during an incident')
    hold(g,'KeyH',2.5)
    const pending=s.carry
    assert.ok(pending>=390&&pending<870,'register payout outside range')
    assert.ok(!s.robbery&&s.cooling>0&&!s.victim)
    assert.deepEqual([g.data.money,g.data.haul,g.data.raids],[cash,0,1])
    hold(g,'KeyH',2.5);assert.equal(s.carry,pending,'same till paid twice')
    const saved=new Game()
    assert.equal(saved.data.cooldowns[chicken.id],g.data.cooldowns[chicken.id])
    assert.deepEqual([saved.data.money,saved.data.raids,saved.street.carry],[cash,1,0])
    Object.assign(room.hero,p(0,4));s.door()
    assert.ok(!s.room&&g.stars>0&&s.carry===pending)
    // Trigger the normal end of a pursuit with a distant patrol.
    const patrol=car('police',120,0,0)
    patrol.mode='cop';g.cars.push(patrol);g.evade=.99999;tick(g,.15)
    assert.deepEqual([g.stars,s.carry,g.data.money,g.data.haul],[0,0,cash+pending,pending])
    assert.equal(s.bank(),false,'pending cash banked twice')
    const reloaded=start(true)
    assert.equal(reloaded.data.money,cash+pending)
    counter(reloaded);hold(reloaded,'KeyH',2.6)
    assert.ok(reloaded.street.cooling>0&&!reloaded.street.carry&&!reloaded.stars)
    const other=start(true)
    counter(other,shop(1,22.4));assert.equal(other.street.cooling,0,'cooldown spread to other branch')
    other.data.cooldowns[chicken.id]=Date.now()-1000;other.save()
    const later=start(true)
    counter(later);assert.ok(!later.street.cooling&&later.street.interact,'expired cooldown blocked till')
  }
  {
    const g=start(),s=g.street
    const room=counter(g)
    hold(g,'KeyH',2.5);tick(g,8.4)
    assert.ok(s.carry&&g.stars,'pursuit cleared inside shop')
    const officers=room.people.filter(a=>a.role==='officer')
    assert.equal(officers.length,1,'missing or duplicate shop patrol')
    Object.assign(officers[0],p(0,-.94));g.arrest=.9999;tick(g,.1)
    assert.equal(g.mode,'failed')
    assert.equal(s.carry,0,'failed attempt held pending money until respawn')
    g.respawn(false)
    assert.ok(!s.room&&!s.carry&&!s.robbery&&!s.target&&!g.stars)
    assert.equal(g.data.haul,0);assert.ok(g.data.money<=650,'confiscated cash banked')
  }
  console.log('OK  Hold interruption, branch cooldown, alarm, pursuit, payout, arrest')
  {
    const g=start(),s=g.street,a=walker(g)
    g.keys.add('KeyH');tick(g,.35)
    assert.equal(s.robbery?.victim,a)
    Object.assign(g.hero,p(0,6));tick(g,.3)
    assert.ok(!s.robbery&&!s.carry,'out-of-range interaction completed')
    const b=start(),ped=walker(b)
    hold(b,'KeyH',1.6)
    assert.ok(b.street.carry>=65&&b.street.carry<200&&b.stars)
    assert.ok(b.street.status(ped).empty&&!b.street.victim)
    assert.equal(b.data.money,650)
    b.fail('test');b.respawn(true)
    assert.equal(b.street.carry,0);assert.equal(b.data.haul,0)
  }
  {
    const g=start(),s=g.street
    const behind=walker(g)
    behind.z=1.7
    s.punch();tick(g,.5)
    assert.ok(!g.stars&&s.status(behind).hp===100,'off-axis miss triggered an incident')
    const front=walker(g)
    s.punch();assert.equal(s.target,front)
    front.z=-6;tick(g,.5)
    assert.ok(!g.stars&&s.status(front).hp===100,'swing hit an out-of-range person')
  }
  {
    const g=start(),s=g.street,room=counter(g)
    const [clerk,customer]=room.people
    s.punch();tick(g,.3)
    assert.ok(s.status(clerk).hp<100&&s.status(customer).hp===100)
    assert.ok(room.incident&&room.alarm>0&&s.status(customer).panic>0)
    const h=start()
    h.setJob('story');h.advance()
    const contact=h.street.contact
    assert.ok(contact)
    Object.assign(h.hero,p(contact.x,contact.z+1.24))
    h.street.punch();tick(h,.3)
    assert.ok(h.street.status(contact).hp<100,'mission contact cannot react to player')
    h.setJob('free');assert.equal(h.street.contact,null,'mission contact leaked into free roam')
  }
  {
    const g=start(),s=g.street,a=walker(g)
    s.stamina=4;s.punch();assert.ok(!s.motion)
    s.stamina=100;g.keys.add('KeyK');tick(g,.12)
    assert.equal(s.heroMotion?.kind,'heavy');assert.equal(s.status(a).hp,100)
    g.keys.clear();tick(g,.2)
    assert.equal(s.status(a).hp,52);assert.equal(s.hudTarget,a)
    assert.ok(g.stars&&a.controlled)
    tick(g,.3);assert.equal(s.status(a).hp,52,'one swing struck twice')
    tick(g,1.3);assert.ok(g.life<100,'no retaliation')
  }
  {
    const g=start(),s=g.street,a=walker(g)
    tick(g,1.5);hold(g,'KeyJ',1.2)
    assert.equal(s.actorMotion(a)?.kind,'down','combo did not knock down target')
    assert.equal(s.status(a).hp,0)
    assert.equal(s.victim,null)
    tick(g,7.5)
    assert.equal(s.status(a).hp,100,'NPC never recovered')
  }
  {
    const g=start(),s=g.street
    g.alert(2);s.meetPolice(g.hero);s.meetPolice(g.hero)
    assert.equal(s.cops.length,1,'duplicate officer on same tick')
    const cop=s.cops[0]
    Object.assign(cop,p(0,-1.1))
    assert.ok(s.arrested&&!s.victim)
    hold(g,'KeyL',.42)
    assert.ok(g.life===100&&s.stamina<100,'guard did not absorb hit')
    tick(g,1.45);assert.ok(g.life<100,'unguarded strike caused no damage')
    g.clearWanted();tick(g,.1);assert.equal(s.cops.length,0)
  }
  {
    const g=start(),a=walker(g)
    g.hero.jump=.81;g.hero.vy=.4
    hold(g,'KeyJ',.13)
    assert.ok(!g.street.motion&&!g.stars,'attack started during a jump')
    tick(g,.5)
    const pos=g.hero.z
    a.z=-2
    g.street.punch();tick(g,.23)
    assert.ok(g.hero.z<pos-.5&&g.street.status(a).hp<100,'punch did not step towards target')
    assert.ok(distance(g.hero,a)<1.5,'impact too far away')
  }
  console.log('OK  Street encounters, targeting, stamina, combos, retaliation, guarding')
  {
    const g=start(),s=g.street
    const arcade=shop(11,22.4),distant=shop(11,44)
    s.stores=[distant,chicken,arcade]
    assert.deepEqual(s.nearestStores(),[arcade,chicken])
    g.setJob('free',0,arcade)
    assert.equal(g.destination,arcade)
    const r=enter(g,arcade)
    assert.equal(g.destination,undefined)
    Object.assign(r.hero,p(0,-1.98));g.action()
    assert.equal(g.mode,'rhythm');assert.equal(g.data.money,590)
    assert.deepEqual(new Game().data.stamps,[11])
    const before=g.data.minutes
    tick(g,5)
    assert.equal(g.data.minutes,before)
    g.change('play');assert.equal(s.room,r)
    g.alert(2);g.action()
    assert.ok(g.active&&g.data.money===590,'challenge interrupted active pursuit')
    for(const i of [11,15,19,35])assert.equal(product({brand:i}).effect,'rhythm')
    const later=start()
    later.data.cooldowns[chicken.id]=Date.now()+200000
    counter(later)
    assert.equal(later.street.interact,'')
    later.data.cooldowns[chicken.id]=Date.now()-1000
    later.action()
    assert.equal(later.data.snacks,1,'store did not reopen while occupied')
  }
  console.log('OK  Nearest branch, directions, rhythm admission and shop reopening')
}
