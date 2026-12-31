import * as T from 'three'
import {Interior,tau} from './interiorsKit'
import {random} from './map'

// A wide city panorama outside the back windows. Each district has its own
// silhouette. The texture sits behind the glazing and balcony railing.
export function skyline(r:Interior,tier:number,night:boolean,width:number,base:number,h:number){
  const c=document.createElement('canvas')
  c.width=2048;c.height=Math.floor(2048*h/width)
  const g=c.getContext('2d')!,w=c.width,hh=c.height,lake=tier===2
  const rng=random(48699+tier*34)
  const rect=(x:number,y:number,a:number,b:number,col:string)=>{
    g.fillStyle=col;g.fillRect(x,y,a,b)
  }
  const sky=g.createLinearGradient(0,0,0,hh*.76)
  sky.addColorStop(0,night?'#0b1137':'#648bb2')
  sky.addColorStop(.38,night?'#2c4376':'#f0dbcb')
  sky.addColorStop(.67,night?'#98617f':'#ffbb76')
  sky.addColorStop(1,night?'#ff9663':'#fccd7e')
  g.fillStyle=sky;g.fillRect(0,0,w,hh)
  const sunX=night?1366:484,sunY=hh*(night?.245:.41)
  const glow=g.createRadialGradient(sunX,sunY,.1,sunX,sunY,hh*(night?.246:.41))
  glow.addColorStop(0,night?'#dcedff72':'#fff8c9');glow.addColorStop(1,night?'#bddfff00':'#ffad7100')
  g.fillStyle=glow;g.fillRect(0,0,w,hh)
  if(night)for(let i=0;i<466;i++)rect(w*rng(),rng()*hh*.43,rng()*2.2,1.3,'#fff9')
  g.fillStyle=night?'#e0eeff':'#fffce1';g.beginPath()
  g.arc(sunX,sunY,hh*(night?.031:.055),0,tau);g.fill()
  for(let i=0;i<119;i++){
    const x=rng()*w,y=rng()*.54*hh,a=20+rng()*110
    for(let j=0;j<9;j++)rect(x+rng()*a*.6,y+(rng()-.5)*9,a*rng(),.8+rng()*2.2,night?'#74698a0a':'#fff1db1c')
  }
  const horizon=hh*(lake?.689:.88)
  for(let layer=0;layer<4;layer++){
    g.fillStyle=(night?['#6d5477','#454a70','#303b59','#273454']:['#e69e83','#b88479','#987a72','#987669'])[layer]
    g.beginPath();g.moveTo(0,horizon)
    let d=0
    for(let x=0;x<=w;x+=2){
      d=d*.96+(rng()-.5)*7
      const y=hh*(.434+.05*layer+.052*Math.sin(x*.006+2*layer)+.018*Math.cos(x*.021+layer)+.068*Math.cos(x*.0025-2.3))
      g.lineTo(x,Math.min(horizon,y+d))
    }
    g.lineTo(w,horizon);g.fill()
  }
  const windows=night?['#ffc887','#efe2bd','#ebac79','#98d3ed','#74b2ca']:['#8c8881','#fbd49d','#f4a467','#74686a']
  for(let layer=0;layer<3;layer++){
    let x=-5
    while(x<w){
      const a=9+layer*6+rng()*(16+12*layer),b=hh*(.05+rng()*.14+layer*.028)*(lake?.7:1)*(rng()>.87?1.72:1)
      const y=horizon-b
      const col=(night?['#585575','#353e5b','#222b41']:['#a08180','#866f68','#695c5b'])[layer]
      rect(x,y,a,b,col)
      rect(x+a*.75,y,a*.25,b,'#0002')
      rect(x+a*.17,y-a*.08,a*.36,a*.13,col)
      rect(x+a*.52,y-a*.13,a*.17,a*.15,col)
      if(rng()>.7){
        rect(x+a*.37,y-a*.43,1,a*.43,col)
        rect(x+a*.37,y-a*.43,2,2,night?'#ff5064':'#694642')
      }
      const step=4+layer*2.43,off=rng()
      for(let yy=y+step*.5;yy<horizon-step*.33;yy+=step){
        const size=.43+rng()*.28
        rect(x,yy-1,a,1,'#cec3b411')
        for(let xx=x+1;xx<x+a-2;xx+=step*.84)if(rng()<off*.53+.18){
          const col=windows[Math.floor(rng()*windows.length)]
          g.globalAlpha=.36+rng()*.52
          rect(xx,yy,step*size,step*.51,col)
        }
        g.globalAlpha=1
      }
      x+=a*(.73+.82*rng())
    }
  }
  if(lake){
    const water=hh-horizon
    g.save();g.beginPath();g.rect(0,horizon,w,water);g.clip();g.translate(0,2*horizon);g.scale(1,-1);g.drawImage(c,0,0);g.restore()
    const lakeTone=g.createLinearGradient(0,horizon,0,hh)
    lakeTone.addColorStop(0,night?'#162a46aa':'#816f7572')
    lakeTone.addColorStop(1,night?'#152249fd':'#82959afa')
    g.fillStyle=lakeTone;g.fillRect(0,horizon,w,water)
    for(let i=0;i<3200;i++){
      const x=rng()*w,y=horizon+water*rng()
      rect(x,y,rng()*35,1.47,rng()>.5?'#cbe6ff14':'#1626441f')
    }
    for(let i=0;i<84;i++){
      const x=rng()*w
      rect(x,horizon-6,4,3,'#ffe69e')
      for(let j=0;j<18;j++)rect(x+rng()*14-7,horizon+water*rng()**2,3+rng()*15,2,night?'#ffbd793a':'#ffe8b13a')
    }
    const center=490,deck=horizon+16
    rect(0,deck,1140,9,'#292433')
    for(let x=0;x<1150;x+=110)rect(x,deck+5,11,32,'#433341')
    for(let x=0;x<1150;x+=17)rect(x,deck-3,4,3,'#ffda8b')
    for(const s of [-1,1]){
      g.lineWidth=2;g.strokeStyle=night?'#ffedbf':'#b76051'
      for(let k=1;k<=17;k++){
        g.beginPath();g.moveTo(center+s*124,deck-126+k*6);g.lineTo(center+s*(124+(18-k)*16),deck);g.stroke()
      }
      rect(center+s*124-4,deck-126,9,160,'#d3bda2')
    }
  }else{
    for(let i=0;i<1500;i++){
      const x=w*rng(),y=horizon-hh*.09*rng()+Math.cos(x*.012)*18
      g.fillStyle=night?'#182330':rng()>.4?'#504f40':'#6d6740'
      g.beginPath();g.arc(x,y,rng()*28,0,tau);g.fill();g.fillRect(x,y,11,hh-y)
    }
    for(let i=0;i<112;i++){
      const x=rng()*w,y=horizon+hh*.07*rng()
      rect(x,y,4,3,'#fcd48d')
    }
  }
  // An overscan strip of water allows the horizon to rise with the observer
  // as they climb the stairs. A distant skyline should never drop below the sill.
  let source=c
  if(lake){
    source=document.createElement('canvas');source.width=w;source.height=hh+Math.round(hh*.51)
    const lower=source.getContext('2d')!
    lower.drawImage(c,0,0)
    const extra=source.height-hh
    lower.drawImage(c,0,hh*.87,w,hh*.13,0,hh,w,extra)
    const shade=lower.createLinearGradient(0,hh,0,source.height)
    shade.addColorStop(0,'#10132700')
    shade.addColorStop(1,night?'#0a1124e6':'#25303c81')
    lower.fillStyle=shade;lower.fillRect(0,hh,w,extra)
    for(let i=0;i<1700;i++){
      lower.fillStyle=rng()>.5?'#cbe6ff0d':'#15244119'
      lower.fillRect(rng()*w,hh+rng()*extra,6+rng()*56,1.7)
    }
  }
  const tex=r.track(new T.CanvasTexture(source))
  if(lake){
    tex.repeat.y=hh/source.height
    r.scene.onBeforeRender=(_r,_s,cam)=>{
      const lift=Math.min(2.79,Math.max(0,(cam.position.y-1.94)*.878))
      tex.offset.y=1-tex.repeat.y*(1+lift/(h+.6))
    }
  }
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const mat=r.track(new T.MeshBasicMaterial({map:tex}))
  mat.color.setScalar(night?.9:1.74)
  const plane=new T.Mesh(r.track(new T.PlaneGeometry(width+1,h+.6)),mat)
  plane.position.set(0,base+h/2,-5.87)
  r.scene.add(plane)
}

