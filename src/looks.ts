import * as T from 'three'
import {makePerson} from './actorsPeople'

// One isolated, reusable wardrobe rig. Never turn or re-dress the actor in the world for a preview.
function studio(){
  const scene=new T.Scene(),hero=makePerson(0)
  const cam=new T.PerspectiveCamera(25,420/500,.1,8)
  cam.position.set(0,1.3,2.87);cam.lookAt(0,1.261,0)
  const key=new T.DirectionalLight(0xffecd7,2.14),fill=new T.DirectionalLight(0xb6d6ff,1.02)
  const rim=new T.DirectionalLight(0xb2f7ff,3.85)
  key.position.set(3,4,5);fill.position.set(-3,1,1);rim.position.set(-1,2,-3)
  scene.add(hero.root,key,fill,rim,new T.HemisphereLight(0xfff9f6,0xcad0db,1.2))
  const target=new T.WebGLRenderTarget(420,500,{samples:4, colorSpace:T.SRGBColorSpace})
  const buf=new Uint8Array(420*500*4)
  const output=new ImageData(420,500)
  hero.update(0,'walk',0,0)
  return {scene,hero,cam,target,buf,output}
}
let shared:ReturnType<typeof studio>|undefined
export function previewLook(r:T.WebGLRenderer,canvas:HTMLCanvasElement,id:number,bag:number,yaw:number){
  const {scene,hero,cam,target,buf,output}=shared??=studio()
  hero.setOutfit(id,bag)
  hero.root.rotation.y=yaw
  const prev=r.getRenderTarget(),alpha=r.getClearAlpha()
  try{
    r.setRenderTarget(target);r.setClearAlpha(0)
    r.render(scene,cam);r.readRenderTargetPixels(target,0,0,420,500,buf)
  }finally{
    r.setRenderTarget(prev);r.setClearAlpha(alpha)
  }
  if(canvas.width!==420||canvas.height!==500){canvas.width=420;canvas.height=500}
  for(let y=0;y<500;y++)output.data.set(buf.subarray(y*1680,(y+1)*1680),(499-y)*1680)
  canvas.getContext('2d')!.putImageData(output,0,0)
}
