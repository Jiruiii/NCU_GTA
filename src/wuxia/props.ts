import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {random,type P} from '../map'
import {toCity,westOffRoad} from '../world'
import {spots} from '../campusPlan'
import {elevation,lakeLevel} from '../terrain'
import {lakeOutline,lakeIsland} from '../ncuLake'
import {groundAt,type HeightField} from './field'

const rand=random(55117)
function paint(geo:T.BufferGeometry,color:number|((y:number,i:number)=>T.Color)){
  const pos=geo.getAttribute('position'),c=new Float32Array(pos.count*3)
  const fixed=typeof color==='number'?new T.Color(color):null
  for(let i=0;i<pos.count;i++){
    const col=fixed??(color as (y:number,i:number)=>T.Color)(pos.getY(i),i)
    c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b
  }
  geo.setAttribute('color',new T.BufferAttribute(c,3))
  return geo
}
const strip=(g:T.BufferGeometry)=>{
  const keep=new T.BufferGeometry()
  for(const k of ['position','normal','color'])if(g.getAttribute(k))keep.setAttribute(k,g.getAttribute(k))
  keep.setIndex(g.getIndex())
  return keep
}

/** Round silk lantern: lathe body with soft ribs, lacquered caps and a tassel. Hang point at +0.45. */
function lanternParts(){
  const prof=[[0,-.3],[.1,-.29],[.19,-.24],[.25,-.15],[.28,-.05],[.285,0],[.28,.05],[.25,.15],[.19,.24],[.1,.29],[0,.3]]
  const body=new T.LatheGeometry(prof.map(([r,y])=>new T.Vector2(r,y)),18)
  const red=new T.Color(0xd03a22),rib=new T.Color(0x8e1d14)
  paint(body,(_y,i)=>Math.floor(i/prof.length)%2?rib:red)
  const top=paint(new T.CylinderGeometry(.11,.13,.06,12).translate(0,.32,0),0x2a1a14)
  const bottom=paint(new T.CylinderGeometry(.13,.11,.06,12).translate(0,-.32,0),0x2a1a14)
  const hook=paint(new T.CylinderGeometry(.012,.012,.12,5).translate(0,.4,0),0x1d1612)
  const bead=paint(new T.SphereGeometry(.035,8,6).translate(0,-.39,0),0xd8a84a)
  const tassel=paint(new T.CylinderGeometry(.012,.05,.34,6).translate(0,-.58,0),0xc8281c)
  return {
    body:mergeGeometries([strip(body)]),
    fittings:mergeGeometries([top,bottom,hook,bead,tassel].map(strip))
  }
}

