import * as T from 'three'
import {random} from '../map'
import type {Atmosphere} from '../sky'

/** Soft round sprite used by glows, mist puffs and lanterns. */
export function softDot(size=128,falloff=2.2){
  const c=document.createElement('canvas')
  c.width=c.height=size
  const g=c.getContext('2d')!
  const img=g.createImageData(size,size)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(x+.5)/size*2-1,dy=(y+.5)/size*2-1
    const a=Math.max(0,1-Math.hypot(dx,dy))**falloff
    const i=(y*size+x)*4
    img.data[i]=img.data[i+1]=img.data[i+2]=255;img.data[i+3]=Math.round(a*255)
  }
  g.putImageData(img,0,0)
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  return t
}

const rng=random(90417)
/** 1-D periodic value noise for mountain ridgelines. */
function ridge(seed:number,count:number){
  const r=random(seed),table=Array.from({length:count},()=>r())
  return (u:number)=>{
    const x=(u%1+1)%1*count,i=Math.floor(x),f=x-i
    const a=table[i%count],b=table[(i+1)%count]
    const s=f*f*(3-2*f)
    return a+(b-a)*s
  }
}

/**
 * Layered mountain silhouettes that follow the camera like the sky dome. Each
 * band fades into mist at its foot; the post pass dissolves them further.
 */