export function floorSurface(r:Interior,tier:number,night:boolean,sofa:boolean){
  const c=document.createElement('canvas'),s=1024
  c.width=c.height=s
  const g=c.getContext('2d')!,rng=random(12357+tier*91)
  const base=['#cdbfa8','#b27d53','#705046'][tier]
  g.fillStyle=base;g.fillRect(0,0,s,s)
  const rows=[15,56,67][tier],cols=[15,7,6][tier]
  for(let j=0;j<rows;j++){
    const shift=tier?rng():0
    for(let i=-1;i<cols;i++){
      const x=s*(i+shift)/cols,y=j*s/rows,w=s/cols,h=s/rows
      g.fillStyle=rng()>.5?'#ffffcc':'#1a1109'
      g.globalAlpha=rng()*(tier?.18:.065)
      g.fillRect(x,y,w,h)
      if(tier){
        for(let n=0;n<11;n++){
          g.fillStyle=rng()>.57?'#2d120c':'#f8edbf'
          g.globalAlpha=rng()*.083
          const ox=rng()*.5
          g.fillRect(x+ox*w,y+h*rng(),w*rng()*(1-ox),.34+rng()*.91)
        }
      }
      g.strokeStyle='#231511';g.lineWidth=.89;g.globalAlpha=.36;g.strokeRect(x,y,w,h)
    }
  }
  g.globalAlpha=1
  g.save()
  g.translate(s/2,s/2);g.scale(s/10.7,s/11.3)
  for(const [x,z,w,d] of [[-3.76,2.14,2.85,3.3],[0,-4.17,3.18,2.41],[0,4.96,2.07,.86]]){
    if(!sofa&&x<0)continue
    g.fillStyle=x<0?'#cdba99':z<0?(tier?'#5d625e':'#4f5966'):'#373d44'
    g.fillRect(x-w/2,z-d/2,w,d)
    g.strokeStyle='#ffe2ba77'
    for(let i=.084;i<.18;i+=.076){g.lineWidth=.012;g.strokeRect(x-w/2+i,z-d/2+i,w-2*i,d-2*i)}
    if(x<0)for(let i=0;i<27;i++){
      g.strokeStyle=i%3?'#84472935':'#4135343f';g.lineWidth=.021
      g.beginPath();g.moveTo(x-w/2,z-d/2+.12*i);g.lineTo(x+w/2,z-d/2+.12*i);g.stroke()
    }
  }
  if(!night){
    const falloff=g.createLinearGradient(0,-5.4,0,.35)
    falloff.addColorStop(0,'#ffd99352');falloff.addColorStop(.69,'#ffd99342');falloff.addColorStop(1,'#ffd99300')
    g.fillStyle=falloff
    for(let i=0;i<7;i++){
      const x=(i-3)*(tier?1.33:.94)
      g.beginPath();g.moveTo(x,-5.4);g.lineTo(x+(tier?1.18:.86),-5.4);g.lineTo(x+(tier?2.95:2.63),.35);g.lineTo(x+1.77,.35);g.fill()
    }
  }
  g.restore()
  const im=g.getImageData(0,0,s,s)
  for(let i=0;i<im.data.length;i+=4){
    const v=22*(rng()-.5)
    for(let j=0;j<3;j++)im.data[i+j]+=v
  }
  g.putImageData(im,0,0)
  g.shadowOffsetX=2*s
  const cast=(x:number,z:number,w:number,d:number,t:number)=>{
    const sx=s/10.7,sz=s/11.3
    g.shadowBlur=t;g.shadowColor=t>20?'#180b12d2':'#0d0408bf'
    g.fillRect(sx*(x-w/2)-1.5*s,sz*(z-d/2)+s/2,sx*w,sz*d)
  }
  for(const o of r.obstacles){
    if(Math.abs(o.x-2.889)<.001&&Math.abs(o.z-1.413)<.001){
      // The record cabinet sits diagonally, although its collision box is axis-aligned.
      g.save();g.translate(o.x*s/10.7+s/2,o.z*s/11.3+s/2);g.rotate(.671)
      for(const blur of [9,35]){
        g.shadowBlur=blur;g.shadowColor='#100910ba'
        g.shadowOffsetX=2*s*Math.cos(.671);g.shadowOffsetY=2*s*Math.sin(.671)
        g.fillRect(-2*s-71,-22,142,44)
      }
      g.restore()
      continue
    }
    cast(o.x,o.z,o.w,o.d,37);cast(o.x,o.z,o.w,o.d,9)
  }
  for(const k of [-1,1]){cast(k*5.89,0,1.04,12,21);cast(0,k*6.19,11,1.04,21)}
  const texture=r.track(new T.CanvasTexture(c))
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
  const mat=r.track(new T.MeshStandardMaterial({map:texture,roughness:tier?.41:.26,metalness:.04}))
  const floor=new T.Mesh(r.track(new T.PlaneGeometry(10.74,11.34).rotateX(-Math.PI/2)),mat)
  floor.receiveShadow=true
  r.scene.add(floor)
}
