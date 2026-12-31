import {walkZone,walkCollision} from './walk'
import {resolveProp} from './obstacles'
import {gate,plaza,westCollision,westOffRoad,westEnd} from './world'
export type P = { x: number; z: number }
export const p = (x:number,z:number): P => ({ x,z })
export const clamp = (v:number, a=0, b=1) => Math.min(b, Math.max(a,v))
export const ease = (v:number,goal:number,rate:number,dt:number) => goal+(v-goal)*Math.exp(-rate*dt)
export const angle = (r:number) => Math.atan2(Math.sin(r),Math.cos(r))
export const distance = (a:P,b:P) => Math.hypot(a.x-b.x,a.z-b.z)
export const yawTo = (a:P,b:P) => Math.atan2(b.x-a.x,b.z-a.z)
export const fwd = (a:P,yaw:number,d:number) => p(a.x+Math.sin(yaw)*d,a.z+Math.cos(yaw)*d)
export const mid = (n:number) => Math.round(n/60)*60
export const cross = (n:number) => Math.abs(mid(n)-n)
export const offRoad = (a:P) => a.x< -187.5?westOffRoad(a):Math.min(cross(a.x),cross(a.z))>7.5 || Math.max(Math.abs(a.x),Math.abs(a.z))>187.5
export const block = (n:number) => Math.floor(n/60)*60+30
export function random(seed:number){
  return () => ((seed = Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
}
// Resolve circle against the nearest block. Returns a unit normal on contact.
export function resolve(a:P,r:number,foot=false):P|null {
  if(a.x< -186 && (a.x< -191||Math.abs(a.z)<20))return westCollision(a,r)
  if(foot&&walkZone(a,r))return walkCollision(a,r)??resolveProp(a,r)
  const max = 190-r
  if(Math.abs(a.x)>max || Math.abs(a.z)>max){
    const x = clamp(a.x,-max,max), z=clamp(a.z,-max,max)
    const n=p(Math.sign(x-a.x),Math.sign(z-a.z))
    a.x=x; a.z=z; return n
  }
  if(Math.abs(a.x)>180 || Math.abs(a.z)>180) return resolveProp(a,r)
  const x = block(a.x), z=block(a.z)
  const dx=a.x-clamp(a.x,x-19,x+19), dz=a.z-clamp(a.z,z-19,z+19)
  const d=Math.hypot(dx,dz)
  if(d>=r)return resolveProp(a,r)
  let nx=dx/(d||1), nz=dz/(d||1)
  if(!d){
    if(Math.abs(a.x-x)>Math.abs(a.z-z)){ nx=Math.sign(a.x-x)||1; a.x=x+19*nx }
    else{ nz=Math.sign(a.z-z)||1; a.z=z+19*nz }
  }
  a.x+=(r-d)*nx; a.z+=(r-d)*nz
  return p(nx,nz)
}
export function clear(a:P,b:P,r=.4) {
  const steps=Math.ceil(distance(a,b)/1.2)
  for(let i=1;i<steps;i++){
    const k=i/steps
    if(resolve(p(a.x+(b.x-a.x)*k,a.z+(b.z-a.z)*k),r)) return false
  }
  return true
}
export function street(a:P):P{
  if(a.x< -180&&Math.abs(a.z)<13)return p(a.x,0)
  const x=clamp(a.x,-180,180),z=clamp(a.z,-180,180)
  return cross(x)<cross(z)? p(mid(x),z) : p(x,mid(z))
}
// Orthogonal shortest route over the street grid, with entry and exit stubs.
function junctions(a:P) {
  if(!cross(a.x)&&!cross(a.z))return [a]
  if(!cross(a.x)) return [p(a.x,Math.floor(a.z/60)*60),p(a.x,Math.ceil(a.z/60)*60)]
  return [p(Math.floor(a.x/60)*60,a.z),p(Math.ceil(a.x/60)*60,a.z)]
}
export function route(a:P,b:P,heading?:number):P[]{
  const aw=a.x< -180&&Math.abs(a.z)<13,bw=b.x< -180&&Math.abs(b.z)<13
  if(aw&&bw)return [a,p(a.x,0),p(b.x,0),b]
  if(aw)return [a,p(a.x,0),...route(westEnd,b,heading)]
  if(bw)return [...route(a,westEnd,heading),p(b.x,0),b]
  const start=street(a),end=street(b)
  if(start.x===end.x && !cross(start.x) || start.z===end.z && !cross(start.z))
    return [a,start,end,b]
  let best=Infinity, points:P[]=[]
  for(const q of junctions(start))for(const s of junctions(end)){
    for(const corner of [p(q.x,s.z),p(s.x,q.z)]){
      const list=[start,q,corner,s,end].filter((e,i,l)=>!i||distance(e,l[i-1])>.01)
      let cost=0
      for(let i=1;i<list.length;i++){
        cost+=distance(list[i],list[i-1])
        if(i>1) cost+=Math.abs(angle(yawTo(list[i-2],list[i-1])-yawTo(list[i-1],list[i])))*1.2
        else if(heading!==undefined) cost+=Math.abs(angle(heading-yawTo(list[0],list[1])))*3
      }
      if(cost<best) {points=list;best=cost}
    }
  }
  return [a,...points,b]
}
export const places = {
  garage:{x:7,z:30,name:'阿昌機車行'},
  gate,
  snacks:{x:7,z:-30,name:'宵夜街'},
  market:{x:-67,z:90,name:'中壢夜市'},
  temple:{x:-67,z:-90,name:'仁安宮'},
  water:{x:67,z:-90,name:'青塘公園'},
  tech:{x:67,z:30,name:'電子商場'},
  station:{x:127,z:90,name:'中壢車站'},
  depot:{x:7,z:150,name:'南區倉庫'},
} as const
export type Place = keyof typeof places
export const shops = [places.snacks,places.market,places.station]
export const raceStart=p(3,-157)
export const chips=[
  p(-147,8),p(-128,-148),p(-33,-112),p(92,-172),p(172,-72),p(129,-25),
  p(45,69),p(-105,127),p(95,171),p(-170,94),p(-52,-21),p(86.06,-90)
]
export function area(a:P){
  if(walkZone(a,0))return a.x<0?plaza.name:'青塘公園'
  if(a.x<=-275)return '國立中央大學'
  if(a.x< -186&&Math.abs(a.z)<15)return a.x<=-234&&a.x>=-250?'中大路 · 水圳橋':'中大路'
  let current='中壢市區',best=39
  for(const [k,b] of Object.entries(places)){
    const d=distance(a,b)
    if(d<best&&k!=='garage'){best=d;current=b.name}
  }
  if(best<39) return current
  return a.x<-112?'新明街區':a.z<-115?'青塘北路':a.z>118?'南區工業街':a.x>96?'站前商圈':a.x<4?'中大生活圈':'中央商圈'
}

// Street routing stops at the public gates. Use the courtyard aisles or the
// boardwalk for both arrival and departure so the line never crosses the pond.
export function footPath(q:P,enter:boolean){
  const school=q.x<0
  let path:P[]
  if(school){
    const s=q.z<28?-1:1
    path=[plaza,p(-16,30),p(-21,30+5.4*s),p(-31,30+5.4*s),p(-35.25,30)]
  }else{
    const s=q.z<-92?-1:1
    path=[places.water,p(73.7,-90),p(73.7,-90+s*16.3),p(86.06,-90+s*16.3),p(86.06,-90)]
  }
  if(!enter)path.reverse()
  let best=Infinity,at=0
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z
    const t=clamp(((q.x-a.x)*dx+(q.z-a.z)*dz)/(dx*dx+dz*dz))
    const d=distance(q,p(a.x+dx*t,a.z+dz*t))
    if(d<best){best=d;at=i+(distance(q,b)<1.95?1:0)}
  }
  return path.slice(at)
}

