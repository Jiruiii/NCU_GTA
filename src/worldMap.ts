import { academic, boundary, district, spots, walks } from './campusPlan'
import { clamp, distance, places, random, street, type P } from './map'
import { elevation } from './terrain'
import { JOIN, toCampus, toCity } from './world'

type Ctx = CanvasRenderingContext2D
export type MapFocus = 'world' | 'city' | 'campus'
type Frame = P & { k:number, focus:MapFocus }
type Pick = P & {campus?:number}
const projections = new WeakMap<HTMLCanvasElement,Frame>()
const origin=toCity({x:0,z:0})
const pins=spots.map(toCity)
const water='#368396', road='#77888a', ink='#14252b', gold='#ffc14d'
const font='"Microsoft JhengHei","Noto Sans TC",sans-serif'
const captions=(overview:boolean):[number,number,number,string][]=>[
  [13,overview?-618:-620,overview?14:0,'田徑場'],
  [14,-704,124,'工程五館'],
  [9,-559,-221,'中大湖'],
  [8,-497,-104,'大草坪'],
  [4,-409,overview?41:33,'總圖'],
  [0,-319,37,'正門']
]

// The same transform is used for drawing and picking. Local campus +X is north.
export function mapFrame(canvas:HTMLCanvasElement,focus:MapFocus):Frame{
  const [x,z,w,h] = focus==='world'?[-281,-22,1008,540]:
    focus==='campus'?[origin.x-175,-22,531,531]:[0,0,438,438]
  const frame={x,z,k:Math.min(canvas.width/w,canvas.height/h),focus}
  projections.set(canvas,frame)
  return frame
}
export function clickPoint(canvas:HTMLCanvasElement,e:MouseEvent):Pick|undefined{
  const f=projections.get(canvas)
  if(!f)return
  const r=canvas.getBoundingClientRect()
  const x=f.x+((e.clientX-r.left)/r.width-.5)*canvas.width/f.k
  const z=f.z+((e.clientY-r.top)/r.height-.5)*canvas.height/f.k
  const overview=f.focus==='world'
  if(x<=JOIN){
    const q=toCampus({x,z})
    if(q.x<boundary.left-4||q.x>boundary.right+4||q.z<boundary.top-4)return
    let campus=pins.reduce((nearest,p,i)=>distance(p,{x,z})<distance(pins[nearest],{x,z})?i:nearest,0)
    if(distance({x,z},pins[campus])>(overview?13:10)){
      const size=overview?16.45:11.7
      const tag=captions(overview).find(([,u,v,s])=>Math.abs(x-u)<size*s.length*.55&&Math.abs(z-v)<size*.7)
      if(tag)campus=tag[0]
    }
    return {...pins[campus],campus}
  }
  if(x< -190&&Math.abs(z)<21)return {x,z:0}
  if(Math.abs(x)<=193&&Math.abs(z)<=193){
    const size=overview?15.6:9.75
    for(const [id,a] of Object.entries(places)){
      if(id==='gate'||overview&&(id==='garage'||a.x===-8))continue
      const center=id==='garage'?35:Math.floor(a.x/60)*60+30
      if(Math.abs(z-a.z)<size*.7&&Math.abs(x-center)<Math.min(25,size*a.name.length*.55))
        return {x:a.x,z:a.z}
    }
    return street({x,z})
  }
}
function rect(c:Ctx,x:number,z:number,w:number,h:number,color:string){
  c.fillStyle=color
  c.fillRect(x-w/2,z-h/2,w,h)
}
function circle(c:Ctx,x:number,z:number,r:number,color:string,rz=r){
  c.beginPath()
  c.ellipse(x,z,r,rz,0,0,Math.PI*2)
  c.fillStyle=color;c.fill()
}
function line(c:Ctx,x:number,z:number,u:number,v:number,w:number,color:string){
  c.beginPath()
  c.moveTo(x,z);c.lineTo(u,v)
  c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function label(c:Ctx,x:number,z:number,text:string,size:number,color='#f6f3e8'){
  c.save()
  c.font='bold '+size+'px '+font
  c.textAlign='center';c.textBaseline='middle'
  c.lineWidth=size*.31;c.lineJoin='round';c.strokeStyle='#0f222ae3'
  c.strokeText(text,x,z);c.fillStyle=color;c.fillText(text,x,z)
  c.restore()
}

// Marching triangles, sampled from the same surface the wheels follow.
// Two metre intervals, plus a slightly heavier line every ten metres.
function contours(c:Ctx){
  const minor=new Path2D(),major=new Path2D()
  const step=6
  type Sample={x:number,z:number,y:number}
  function triangle(a:Sample,b:Sample,d:Sample){
    const min=Math.min(a.y,b.y,d.y),max=Math.max(a.y,b.y,d.y)
    for(let level=Math.floor(min/2)*2+2;level<=max;level+=2){
      const path=level%10===0?major:minor
      let started=false
      function edge(u:Sample,v:Sample){
        if((u.y>=level)===(v.y>=level))return
        const t=(level-u.y)/(v.y-u.y)
        const x=u.x+t*(v.x-u.x),z=u.z+t*(v.z-u.z)
        if(!started){path.moveTo(x,z);started=true}
        else path.lineTo(x,z)
      }
      edge(a,b);edge(b,d);edge(d,a)
    }
  }
  let prev:Sample[]=[]
  for(let z=-252;z<=210;z+=step){
    const row:Sample[]=[]
    for(let x=-768;x<=204;x+=step){
      const i=row.length,q={x,z,y:elevation(x,z)}
      row.push(q)
      if(prev.length&&i){
        triangle(prev[i-1],prev[i],q)
        triangle(prev[i-1],q,row[i-1])
      }
    }
    prev=row
  }
  c.save()
  c.beginPath()
  const northWest=toCity({x:boundary.right,z:boundary.top})
  c.rect(northWest.x,northWest.z,JOIN-northWest.x,boundary.right-boundary.left)
  c.rect(JOIN,-31,-190-JOIN,62);c.rect(-190,-190,380,380)
  c.clip()
  c.strokeStyle='#b6efc334';c.lineWidth=.72;c.stroke(minor)
  c.strokeStyle='#c6f3c746';c.lineWidth=.92;c.stroke(major)
  c.restore()
}

function campus(c:Ctx){
  c.save()
  c.translate(origin.x,origin.z);c.rotate(-Math.PI/2)
  const seed=random(872)
  c.fillStyle='#386454'
  c.fillRect(boundary.left,boundary.top,boundary.right-boundary.left,boundary.bottom-boundary.top)
  for(let i=0;i<168;i++){
    const x=boundary.left+seed()*(boundary.right-boundary.left)
    const z=boundary.top+seed()*(boundary.bottom-boundary.top)
    circle(c,x,z,4+seed()*6,'#375849')
    if(Math.abs(x)>15)circle(c,x,42+seed()*20,5+seed()*8,'#2d5446')
  }
  for(const x of [boundary.left+1,boundary.right-1]){
    for(let z=boundary.top;z<boundary.bottom;z+=8)circle(c,x,z,4+seed()*4,'#315644')
  }
  const blocks=[...academic,...district]
  for(const [,x,z,w,d] of blocks)rect(c,x,z,w+5,d+5,'#43665e')
  c.lineCap='round'
  for(const [x,z,u,v,w] of walks)line(c,x,z,u,v,w+1.8,'#233e38')
  for(const [x,z,u,v,w] of walks)line(c,x,z,u,v,w,w>5?'#879493':'#748783')
  line(c,-42,0,42,0,32,'#27443c')
  line(c,-42,0,42,0,30,road)
  line(c,-42,0,42,0,17,'#88a85d')
  line(c,0,63,0,12,13,road)
  for(const d of [-1,1])rect(c,d*11,33.5,6,3.4,'#dedaca')
  rect(c,82,-182,80,70,'#618450')
  for(const x of [-77,80])rect(c,x,-132,77,3.5,water)
  rect(c,104,-282,43,73,'#94604f')
  for(const x of [93,114])for(const z of [-263,-301]){
    rect(c,x,z,16,28,'#6c8c78')
    rect(c,x,z,16,.68,'#c8d7bf')
    circle(c,x,z,2.1,'#c8d7bf');circle(c,x,z,1.5,'#6c8c78')
  }
  line(c,-23,-279,39,-279,70,'#b86d59')
  line(c,-23,-279,39,-279,61,'#d49778')
  line(c,-23,-279,39,-279,59,'#b86d59')
  line(c,-23,-279,39,-279,51,'#658f56')
  c.strokeStyle='#c8dcb0';c.lineWidth=.91;c.strokeRect(-36,-298,88,38)
  rect(c,8,-279,.87,38,'#c8dcb0')
  rect(c,8,-319,67,10,'#91a098')
  function building(x:number,z:number,w:number,d:number){
    rect(c,x-1.7,z+1.7,w,d,'#1a3337')
    rect(c,x,z,w,d,'#a2afac')
    rect(c,x,z,w-2.3,d-2.3,'#778d90')
    rect(c,x+.37*w,z,.83,d-2.7,'#8f9f9f')
  }
  for(const [name,x,z,w,d] of blocks)if(name!=='大禮堂')building(x,z,w,d)
  circle(c,0,-168,18,'#b58969',17)
  circle(c,0,-168,13.5,'#996f57',12.5)
  building(223,-181.3,29,10.2)
  circle(c,189.5,-211,33.7,'#aec4a2',22.5)
  circle(c,189.5,-211,32.3,water,21.2)
  rect(c,182,-222,3.3,21,'#dec09b')
  circle(c,182,-213,6.5,'#8ca76a')
  rect(c,182,-189,12,6,'#bba085')
  c.restore()
}

function city(c:Ctx){
  rect(c,0,0,383,383,'#405259')
  c.lineCap='round'
  for(let x=-150;x<=150;x+=60)for(let z=-150;z<=150;z+=60){
    const park=x===-30&&z===30||x===90&&z===-90
    c.fillStyle=park?'#35574a':'#233237'
    c.beginPath();c.roundRect(x-25,z-25,50,50,3);c.fill()
    if(park){
      rect(c,x,z,39,39,'#558565')
      continue
    }
    const gap=(x+z)%120===0?4:3
    for(const side of [-1,1]){
      rect(c,x+10.5*side,z,21-gap,39,'#34484f')
      rect(c,x+10.5*side,z+side*3,21-gap,2,'#233237')
    }
  }
  circle(c,90,-90,15,water,16)
  rect(c,86,-90,3.2,32,'#c7ac82')
  circle(c,-26,30,5.3,water)
  rect(c,-43,30,8.4,32,'#9c9280')
  for(let i=-180;i<=180;i+=60){
    line(c,i,-180,i,180,9,road)
    line(c,-180,i,180,i,9,road)
  }
  c.setLineDash([3.4,3.4])
  for(let i=-180;i<=180;i+=60){
    line(c,i,-180,i,180,.53,'#a7b5b7')
    line(c,-180,i,180,i,.53,'#a7b5b7')
  }
  c.setLineDash([])
}

// Bake the static cartography once, keeping per-frame minimap work small.
let base:HTMLCanvasElement|undefined
const left=-768,top=-252,width=972,height=462,detail=2.5
function artwork(){
  const paper=document.createElement('canvas')
  paper.width=width*detail;paper.height=height*detail
  const c=paper.getContext('2d')!
  c.scale(detail,detail);c.translate(-left,-top)
  rect(c,(JOIN-189)/2,0,-189-JOIN,64,'#2b4b41')
  city(c);campus(c)
  c.lineCap='butt'
  line(c,JOIN-3,0,-184,0,20,'#bac4b7')
  line(c,JOIN-4,0,-180,0,13,road)
  line(c,JOIN-30,0,-181,0,1.13,'#d4b767')
  const randomTree=random(638)
  for(let x=JOIN+3;x< -189;x+=4.2){
    for(const side of [-1,1]){
      circle(c,x,side*(16+randomTree()*8),4,'#477158')
      circle(c,x,side*(16+randomTree()*8),3,'#5c7f60')
    }
  }
  contours(c)
  return paper
}

export function drawBase(c:Ctx,full:boolean){
  if(full){
    for(let i=-800;i<=240;i+=25)line(c,i,-305,i,285,.66,i%100?'#1b3036':'#203a40')
    for(let i=-300;i<=275;i+=25)line(c,-800,i,240,i,.66,i%100?'#1b3036':'#203a40')
  }
  c.drawImage(base??=artwork(),left,top,width,height)
}

function annotations(c:Ctx,f:MapFocus){
  const overview=f==='world'
  if(f!=='city'){
    const size=overview?16.45:11.7
    const title=overview?19:13.7
    label(c,-513,overview?-265:-261,'中央大學   /   NCU',title,'#a5ecd3')
    for(const [,x,z,text] of captions(overview))label(c,x,z,text,size)
    if(!overview){
      label(c,-418,-90,'文學院',size)
      label(c,-449,162,'宿舍區',size)
      label(c,-623,-105,'球場',size)
      label(c,-482,72,'工學院',size)
      label(c,-338,-139,'管理學院',size)
      label(c,-361,-30,'行政',size)
    }
  }
  if(f!=='campus'){
    if(overview){
      label(c,1,-218,'中壢街區   /   ZHONGLI',19,'#d7e6eb')
      label(c,-232,-21,'中大路',16,'#f7e6bb')
    }
    const size=overview?15.6:9.75
    for(const [id,a] of Object.entries(places)){
      if(id==='gate'||a.x< -190)continue
      if(overview&&(id==='garage'||a.x===-8))continue
      const x=Math.floor(a.x/60)*60+30
      label(c,id==='garage'?35:x,a.z,a.name,size)
      if(!overview)circle(c,a.x,a.z,2.2,id==='garage'?gold:'#d5e5ea')
    }
    if(!overview&&!Object.hasOwn(places,'plaza'))label(c,-30,30,'鐘樓廣場',size)
  }
}

export function drawSpots(c:Ctx,frame:Frame|undefined,stamps:number[],goal:P|undefined,scale:number){
  if(frame)annotations(c,frame.focus)
  if(frame?.focus==='city')return false
  const world=frame?.focus==='world'
  const radius=frame?(world?11.9:8.68):3.66*scale
  let matched=false
  pins.forEach(({x,z},i)=>{
    const r=world&&(i===9||i===10)?10.38:radius
    const done=stamps.includes(i),active=goal&&distance({x,z},goal)<4.3
    if(active){matched=true;circle(c,x,z,r*1.31,'#ffbe5380')}
    circle(c,x,z,r+1.2*scale,ink)
    circle(c,x,z,r,active?gold:done?'#56dfb9':'#e2eae2')
    if(frame){
      c.fillStyle='#102029';c.font='bold '+r*1.23+'px Arial'
      c.textAlign='center';c.textBaseline='middle'
      c.fillText(String(i+1).padStart(2,'0'),x,z+.44)
    }
  })
  return matched
}

// Plot distance along the active route, not distance as the crow flies.
// In free roam, preview the climb from the bottom of Zhongda Road to campus.
function profile(c:Ctx,route:P[]){
  const guided=route.length>1
  const path=guided?route:[{x:-189,z:0},{x:-368,z:0}]
  let y=elevation(path[0].x,path[0].z),lo=y,hi=y,ascent=0,descent=0,total=0
  const points=[[0,y]]
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],d=distance(a,b)
    if(!d)continue
    const n=Math.ceil(d/2)
    for(let j=1;j<=n;j++){
      const t=j/n,h=elevation(a.x+t*(b.x-a.x),a.z+t*(b.z-a.z))
      points.push([total+d*t,h])
      if(h>y)ascent+=h-y
      else descent+=y-h
      y=h;lo=Math.min(lo,h);hi=Math.max(hi,h)
    }
    total+=d
  }
  if(total<1)return
  const left=404,right=1030,bottom=822,range=Math.max(8,hi-lo)
  c.save()
  c.translate(0,c.canvas.height);c.scale(c.canvas.width/1500,c.canvas.width/1500);c.translate(0,-850)
  c.lineCap='round';c.lineJoin='round'
  label(c,308,800,guided?'目前路線':'中大路',26)
  line(c,left,826,right,826,1.5,'#466267')
  const graph=new Path2D()
  for(const [x,h] of points)graph.lineTo(left+(right-left)*x/total,bottom-45*(h-lo)/range)
  c.strokeStyle=guided?gold:'#75d9c5';c.lineWidth=3.55;c.stroke(graph)
  graph.lineTo(right,826);graph.lineTo(left,826);graph.closePath()
  c.fillStyle=guided?'#ffc14d29':'#75d9c529';c.fill(graph)
  label(c,1160,800,'爬升 '+ascent.toFixed(1)+' m',26,'#f8cf85')
  label(c,1364,800,'下降 '+descent.toFixed(1)+' m',26,'#9ce3d5')
  c.restore()
}

