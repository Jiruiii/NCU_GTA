import * as T from 'three'
import {makeHome} from './homes'
import {makeShop} from './interiors'
import type {View} from './view'
import {furniture} from './economy'

const path:Record<string,string>={
  outfits:'M8 3 2.5 6.6 5 11l2-1v11h10V10l2 1 2.5-4.4L16 3a4 4 0 0 1-8 0Z',
  bags:'M9 5V3h6v2 M5 20v-9a7 7 0 1 1 14 0v9q0 1-2 1H7q-2 0-2-1Z M8 20v-6h8v6M10 10h4',
  gear:'M13 2 4 14h7l-1 8 10-13h-8Z',
  homes:'M2 11 12 2l10 9M5 10v11h5v-7h4v7h5V10',
  shops:'M3 10 5 4h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M5 13v8h14v-8M9 21v-5h5v5M9 10l1-6m5 6-1-6',
  records:'M4 3h16v19l-4-2-4 2-4-2-4 2Z M8 8h8m-8 4h8m-8 4h4',
  wallet:'M20 8V5q0-1-1-1H5a2 2 0 0 0 0 4h16v12H5q-2 0-2-2V6M21 12h-6v4h6',
  sofa:'M5 11V8Q5 5 8 5h8q3 0 3 3v3M7 14h10v-1a2 2 0 0 1 5 0v4q0 2-2 2H4q-2 0-2-2v-4a2 2 0 0 1 5 0ZM5 19v2m14-2v2M12 5v8',
  pc:'M2 4h20v13H2ZM7 21h10m-5-4v4M8 8l-2 2 2 2m8-4 2 2-2 2m-5 1 2-6',
  shoe:'M4 7l3 3 3-4 6 7 4 1q2 0 2 5H3V9ZM3 16h18M13 10l-2 2m4 0-2 2',
  box:'M3 7 12 2l9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10m-4-17 9 5v4',
  meter:'M5 3h14v18H5ZM9 17h6M8 13l4-6 4 6-4-1Z',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m6 0 4-1',
  battery:'M2 6h18v12H2ZM22 10v4M7 10v4m-2-2h4m4 0h3',
  suspension:'M6 4h12m-6-2v4m-6 2 12-2M6 12l12-2M6 16l12-2M6 20l12-2m-6 2v2',
  leaf:'M5 19C0 7 13 6 20 3c1 13-3 19-15 16ZM3 22l12-12',
  disc:'M2 12a10 10 0 1 0 20 0 10 10 0 0 0-20 0m8 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 12q1-5 6-7m8 7q-1 5-6 7',
  neon:'M2 15 10 4 8 19 16 4 14 19 22 8',
  star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  check:'M4 12l5 5L20 6',
  turn:'M3 12q0-4 9-4t9 4-9 4H6m3-3-4 3 4 3',
  pin:'M12 22S4 13 4 9a8 8 0 1 1 16 0q0 4-8 13ZM9 9a3 3 0 1 1 6 0 3 3 0 0 1-6 0'
}
path.furniture=path.sofa
path.desk=path.pc
export function glyph(id:string){
  return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.68" stroke-linecap="round" stroke-linejoin="round"><path d="'+path[id]+'"/></svg>'
}
// Keep only the rendered pixels for the current selection. Release the room and
// its textures before returning control to the game.
export function showcase(v:View,canvas:HTMLCanvasElement,tier:number,decor:number,brand:number){
  const r=v.renderer,prev=r.getRenderTarget()
  const items=[...v.g.data.assets.decor]
  if(decor>=0&&!items.includes(furniture[decor].id))items.push(furniture[decor].id)
  const room=brand>=0?makeShop(brand):makeHome(tier,items,decor===4||tier===2)
  const w=canvas.width=848,h=canvas.height=560
  const cam=new T.PerspectiveCamera(64,w/h,.075,90)
  cam.position.set(.75,1.68,5.25);cam.lookAt(-.16,1.29,-1.21)
  if(decor>=0){
    const focus=[
      [.1,1.84,-2.15,0,1.26,-4.6],
      [-1,1.9,-1.48,-3.81,1.28,2.78],
      [-2.52,1.22,1.43,-4.58,.87,-.64],
      [1.28,1.43,3.23,2.89,.78,1.41],
      [.1,2.18,-1.53,0,2.05,-5.31],
      [2.72,1.45,-2.15,2.98,1.13,-4.97]
    ][decor]
    cam.position.set(focus[0],focus[1],focus[2]);cam.lookAt(focus[3],focus[4],focus[5])
  }
  room.scene.environment=v.scene.environment;room.scene.environmentIntensity=.18
  const t=new T.WebGLRenderTarget(w,h,{samples:4,colorSpace:T.SRGBColorSpace})
  const ctx=canvas.getContext('2d')!,pixels=ctx.createImageData(w,h)
  const data=new Uint8Array(w*h*4)
  try{
    r.setRenderTarget(t);r.shadowMap.needsUpdate=true;r.render(room.scene,cam)
    r.readRenderTargetPixels(t,0,0,w,h,data)
    for(let i=0;i<h;i++)pixels.data.set(data.subarray((h-i-1)*4*w,(h-i)*4*w),i*w*4)
    ctx.putImageData(pixels,0,0)
  }finally{
    r.setRenderTarget(prev);t.dispose();room.dispose()
  }
}