type Hang={x:number,y:number,z:number}
const lanternTime={value:0}
function swaying<M extends T.Material>(mat:M):M{
  mat.onBeforeCompile=s=>{
    s.uniforms.time=lanternTime
    s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float ph=float(gl_InstanceID)*2.17;
      float sa=sin(time*1.1+ph)*.07,sb=cos(time*.83+ph*1.3)*.06;
      vec3 q=transformed-vec3(0.,.45,0.);
      q=vec3(q.x*cos(sa)-q.y*sin(sa),q.x*sin(sa)+q.y*cos(sa),q.z);
      q=vec3(q.x,q.y*cos(sb)-q.z*sin(sb),q.y*sin(sb)+q.z*cos(sb));
      transformed=q+vec3(0.,.45,0.);`)
  }
  return mat
}

/** Red lanterns along Zhongda Road and the campus walks, glowing after dusk. */
export class Lanterns{
  group=new T.Group()
  body:T.InstancedMesh
  glow:T.Mesh
  posts:T.InstancedMesh
  bodyMat=swaying(new T.MeshLambertMaterial({vertexColors:true,emissive:new T.Color(0xff5a20),emissiveIntensity:0}))
  glowU={night:{value:0},map:{value:null as T.Texture|null},art:{value:1}}
  constructor(scene:T.Scene,dot:T.Texture){
    const hangs:Hang[]=[],posts:Hang[]=[]
    // Zhongda Road: one under each street light arm and strings across the road.
    for(const s of [-1,1])for(const x of [-197,-218,-231.4,-252.6,-269.6])hangs.push({x,y:elevation(x,9.3*s)+6.95,z:9.3*s})
    const ropes:number[]=[]
    for(const x of [-207.5,-224.7,-242,-261.1]){
      const base=elevation(x,0)+7.45
      let prev:[number,number,number]|null=null
      for(let k=0;k<=14;k++){
        const z=-10.6+k*21.2/14,y=base-.75*(1-(z/10.6)**2)
        if(prev)ropes.push(...prev,x,y,z)
        prev=[x,y,z]
      }
      for(const z of [-7.5,-4.5,-1.5,1.5,4.5,7.5])hangs.push({x,y:base-.75*(1-(z/10.6)**2)-.47,z})
    }
    // Campus: posts beside the central walks, the garden canal and the lake shore.
    const ncu=(x:number,z:number)=>toCity({x,z})
    const post=(q:P,c?:P)=>{
      // Keep clear of landmarks, decks and paths.
      if(c&&spots.some(s=>Math.hypot(s.x-c.x,s.z-c.z)<7.5))return
      if(c&&!westOffRoad(q))return
      const y=groundAt(q)
      posts.push({x:q.x,y,z:q.z})
      hangs.push({x:q.x+.0,y:y+2.62,z:q.z+.42})
    }
    const at=(x:number,z:number)=>post(ncu(x,z),{x,z})
    for(const [z0,z1] of [[-30,-68],[-103,-116],[-138,-156]])for(let z=z0;z>=z1;z-=9.5)for(const s of [-1,1])at(s*4.4,z)
    for(let x=-100;x<=120;x+=16)for(const s of [-1,1]){
      if(Math.abs(x)<14)continue
      at(x,-24+s*5.3)
    }
    for(const [a,b] of [[39,68],[72,96],[100,125],[-111,-78],[-71,-42]])for(let x=a+2;x<b;x+=8)for(const s of [-1,1])at(x,-132+s*2.2)
    let cx=0,cz=0
    for(const p of lakeOutline){cx+=p.x;cz+=p.y}
    cx/=lakeOutline.length;cz/=lakeOutline.length
    lakeOutline.forEach((p,i)=>{
      if(i%9)return
      const dx=p.x-cx,dz=p.y-cz,l=Math.hypot(dx,dz)
      at(p.x+dx/l*2.4,p.y+dz/l*2.4)
    })
    const parts=lanternParts()
    this.body=new T.InstancedMesh(parts.body,this.bodyMat,hangs.length)
    const fittings=new T.InstancedMesh(parts.fittings,swaying(new T.MeshLambertMaterial({vertexColors:true})),hangs.length)
    const m=new T.Matrix4()
    hangs.forEach((h,i)=>{
      m.makeScale(.92,.92,.92).setPosition(h.x,h.y,h.z)
      this.body.setMatrixAt(i,m);fittings.setMatrixAt(i,m)
    })
    // Lacquered posts with a short arm.
    const pole=paint(new T.CylinderGeometry(.055,.075,2.95,7).translate(0,1.47,0),0x3d241c)
    const arm=paint(new T.BoxGeometry(.06,.06,.62).translate(0,2.98,.22),0x3d241c)
    const cap=paint(new T.ConeGeometry(.12,.16,6).translate(0,3.05,0),0x2a1712)
    const base=paint(new T.CylinderGeometry(.13,.16,.22,8).translate(0,.11,0),0x6f6658)
    this.posts=new T.InstancedMesh(mergeGeometries([pole,arm,cap,base].map(strip)),new T.MeshLambertMaterial({vertexColors:true}),posts.length)
    posts.forEach((p,i)=>this.posts.setMatrixAt(i,m.makeTranslation(p.x,p.y,p.z)))
    this.posts.castShadow=true;this.body.castShadow=true
    // Additive halos at the lanterns plus a pool of light underneath.
    const quad=new T.InstancedBufferGeometry()
    quad.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3))
    quad.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
    quad.setIndex([0,1,2,0,2,3])
    quad.setAttribute('center',new T.InstancedBufferAttribute(new Float32Array(hangs.flatMap(h=>[h.x,h.y,h.z])),3))
    quad.instanceCount=hangs.length
    this.glowU.map.value=dot
    this.glow=new T.Mesh(quad,new T.ShaderMaterial({
      uniforms:this.glowU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`attribute vec3 center;varying vec2 vUv;uniform float night;
        void main(){
          vUv=uv;
          vec4 mv=viewMatrix*vec4(center,1.);
          float s=1.7+.7*night;
          mv.xy+=position.xy*s;
          mv.z+=.35;
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`uniform sampler2D map;uniform float night,art;varying vec2 vUv;
        void main(){
          float a=texture2D(map,vUv).a;
          vec3 c=art>1.5?vec3(.9,.25,.15):vec3(1.,.42,.16);
          gl_FragColor=vec4(c*a*(.08+.95*night),1.);
          #include <colorspace_fragment>
        }`
    }))
    this.glow.frustumCulled=false
    const rope=new T.BufferGeometry()
    rope.setAttribute('position',new T.Float32BufferAttribute(ropes,3))
    const lines=new T.LineSegments(rope,new T.LineBasicMaterial({color:0x2a1d18}))
    for(const o of [this.body,fittings,this.posts,this.glow,lines])o.userData.noBake=true
    this.body.frustumCulled=fittings.frustumCulled=false
    this.group.add(this.body,fittings,this.posts,this.glow,lines)
    scene.add(this.group)
  }
  update(time:number,night:number,art:number){
    lanternTime.value=time
    this.bodyMat.emissiveIntensity=.12+night*1.6
    this.glowU.night.value=night
    this.glowU.art.value=art
  }
}