function mountains(){
  const group=new T.Group()
  const layers=[
    {r:432,lo:-28,hi:[18,62],seed:11,far:0},
    {r:458,lo:-30,hi:[34,96],seed:23,far:.33},
    {r:484,lo:-32,hi:[56,150],seed:37,far:.66},
    {r:510,lo:-34,hi:[90,205],seed:53,far:1},
  ]
  const uniforms={mist:{value:new T.Color()},ink:{value:new T.Color()},rim:{value:new T.Color()},
    sunDir:{value:new T.Vector3()},night:{value:0},art:{value:1},time:{value:0}}
  const vertexShader=`
    attribute float lift;
    attribute float angle;
    varying float vLift;
    varying float vAngle;
    varying vec3 vDir;
    void main(){
      vLift=lift;vAngle=angle;vDir=normalize(position);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`
  layers.forEach((L,k)=>{
    const n=360,a=ridge(L.seed,24),b=ridge(L.seed*3+1,72),c=ridge(L.seed*7+5,190)
    const pos:number[]=[],lift:number[]=[],ang:number[]=[],idx:number[]=[]
    for(let i=0;i<=n;i++){
      const u=i/n,theta=u*Math.PI*2
      // Sharp-crested peaks: squared ridge noise over a rolling base.
      const peak=Math.pow(a(u),1.6)*.62+Math.pow(1-Math.abs(b(u)*2-1),2.2)*.3+c(u)*.08
      const h=L.hi[0]+(L.hi[1]-L.hi[0])*peak
      const x=Math.sin(theta)*L.r,z=Math.cos(theta)*L.r
      pos.push(x,L.lo,z,x,h,z)
      lift.push(0,1);ang.push(u,u)
      if(i<n){const v=i*2;idx.push(v,v+1,v+2,v+1,v+3,v+2)}
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('lift',new T.Float32BufferAttribute(lift,1))
    geo.setAttribute('angle',new T.Float32BufferAttribute(ang,1))
    geo.setIndex(idx)
    const mat=new T.ShaderMaterial({
      uniforms:{...uniforms,far:{value:L.far}},vertexShader,
      fragmentShader:`
        uniform vec3 mist,ink,rim,sunDir;
        uniform float night,art,far,time;
        varying float vLift;
        varying float vAngle;
        varying vec3 vDir;
        float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float vnoise(vec2 p){
          vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
        }
        void main(){
          float streak=vnoise(vec2(vAngle*900.,vLift*7.))*.6+vnoise(vec2(vAngle*140.,vLift*2.5))*.4;
          vec3 body=mix(ink,mist,.18+far*.55);
          // The foot of every range dissolves into the valley mist.
          float foot=smoothstep(.05,.62+far*.12,vLift);
          vec3 c=mix(mist*1.02,body,foot);
          c*=.92+.14*streak;
          float lit=pow(max(dot(normalize(vec3(vDir.x,0.,vDir.z)),normalize(vec3(sunDir.x,0.,sunDir.z))),0.),3.);
          c+=rim*lit*.18*(1.-night)*smoothstep(.55,1.,vLift);
          if(art>1.5){
            float wash=foot*(1.-far*.62)*(.75+.35*streak);
            c=mix(vec3(.93,.9,.83),vec3(.2,.21,.22),wash*.85);
          }
          float alpha=smoothstep(0.,.18,vLift);
          gl_FragColor=vec4(c,alpha);
          #include <colorspace_fragment>
        }`,
      transparent:true,depthWrite:false,fog:false
    })
    const mesh=new T.Mesh(geo,mat)
    mesh.frustumCulled=false
    mesh.renderOrder=-10+k*-1
    mesh.userData.noBake=true
    mesh.rotation.y=k*1.3
    group.add(mesh)
  })
  group.renderOrder=-10
  return {group,uniforms}
}

/**
 * Petals, autumn leaves, fireflies and sunlit motes in a box that wraps around
 * the camera. Positions are computed on the GPU from a seed per instance.
 */
function drift(count:number,additive:boolean){
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3))
  geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
  geo.setIndex([0,1,2,0,2,3])
  const seeds=new Float32Array(count*4),kinds=new Float32Array(count)
  for(let i=0;i<count;i++){
    seeds.set([rng(),rng(),rng(),rng()],i*4)
    kinds[i]=additive?(i%3===0?3:2):(i%5<3?0:1)
  }
  geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
  geo.setAttribute('kind',new T.InstancedBufferAttribute(kinds,1))
  geo.instanceCount=count
  const uniforms={time:{value:0},cam:{value:new T.Vector3()},ground:{value:0},wind:{value:new T.Vector2(.8,.35)},
    petals:{value:1},leaves:{value:1},flies:{value:0},motes:{value:0},density:{value:1},art:{value:1},sunCol:{value:new T.Color(1,.9,.7)}}
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:additive?T.AdditiveBlending:T.NormalBlending,
    vertexShader:`
      attribute vec4 seed;
      attribute float kind;
      uniform float time,ground,petals,leaves,flies,motes,density;
      uniform vec3 cam;
      uniform vec2 wind;
      varying vec2 vUv;
      varying float vKind,vAlpha,vTone;
      mat3 rotAxis(vec3 a,float r){
        float s=sin(r),c=cos(r),o=1.-c;
        return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,
                    o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,
                    o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);
      }
      void main(){
        vKind=kind;vUv=uv;vTone=seed.w;
        float on=kind<.5?petals:kind<1.5?leaves:kind<2.5?flies:motes;
        vec3 box=kind>1.5?vec3(44.,9.,44.):vec3(56.,26.,56.);
        float fall=kind<.5?.75:kind<1.5?1.15:0.;
        vec3 base=seed.xyz*box;
        float t=time*(.75+.5*seed.w);
        vec3 sway=vec3(sin(t*1.3+seed.x*40.)*1.4,sin(t*2.1+seed.y*30.)*.35,cos(t*1.1+seed.z*50.)*1.4);
        vec3 moveBy=vec3(wind.x,-fall,wind.y)*time+sway;
        if(kind>1.5)moveBy=vec3(sin(t*.37+seed.x*9.)*3.,sin(t*.6+seed.y*7.)*.8,cos(t*.31+seed.z*11.)*3.);
        vec3 anchor=vec3(cam.x,kind>1.5?ground+.4:cam.y-6.,cam.z);
        vec3 p=mod(base+moveBy-anchor+box*.5,box)-box*.5+anchor;
        if(kind>1.5)p.y=ground+.35+seed.y*(kind>2.5?7.:3.2)+sin(t*.8+seed.x*20.)*.4;
        float dist=length(p-cam);
        float edge=1.-smoothstep(box.x*.36,box.x*.5,length(p.xz-cam.xz));
        vAlpha=on*edge*step(seed.w,density)*smoothstep(.6,2.2,dist);
        float size=kind<.5?.085:kind<1.5?.13:kind<2.5?.07:.035;
        size*=.7+.6*seed.z;
        vec3 corner=vec3(position.xy*size*2.,0.);
        if(kind<1.5){
          vec3 axis=normalize(seed.zxy*2.-1.+vec3(.01));
          corner=rotAxis(axis,t*(2.+3.*seed.x)+seed.y*6.)*corner;
          gl_Position=projectionMatrix*viewMatrix*vec4(p+corner,1.);
        }else{
          vec4 mv=viewMatrix*vec4(p,1.);
          mv.xy+=position.xy*size*2.*(1.+.004*dist);
          gl_Position=projectionMatrix*mv;
          vAlpha*=kind<2.5?(.35+.65*pow(max(sin(t*2.3+seed.y*30.),0.),2.)):1.;
        }
        if(vAlpha<.003)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      uniform vec3 sunCol;
      uniform float art;
      varying vec2 vUv;
      varying float vKind,vAlpha,vTone;
      void main(){
        vec2 q=vUv-.5;
        vec3 col;float a;
        if(vKind<.5){
          // Five-petalled blossom petal with a notch.
          q.y+=.08;
          float d=length(q*vec2(1.25,.9));
          float notch=smoothstep(.06,.0,abs(q.x))*smoothstep(.22,.34,q.y);
          a=smoothstep(.42,.36,d)*(1.-notch);
          col=mix(vec3(1.,.78,.84),vec3(1.,.95,.96),vTone);
          col=mix(col,vec3(.96,.55,.66),smoothstep(.3,0.,d)*.35);
        }else if(vKind<1.5){
          float d=length(q*vec2(2.1,1.));
          a=smoothstep(.5,.42,d);
          col=mix(vec3(.95,.62,.16),vec3(.78,.2,.1),vTone);
        }else if(vKind<2.5){
          float d=length(q);
          a=pow(max(1.-d*2.,0.),2.2);
          col=vec3(.75,1.,.45)*2.4;
        }else{
          float d=length(q);
          a=pow(max(1.-d*2.,0.),3.);
          col=sunCol*1.6;
        }
        if(art>1.5&&vKind<1.5)col=mix(vec3(.18),vec3(.7,.16,.12),step(.5,vTone)*.8);
        a*=vAlpha;
        if(a<.01)discard;
        gl_FragColor=vec4(col,a);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  mesh.userData.noBake=true
  mesh.renderOrder=5
  return {mesh,uniforms}
}

/** Sky lanterns rising at night in a band around the camera. */
function skyLanterns(count:number){
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3))
  geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
  geo.setIndex([0,1,2,0,2,3])
  const seeds=new Float32Array(count*4)
  for(let i=0;i<count;i++)seeds.set([rng(),rng(),rng(),rng()],i*4)
  geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
  geo.instanceCount=count
  const uniforms={time:{value:0},cam:{value:new T.Vector3()},show:{value:0},art:{value:1}}
  const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 seed;
      uniform float time,show;
      uniform vec3 cam;
      varying vec2 vUv;
      varying float vA;
      void main(){
        vUv=uv;
        float H=150.;
        float rise=mod(seed.w*H+time*(.7+.6*seed.z),H);
        float ang=seed.x*6.2832+time*.004*(seed.y-.5);
        float rad=45.+seed.y*190.;
        vec3 p=vec3(cam.x+sin(ang)*rad+sin(time*.21+seed.z*9.)*3.,cam.y-10.+rise,cam.z+cos(ang)*rad+cos(time*.17+seed.x*7.)*3.);
        vA=show*smoothstep(0.,14.,rise)*(1.-smoothstep(H*.6,H,rise));
        vec4 mv=viewMatrix*vec4(p,1.);
        float s=(1.5+1.1*seed.z)*(1.+length(mv.xyz)*.006);
        mv.xy+=position.xy*vec2(s*1.4,s*1.8);
        gl_Position=projectionMatrix*mv;
        if(vA<.003)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      uniform float art;
      varying vec2 vUv;
      varying float vA;
      void main(){
        vec2 q=vUv-.5;
        float body=smoothstep(.2,.17,abs(q.x)*(1.+q.y*.5))*smoothstep(.32,.29,abs(q.y));
        float halo=pow(max(1.-length(q*vec2(1.,.8))*2.,0.),2.);
        vec3 c=vec3(1.,.55,.2)*(body*1.6+halo*.9)+vec3(1.,.85,.5)*body*smoothstep(.1,-.3,q.y);
        if(art>1.5)c=vec3(.75,.2,.12)*(body*1.2+halo*.4);
        gl_FragColor=vec4(c*vA,1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  mesh.userData.noBake=true
  mesh.renderOrder=6
  return {mesh,uniforms}
}

/** Large, faint mist cards drifting close to the ground at dawn, dusk and night. */
function mistCards(count:number,tex:T.Texture){
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3))
  geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
  geo.setIndex([0,1,2,0,2,3])
  const seeds=new Float32Array(count*4)
  for(let i=0;i<count;i++)seeds.set([rng(),rng(),rng(),rng()],i*4)
  geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
  geo.instanceCount=count
  const uniforms={time:{value:0},cam:{value:new T.Vector3()},ground:{value:0},amount:{value:0},tint:{value:new T.Color()},map:{value:tex}}
  const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 seed;
      uniform float time,ground,amount;
      uniform vec3 cam;
      varying vec2 vUv;
      varying float vA;
      void main(){
        vUv=uv;
        vec3 box=vec3(150.,1.,150.);
        vec3 base=seed.xyz*box+vec3(time*.6,0.,time*.25);
        vec3 p=mod(base-cam+box*.5,box)-box*.5+cam;
        p.y=ground+.6+seed.y*3.5;
        float d=length(p.xz-cam.xz);
        vA=amount*(.35+.65*seed.w)*smoothstep(8.,22.,d)*(1.-smoothstep(55.,74.,d));
        vec4 mv=viewMatrix*vec4(p,1.);
        float s=14.+seed.z*16.;
        mv.xy+=position.xy*vec2(s*2.2,s*.55);
        gl_Position=projectionMatrix*mv;
        if(vA<.002)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D map;
      uniform vec3 tint;
      varying vec2 vUv;
      varying float vA;
      void main(){
        float a=texture2D(map,vUv).a*vA;
        gl_FragColor=vec4(tint,a);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  mesh.userData.noBake=true
  mesh.renderOrder=4
  return {mesh,uniforms}
}

export type SkyState={time:number,cam:T.Vector3,ground:number,campus:boolean,quality:number,art:number}
/** Mountains, drifting petals, fireflies, ground mist and sky lanterns. */
export class Ambience{
  hills=mountains()
  petals:ReturnType<typeof drift>
  glows:ReturnType<typeof drift>
  lanterns=skyLanterns(60)
  mist:ReturnType<typeof mistCards>
  constructor(scene:T.Scene,dot:T.Texture){
    this.petals=drift(900,false)
    this.glows=drift(420,true)
    this.mist=mistCards(26,dot)
    scene.add(this.hills.group,this.petals.mesh,this.glows.mesh,this.lanterns.mesh,this.mist.mesh)
  }
  update(w:Atmosphere,s:SkyState){
    const {cam,time,ground,art}=s
    const on=art>0
    const h=this.hills.uniforms
    this.hills.group.visible=on
    this.hills.group.position.set(cam.x,0,cam.z)
    h.mist.value.copy(w.horizon).lerp(w.mist,.5)
    h.ink.value.copy(w.zenith).lerp(new T.Color(.05,.09,.1),.62-.3*w.night)
    h.rim.value.copy(w.sunCol);h.sunDir.value.copy(w.sunDir)
    h.night.value=w.night;h.art.value=art;h.time.value=time
    const day=1-w.night
    for(const d of [this.petals,this.glows]){
      const u=d.uniforms
      u.time.value=time;u.cam.value.copy(cam);u.ground.value=ground;u.art.value=art
      u.sunCol.value.copy(w.sunCol)
    }
    const dry=1-w.rain
    const pu=this.petals.uniforms
    pu.petals.value=on?dry*(s.campus?1:.55)*(.12+.88*day):0
    pu.leaves.value=on?dry*(s.campus?.8:.45):0
    pu.density.value=s.quality===0?.4:s.quality===1?.75:1
    this.petals.mesh.visible=on
    const gu=this.glows.uniforms
    gu.flies.value=on?w.night*dry*(s.campus?1:.4):0
    gu.motes.value=on?w.day*dry*.8:0
    gu.density.value=pu.density.value
    this.glows.mesh.visible=on
    const lu=this.lanterns.uniforms
    lu.time.value=time;lu.cam.value.copy(cam);lu.art.value=art
    lu.show.value=on?Math.max(0,(w.night-.45)/.55)*dry:0
    this.lanterns.mesh.visible=lu.show.value>0
    const mu=this.mist.uniforms
    mu.time.value=time;mu.cam.value.copy(cam);mu.ground.value=ground
    mu.amount.value=on?(.07+.08*(1-w.day))*(s.campus?1:.6)*(art>1.5?1.4:1):0
    mu.tint.value.copy(w.mist)
    this.mist.mesh.visible=mu.amount.value>0
  }
}
