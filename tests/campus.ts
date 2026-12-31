import assert from 'node:assert/strict'
import { Game } from '../src/game'
import { spots, lap } from '../src/campusPlan'
import { distance, places } from '../src/map'
import { JOIN, toCity, toCampus } from '../src/world'
import { worldRoute } from '../src/campusMap'
import { elevation, slope, lakeLevel } from '../src/terrain'
import { car, drive } from '../src/traffic'

export function testCampus(reset:()=>void){
  reset()
  const g=new Game(),c=g.campus
  const step=(n:number)=>{for(let i=0;i<n;i++)g.step(1/90)}
  g.start('free')
  const prior={...g.hero},bank=g.data.money
  g.onClock=true;c.visit(0,true);assert.ok(!c.active)
  g.onClock=false;g.stars=1;c.visit(0,true);assert.ok(!c.active)
  g.stars=0;c.visit(0,false)
  assert.ok(!c.active);assert.equal(c.target,0);assert.deepEqual(g.goal,toCity(spots[0]))
  assert.equal(distance(prior,g.hero),0)
  g.people=[];g.cars=[g.cars[0]]
  Object.assign(g.hero,{x:-181,z:-1.2,heading:-Math.PI/2});g.view=g.hero.heading
  g.keys.add('KeyW')
  for(let i=0;i<3200&&g.hero.x> -298;i++)step(1)
  g.keys.clear()
  assert.ok(c.active);assert.equal(c.at,0)
  g.action();assert.equal(g.data.money,bank+60)
  g.toggleRide();assert.ok(c.ride);assert.equal(g.car,c.loan)
  c.visit(8,true);assert.equal(c.at,0)
  g.toggleRide();assert.ok(!c.ride)
  assert.ok(distance(prior,g.hero)>290)
  for(let i=1;i<spots.length;i++){
    c.visit(i,true)
    assert.equal(c.at,i,'bad fast travel to '+spots[i].name)
    g.action()
  }
  assert.equal(g.data.money,bank+spots.length*60+900)
  assert.equal(new Game().data.campus.length,spots.length)
  console.log('OK  Walking from Zhongda Road, borrowing a scooter, 17 landmarks, collection bonus and saved stamps')

  c.visit(4,true);g.action();assert.equal(c.room,4)
  g.keys.add('KeyW');step(360);g.keys.clear();assert.ok(c.atDesk)
  g.action();assert.equal(g.data.study,true);c.doorAction();assert.equal(c.room,-1)
  c.visit(14,true);g.action();assert.equal(c.room,14)
  Object.assign(c.inside,{x:0,z:-4.85})
  g.action();assert.equal(g.mode,'freelance')
  const money=g.data.money
  g.economy.finishWork(350);assert.equal(g.data.money,money+550);assert.ok(!g.data.study)
  assert.equal(c.room,14)
  c.visit(16,true);g.action();assert.equal(c.room,16)
  Object.assign(c.inside,{x:0,z:-4.85})
  g.action();assert.equal(g.data.snacks,1);assert.equal(g.data.money,money+495)
  c.inside.x=-5.24;g.action()
  assert.equal(g.data.snacks,3)
  c.inside.x=5.24;g.action()
  assert.equal(g.street.opportunity,100)
  assert.equal(g.data.money,money+365)
  c.doorAction()
  console.log('OK  Campus interiors, study bonus, freelance pay, cafeteria and inventory')

  c.visit(13,true);g.action();assert.ok(c.running)
  g.toggleRide();assert.ok(!c.ride)
  c.visit(4,true);assert.equal(c.at,13)
  g.keys.add('ShiftLeft');g.keys.add('KeyW')
  for(let i=0;i<90*60&&c.running;i++){
    if(c.canBurst)c.burst()
    step(1)
  }
  assert.ok(!c.running&&g.data.lapBest>20&&g.data.lapBest<46,'lap '+g.data.lapBest+' index '+c.lapIndex)
  assert.equal(c.strikes,lap.length)
  assert.equal(new Game().data.lapBest,g.data.lapBest)
  const end={...g.hero}
  c.navigateHome();assert.equal(distance(g.hero,end),0)
  assert.equal(g.goal,places.garage);assert.equal(c.target,-1)
  for(const chapter of [1,5]){
    g.data.chapter=chapter;g.setJob('story')
    if(chapter===1){c.visit(0,false);assert.equal(g.job,'story');assert.equal(g.goal,places.gate)}
    g.advance()
    if(chapter===5){g.advance();g.advance()}
    c.visit(14,false);assert.ok(c.onMission);assert.deepEqual(g.goal,toCity(spots[14]))
    c.visit(14,true);g.action()
    if(chapter===1){
      assert.equal(g.stage,2)
      assert.ok(c.active)
      g.action();assert.equal(g.mode,'puzzle')
      g.change('play');g.advance();assert.equal(g.stage,3);assert.ok(c.active)
    }else{
      assert.ok(c.active)
      assert.equal(g.mode,'complete')
    }
  }
  console.log('OK  Running lap, boosts, records, no shortcuts and CS story checkpoints')
  for(const kind of ['scooter','sport','van'] as const){
    const v=car(kind,-176,-2.65,-Math.PI/2)
    v.own=true;g.cars=[v];g.change('play');g.setJob('free');g.mount(v)
    for(const direction of [-1,1]){
      v.heading=g.view=direction*Math.PI/2
      v.speed=v.vx=v.vz=v.steer=0;v.z=2.65*direction
      const startingSide=c.active
      g.keys.add('KeyW')
      for(let i=0;i<1250&&direction*v.x<(direction<0?320:-177);i++){
        const x=v.x,speed=v.speed;step(1)
        assert.ok(Math.abs(x-v.x)<.55)
        if((v.x<=JOIN)!==(x<=JOIN))assert.ok(speed>10&&Math.abs(speed-v.speed)<.3)
      }
      g.keys.clear()
      assert.notEqual(c.active,startingSide)
      assert.ok(direction<0?v.x<=-320:v.x>=-177)
      assert.equal(g.car,v);assert.equal(v.health,100)
    }
  }
  const west=-Math.PI/2
  assert.equal(elevation(-188,0),0)
  assert.equal(elevation(-243,0),2.45)
  assert.equal(elevation(-370,0),16.8)
  assert.equal(elevation(-550,-195),lakeLevel)
  for(let x=-188;x> -386;x-=.25) {
    const grade=slope(x,0,west,.1)
    const centreLawn=Math.abs(x+339)<12.1
    assert.ok(grade>=-1e-6&&grade<(centreLawn?.59:.18),'unexpected grade at '+x)
  }
  function rolling(yaw:number){
    const v=car('scooter',-272,-2,yaw);v.speed=8
    drive(v,new Set(),false,0,1/90)
    return v.speed
  }
  assert.ok(rolling(west)<rolling(-west))
  const lab=toCity(spots[14])
  for(const home of [false,true]){
    const path=worldRoute(home?lab:places.garage,home?places.garage:lab,c,west)
    const district=path.filter(p=>p.x<=JOIN).map(toCampus)
    assert.ok(district.length>400)
    assert.ok(district.every(p=>Math.hypot(Math.max(0,Math.abs(p.x)-42),p.z)>9))
    assert.ok(district.some(p=>Math.abs(p.z)<1&&(home?p.x< -51:p.x>51)))
  }
  console.log('OK  Bidirectional continuous driving, grade continuity, bridge, plateau, lake and downhill coasting')
}