/** Lotus beds on the campus lake: notched pads and a few pink blooms. */
export function lotus(scene:T.Scene){
  const inLake=(x:number,z:number)=>{
    let inside=false
    for(let i=0,j=lakeOutline.length-1;i<lakeOutline.length;j=i++){
      const a=lakeOutline[i],b=lakeOutline[j]
      if((a.y>z)!==(b.y>z)&&x<(b.x-a.x)*(z-a.y)/(b.y-a.y)+a.x)inside=!inside
    }
    return inside
  }
  const shore=(x:number,z:number)=>Math.min(...lakeOutline.map(p=>Math.hypot(p.x-x,p.y-z)))
  const beds=[[166,-208],[171,-222],[203,-198],[211,-216],[194,-226],[176,-199]]
  const pads:{x:number,z:number,r:number,a:number}[]=[],blooms:{x:number,z:number,s:number,a:number}[]=[]
  for(const [bx,bz] of beds){
    for(let i=0;i<34;i++){
      const ang=rand()*Math.PI*2,d=Math.sqrt(rand())*6.5
      const x=bx+Math.cos(ang)*d,z=bz+Math.sin(ang)*d
      if(!inLake(x,z)||shore(x,z)<1.3)continue
      if(Math.hypot(x-lakeIsland.x,z-lakeIsland.z)<lakeIsland.r+1.6)continue
      if(Math.abs(x-lakeIsland.x)<2.6&&z<lakeIsland.deck[1]+1)continue
      pads.push({x,z,r:.32+rand()*.48,a:rand()*Math.PI*2})
      if(rand()<.2)blooms.push({x:x+.15,z:z+.1,s:.8+rand()*.5,a:rand()*Math.PI})
    }
  }
  const padGeo=new T.CircleGeometry(1,22,.22,Math.PI*2-.44).rotateX(-Math.PI/2)
  paint(padGeo,(_y,i)=>new T.Color(0x3d6b35).lerp(new T.Color(0x6f9a46),(i%5)/6))
  const padMesh=new T.InstancedMesh(strip(padGeo),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),pads.length)
  const m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0)
  pads.forEach((p,i)=>{
    const w=toCity(p)
    m.compose(new T.Vector3(w.x,lakeLevel+.035+i%3*.004,w.z),q.setFromAxisAngle(up,p.a),new T.Vector3(p.r,1,p.r))
    padMesh.setMatrixAt(i,m)
  })
  // Bloom: two rings of cupped petals and a golden heart.
  const petals:T.BufferGeometry[]=[]
  for(const [ring,n,tilt,len] of [[0,7,.55,.3],[1,6,.25,.26]] as const){
    for(let k=0;k<n;k++){
      const g=new T.SphereGeometry(.5,8,6,0,Math.PI*2,0,Math.PI*.5)
      g.scale(.16,len,.07).rotateX(-tilt).translate(0,.04,.06+ring*.01).rotateY(k*Math.PI*2/n+ring*.4)
      paint(g,y=>new T.Color(0xf7d7df).lerp(new T.Color(0xe2638a),Math.min(1,Math.max(0,y*3.4))))
      petals.push(strip(g))
    }
  }
  petals.push(strip(paint(new T.CylinderGeometry(.06,.05,.06,10).translate(0,.07,0),0xe8c24a)))
  const bloomMesh=new T.InstancedMesh(mergeGeometries(petals),new T.MeshLambertMaterial({vertexColors:true,emissive:0x40101a}),blooms.length)
  blooms.forEach((b,i)=>{
    const w=toCity(b)
    m.compose(new T.Vector3(w.x,lakeLevel+.06,w.z),q.setFromAxisAngle(up,b.a),new T.Vector3(b.s,b.s,b.s))
    bloomMesh.setMatrixAt(i,m)
  })
  padMesh.receiveShadow=true
  for(const o of [padMesh,bloomMesh])o.userData.noBake=true
  scene.add(padMesh,bloomMesh)
  return {pads:padMesh,blooms:bloomMesh}
}

/**
 * Wind-swept grass over the campus lawn. A grid of blades follows the camera and
 * reads the baked roof map for height and the lawn mask, so no CPU work per frame.
 */
