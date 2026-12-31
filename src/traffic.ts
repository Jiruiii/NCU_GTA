import {trafficGreen} from './signals'
import {slope} from './terrain'
import type {RideKind} from './actors'
import {angle, clamp, clear, distance, ease, fwd, mid, offRoad, p, random, resolve, route, yawTo, type P} from './map'
export type Vehicle = P & {
  id:number; kind:RideKind; color?:number; heading:number; speed:number; steer:number; brake:boolean;
  health:number; mode:'park'|'drive'|'ai'|'cop'|'van'; dest?:P; cap:number; vx:number; vz:number; skin?:number;
  next?:P; wait:number; own?:boolean; damageWait:number
}
export type Ped = P & {controlled?:boolean; heading:number; speed:number; phase:number; fear:number; home:P; path:P[]; idx:number; variant:number }
export const names:Record<RideKind,string>={scooter:'春風 125',hatch:'都會小車',sport:'流星 GT',taxi:'小黃',van:'貨運廂車',police:'巡邏車'}
export const sizes: Record<RideKind,[number,number,number,number]> = {
 // contact radius, wheelbase / 2, top speed, acceleration
  scooter:[.41,.54,23,10.5],hatch:[.91,1.05,29,9],sport:[.95,1.27,39,13.5],
  taxi:[.9,1.23,29,10],van:[.98,1.4,25,8],police:[.9,1.22,33,11]
}
export const colors=[0x50e2be,0xf55739,0xffb52c,0xf4eed7,0x69a9ff,0xa588e8,0x2e3341,0xf48eb8]
const rng=random(73882)
const pick=<T>(list:T[]) => list[Math.floor(rng()*list.length)]
const line=()=>pick([-180,-120,-60,0,60,120,180])
const dir=()=>rng()<.5?1:-1
let uid=0
export function car(kind:RideKind,x:number,z:number,heading:number,color?:number):Vehicle{
  return {kind,color,id:uid++,x,z,heading,speed:0,steer:0,brake:false,health:100,mode:'park',cap:(kind==='scooter'?6.7:7.8)+rng()*4,vx:0,vz:0,wait:0,damageWait:0}
}
export function traffic(){
  const cars:Vehicle[]=[]
  const initial=car('scooter',6.1,27.6,Math.PI,colors[0])
  initial.own=true
  cars.push(initial)
  cars.push(car('sport',-6,15,.06,0xff9b32),car('taxi',126,82,Math.PI),car('hatch',6.1,-39,Math.PI,colors[3]),car('scooter',-66,82,0,colors[1]),car('sport',6,-151,0,0x844ce9),car('sport',-140,186,Math.PI/2,colors[4]))
  // Scooter parking bays perpendicular to the curb.
  for(const [x,z,sign] of [[-6.25,41,1],[65.9,39,-1],[-66.1,98,1],[126.2,98,-1],[-6.2,-40,1]]){
    for(let i=0;i<4;i++){
      const bike=car('scooter',x,z+i*1.07,sign*1.41,[0x262c32,0xb2b7ba,0x992a24,0xede2d2][i])
      if(cars.every(v=>distance(v,bike)>(v.kind==='scooter'?1:3)))cars.push(bike)
    }
  }
  const randomKind:RideKind[]=['scooter','hatch','hatch','scooter','taxi','van','sport']
  for(let i=0;i<82;i++){
    const k=pick(randomKind)
    const pos=line()+dir()*6.1
    const l=pick([-150,-90,-30,30,90,150])+rng()*28-14
    const rot=dir()===1?0:Math.PI
    const a= i%2?car(k,pos,l,rot,pick(colors)):car(k,l,pos,rot+Math.PI/2,pick(colors))
    if((a.x>0 && a.x<9 && a.z>-36 && a.z<28)||distance(a,initial)<45 || cars.some(v=>distance(a,v)<6.5)) continue
    cars.push(a)
  }
  for(let i=0;i<42;i++){
    const k=pick(randomKind),sign=dir()
    const l=pick([-150,-90,-30,30,90,150])+rng()*32-16
    const pos=line(),a=i%2?car(k,pos-sign*2.65,l,sign===1?0:Math.PI,pick(colors)):car(k,l,pos+sign*2.65,sign*Math.PI/2,pick(colors))
    if(cars.some(v=>distance(a,v)<7) || distance(a,initial)<20)continue
    a.mode='ai'; a.speed=a.cap
    a.dest=i%2?p(pos,mid(l+sign*29)):p(mid(l+sign*29),pos)
    a.next=nextNode(a.dest,a.heading)
    cars.push(a)
  }
  return cars
}
export function crowds(){
  const people:Ped[]=[]
  for(let i=0;i<85;i++){
    const x=i<7?i%2?30:-30:pick([-150,-90,-30,30,90,150]),z=i<7?(i<5?30:-30):pick([-150,-90,-30,30,90,150])
    const d=20.15+rng()*.95
    const path=[p(x-d,z-d),p(x+d,z-d),p(x+d,z+d),p(x-d,z+d)]
    if(rng()<.5)path.reverse()
    const idx=Math.floor(rng()*4)
    const heading=yawTo(path[(idx+3)%4],path[idx]),a=fwd(path[(idx+3)%4],heading,rng()*39)
    people.push({...a,home:p(x,z),path,phase:rng()*3,idx,heading,speed:.8+rng()*.8,fear:0,variant:1+(i%14)})
  }
  return people
}
export function stepCrowd(people:Ped[],dt:number,player:P,speed:number){
  for(const b of people){
    if(b.controlled)continue
    b.fear=Math.max(0,b.fear-dt)
    if(Math.abs(speed)>4 && distance(player,b)<5.5)b.fear=1.7
    if(distance(b,b.path[b.idx])<.45)b.idx=(b.idx+1)%4
    let yaw=yawTo(b,b.path[b.idx])
    if(b.fear&&distance(b,player)<3.3) yaw=yawTo(player,b)
    b.heading+=angle(yaw-b.heading)*Math.min(1,dt*10)
    const c=fwd(b,b.heading,(b.fear?4.5:b.speed)*dt)
    if(distance(player,c)<.85)Object.assign(c,fwd(player,yawTo(player,c),.85))
    resolve(c,.33);Object.assign(b,c)
  }
}
function nextNode(node:P,heading:number):P {
  const choices=[]
  for(const r of [0,0,0,1,-1]){
    const a=fwd(node,Math.round(heading/(Math.PI/2))*Math.PI/2+r*Math.PI/2,60)
    if(Math.abs(a.x)<181&&Math.abs(a.z)<181)choices.push(p(mid(a.x),mid(a.z)))
  }
  return pick(choices)
}
function lane(node:P,yaw:number){return fwd(node,yaw-Math.PI/2,2.65)}
export function driveAI(a:Vehicle,cars:Vehicle[],player:P,dt:number,t:number){
  const dest=a.dest!, next=a.next!
  const yaw=yawTo(dest,next)
  const sign=Math.round(a.heading/(Math.PI/2))*Math.PI/2
  let goal=lane(dest,sign)
  const d=distance(a,dest)
  if(d<6.8)goal=fwd(lane(dest,yaw),yaw,5)
  if(d<4.1 || d<8 && Math.abs(angle(yawTo(a,goal)-a.heading))>1.93){
    a.dest=next; a.next=nextNode(next,yaw); goal=lane(next,yaw)
  }
  const delta=angle(yawTo(a,goal)-a.heading)
  a.heading+=clamp(delta,-1.45*dt,1.45*dt)
  a.steer=clamp(delta,-1,1)
  let stop=false,queue=false
  for(const b of cars){
    if(b===a||distance(a,b)>6.8)continue
    const dx=b.x-a.x,dz=b.z-a.z,l=dx*Math.sin(a.heading)+dz*Math.cos(a.heading)
    if(l>0 && Math.abs(dx*Math.cos(a.heading)-dz*Math.sin(a.heading))<1.85){
      queue=b.mode==='ai'&&Math.abs(angle(b.heading-a.heading))<.75
      if(b.mode!=='ai'||queue||b.id<a.id){stop=true;break}
    }
  }
  if(distance(fwd(a,a.heading,3),player)<2.8)stop=true
  a.wait=stop?a.wait+dt:0
  const red=d>=14.3 && d<18 && !trafficGreen(dest.x,dest.z,Math.abs(Math.sin(sign))>.5,t)
  a.brake=red||queue||stop&&a.wait<4
  const target=a.brake?0:stop?2:d<9 ? a.cap*.65:a.cap
  a.speed=ease(a.speed,target,target<a.speed?7:1.5,dt)
  Object.assign(a,fwd(a,a.heading,a.speed*dt))
  resolve(a,1.4)
}
export function pursue(v:Vehicle,player:P,dt:number,stars:number){
  const dist=distance(player,v)
  const direct=dist<30&&clear(v,player,1.35)
  const path=direct?[player]:route(v,player)
  const goal=direct?player:path.slice(2).find(n=>distance(n,v)>5)??player
  const delta=angle(yawTo(v,goal)-v.heading)
  v.heading+=clamp(delta,-dt*3.45,dt*3.45)
  v.steer=clamp(delta,-1,1)
  const cap=dist<4 ? 3: (13.2+stars*2.1)
  v.speed=ease(v.speed,cap*clamp(1-Math.abs(delta)*.6,.03),4,dt)
  if(dist>2.2) Object.assign(v,fwd(v,v.heading,v.speed*dt))
  if(resolve(v,1.36)){v.wait+=dt;if(v.wait>.32){v.heading=yawTo(v,goal);v.wait=0}}
  else v.wait=0
}
export function stopCar(v:Vehicle){
  v.speed=v.vx=v.vz=v.steer=0; v.brake=false
}
export function drive(v:Vehicle,keys:Set<string>,boost:boolean,level:number,dt:number){
  const [r,axle,max,accel]=sizes[v.kind],bike=v.kind==='scooter'
  const turn=Number(keys.has('KeyA'))-Number(keys.has('KeyD'))
  const gas=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))
  const slide=keys.has('Space'),speed=Math.abs(v.speed)
  const top=max*(1+level*.075)*(boost?1.29:1)*(.6+.4*clamp(v.health/50))*(offRoad(v)?.84:1)
  v.steer=ease(v.steer,turn,turn?8:13,dt)
  v.brake=slide||gas<0
  const lastYaw=v.heading
  const rate=clamp(speed/4)*((bike?2.8:2.1)-clamp(speed/30)*(bike?1.38:.98))*(slide?1.55:1)
  v.heading+=Math.sign(v.speed)*rate*v.steer*dt
  const drift=angle(v.heading-lastYaw)
  let vel=v.speed
  if(gas!==0){
    if(gas*v.speed<-.2)vel+=gas*20*dt
    else vel+=gas*accel*(boost?1.72:1)*(1+level*.06)*(1-.54*clamp(speed/top))*dt
  }
  const incline=slope(v.x,v.z,v.heading,axle)
  if(gas||speed>.2)vel-=9.81*incline/Math.hypot(1,incline)*dt
  const drag=(gas?0:1.9)+speed*.044+Math.abs(drift)*speed*3+(slide?10:0)
  vel=Math.sign(vel)*Math.max(0,Math.abs(vel)-drag*dt)
  if(vel>top)vel=Math.max(top,vel-12*dt)
  vel=Math.max(-8,vel)
  const sn=Math.sin(v.heading),cs=Math.cos(v.heading)
  let lateral=(v.vx*cs-v.vz*sn)*Math.exp(-dt*(slide?2.45:bike?14:9))
  lateral=clamp(lateral,-speed*.63,speed*.63)
  v.vx=sn*vel+cs*lateral; v.vz=cs*vel-sn*lateral; v.speed=vel
  const prev=p(v.x,v.z)
  v.x+=v.vx*dt; v.z+=v.vz*dt
  let impact=0
  for(const off of [-axle,0,axle]){
    const c=fwd(v,v.heading,off),x=c.x,z=c.z
    const n=resolve(c,r)
    if(n){
      v.x+=c.x-x;v.z+=c.z-z
      const dot=v.vx*n.x+v.vz*n.z
      if(dot<0){
        impact=Math.max(impact,-dot); v.vx-=dot*n.x;v.vz-=dot*n.z
        v.speed=v.vx*sn+v.vz*cs
        if(-dot>3&&Math.abs(v.speed)<1.5)v.speed=-Math.sign(vel)*1.45
      }
    }
  }
  return {impact,travel:distance(v,prev),skid:Math.abs(lateral)}
}
// Three overlapping circles per vehicle keep narrow lanes usable for scooters.
export function contact(a:Vehicle,b:Vehicle){
  if(distance(a,b)>5.35)return 0
  const [ar,al]=sizes[a.kind],[br,bl]=sizes[b.kind]
  let maxPen=0,nx=0,nz=0
  for(const ai of [-al,0,al])for(const bi of [-bl,0,bl]){
    const u=fwd(a,a.heading,ai),v=fwd(b,b.heading,bi),d=distance(u,v)
    if(ar+br-d>maxPen){
      maxPen=ar+br-d;nx=(u.x-v.x)/(d||1);nz=(u.z-v.z)/(d||1)
    }
  }
  if(!maxPen)return 0
  a.x+=nx*maxPen*.78;a.z+=nz*maxPen*.78
  b.x-=nx*maxPen*.22;b.z-=nz*maxPen*.22
  resolve(a,ar);resolve(b,br)
  const dot=(a.vx-Math.sin(b.heading)*b.speed)*nx+(a.vz-Math.cos(b.heading)*b.speed)*nz
  if(dot>=0)return 0
  a.vx-=nx*dot*.83; a.vz-=nz*dot*.83
  a.speed=clamp(a.vx*Math.sin(a.heading)+a.vz*Math.cos(a.heading),-8,45)
  if(b.mode==='ai')b.speed*=.48
  return -dot
}
