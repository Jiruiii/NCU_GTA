import * as T from 'three'
import {clamp,random} from './map'
import {lamps} from './streets'
import {cityLevel,elevation} from './terrain'
import {NO_MIRROR,skipMirror} from './perf'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import asphalt from './assets/asphalt.jpg'
import normalUrl from './assets/road_nor.jpg'
import roughUrl from './assets/road_rough.jpg'
import dayUrl from './assets/day.hdr?url'
import nightUrl from './assets/night.hdr?url'
import sunsetUrl from './assets/sunset.hdr?url'
const loader=new HDRLoader()
const tload=new T.TextureLoader()
const roadTex=(url:string,color=false)=>{
  const t=tload.load(url)
  if(color)t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=8;t.repeat.set(128,128)
  return t
}

export function paint(size:number,draw:(g:CanvasRenderingContext2D,s:number)=>void){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  draw(canvas.getContext('2d')!,size)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}
export function radial(){
  return paint(128,(g,s)=>{
    const b=g.createRadialGradient(64,64,0,64,64,64)
    b.addColorStop(0,'white');b.addColorStop(.25,'rgba(255,255,255,.66)')
    b.addColorStop(.55,'rgba(255,255,255,.27)');b.addColorStop(1,'rgba(255,255,255,0)')
    g.fillStyle=b;g.fillRect(0,0,s,s)
  })
}
const vertexShader=`
  varying vec3 dir;
  void main(){
    dir=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_Position.z=gl_Position.w;
  }`
const fragmentShader=`
  varying vec3 dir;
  uniform float clockTime, night, day, rain, art;
  uniform vec3 sunDir, zenith, horizon, sunTint;
  uniform sampler2D dawnMap, dayMap, nightMap;
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vnoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main(){
    vec3 v=normalize(dir);
    vec2 uv=vec2(fract(atan(v.z,v.x)*.15915494+.855),asin(v.y)*.31830989+.5);
    uv.y=max(uv.y,.501);
    vec3 evening=texture2D(dawnMap,vec2(uv.x,uv.y-.012)).rgb;
    vec3 midday=texture2D(dayMap,uv).rgb;
    vec3 dark=texture2D(nightMap,uv).rgb;
    vec3 sky=mix(evening*vec3(.54,.466,.43),midday*1.05,day);
    sky=mix(sky,dark*vec3(.023,.047,.096),night);
    vec3 grey=mix(vec3(.72,.85,1.05),vec3(.024,.046,.089),night);
    sky=mix(min(sky,vec3(26.)),grey,rain*.65);
    if(art>.5){
      // Painted gradient over the photographed clouds, a soft sun and a large moon.
      float up=clamp(v.y,0.,1.);
      vec3 grad=mix(horizon,zenith,pow(up,.48));
      float l=dot(sky,vec3(.2126,.7152,.0722)),lg=dot(grad,vec3(.2126,.7152,.0722))+.001;
      vec3 clouds=grad*clamp(mix(1.,l/lg,.55),.55,1.9);
      sky=mix(sky,clouds,.68-.25*night);
      float s=max(dot(v,sunDir),0.);
      float sun=1.-night;
      sky+=sunTint*(pow(s,5.)*.22+pow(s,42.)*.75+smoothstep(.9993,.99975,s)*14.)*sun*(1.-rain*.8);
      float m=s*night;
      vec2 crater=vec2(atan(v.z,v.x),v.y)*240.;
      float disc=smoothstep(.99955,.99975,m);
      sky+=vec3(.95,.93,.86)*disc*(2.2-.6*vnoise(crater*.6))*(1.-rain);
      sky+=vec3(.55,.62,.85)*(pow(m,900.)*.9+pow(m,40.)*.07)*(1.-rain);
      // A few stars on clear nights.
      vec2 cell=floor(vec2(atan(v.z,v.x)*180.,v.y*180.));
      float star=step(.996,hash(cell))*smoothstep(.1,.4,v.y)*night*(1.-rain);
      sky+=vec3(.8,.85,1.)*star*(.4+.6*hash(cell+3.));
    }
    gl_FragColor=vec4(sky,1.);
  }`