export class Meadow{
  mesh:T.Mesh
  uniforms
  constructor(scene:T.Scene,f:HeightField,quality:number){
    const N=quality===2?220:quality===1?170:96,spacing=quality===2?.29:quality===1?.3:.5
    const top=new T.DataTexture(f.top.map(v=>Number.isFinite(v)?v:-99),f.w,f.h,T.RedFormat,T.FloatType)
    top.needsUpdate=true
    const lawn=new T.DataTexture(f.lawn,f.w,f.h,T.RedFormat,T.UnsignedByteType)
    lawn.needsUpdate=true
    // Two-sided tapered blade, 0..1 in height.
    const pos=[-.5,0,0,.5,0,0,-.4,.35,0,.4,.35,0,-.25,.7,0,.25,.7,0,0,1,0]
    const geo=new T.InstancedBufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(Array.from({length:7},()=>[0,0,1]).flat(),3))
    geo.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:7},()=>[1,1,1]).flat(),3))
    geo.setIndex([0,1,3,0,3,2,2,3,5,2,5,4,4,5,6])
    geo.instanceCount=N*N
    this.uniforms={heightMap:{value:top},lawnMap:{value:lawn},info:{value:new T.Vector4(f.x0,f.z0,f.w*f.cell,f.h*f.cell)},
      cam:{value:new T.Vector2()},time:{value:0},grid:{value:new T.Vector2(N,spacing)},art:{value:1},night:{value:0}}
    const u=this.uniforms
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,u)
      s.vertexShader=`uniform sampler2D heightMap,lawnMap;uniform vec4 info;uniform vec2 cam,grid;uniform float time,art,night;
        float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        `+s.vertexShader
        .replace('#include <beginnormal_vertex>',`vec3 objectNormal=vec3(0.,1.,0.);
          #ifdef USE_TANGENT
            vec3 objectTangent=vec3(1.,0.,0.);
          #endif`)
        .replace('#include <begin_vertex>',`
          float N=grid.x,sp=grid.y;
          vec2 id=vec2(mod(float(gl_InstanceID),N),floor(float(gl_InstanceID)/N));
          vec2 cell=floor(cam/sp)+id-N*.5;
          float r1=h1(cell),r2=h1(cell+17.3),r3=h1(cell+41.9);
          vec2 xz=(cell+vec2(r1,r2))*sp;
          vec2 uvh=(xz-info.xy)/info.zw;
          float lawnHere=texture2D(lawnMap,uvh).r;
          float yb=texture2D(heightMap,uvh).r;
          float d=length(xz-cam);
          float reach=N*sp*.5;
          float flower=step(.968,r3);
          float tall=(.24+.34*r1*r1+.1*r3)*(1.+flower*.4)*smoothstep(reach,reach*.6,d)*step(.5,lawnHere*255.);
          float ang=r2*6.2832;
          float w=.05+.05*r3;
          vec3 b=vec3(position.x*w,position.y*tall,0.);
          b=vec3(b.x*cos(ang),b.y,b.x*sin(ang));
          float gust=sin(time*1.7+xz.x*.21+xz.y*.13)*.5+sin(time*2.9+xz.x*.5)*.25+sin(time*.6+xz.y*.07)*.35;
          vec2 lean=vec2(.55,.25)*(gust+.6)*.35*position.y*position.y*tall;
          vec3 transformed=vec3(xz.x+b.x+lean.x,yb+b.y-.02,xz.y+b.z+lean.y);
          if(tall<.02)transformed=vec3(0.,-999.,0.);
          vec3 rootC=mix(vec3(.2,.29,.1),vec3(.24,.33,.12),r2);
          vec3 tipC=mix(vec3(.46,.6,.22),vec3(.72,.68,.32),r1*r1*r2);
          vColor=mix(rootC,tipC,position.y);
          if(flower>.5&&position.y>.95)vColor=r1<.33?vec3(1.,.72,.8):r1<.66?vec3(.98,.95,.85):vec3(.98,.82,.3);
          if(art>1.5)vColor=mix(vec3(.25),vec3(.55),position.y);
        `)
      s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition=vec4(transformed,1.);
        mvPosition=modelViewMatrix*mvPosition;
        gl_Position=projectionMatrix*mvPosition;`)
    }
    this.mesh=new T.Mesh(geo,mat)
    this.mesh.frustumCulled=false
    this.mesh.receiveShadow=true
    this.mesh.userData.noBake=true
    scene.add(this.mesh)
  }
  update(cam:T.Vector3,time:number,show:boolean,art:number,night:number){
    this.mesh.visible=show
    this.uniforms.cam.value.set(cam.x,cam.z)
    this.uniforms.time.value=time
    this.uniforms.art.value=art
    this.uniforms.night.value=night
  }
}
