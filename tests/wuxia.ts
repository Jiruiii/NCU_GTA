import assert from 'node:assert/strict'
import { Game } from '../src/game'
import { elevation } from '../src/terrain'
import { setHeightField, topAt } from '../src/wuxia/field'

/** Light-body movement, martial arts and scrolls, with a synthetic roof map. */
export function testWuxia(reset:()=>void){
  reset()
  const g=new Game(),h=g.hero,j=g.jianghu,q=j.move
  const step=(n:number)=>{for(let i=0;i<n;i++)g.step(1/90)}
  g.start('free');g.people=[];g.cars=[g.cars[0]]
  Object.assign(h,{x:-30,z:-60,heading:Math.PI/2,speed:0,jump:0,vy:0});g.view=Math.PI/2
  step(3)
  // Ground jump, then an air jump that costs inner energy and flips.
  g.keys.add('Space');step(1);g.keys.clear()
  assert.ok(q.air&&h.vy>0,'no jump')
  step(30)
  const qi=j.qi
  g.keys.add('Space');step(1);g.keys.clear()
  assert.ok(h.vy>6&&q.soar>0&&j.qi<qi,'no air jump')
  // With the jumps spent, holding Space glides down slowly.
  step(40);g.keys.add('Space');g.keys.add('KeyW');step(90)
  assert.ok(q.glide&&h.vy>-2.4&&h.vy<-1.3&&h.speed>9,'glide '+h.vy+' '+h.speed)
  g.keys.clear();step(200)
  assert.ok(!q.air&&h.jump===0,'did not land')
  // Double-tapping Shift dashes.
  const x0=h.x;j.qi=100;j.dash();step(30)
  assert.ok(h.x-x0>4,'dash '+(h.x-x0))
  console.log('OK  Jump, air jump, glide, landing and dash')

  // A 10 m building filling block (30, 30): run into it, climb, vault and cross the roof.
  const x0f=-12,z0f=12,cell=.5,w=160,hh=48
  const top=new Float32Array(w*hh)
  for(let jz=0;jz<hh;jz++)for(let i=0;i<w;i++){
    const x=x0f+(i+.5)*cell,z=z0f+(jz+.5)*cell
    top[jz*w+i]=elevation(x,z)+(x>11&&x<49?10:0)
  }
  setHeightField({x0:x0f,z0:z0f,cell,w,h:hh,top,lawn:new Uint8Array(w*hh)})
  j.rebake()
  Object.assign(h,{x:3,z:24,heading:Math.PI/2,speed:0,jump:0,vy:0});g.view=Math.PI/2;q.reset()
  step(3)
  j.qi=j.qiMax
  g.keys.add('KeyW');g.keys.add('ShiftLeft')
  let climbed=false
  for(let i=0;i<90*4&&!(q.perch&&h.x>14);i++){step(1);climbed||=!!q.wall}
  assert.ok(climbed,'never ran up the wall')
  assert.ok(q.perch&&Math.abs(h.jump-10)<.3,'not on the roof '+h.jump)
  assert.ok(Math.abs(topAt(h.x,h.z)-elevation(h.x,h.z)-10)<.01)
  // Running across the roof keeps the hero up there until the far edge.
  for(let i=0;i<90*5&&q.perch;i++)step(1)
  assert.ok(h.x>48,'left the roof early at '+h.x)
  g.keys.clear();step(180)
  assert.equal(h.jump,0,'did not come down')
  console.log('OK  Wall run, vault, rooftop running and the drop')

  // Scrolls need the baked roofs; one pickup pays and unlocks nothing yet.
  const spot=j.scrollSpots[13]
  const money=g.data.money
  Object.assign(h,{x:spot.x,z:spot.z,jump:Math.max(0,spot.y-1-elevation(spot.x,spot.z)),vy:0,speed:0});q.reset();q.perch=true
  step(2)
  assert.ok(g.data.wuxia.scrolls.includes(13),'scroll not collected')
  assert.equal(g.data.money,money+120)
  assert.equal(new Game().data.wuxia.scrolls.length,1,'scroll not saved')
  setHeightField(null);j.rebake()
  console.log('OK  Scroll pickup, reward and persistence')

  // Palm wind topples everyone in front; locked skills refuse.
  Object.assign(h,{x:-30,z:-60,heading:Math.PI/2,speed:0,jump:0,vy:0});g.view=Math.PI/2;q.reset()
  step(3)
  g.people=g.people.length?g.people:new Game().people.slice(0,3)
  const crowd=g.people.slice(0,3)
  crowd.forEach((a,i)=>{a.x=h.x+2+i;a.z=h.z+(i-1)*.6;a.controlled=true})
  j.qi=j.qiMax;j.cast(0);step(40)
  assert.ok(crowd.every(a=>g.street.actorMotion(a)?.kind==='down'),'palm missed')
  assert.ok(g.stars>=1)
  g.clearWanted()
  const before=j.qi;j.cast(2)
  assert.equal(j.qi,before,'locked seal cast anyway')
  j.cast(3);assert.ok(j.meditating,'cannot meditate')
  const low=j.qi=10;step(90)
  assert.ok(j.qi>low+25,'meditation does not restore qi')
  g.keys.add('KeyW');step(2);g.keys.clear()
  assert.ok(!j.meditating)
  console.log('OK  Palm wind, skill locks and meditation')
}
