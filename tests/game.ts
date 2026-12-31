import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {car,drive,stopCar} from '../src/traffic'
import {chips, distance, p, places,resolve,route} from '../src/map'
import {trafficPhase} from '../src/signals'
import {Puzzle} from '../src/puzzle'
import {groundHeight} from '../src/walk'
import {testStreet} from './street'
import {testEconomy} from './economy'
const saves=new Map()
Object.assign(globalThis,{localStorage:{getItem:(k:string)=>saves.get(k),setItem:(k:string,v:string)=>saves.set(k,v)}})
const tick=(g:Game,t:number)=>{for(let i=0;i<Math.round(t*90);i++)g.step(1/90)}
const go=(g:Game,a:{x:number,z:number})=>{
  if(g.car)stopCar(g.car)
  Object.assign(g.pos,{x:a.x,z:a.z})
}
// Route geometry, gate opening and signal phases.
for(const a of Object.values(places))for(const b of Object.values(places)){
  const path=route(a,b)
  for(let i=1;i<path.length;i++){
    assert.ok(path[i].x===path[i-1].x||path[i].z===path[i-1].z,'route leaves street')
  }
}
for(let i=0;i<360;i++){
  assert.ok(trafficPhase(0,0,true,i/10)!==2||trafficPhase(0,0,false,i/10)!==2,'conflicting greens')
}
assert.equal(resolve(p(-11.6,30),.4,true),null)
assert.ok(resolve(p(-11.6,30),.4,false))
assert.ok(resolve(p(-27.6,30),.4,true))
assert.ok(Math.abs(groundHeight(p(86.06,-90))!-2.49)<.001)
for(const a of chips)assert.ok(!resolve({...a},.4,true),'bad chip '+JSON.stringify(a))
console.log('OK  Road routing, campus, park, collectibles, signals')
for(const kind of ['scooter','sport','hatch','taxi','police','van'] as const){
  const a=car(kind,0,30,Math.PI),keys=new Set(['KeyW'])
  for(let i=0;i<170;i++)drive(a,keys,false,0,1/90)
  assert.ok(a.z<20&&a.speed>8,kind+' does not accelerate')
  keys.add('KeyA')
  for(let i=0;i<70;i++)drive(a,keys,false,0,1/90)
  assert.ok(a.x<-.5&&a.heading>Math.PI,kind+' steering')
  keys.clear();keys.add('KeyS')
  for(let i=0;i<150;i++)drive(a,keys,false,0,1/90)
  assert.ok(a.speed<=0,kind+' brake and reverse')
}
console.log('OK  Six vehicles, steering, braking, reversing')
for(const chapter of [1,3,5])for(let k=0;k<30;k++){
  const q=new Puzzle(chapter)
  assert.ok(!q.done)
  for(let i=0;i<q.tiles.length;i++)for(let r=0;r<4&&!q.done;r++){
    if(q.tiles[i].includes(q.solution[i][0])&&q.tiles[i].includes(q.solution[i][1]))break
    q.rotate(i)
  }
  assert.ok(q.done,'unreachable puzzle')
}
console.log('OK  90 randomized 3x3 / 4x4 / 5x5 pipe puzzles')
const g=new Game()
g.start('story')
g.toggleRide()
assert.ok(g.car,'cannot board initial scooter')
g.cars=[g.car];g.people=[]
tick(g,.08)
g.keys.add('KeyW');tick(g,3.33);g.keys.clear();g.keys.add('KeyS');tick(g,1);g.keys.clear()
assert.ok(g.within,'first stop unreachable')
g.action()
assert.ok(g.onClock)
go(g,places.gate);g.action()
assert.equal(g.data.chapter,1)
assert.equal(g.data.money,1000)
console.log('OK  First delivery, chapter payout')
for(let n=0;n<42&&g.mode!=='complete';n++){
  const task=g.task
  assert.ok(task,'missing objective')
  if(task.kind==='follow'){
    for(let i=0;i<800&&g.targetVan;i++){
      go(g,g.targetVan);tick(g,.1)
    }
    assert.ok(!g.targetVan,'van route incomplete')
    continue
  }
  if(task.kind==='escape'){
    assert.ok(g.stars>=2)
    g.keys.add('KeyW');tick(g,10.45);g.keys.clear()
    assert.equal(g.stars,0,'unable to escape')
    continue
  }
  if(task.foot&&g.car){stopCar(g.car);g.toggleRide()}
  if(g.needsCar&&!g.car)g.summon('scooter')
  if(task.at)go(g,task.at)
  if(task.kind==='trace'){tick(g,.1);continue}
  g.action()
  if(task.kind==='puzzle'){
    assert.equal(g.mode,'puzzle')
    g.change('play');g.advance()
  }
  assert.equal(g.active||g.mode==='complete',true,'unexpected fail '+g.failReason)
}
assert.equal(g.mode,'complete','main story stalled at '+g.task?.title)
assert.equal(new Game().data.chapter,6,'save was not restored')
console.log('OK  Scripted chapter transitions 1–6, van, escape, persistence')
for(const job of ['race','food','taxi','pursuit'] as const){
  g.change('play');g.setJob(job);g.summon('hatch')
  for(let i=0;i<30&&g.task;i++){
    if(g.task.at)go(g,g.task.at)
    if(g.task.kind==='trace'){tick(g,.1);continue}
    if(g.task.kind==='escape'){g.evade=.9999;tick(g,.1);continue}
    g.action()
  }
  assert.equal(g.job,'free','stuck in '+job)
}
g.setJob('food');go(g,g.goal!);g.action();g.time=.03;tick(g,.2)
assert.equal(g.mode,'failed')
g.respawn(true);assert.ok(g.near?.own,'respawn did not return owned vehicle')
assert.equal(g.onClock,false)
g.data.chapter=2;g.setJob('story');g.toggleRide();go(g,places.tech);g.action();go(g,p(-180,180));tick(g,11)
assert.equal(g.mode,'failed');g.respawn(true)
assert.ok(g.near?.own,'lost own vehicle on follow retry')
console.log('OK  Side jobs, timeout and lost-van retries')
testStreet(()=>saves.clear())
testEconomy(()=>saves.clear())
import {testCampus} from './campus'
testCampus(()=>saves.clear())
import {testWuxia} from './wuxia'
testWuxia(()=>saves.clear())
