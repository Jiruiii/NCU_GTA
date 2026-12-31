import * as T from 'three'
import {setHeightField,type HeightField} from './field'

// The playable world: downtown, Zhongda Road and the campus, in 0.5 m cells.
export const BAKE={x0:-770,x1:206,z0:-252,z1:212,cell:.5}
const BASE=-40,SPAN=260

/** Only opaque architecture counts as something to stand on: no foliage, bark, glows or actors. */
function solid(o:T.Object3D){
  const m=o as T.Mesh
  if(!m.isMesh||(m as unknown as T.SkinnedMesh).isSkinnedMesh)return false
  if(o.userData.noBake)return false
  if(/bark|foliage|blossom|lettering|contact|lighting/.test(o.name))return false
  const mats=Array.isArray(m.material)?m.material:[m.material]
  return mats.every(mat=>!mat.transparent&&!(mat.alphaTest>0)&&mat.blending===T.NormalBlending&&
    !(mat as T.ShaderMaterial).isShaderMaterial&&mat.visible)
}

/**
 * Renders the static scenery once from above and reads back the highest surface
 * per cell. Thin features (posts, railings, sign poles) are removed with a 3×3
 * morphological opening so they never trap a running hero.
 */
export function bakeHeights(renderer:T.WebGLRenderer,scene:T.Scene){
  const {x0,x1,z0,z1,cell}=BAKE
  const w=Math.round((x1-x0)/cell),h=Math.round((z1-z0)/cell)
  const lawn={value:0}
  const mat=new T.ShaderMaterial({
    uniforms:{lawn},side:T.DoubleSide,
    vertexShader:`varying float wy;
      void main(){
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        vec4 w=modelMatrix*p;wy=w.y;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`uniform float lawn;varying float wy;
      void main(){
        float v=floor(clamp((wy-(${BASE.toFixed(1)}))/${SPAN.toFixed(1)},0.,1.)*65535.+.5);
        float hi=floor(v/256.);
        gl_FragColor=vec4(hi/255.,(v-hi*256.)/255.,lawn,1.);
      }`
  })
  const hidden:T.Object3D[]=[],hooks:[T.Object3D,T.Object3D['onBeforeRender']][]=[]
  scene.traverse(o=>{
    if(!o.visible)return
    const m=o as T.Mesh
    if(m.isMesh||(o as T.Points).isPoints||(o as T.Line).isLine||(o as T.Sprite).isSprite){
      if(!solid(o)){o.visible=false;hidden.push(o);return}
      hooks.push([o,o.onBeforeRender])
      const isLawn=o.userData.lawn?1:0
      o.onBeforeRender=()=>{
        if(lawn.value!==isLawn){lawn.value=isLawn;mat.uniformsNeedUpdate=true}
      }
    }
  })
  const camera=new T.OrthographicCamera(x0,x1,-z0,-z1,.1,700)
  camera.position.set(0,320,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0)
  camera.updateMatrixWorld();camera.updateProjectionMatrix()
  const rt=new T.WebGLRenderTarget(w,h,{depthBuffer:true,type:T.UnsignedByteType,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  const bg=scene.background,fog=scene.fog,override=scene.overrideMaterial
  const clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
  const shadows=renderer.shadowMap.autoUpdate
  scene.background=null;scene.fog=null;scene.overrideMaterial=mat
  renderer.shadowMap.autoUpdate=false
  renderer.setRenderTarget(rt)
  renderer.setClearColor(0x000000,0);renderer.clear()
  scene.updateMatrixWorld(true)
  renderer.render(scene,camera)
  const px=new Uint8Array(w*h*4)
  renderer.readRenderTargetPixels(rt,0,0,w,h,px)
  renderer.setRenderTarget(null)
  renderer.setClearColor(clear,alpha)
  renderer.shadowMap.autoUpdate=shadows
  scene.background=bg;scene.fog=fog;scene.overrideMaterial=override
  for(const o of hidden)o.visible=true
  for(const [o,fn] of hooks)o.onBeforeRender=fn
  rt.dispose();mat.dispose()

  const raw=new Float32Array(w*h),grass=new Uint8Array(w*h)
  for(let r=0;r<h;r++){
    const j=h-1-r
    for(let i=0;i<w;i++){
      const k=(r*w+i)*4,o=j*w+i
      if(px[k+3]===0){raw[o]=-Infinity;continue}
      raw[o]=BASE+(px[k]*256+px[k+1])/65535*SPAN
      grass[o]=px[k+2]>127?1:0
    }
  }
  // Opening: erode then dilate with a 3×3 window.
  const tmp=new Float32Array(w*h),eroded=new Float32Array(w*h),top=new Float32Array(w*h)
  const pass=(src:Float32Array,dst:Float32Array,dx:number,dy:number,max:boolean)=>{
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const o=j*w+i
      let v=src[o]
      const a=i-dx>=0&&j-dy>=0?src[o-dx-dy*w]:v,b=i+dx<w&&j+dy<h?src[o+dx+dy*w]:v
      if(max){if(a>v)v=a;if(b>v)v=b}else{if(a<v)v=a;if(b<v)v=b}
      dst[o]=v
    }
  }
  pass(raw,tmp,1,0,false);pass(tmp,eroded,0,1,false)
  pass(eroded,tmp,1,0,true);pass(tmp,top,0,1,true)
  const result:HeightField={x0,z0,cell,w,h,top,lawn:grass}
  setHeightField(result)
  return result
}