export function decoration(c:Ctx,frame:Frame,route:P[]){
  const {focus,k}=frame
  const overview=focus==='world',city=focus==='city'
  const h=c.canvas.height,w=c.canvas.width
  const size=overview?26:20
  const length=overview?100:50
  const x=size*1.4,y=h-size*1.33
  c.save()
  c.lineCap='butt'
  line(c,x,y,x+length*k,y,size*.18,'#dbebe6')
  line(c,x,y-size*.34,x,y+size*.17,size*.14,'#dbebe6')
  line(c,x+length*k,y-size*.34,x+length*k,y+size*.17,size*.14,'#dbebe6')
  label(c,x+length*k/2,y-size*.81,length+' m',size*.9)
  const cx=w-size*1.65,cz=size*1.64
  circle(c,cx,cz,size*1.22,'#12262d')
  label(c,cx,cz+.41*size,'N',size*.84)
  c.fillStyle='#f7b75c';c.beginPath()
  c.moveTo(cx,cz-size);c.lineTo(cx+size*.45,cz)
  c.lineTo(cx,cz-size*.22);c.lineTo(cx-size*.45,cz)
  c.fill()
  if(overview)profile(c,route)
  else{
    const x=city?size*2.8:w-size*2.8
    const y=h/2+frame.k*(-frame.z-19)
    label(c,x,clamp(y,size,h-size),city?'← 中大路':'中大路 →',size,'#ffe9bb')
  }
  c.restore()
}
