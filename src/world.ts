import type {P} from './map'
export const JOIN=-275
export const toCampus=(a:P):P=>({x:-a.z,z:a.x+339})
export const toCity=(a:P):P=>({x:a.z-339,z:-a.x})
export const yawOffset=Math.PI/2
export const portal={x:0,z:62}
export const westEnd={x:-180,z:0}

import {academic,boundary,district,walks,type Blocker} from './campusPlan'

// Every outdoor entity uses world coordinates. Only the source models, venue
// metadata and the lap checkpoints retain the east-facing campus coordinates.
export const gate={x:-296,z:0,name:'中央大學正門'}
export const plaza={x:-8,z:30,name:'鐘樓廣場'}
export const limits={west:boundary.top-339,north:-boundary.right,south:-boundary.left}
export const buildings:Blocker[]=[...academic.slice(0,7),...district].map(([,x,z,w,d])=>({x,z,w,d}))
for(let i=-16;i<=16;i+=2)buildings.push({x:0,z:-168+i,w:36*Math.sqrt(1-(i/17.1)**2),d:2})

const cell=(i:number,j:number)=>i*256+j
type Wet=Blocker&{water?:boolean}
const grid=new Map<number,Wet[]>()
let wade=false
/** Lake strips stop walkers, unless they are skimming the surface with qinggong. */
export const setWaterWalk=(on:boolean)=>{wade=on}
export function waterAt(a:P){
  const props=grid.get(cell(Math.floor(a.x/10),Math.floor(a.z/10)))
  return !!props?.some(b=>b.water&&Math.abs(a.x-b.x)<=b.w*.5+.15&&Math.abs(a.z-b.z)<=b.d*.5+.15)
}
function add(b:Wet){
  const x0=Math.floor((b.x-b.w/2-3)/10),x1=Math.floor((b.x+b.w/2+3)/10)
  const z0=Math.floor((b.z-b.d/2-3)/10),z1=Math.floor((b.z+b.d/2+3)/10)
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
    const id=cell(i,j)
    if(!grid.has(id))grid.set(id,[])
    grid.get(id)!.push(b)
  }
}
export function setWestGeometry(campus:Blocker[],approach:Blocker[]){
  grid.clear()
  for(const b of campus)add({...toCity(b),w:b.d,d:b.w,water:(b as Wet).water})
  for(const b of approach)add(b)
}
setWestGeometry(buildings,[])

export function westCollision(a:P,r:number,camera=false){
  let nx=0,nz=0
  if(a.x<limits.west+r){a.x=limits.west+r;nx=1}
  if(a.x<JOIN){
    if(a.z<limits.north+r){a.z=limits.north+r;nz=1}
    if(a.z>limits.south-r){a.z=limits.south-r;nz=-1}
  }
  // A continuous union of the three regions. Expand the two re-entrant
  // corners by the collider radius to prevent clipping the retaining walls.
  if(a.x>JOIN-r&&a.x< -190+r&&Math.abs(a.z)>11-r){
    const dx=Math.min(a.x-JOIN+r,-190+r-a.x),dz=Math.abs(a.z)-11+r
    if(dx<dz){
      nx=a.x< -232?-1:1
      a.x+=nx*dx
    }else{nz=a.z<0?1:-1;a.z+=nz*dz}
  }
  const props=grid.get(cell(Math.floor(a.x/10),Math.floor(a.z/10)))
  if(props)for(const b of props){
    if(camera&&(b.w<1||b.d<1))continue
    if(wade&&b.water)continue
    const dx=a.x-b.x,dz=a.z-b.z,px=b.w*.5+r-Math.abs(dx),pz=b.d*.5+r-Math.abs(dz)
    if(px>0&&pz>0){
      if(px<pz){nx=dx<0?-1:1;a.x+=nx*px}
      else{nz=dz<0?-1:1;a.z+=nz*pz}
    }
  }
  return nx||nz?{x:nx,z:nz}:null
}

export function westOffRoad(a:P){
  if(a.x>JOIN)return Math.abs(a.z)>6.55
  const {x,z}=toCampus(a)
  if(z>=15&&Math.abs(x)<6.6)return false
  const d=Math.hypot(Math.max(0,Math.abs(x)-42),z)
  if(d>=9&&d<=15)return false
  return !walks.some(([l,n,r,s,w])=>Math.abs(x-(l+r)/2)<(Math.abs(r-l)+w)/2&&Math.abs(z-(n+s)/2)<(Math.abs(s-n)+w)/2)
}
