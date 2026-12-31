import {homes,homeSpots} from './economy'
import {route,chips,clamp,distance,yawTo,type P} from './map'
import {decoration,drawBase,drawSpots,mapFrame,type MapFocus} from './worldMap'
import {yawOffset} from './world'
import type {Game} from './game'
import type {View} from './view'
export {clickPoint,type MapFocus} from './worldMap'
const gold='#ffc14d',aqua='#60e0c5'

// Keep the off-screen target on the drawn route as it exits the radar.
function edgePoint(me:P,path:P[],goal:P,r:number){
  let a=me
  for(let i=0;i<=path.length;i++){
    const b=path[i]??goal
    if(distance(me,b)<=r){a=b;continue}
    const x=a.x-me.x,z=a.z-me.z,dx=b.x-a.x,dz=b.z-a.z
    const l2=dx*dx+dz*dz,v=x*dx+z*dz
    const t=(Math.sqrt(Math.max(0,v*v+l2*(r*r-x*x-z*z)))-v)/l2
    return {x:a.x+dx*t,z:a.z+dz*t}
  }
  return goal
}
export function radar(canvas: HTMLCanvasElement,g:Game,v:View,full:boolean,focus:MapFocus='world'){
  const ctx=canvas.getContext('2d')!,me=g.pos
  const w=canvas.width,h=canvas.height,rot=full?0:g.view-Math.PI
  if(g.campus.room>=0&&!full){
    const c=g.campus,player=c.inside
    ctx.save()
    ctx.fillStyle='#14272a';ctx.fillRect(0,0,w,h)
    ctx.translate(w/2,h/2);ctx.scale(w/25,h/25);ctx.rotate(rot)
    ctx.fillStyle='#3b5153';ctx.fillRect(-8,-9,16,18)
    ctx.strokeStyle='#8da9a7';ctx.lineWidth=.12;ctx.strokeRect(-8,-9,16,18)
    ctx.fillStyle='#1c3135'
    for(const o of c.furniture.get(c.room)??[])ctx.fillRect(o.x-o.w/2,o.z-o.d/2,o.w,o.d)
    const label=(x:number,z:number,color:string,text:string)=>{
      ctx.fillStyle=color;ctx.fillRect(x-1.38,z-.32,2.76,.64)
      ctx.save();ctx.translate(x,z+Math.sign(z)*1.35);ctx.rotate(-rot)
      ctx.font='bold 1.24px "Microsoft JhengHei"';ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.fillText(text,0,0);ctx.restore()
    }
    label(0,8.44,aqua,'出口')
    if(c.room===16){
      label(-5.24,-5.36,gold,'飯');label(0,-5.36,gold,'麵');label(5.24,-5.36,gold,'茶')
    }else label(0,-5.36,gold,c.room===4?'自習':'接案')
    ctx.translate(player.x,player.z);ctx.rotate(Math.PI-player.heading)
    ctx.beginPath();ctx.moveTo(0,-1.05);ctx.lineTo(.8,.85);ctx.lineTo(0,.38);ctx.lineTo(-.8,.85);ctx.closePath()
    ctx.lineWidth=.32;ctx.strokeStyle='#14272a';ctx.stroke();ctx.fillStyle='#fff';ctx.fill()
    ctx.restore()
    return g.view
  }
  const r=g.street.room
  if(r&&!full){
    ctx.save()
    ctx.fillStyle='#13242c';ctx.fillRect(0,0,w,w)
    ctx.translate(w/2,w/2);ctx.scale(w/15,w/15);ctx.rotate(rot)
    ctx.fillStyle='#394b51';ctx.fillRect(-5.35,-5.65,10.7,11.3)
    ctx.strokeStyle='#8ca5aa';ctx.lineWidth=.095;ctx.strokeRect(-5.35,-5.65,10.7,11.3)
    ctx.fillStyle='#1a2e35'
    if(r.height){
      ctx.fillRect(-5.32,-5.61,7.91,11.22)
      ctx.fillRect(2.59,.68,1.43,4.94)
      ctx.fillRect(4.67,-5.5,.6,4.58)
    }
    else for(const o of r.fixtures)ctx.fillRect(o.x-o.w/2,o.z-o.d/2,o.w,o.d)
    if(r.home===undefined){ctx.fillStyle=gold;ctx.fillRect(-1.65,-3.24,3.3,.8)}
    else if(!r.height)homeSpots.forEach((s,i)=>{
      if(i>2&&!g.economy.a.decor.includes(s.id))return
      ctx.save();ctx.translate(s.at.x,s.at.z);ctx.rotate(-rot)
      ctx.fillStyle=s.id==='desk'?gold:aqua;ctx.font='bold .7px "Microsoft JhengHei"'
      ctx.textAlign='center';ctx.fillText(['電腦','床','衣櫥','沙發','音響','收藏'][i],0,.2);ctx.restore()
    })
    if(r.home===2){
      ctx.fillStyle='#daae70'
      for(let i=0;i<12;i++)ctx.fillRect(4.03,.74+.31*i,1.26,.13)
      ctx.save();ctx.translate(3.22,3.8);ctx.rotate(-rot)
      ctx.font='bold .65px "Microsoft JhengHei"';ctx.textAlign='center';ctx.fillText(r.height?'下樓':'上樓',0,0)
      ctx.restore()
    }
    if(!r.height){ctx.fillStyle=aqua;ctx.fillRect(-1.84,5.42,3.68,.42)}
    r.people.forEach(b=>{
      ctx.fillStyle=b.role==='officer'?'#ff614b':'#d3d7cb'
      ctx.beginPath();ctx.arc(b.x,b.z,.21,0,Math.PI*2);ctx.fill()
    })
    ctx.save()
    ctx.translate(0,6.44);ctx.rotate(-rot)
    ctx.font='bold .85px "Microsoft JhengHei"';ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillStyle=aqua;ctx.fillText(r.height?'閣樓':'出口',0,0)
    ctx.restore()
    ctx.translate(r.hero.x,r.hero.z);ctx.rotate(-r.hero.heading+Math.PI)
    ctx.beginPath();ctx.moveTo(0,-.62);ctx.lineTo(.5,.52);ctx.lineTo(0,.25);ctx.lineTo(-.5,.52);ctx.closePath()
    ctx.lineWidth=.24;ctx.strokeStyle='#0b1a1f';ctx.stroke();ctx.fillStyle='#fff';ctx.fill()
    ctx.restore()
    return g.view
  }
  const frame=full?mapFrame(canvas,focus):undefined
  const units=g.campus.drone?237:clamp(132+Math.abs(me.speed)*3,132,230)
  const k=frame?.k??w/units
  const scale=full?(focus==='world'?1.62:1.07):units/190
  const origin=frame??me
  const goal=g.goal
  ctx.save()
  ctx.fillStyle='#112328';ctx.fillRect(0,0,w,h)
  ctx.translate(w/2,h/2);ctx.scale(k,k);ctx.rotate(rot);ctx.translate(-origin.x,-origin.z)
  function dot(q:P,r:number,c:string,border?:string){
    ctx.beginPath();ctx.arc(q.x,q.z,r,0,Math.PI*2)
    ctx.fillStyle=c;ctx.fill()
    if(border){ctx.strokeStyle=border;ctx.lineWidth=1.1*scale;ctx.stroke()}
  }
  function path(points:P[],width:number,c:string){
    ctx.strokeStyle=c;ctx.lineWidth=width;ctx.lineJoin=ctx.lineCap='round'
    ctx.beginPath();points.forEach(b=>ctx.lineTo(b.x,b.z));ctx.stroke()
  }
  drawBase(ctx,full)
  for(const [i,c] of chips.entries()){
    if(g.data.chips.includes(i))continue
    if(!full && distance(me,c)>90)continue
    ctx.save();ctx.translate(c.x,c.z);ctx.rotate(Math.PI/4-rot)
    ctx.fillStyle=aqua
    ctx.fillRect(-1.78*scale,-1.78*scale,3.56*scale,3.56*scale)
    ctx.restore()
  }
  // Martial-arts scrolls (gold), look-outs (jade) and the next trial rings.
  const jh=g.jianghu
  if(jh.ready){
    jh.vistaSpots.forEach((v,i)=>{
      if(!full&&distance(me,v)>110)return
      dot(v,2.1*scale,g.data.wuxia.vistas.includes(i)?'#5f8f7f':'#8fe3c4','#123')
    })
    jh.scrollSpots.forEach((s,i)=>{
      if(g.data.wuxia.scrolls.includes(i)||!full&&distance(me,s)>110)return
      ctx.save();ctx.translate(s.x,s.z);ctx.rotate(-rot)
      ctx.fillStyle='#ffd36a';ctx.strokeStyle='#3a2410';ctx.lineWidth=.8*scale
      ctx.fillRect(-2.6*scale,-1.1*scale,5.2*scale,2.2*scale);ctx.strokeRect(-2.6*scale,-1.1*scale,5.2*scale,2.2*scale)
      ctx.restore()
    })
    jh.nextRings.forEach((r,i)=>dot(r,(i?1.8:2.6)*scale,i?'#ffcf6a66':'#ffcf6a','#fff'))
  }
  for(const a of g.cars){
    if(a===g.car)continue
    if(a.mode==='cop')dot(a,3.7*scale,Math.sin(g.t*18)>0?'#fa4b40':'#479bff','white')
    else if(a.own)dot(a,2.8*scale,'#ecffff','#173342')
    else if(!full&&a.mode!=='park')dot(a,1.27*scale,'#b0bcbc')
  }
  if(goal&&v.path.length){
    if(g.upcoming){
      ctx.setLineDash([3.5,4.5])
      path(route(goal,g.upcoming),2.6*scale,'#ffda94')
      ctx.setLineDash([])
      dot(g.upcoming,3*scale,'#ffe1a0')
    }
    path(v.path,4.6*scale,'#44341e')
    path(v.path,2.9*scale,g.job==='tour'?aqua:gold)
  }
  if(!full&&!g.campus.active){
    const available=g.street.closeDoor
    for(const s of g.street.stores){
      if(Math.abs(s.x-me.x)>26||Math.abs(s.z-me.z)>26)continue
      ctx.fillStyle=available===s?gold:'#9deeda'
      const w=available===s?2.7:1.26
      ctx.fillRect(s.x-w*.5,s.z-w*.5,w,w)
    }
    for(const b of g.street.cops)dot(b,1.83,'#ff6f55')
    for(const b of g.people)if(b.controlled&&g.street.status(b).anger>0)dot(b,1.4,'#ff9350')
  }
  const selected=drawSpots(ctx,frame,g.data.campus,goal,scale)
  for(const i of g.economy.a.properties){
    const h=homes[i]
    ctx.save();ctx.translate(h.x,h.z);ctx.rotate(-rot);ctx.scale(scale*.77,scale*.77)
    ctx.beginPath();ctx.moveTo(-6,-1);ctx.lineTo(0,-6);ctx.lineTo(6,-1);ctx.lineTo(5,5);ctx.lineTo(-5,5);ctx.closePath()
    ctx.lineWidth=2.5;ctx.strokeStyle='#233139';ctx.stroke();ctx.fillStyle='#fdad71';ctx.fill()
    ctx.fillStyle='#233139';ctx.fillRect(-1,1,2,4)
    ctx.restore()
  }
  for(const b of g.economy.a.branches){
    const a=g.street.stores.find(s=>s.id===b.id)
    if(a)dot(a,3*scale,'#b79dff','#102839')
  }
  const distant=!full&&goal&&distance(me,goal)>units*.42
  if(goal&&(!selected||distant)){
    const q=distant?edgePoint(me,v.path,goal,units*.42):goal
    dot(q,5.5*scale,g.task?.kind==='follow'?'#fd7758':gold,'#fff6d9')
    dot(q,1.8*scale,'#291d13')
  }
  ctx.save()
  const heading=g.campus.room>=0?g.campus.pawn.heading+yawOffset:me.heading
  ctx.translate(me.x,me.z);ctx.rotate(Math.PI-heading)
  ctx.scale(scale,scale)
  ctx.fillStyle='white';ctx.beginPath()
  ctx.moveTo(0,-8);ctx.lineTo(5.9,6);ctx.lineTo(0,3.6);ctx.lineTo(-5.9,6);ctx.closePath()
  ctx.strokeStyle='#15242c';ctx.lineWidth=3.7;ctx.stroke();ctx.fill()
  ctx.restore()
  ctx.restore()
  if(frame)decoration(ctx,frame,goal?v.path:[])
  else{
    ctx.save();ctx.translate(w*.5,h*.5)
    ctx.rotate(rot);ctx.translate(0,-w*.443);ctx.rotate(-rot)
    ctx.fillStyle='#132024';ctx.beginPath();ctx.arc(0,0,w*.046,0,Math.PI*2);ctx.fill()
    ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='bold '+w*.058+'px Arial';ctx.fillText('N',0,1)
    ctx.restore()
  }
  return goal?yawTo(me,v.path.find(a=>distance(me,a)>6)??goal):g.view
}
