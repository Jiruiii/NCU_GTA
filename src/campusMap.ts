import { spots, walks, type Blocker } from './campusPlan'
import { JOIN, toCity, toCampus, portal } from './world'
import { distance, route, type P } from './map'
import type { Campus } from './campus'

// Precompute the reverse shortest-path tree once per destination. Paths on
// either map then track detours around buildings and water as the player moves.
// Align integer grid cells with the narrow pedestrian opening at the pavilion.
const stride=440,total=stride*480,scale=1
const cell=(p:P)=>Math.round((p.x+195)/scale)+Math.round((p.z+415)/scale)*stride
const world=(i:number)=>({x:(i%stride)*scale-195,z:Math.floor(i/stride)*scale-415})
const blocked=new Uint8Array(total),tight=new Uint8Array(total),next=new Int32Array(total)
const cost=new Int32Array(total),verge=new Uint8Array(total),flow=new Int16Array(total)
let prev:P|undefined,blockCount=0,driving=false
// A preference for paths, not a barrier. Grass remains walkable, and a
// destination on a lawn or a lake pier always has a final approach.
function lanes(){
  verge.fill(20)
  for(const [x,z,u,v,w] of walks){
    for(let i=Math.min(x,u)-Math.floor(w/2);i<=Math.max(x,u)+Math.floor(w/2);i++){
      for(let j=Math.min(z,v)-Math.floor(w/2);j<=Math.max(z,v)+Math.floor(w/2);j++){
        const edge=x===u?Math.abs(x-i):Math.abs(z-j)
        const n=cell({x:i,z:j})
        verge[n]=Math.min(verge[n],edge<w/2-.9?0:5)
      }
    }
  }
  for(let z=-18;z<=64;z++)for(let x=-58;x<=58;x++){
    const n=cell({x,z}),u=x-Math.min(42,Math.max(-42,x))
    const r=Math.hypot(u,z)
    if(r<9.95)verge[n]=150
    if(r>=9.95&&r<=14.2){
      verge[n]=Math.round(Math.abs(12-r))
      // Along the near side the lane goes north, then west round the bend.
      flow[n]=Math.round(z/r*10)+Math.round(-u/r*10)*stride
    }
    if(Math.abs(x)<=5&&z>=13)verge[n]=Math.abs(x)>4?4:0
    if(Math.abs(x)<=4&&z<=-12)verge[n]=0
  }
}
lanes()
export function campusRoute(start:P,goal:P,obs:Blocker[],ride=false){
  if(!goal)return []
  if(!prev||cell(goal)!==cell(prev)||obs.length!==blockCount||ride!==driving){
    if(blockCount!==obs.length){
      blocked.fill(0);tight.fill(0)
      for(const b of obs){
        const dx=b.w/2+.4,dz=b.d/2+.4
        const l=Math.max(0,Math.ceil((b.x-dx+195)/scale)),r=Math.min(stride-1,Math.floor((b.x+dx+195)/scale))
        const n=Math.max(0,Math.ceil((b.z-dz+415)/scale)),s=Math.min(479,Math.floor((b.z+dz+415)/scale))
        if(l<=r)for(let j=n;j<=s;j++)blocked.fill(1,j*stride+l,j*stride+r+1)
        // A car needs more room to turn than a pedestrian. Keep a soft
        // margin so the final stretch to narrow footpaths stays reachable.
        for(let j=Math.max(0,n-1);j<=Math.min(479,s+1);j++){
          tight.fill(8,j*stride+Math.max(l-1,0),j*stride+Math.min(r+2,stride))
        }
      }
      for(let i=0;i<total;i++)if(i%stride<1||i%stride>434||i<stride*2||i>=stride*479)blocked[i]=1
      blockCount=obs.length
    }
    // Dial's algorithm, with integer movement costs. The maximum edge cost
    // is 190. Reuse the resulting tree until the goal or vehicle changes.
    driving=ride
    next.fill(-1);cost.fill(2147483647)
    let count=1
    const bins=Array.from({length:192},()=>[] as number[])
    const root=cell(goal)
    bins[0].push(root);next[root]=root;cost[root]=0
    const dirs=[-stride,1,stride,-1,-stride+1,stride+1,stride-1,-stride-1]
    for(let d=0;count;d++){
      const q=bins[d%bins.length]
      while(q.length){
        const a=q.pop()!;count--
        if(cost[a]!==d)continue
        const f=ride?flow[a]:0,fz=Math.round(f/stride),fx=f-fz*stride
        for(let j=0;j<8;j++){
          const b=a+dirs[j]
          if(blocked[b]||cost[b]<=d+10)continue
          if(j>3&&(blocked[a+dirs[j-4]]||blocked[a+dirs[(j-3)%4]]))continue
          const dz=Math.round(dirs[j]/stride)
          const against=fx*(dirs[j]-dz*stride)+fz*dz>3
          const alt=d+(j<4?10:14)+(ride?verge[b]+tight[b]:Math.min(6,verge[b]>>2))+(against?18:0)
          if(alt>=cost[b])continue
          next[b]=a;cost[b]=alt;bins[alt%bins.length].push(b);count++
        }
      }
    }
    prev=goal
  }
  const out:P[]=[]
  let q=cell(start)
  if(next[q]===-1){
    for(const d of [1,-1,-stride,stride,2,-2,-stride*2,stride*2])if(next[q+d]>=0){q+=d;break}
  }
  while(q>=0&&next[q]!==q&&out.length<820){out.push(world(q));q=next[q]}
  out.push(goal);return out
}
export function worldRoute(a:P,b:P,c:Campus,yaw:number){
  if(a.x>JOIN&&b.x>JOIN)return route(a,b,yaw)
  const inside=a.x<=JOIN?toCampus(a):portal,end=b.x<=JOIN?toCampus(b):portal
  const way=campusRoute(inside,end,c.obstacles,c.ride).map(toCity)
  if(a.x>JOIN)return [...route(a,toCity(portal),yaw),...way,b]
  if(b.x>JOIN)return [a,...way,...route(toCity(portal),b)]
  return [a,...way,b]
}
const num=(i:number)=>String(i+1).padStart(2,'0')
export function campusPanel(c:Campus){
  let list=''
  const best=c.g.data.lapBest
  spots.forEach((s,i)=>{
    const done=c.stamps.includes(i)
    list+='<div class="site '+(i===c.target?'navTo':'')+'"><button data-do="navcamp-'+i+'"><em class="'+(done?'visited':'')+'">'+(done?'✓':num(i))+'</em><b>'+s.name+'</b><span>'+Math.round(distance(c.pawn,s))+' m</span></button><button data-do="visitcamp-'+i+'">直達 ↗</button></div>'
  })
  return '<div class="ncuSummary"><b>校園巡禮　'+c.stamps.length+' / '+spots.length+'</b> <span>全收集再得 $900</span></div>'+
    '<div class="ncuList">'+list+'</div><p class="hint">點地名或編號導航。徒步時可選「直達」。抵達後按 E 打卡。'+(best?'　田徑場最佳 '+best.toFixed(2)+' 秒':'')+'</p>'
}