export class Atmosphere {
  night=0
  rain=0
  day=0
  sky:T.Mesh
  pavement:T.Mesh
  hemi=new T.HemisphereLight(0xffeeee,0x99819b,1.75)
  sun=new T.DirectionalLight(0xffdea9,2.5)
  fill=new T.DirectionalLight(0xffd9c7,.55)
  fog=new T.FogExp2(0xfba496,.009)
  mirror=new T.PerspectiveCamera()
  rt=new T.WebGLRenderTarget(600,360,{type:T.HalfFloatType,depthBuffer:true})
  glow=new T.MeshBasicMaterial({map:radial(),transparent:true,color:0xffcf89,opacity:.19,depthWrite:false,blending:T.AdditiveBlending})
  beams=new T.MeshBasicMaterial({map:this.glow.map,transparent:true,color:0x8fcfff,opacity:.16,depthWrite:false,blending:T.AdditiveBlending})
  rainGeo=new T.BufferGeometry()
  drops:T.LineSegments
  uniform={clockTime:{value:0},night:{value:0},day:{value:0},rain:{value:0},art:{value:1},
    sunDir:{value:new T.Vector3(0,1,0)},zenith:{value:new T.Color()},horizon:{value:new T.Color()},sunTint:{value:new T.Color()},
    dawnMap:{value:loader.load(sunsetUrl)},dayMap:{value:loader.load(dayUrl)},nightMap:{value:loader.load(nightUrl)}}
  /** Painterly palette for the wuxia looks, shared with the post pass and the far mountains. */
  art=1
  sunDir=new T.Vector3(0,1,0)
  mist=new T.Color()
  sunCol=new T.Color()
  zenith=new T.Color()
  horizon=new T.Color()
  mistDensity=.003
  roadInfo={roughRoad:{value:roadTex(roughUrl)},wet:{value:.22},screen:{value:new T.Vector2()},mirrorTex:{value:this.rt.texture}}
  constructor(public scene:T.Scene,campus=false){
    scene.fog=this.fog
    const env=this.uniform.dawnMap.value
    env.mapping=T.EquirectangularReflectionMapping
    if(env.image.height>1)scene.environment=env
    scene.environmentIntensity=.36
    this.sky=new T.Mesh(new T.SphereGeometry(440,32,16),new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:this.uniform,side:T.BackSide,depthWrite:false}))
    this.sky.renderOrder=800
    const mat=new T.MeshPhongMaterial({map:roadTex(asphalt,true),color:0x989dab,normalMap:roadTex(normalUrl),normalScale:new T.Vector2(.29,.29),specular:0x383439,shininess:42})
    mat.onBeforeCompile=(s)=>{
      Object.assign(s.uniforms,this.roadInfo)
      s.fragmentShader=`uniform sampler2D roughRoad;uniform vec2 screen;uniform sampler2D mirrorTex;uniform float wet;\n`+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 grid=abs(mod((vMapUv*4.6875)+30.,60.)-30.);
        float curb=min(grid.x,grid.y);
        float tracks=abs(abs(curb-2.82)-.88);
        float micro=texture2D(roughRoad,vMapUv).r;
        float grain=texture2D(roughRoad,vMapUv*.227).r;
        float puddle=smoothstep(.39,.74,grain*.66+micro*.34);
        outgoingLight*=mix(.78,1.03,smoothstep(.0,.46,tracks))*mix(1.,.64,smoothstep(5.65,7.6,curb));
        if(wet>.005){
          vec2 uvMirror=gl_FragCoord.xy/screen;
          uvMirror.y=1.-uvMirror.y;
          vec2 distortion=texture2D(normalMap,vNormalMapUv).xy-.5;
          uvMirror+=distortion*vec2(.015,.138)*(.55+puddle);
          vec3 reflection=texture2D(mirrorTex,uvMirror).rgb;
          float fresnel=pow(1.-abs(normalize(vViewPosition).y),2.);
          float intensity=(.07+.72*fresnel)*wet*(1.-.83*puddle);
          outgoingLight=mix(outgoingLight,min(vec3(3.),reflection),intensity);
        }
        #include <opaque_fragment>`)
    }
    const road=new T.PlaneGeometry(378,380,252,254).rotateX(-Math.PI/2)
    const p=road.getAttribute('position'),uv=road.getAttribute('uv')
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i)
      p.setY(i,cityLevel(x,z))
      uv.setXY(i,.5+x/600,.5-z/600)
    }
    road.computeVertexNormals()
    this.pavement=new T.Mesh(road,mat)
    this.pavement.receiveShadow=true
    const s=this.sun
    s.castShadow=true;s.shadow.mapSize.set(2048,2048)
    Object.assign(s.shadow.camera,{left:-43,right:43,bottom:-43,top:43,near:2,far:210})
    s.shadow.normalBias=.042;s.shadow.bias=-.00018;s.shadow.radius=2;s.shadow.camera.updateProjectionMatrix()
    this.fill.position.set(-20,25,35)
    scene.add(this.hemi,s,s.target,this.fill,this.sky)
    if(!campus)scene.add(this.pavement)
    const pool=new T.InstancedMesh(new T.PlaneGeometry(14,13).rotateX(-Math.PI/2),this.glow,lamps.length)
    lamps.forEach((l,i)=>pool.setMatrixAt(i,new T.Matrix4().makeTranslation(l.x,cityLevel(l.x,l.z)+.034,l.z)))
    skipMirror(pool)
    if(!campus)scene.add(pool)
    const rng=random(71352)
    const outside=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),180)
    for(let i=0;i<180;i++){
      const t=i*Math.PI/90,r=232+72*rng(),hh=5+44*rng()**2
      const d=new T.Matrix4().makeScale(9+rng()*18,hh,10+rng()*17)
      const x=Math.sin(t)*r,z=Math.cos(t)*r
      d.setPosition(x< -188?x-605:x,hh/2,x< -188?z*1.8:z)
      outside.setMatrixAt(i,d);outside.setColorAt(i,new T.Color().setHSL(.61,.21,.47+.17*rng()))
    }
    if(campus){outside.position.set(15,0,-168);outside.scale.set(1.58,.65,1.58)}
    scene.add(outside)
    const points=new Float32Array(6*1700)
    for(let i=0;i<points.length;i+=6){
      points[i]=rng()*48-24;points[i+1]=rng()*24;points[i+2]=rng()*48-24
      points[i+3]=points[i]+.035;points[i+4]=points[i+1]+.56;points[i+5]=points[i+2]
    }
    this.rainGeo.setAttribute('position',new T.BufferAttribute(points,3))
    this.drops=new T.LineSegments(this.rainGeo,new T.LineBasicMaterial({color:0xc3e6ff,transparent:true,opacity:.32,depthWrite:false}))
    this.drops.frustumCulled=false;scene.add(this.drops)
  }
  update(camera:T.PerspectiveCamera,dt:number,t:number,minutes:number,weather:number,quality:number,art=0){
    const hr=minutes/60,light=clamp(Math.min(hr-5,19.35-hr)/1.52)
    const n=1-light,day=clamp(Math.min(hr-6,17.78-hr)/2.3)
    const rain=weather===1?1:weather===2?clamp((Math.sin(t*.021)-.55)*4):0
    this.rain=rain;this.night=n;this.day=day
    this.uniform.clockTime.value=t;this.uniform.night.value=n;this.uniform.day.value=day;this.uniform.rain.value=rain
    this.sky.position.copy(camera.position)
    if(!this.scene.environment&&this.uniform.dawnMap.value.image.height>1)this.scene.environment=this.uniform.dawnMap.value
    this.scene.environmentIntensity=.27+day*.22-n*.19
    const base=elevation(camera.position.x,camera.position.z)
    this.sun.position.set(Math.round(camera.position.x*.5)*2,Math.round(base),Math.round(camera.position.z*.5)*2)
    this.sun.target.position.copy(this.sun.position)
    this.sun.position.add(new T.Vector3(-20,29+day*62,-78))
    this.hemi.color.setHex(0xdce8ff).lerp(new T.Color(0x99adff),n).lerp(new T.Color(0xd6eaff),day)
    this.hemi.groundColor.setHex(0x988e87).lerp(new T.Color(0xa28bbd),n)
    this.hemi.intensity=1.48-n*.91+day*.49
    this.sun.color.setHex(0xffdcab).lerp(new T.Color(0x91b8ff),n).lerp(new T.Color(0xfff4da),day)
    this.sun.intensity=(3.3+day*.63-n*2.72)*(1-.5*rain)
    this.fill.color.setHex(0xe3e9ff).lerp(new T.Color(0xc5a1ff),n)
    this.fill.intensity=.34-.2*n
    this.fog.color.setHex(0xe6c29d).lerp(new T.Color(0x2a3545),n).lerp(new T.Color(0xa6d0ff),day).lerp(new T.Color(0x85919e),rain*.45)
    this.fog.density=.0087+rain*.003
    this.glow.opacity=.044+.18*n+.04*rain
    this.beams.opacity=.084+n*.19+.08*rain
    this.roadInfo.wet.value=quality===0?0:.38+rain*.56+n*.14
    this.sunDir.copy(this.sun.position).sub(this.sun.target.position).normalize()
    this.art=art
    this.palette(art,n,day,rain)
    this.drops.visible=rain>.05
    if(this.drops.visible){
      const a=this.rainGeo.getAttribute('position') as T.BufferAttribute
      for(let i=0;i<a.array.length;i+=6){
        a.array[i+1]=(a.array[i+1]+24-dt*20)%24;a.array[i+4]=a.array[i+1]+.56
      }
      a.needsUpdate=true
      ;(this.drops.material as T.LineBasicMaterial).opacity=.33*rain
      this.drops.position.set(camera.position.x,base-1,camera.position.z)
    }
  }
  private palette(art:number,n:number,day:number,rain:number){
    const u=this.uniform
    u.art.value=art;u.sunDir.value.copy(this.sunDir)
    if(!art)return
    const rgb=(r:number,g:number,b:number)=>new T.Color().setRGB(r,g,b,T.SRGBColorSpace)
    const blend=(dusk:T.Color,noon:T.Color,dark:T.Color,wet:T.Color)=>dusk.lerp(noon,day).lerp(dark,n).lerp(wet,rain*.7)
    this.horizon.copy(blend(rgb(1,.79,.6),rgb(.9,.9,.85),rgb(.14,.16,.26),rgb(.62,.66,.7)))
    this.zenith.copy(blend(rgb(.34,.42,.63),rgb(.36,.58,.84),rgb(.02,.035,.08),rgb(.42,.47,.53)))
    this.mist.copy(blend(rgb(.9,.78,.68),rgb(.78,.85,.86),rgb(.12,.15,.23),rgb(.6,.64,.68)))
    this.sunCol.copy(blend(rgb(1,.6,.3),rgb(1,.93,.78),rgb(.42,.5,.75),rgb(.7,.72,.75)))
    u.zenith.value.copy(this.zenith);u.horizon.value.copy(this.horizon);u.sunTint.value.copy(this.sunCol)
    // A lighter scene fog: the post pass adds height mist and sun glow on top.
    this.fog.color.copy(this.mist)
    this.fog.density*=art>1.5?.5:.42
    this.mistDensity=(.0015+.0008*(1-day)+.0014*n+.0028*rain)*(art>1.5?1.4:1)
    this.hemi.groundColor.lerp(rgb(.62,.52,.42),.35*(1-n))
    this.hemi.color.lerp(rgb(.86,.9,1),.25)
    this.sun.color.lerp(this.sunCol,.35)
    this.glow.opacity*=1.25
  }
  reflect(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,level=0){
    if(!this.roadInfo.wet.value)return
    const c=this.mirror
    c.copy(camera);c.position.y=2*level-c.position.y
    c.layers.disable(NO_MIRROR)
    const dir=camera.getWorldDirection(this.dir)
    dir.y*=-1;c.lookAt(this.look.copy(c.position).add(dir))
    // The scene's matrices are refreshed once per frame, so move the sky dome explicitly.
    this.sky.position.copy(c.position);this.sky.updateMatrixWorld()
    this.pavement.visible=false
    const showRain=this.drops.visible
    this.drops.visible=false
    renderer.setRenderTarget(this.rt)
    renderer.render(this.scene,c)
    renderer.setRenderTarget(null)
    this.drops.visible=showRain
    this.pavement.visible=true
    this.sky.position.copy(camera.position);this.sky.updateMatrixWorld()
  }
  private dir=new T.Vector3()
  private look=new T.Vector3()
}
