import type {P} from '../map'
import {elevation} from '../terrain'

/**
 * Roof map baked from the rendered scenery (see bake.ts). Each 0.5 m cell keeps
 * the highest solid surface; a raised column counts as solid down to the ground.
 * Node tests never bake one, so every query falls back to "open ground".
 */
export type HeightField={x0:number,z0:number,cell:number,w:number,h:number,top:Float32Array,lawn:Uint8Array}
let field:HeightField|null=null
let ground:(p:P)=>number=p=>elevation(p.x,p.z)

export const setHeightField=(f:HeightField|null)=>{field=f}
export const heightField=()=>field
/** The view registers its own ground function so heights match the rendered terrain. */
export const setGround=(fn:(p:P)=>number)=>{ground=fn}
export const groundAt=(p:P)=>ground(p)

function cell(x:number,z:number){
  const f=field
  if(!f)return -1
  const i=Math.floor((x-f.x0)/f.cell),j=Math.floor((z-f.z0)/f.cell)
  if(i<0||j<0||i>=f.w||j>=f.h)return -1
  return j*f.w+i
}
/** Absolute height of the highest baked surface, -Infinity when unknown. */
export function topAt(x:number,z:number){
  const i=cell(x,z)
  return i<0?-Infinity:field!.top[i]
}
/** Highest surface within a radius, used to seat scrolls and rings on a roof. */
export function peakNear(x:number,z:number,r:number){
  let best=-Infinity,bx=x,bz=z
  const f=field
  if(!f)return {y:groundAt({x,z}),x,z}
  for(let dz=-r;dz<=r;dz+=f.cell)for(let dx=-r;dx<=r;dx+=f.cell){
    if(dx*dx+dz*dz>r*r)continue
    const y=topAt(x+dx,z+dz)
    if(y>best){best=y;bx=x+dx;bz=z+dz}
  }
  return {y:Number.isFinite(best)?best:groundAt({x,z}),x:bx,z:bz}
}
/** Whether feet at `feet` would run into a raised column taller than the allowed step. */
export function solidAt(x:number,z:number,feet:number,step:number){
  const top=topAt(x,z)
  if(top===-Infinity||top<=feet+step)return false
  return top>groundAt({x,z})+.55
}
/** The raised surface under (x,z) if it is no higher than `reach`, otherwise the ground. */
export function standAt(x:number,z:number,reach:number){
  const g=groundAt({x,z})
  const top=topAt(x,z)
  return top>g+.55&&top<=reach?top:g
}
/** Typical roof height around a point: the 60th percentile, ignoring antennas and turrets. */
export function roofLevel(x:number,z:number,r:number){
  const f=field
  if(!f)return groundAt({x,z})
  const list:number[]=[]
  for(let dz=-r;dz<=r;dz+=f.cell*2)for(let dx=-r;dx<=r;dx+=f.cell*2){
    if(dx*dx+dz*dz>r*r)continue
    const y=topAt(x+dx,z+dz)
    if(Number.isFinite(y))list.push(y)
  }
  if(!list.length)return groundAt({x,z})
  list.sort((a,b)=>a-b)
  return list[Math.floor(list.length*.6)]
}
