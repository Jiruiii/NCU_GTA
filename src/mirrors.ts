import * as T from 'three'
import type {Vehicle} from './traffic'
import {fwd} from './map'
import {NO_MIRROR} from './perf'
// A wide rear camera feeds the left and right mirrors with separate crops.
export class Mirrors {
  camera=new T.PerspectiveCamera(53,2,.18,410)
  texture=new T.WebGLRenderTarget(496,248,{type:T.HalfFloatType})
  glass=new T.Group()
  constructor(){
    this.camera.layers.enable(NO_MIRROR)
    for(const side of [1,-1]){
      const geo=new T.CircleGeometry(.0564,40)
      const uv=geo.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setX(i,.5+.189*side+(uv.getX(i)-.5)*.48)
      const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:this.texture.texture,color:0xb8cfd3,side:T.DoubleSide}))
      m.position.set(.324*side,1.246,-.059)
      this.glass.add(m)
    }
  }
  render(r:T.WebGLRenderer,scene:T.Scene,bike:T.Group,hero:T.Group,v:Vehicle){
    const c=this.camera
    if(this.glass.parent!==bike.userData.handlebar){bike.userData.handlebar.add(this.glass);this.glass.updateMatrixWorld(true)}
    const rear=fwd(v,v.heading,-18)
    c.position.set(v.x,1.31,v.z)
    c.lookAt(rear.x,.67,rear.z)
    const showHero=hero.visible,showBike=bike.visible
    bike.visible=false;hero.visible=false
    r.setRenderTarget(this.texture)
    r.render(scene,c)
    r.setRenderTarget(null)
    bike.visible=showBike;hero.visible=showHero
    this.glass.visible=true
  }
}

