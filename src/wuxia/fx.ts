import * as T from 'three'
import type {Fx,Jianghu} from './jianghu'
import {courses} from './places'
import {groundAt} from './field'

function glyph(text:string,color:string,size=128){
  const c=document.createElement('canvas')
  c.width=c.height=size
  const g=c.getContext('2d')!
  g.font='900 '+Math.round(size*.72)+'px DFKai-SB,BiauKai,KaiTi,"Microsoft JhengHei",serif'
  g.textAlign='center';g.textBaseline='middle'
  g.shadowColor=color;g.shadowBlur=size*.12
  g.fillStyle=color;g.fillText(text,size/2,size/2+size*.04)
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  return t
}

/** Rolled scroll with dark rollers and a red cord; origin at its centre. */
function scrollModel(){
  const g=new T.Group()
  const paper=new T.MeshLambertMaterial({color:0xf1e3c2,emissive:0x5a4520})
  const wood=new T.MeshLambertMaterial({color:0x3a2117})
  const cord=new T.MeshBasicMaterial({color:0xc62a1d})
  const roll=new T.Mesh(new T.CylinderGeometry(.085,.085,.5,14).rotateZ(Math.PI/2),paper)
  g.add(roll)
  for(const s of [-1,1]){
    const end=new T.Mesh(new T.CylinderGeometry(.045,.045,.12,8).rotateZ(Math.PI/2),wood)
    end.position.x=s*.3;g.add(end)
  }
  const tie=new T.Mesh(new T.TorusGeometry(.09,.012,6,16).rotateY(Math.PI/2),cord)
  g.add(tie)
  return g
}

type Puff={pos:T.Vector3,vel:T.Vector3,life:number,max:number,size:number,grow:number,color:T.Color,alpha:number}
type Wave={mesh:T.Mesh,life:number,max:number,size:number,spin:number}

/** Markers for scrolls, look-outs and trial rings, martial-arts effects and the hero's sash. */
export class Effects{
  group=new T.Group()
  scrolls:T.Group[]=[]
  vistas:T.Group[]=[]
  starts:T.Group[]=[]
  rings:T.Mesh[]=[]
  puffs:Puff[]=[]
  waves:Wave[]=[]
  blades:T.Mesh[]=[]
  seals:T.Sprite[]=[]
  puffMesh:T.InstancedMesh
  puffColor:T.InstancedBufferAttribute
  beamMat:T.ShaderMaterial
  sash:T.Mesh
  sashPts:T.Vector3[]=[]
  sashOld:T.Vector3[]=[]
  dummy=new T.Object3D()
  constructor(scene:T.Scene,public j:Jianghu,readonly dot:T.Texture){
    this.beamMat=new T.ShaderMaterial({
      uniforms:{color:{value:new T.Color(1,.8,.4)},time:{value:0}},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform vec3 color;uniform float time;varying vec2 vUv;
        void main(){
          float a=(1.-vUv.y)*(1.-vUv.y)*.55*(.8+.2*sin(time*3.+vUv.y*20.));
          gl_FragColor=vec4(color*a,1.);
          #include <colorspace_fragment>
        }`
    })
    const beamGeo=new T.CylinderGeometry(.35,.6,40,10,1,true).translate(0,20,0)
    const halo=new T.SpriteMaterial({map:dot,color:0xffd27a,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
    j.scrollSpots.forEach(()=>{
      const g=new T.Group()
      const s=scrollModel();s.name='scroll'
      const sprite=new T.Sprite(halo);sprite.scale.setScalar(2.4)
      const beam=new T.Mesh(beamGeo,this.beamMat)
      beam.position.y=-1.1
      g.add(s,sprite,beam)
      this.scrolls.push(g);this.group.add(g)
    })
    const jade=new T.MeshBasicMaterial({color:0x7fe0c0,transparent:true,opacity:.75,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
    const jadeBeam=this.beamMat.clone();jadeBeam.uniforms.color.value=new T.Color(.45,1,.8)
    j.vistaSpots.forEach(()=>{
      const g=new T.Group()
      const ring=new T.Mesh(new T.RingGeometry(1.1,1.3,48).rotateX(-Math.PI/2),jade)
      ring.position.y=.06
      const petals=new T.Mesh(new T.RingGeometry(.4,1.05,8,1).rotateX(-Math.PI/2),jade)
      petals.position.y=.05
      const sprite=new T.Sprite(new T.SpriteMaterial({map:glyph('觀','#bff5e0'),transparent:true,depthWrite:false}))
      sprite.position.y=2.2;sprite.scale.setScalar(1.1)
      const beam=new T.Mesh(beamGeo,jadeBeam)
      g.add(ring,petals,sprite,beam)
      this.vistas.push(g);this.group.add(g)
    })
    const gold=new T.MeshBasicMaterial({color:0xffc865,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
    courses.forEach(c=>{
      const g=new T.Group()
      const ring=new T.Mesh(new T.RingGeometry(1.6,1.85,48).rotateX(-Math.PI/2),gold)
      ring.position.y=.07
      const sprite=new T.Sprite(new T.SpriteMaterial({map:glyph('燕','#ffe1a0'),transparent:true,depthWrite:false}))
      sprite.position.y=2.4;sprite.scale.setScalar(1.2)
      const beam=new T.Mesh(beamGeo,this.beamMat)
      g.add(ring,sprite,beam)
      g.position.set(c.start.x,groundAt(c.start),c.start.z)
      this.starts.push(g);this.group.add(g)
    })
    for(let i=0;i<2;i++){
      const ring=new T.Mesh(new T.TorusGeometry(2.4,.11,8,56),new T.MeshBasicMaterial({color:i?0x9fdcff:0xffcf6a,transparent:true,opacity:i?.45:.95,blending:T.AdditiveBlending,depthWrite:false}))
      ring.visible=false
      this.rings.push(ring);this.group.add(ring)
    }
    // Soft puffs for dust, cloud steps and splashes.
    const puffGeo=new T.PlaneGeometry(1,1)
    this.puffMesh=new T.InstancedMesh(puffGeo,new T.MeshBasicMaterial({map:dot,transparent:true,depthWrite:false,vertexColors:false}),160)
    this.puffColor=new T.InstancedBufferAttribute(new Float32Array(160*3),3)
    this.puffMesh.instanceColor=this.puffColor
    this.puffMesh.count=0
    this.puffMesh.frustumCulled=false
    ;(this.puffMesh.material as T.MeshBasicMaterial).onBeforeCompile=s=>{
      s.vertexShader='attribute float fade;varying float vFade;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFade=fade;')
      s.fragmentShader='varying float vFade;\n'+s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=vFade;\n#include <opaque_fragment>')
    }
    puffGeo.setAttribute('fade',new T.InstancedBufferAttribute(new Float32Array(160),1))
    for(let i=0;i<10;i++){
      const mesh=new T.Mesh(new T.RingGeometry(.82,1,64),new T.MeshBasicMaterial({color:0xffe2a8,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}))
      mesh.visible=false
      this.waves.push({mesh,life:0,max:1,size:1,spin:0});this.group.add(mesh)
    }
    const arc=new T.RingGeometry(1.25,1.7,40,1,Math.PI*.18,Math.PI*.64)
    for(let i=0;i<4;i++){
      const mesh=new T.Mesh(arc,new T.MeshBasicMaterial({color:0xcff6ff,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}))
      mesh.visible=false
      this.blades.push(mesh);this.group.add(mesh)
    }
    const seal=new T.SpriteMaterial({map:glyph('定','#ffd76a'),transparent:true,depthWrite:false})
    for(let i=0;i<16;i++){
      const s=new T.Sprite(seal);s.visible=false;s.scale.setScalar(.8)
      this.seals.push(s);this.group.add(s)
    }
    // A long red sash that trails from the hero's shoulders.
    const n=10
    for(let i=0;i<n*2;i++){this.sashPts.push(new T.Vector3());this.sashOld.push(new T.Vector3())}
    const sashGeo=new T.BufferGeometry()
    sashGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(n*2*2*3),3))
    const idx:number[]=[]
    for(let r=0;r<2;r++)for(let i=0;i<n-1;i++){
      const a=(r*n+i)*2
      idx.push(a,a+1,a+3,a,a+3,a+2)
    }
    sashGeo.setIndex(idx)
    const sashCol=new Float32Array(n*2*2*3)
    for(let r=0;r<2;r++)for(let i=0;i<n;i++)for(let k=0;k<2;k++){
      const c=new T.Color(0xb3241a).lerp(new T.Color(0xe0553a),i/n)
      sashCol.set([c.r,c.g,c.b],((r*n+i)*2+k)*3)
    }
    sashGeo.setAttribute('color',new T.BufferAttribute(sashCol,3))
    this.sash=new T.Mesh(sashGeo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
    this.sash.frustumCulled=false
    this.sash.castShadow=true
    this.group.add(this.sash,this.puffMesh)
    this.group.traverse(o=>o.userData.noBake=true)
    scene.add(this.group)
  }
  puff(at:T.Vector3,vel:T.Vector3,size:number,grow:number,life:number,color:number,alpha=.55){
    if(this.puffs.length>=160)this.puffs.shift()
    this.puffs.push({pos:at.clone(),vel,life,max:life,size,grow,color:new T.Color(color),alpha})
  }
  wave(at:T.Vector3,normal:T.Vector3,size:number,life:number,color:number,spin=0){
    const w=this.waves.find(w=>w.life<=0)??this.waves[0]
    w.mesh.position.copy(at)
    w.mesh.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal)
    ;(w.mesh.material as T.MeshBasicMaterial).color.setHex(color)
    w.life=w.max=life;w.size=size;w.spin=spin;w.mesh.visible=true
  }
  spawn(f:Fx,art:number){
    const at=new T.Vector3(f.x,f.y,f.z),up=new T.Vector3(0,1,0)
    const fwd=new T.Vector3(Math.sin(f.yaw),0,Math.cos(f.yaw))
    const cloud=art>1.5?0x2a2a2a:0xfff6e6
    const r=()=>Math.random()-.5
    switch(f.kind){
      case 'soar':case 'vault':
        for(let i=0;i<10;i++){
          const a=i/10*Math.PI*2
          this.puff(at.clone().add(new T.Vector3(Math.cos(a)*.3,.05,Math.sin(a)*.3)),new T.Vector3(Math.cos(a)*2.2,-.3,Math.sin(a)*2.2),.5,1.6,.7,cloud,.5)
        }
        this.wave(at.clone().add(new T.Vector3(0,.05,0)),up,1.6,.45,art>1.5?0x333333:0xfff2d0)
        break
      case 'land':
        for(let i=0;i<12;i++)this.puff(at.clone().add(new T.Vector3(r()*.6,.1,r()*.6)),new T.Vector3(r()*3.2,.4+Math.random()*.6,r()*3.2),.55,1.8,.9,0xd8cdb8,.45)
        break
      case 'dash':
        for(let i=0;i<8;i++)this.puff(at.clone().add(new T.Vector3(r()*.4,.8+Math.random()*.6,r()*.4)).addScaledVector(fwd,-i*.35),fwd.clone().multiplyScalar(-1.5),.45,1.2,.45,cloud,.4)
        break
      case 'wall':
        for(let i=0;i<6;i++)this.puff(at.clone().add(new T.Vector3(r()*.5,.2,r()*.5)),new T.Vector3(r(),.8,r()),.4,1.2,.6,0xd8cdb8,.4)
        break
      case 'splash':
        for(let i=0;i<5;i++)this.puff(at.clone().add(new T.Vector3(r()*.4,.05,r()*.4)),new T.Vector3(r()*1.5,1.6+Math.random(),r()*1.5),.28,.9,.5,0xdff4ff,.55)
        this.wave(at.clone().add(new T.Vector3(0,.03,0)),up,1.3,.8,0xbfe8ff)
        break
      case 'palm':{
        this.wave(at.clone(),fwd,2.6,.5,art>1.5?0x202020:0xfff0c8,1)
        this.wave(at.clone().addScaledVector(fwd,1.5),fwd,4.2,.65,art>1.5?0x444444:0xffd38a,1)
        for(let i=0;i<26;i++){
          const v=fwd.clone().multiplyScalar(6+Math.random()*6).add(new T.Vector3(r()*5,r()*2.5,r()*5))
          this.puff(at.clone().add(new T.Vector3(r()*.6,r()*.6,r()*.6)),v,.22,.6,.7,i%3?0xffc9d6:cloud,.75)
        }
        break
      }
      case 'seal':
        this.wave(at.clone().add(new T.Vector3(0,.08,0)),up,11,1.1,art>1.5?0x8a1d14:0xffcf5a,2)
        this.wave(at.clone().add(new T.Vector3(0,.1,0)),up,6,.8,0xfff0b0,-2)
        break
      case 'zen':
        this.wave(at.clone().add(new T.Vector3(0,.06,0)),up,2.4,1.4,0xbff5e0,.5)
        break
      case 'scroll':
        this.wave(at.clone(),up,3,1,0xffd37a,1)
        for(let i=0;i<24;i++)this.puff(at.clone(),new T.Vector3(r()*4,Math.random()*4,r()*4),.25,.4,1.1,0xffe6a8,.9)
        break
      case 'vista':
        this.wave(at.clone().add(new T.Vector3(0,.08,0)),up,7,2.4,0xbff5e0,.3)
        break
      case 'ring':
        this.wave(at.clone(),new T.Vector3(1,0,0),3.4,.6,0xffd27a,0)
        break
      case 'lantern':
        this.release(at)
        break
      case 'sword':break
    }
  }
  /** A lantern released by the player drifts up for a minute. */
  lanternsUp:{mesh:T.Group,t:number}[]=[]
  release(at:T.Vector3){
    const g=new T.Group()
    const body=new T.Mesh(new T.CylinderGeometry(.32,.24,.72,10,1,true),new T.MeshBasicMaterial({color:0xffb070,side:T.DoubleSide,transparent:true,opacity:.95}))
    const glow=new T.Sprite(new T.SpriteMaterial({map:this.dot,color:0xff9a40,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    glow.scale.setScalar(2.6)
    g.add(body,glow);g.position.copy(at)
    this.group.add(g)
    this.lanternsUp.push({mesh:g,t:0})
  }
  update(dt:number,t:number,art:number,camera:T.Camera,hero:T.Object3D,showSash:boolean,people:(o:object)=>T.Vector3|null){
    const j=this.j,d=j.data
    this.beamMat.uniforms.time.value=t
    for(const f of j.fx.splice(0))this.spawn(f,art)
    // Scrolls spin and bob above their roofs.
    j.scrollSpots.forEach((s,i)=>{
      const g=this.scrolls[i]
      g.visible=!d.scrolls.includes(i)&&j.ready
      if(!g.visible)return
      g.position.set(s.x,s.y+Math.sin(t*2+i)*.12,s.z)
      const roll=g.getObjectByName('scroll')!
      roll.rotation.set(.3,t*1.4+i,Math.sin(t+i)*.2)
    })
    j.vistaSpots.forEach((v,i)=>{
      const g=this.vistas[i]
      g.visible=j.ready
      g.position.set(v.x,v.y,v.z)
      const seen=d.vistas.includes(i)
      g.children[3].visible=!seen
      g.children[2].visible=Math.hypot(v.x-j.g.hero.x,v.z-j.g.hero.z)>5
      g.children[2].position.y=2.1+Math.sin(t*1.6+i)*.12
      g.rotation.y=t*.3
    })
    this.starts.forEach((g,i)=>{
      g.visible=j.ready&&!j.trial
      g.position.y=groundAt(courses[i].start)
      g.children[1].position.y=2.3+Math.sin(t*1.8+i)*.12
    })
    const next=j.nextRings
    this.rings.forEach((m,i)=>{
      const r=next[i]
      m.visible=!!r
      if(!r)return
      m.position.set(r.x,r.y,r.z)
      const after=next[i+1]??r
      m.lookAt(after===r?new T.Vector3(r.x,r.y,r.z+1):new T.Vector3(after.x,after.y,after.z))
      m.rotation.z+=t*.6
      const s=1+.06*Math.sin(t*4)
      m.scale.setScalar(s)
    })
    // Sword qi crescents.
    this.blades.forEach((m,i)=>{
      const b=j.blades[i]
      m.visible=!!b
      if(!b)return
      m.position.set(b.x,b.y,b.z)
      m.rotation.set(0,b.yaw,0)
      m.rotateX(-Math.PI/2)
      m.rotateZ(Math.PI/2)
      const k=1+b.run/18
      m.scale.set(k,k,k)
      ;(m.material as T.MeshBasicMaterial).opacity=Math.max(0,1-b.run/34)
      ;(m.material as T.MeshBasicMaterial).color.setHex(art>1.5?0x2b2b2b:0xd9f6ff)
      if(Math.random()<.6)this.puff(m.position.clone(),new T.Vector3(0,.3,0),.35,1,.35,art>1.5?0x333333:0xd9f6ff,.5)
    })
    let k=0
    for(const who of j.sealed.keys()){
      if(k>=this.seals.length)break
      const p=people(who)
      if(!p)continue
      const s=this.seals[k++]
      s.visible=true
      s.position.set(p.x,p.y+2.25+Math.sin(t*3+k)*.08,p.z)
    }
    for(;k<this.seals.length;k++)this.seals[k].visible=false
    for(const w of this.waves){
      if(w.life<=0){w.mesh.visible=false;continue}
      w.life-=dt
      const p=1-w.life/w.max
      w.mesh.scale.setScalar(w.size*(.2+.8*Math.sqrt(p)))
      w.mesh.rotateZ(w.spin*dt)
      ;(w.mesh.material as T.MeshBasicMaterial).opacity=(1-p)*.9
    }
    for(const l of this.lanternsUp.slice()){
      l.t+=dt
      l.mesh.position.y+=dt*(.9+Math.min(l.t,4)*.15)
      l.mesh.position.x+=Math.sin(l.t*.7)*dt*.4
      if(l.t>70){this.group.remove(l.mesh);this.lanternsUp.splice(this.lanternsUp.indexOf(l),1)}
    }
    // Puffs: billboards facing the camera.
    const fade=this.puffMesh.geometry.getAttribute('fade') as T.InstancedBufferAttribute
    let n=0
    for(let i=this.puffs.length-1;i>=0;i--){
      const p=this.puffs[i]
      p.life-=dt
      if(p.life<=0){this.puffs.splice(i,1);continue}
      p.pos.addScaledVector(p.vel,dt)
      p.vel.multiplyScalar(Math.exp(-dt*2.6))
      const age=1-p.life/p.max
      this.dummy.position.copy(p.pos)
      this.dummy.quaternion.copy(camera.quaternion)
      this.dummy.scale.setScalar(p.size*(1+p.grow*age))
      this.dummy.updateMatrix()
      this.puffMesh.setMatrixAt(n,this.dummy.matrix)
      this.puffColor.setXYZ(n,p.color.r,p.color.g,p.color.b)
      fade.setX(n,p.alpha*(1-age)*Math.min(1,age*6))
      n++
    }
    this.puffMesh.count=n
    this.puffMesh.instanceMatrix.needsUpdate=true
    this.puffColor.needsUpdate=true;fade.needsUpdate=true
    this.updateSash(dt,t,hero,showSash)
  }
  private sashReady=false
  private sashLast=new T.Vector3()
  updateSash(dt:number,t:number,hero:T.Object3D,show:boolean){
    this.sash.visible=show
    if(!show){this.sashReady=false;return}
    const neck=hero.getObjectByName('Neck')??hero.getObjectByName('Spine2')
    if(!neck)return
    hero.updateMatrixWorld()
    const base=neck.getWorldPosition(new T.Vector3())
    // Teleports and long frames restart the cloth instead of stretching it.
    if(base.distanceTo(this.sashLast)>2.5||dt>.2)this.sashReady=false
    this.sashLast.copy(base)
    dt=Math.min(dt,1/30)
    const q=hero.getWorldQuaternion(new T.Quaternion())
    const back=new T.Vector3(0,0,-1).applyQuaternion(q),right=new T.Vector3(1,0,0).applyQuaternion(q)
    const n=this.sashPts.length/2,seg=.105,wind=new T.Vector3(Math.sin(t*.7)*.6+.9,0,Math.cos(t*.5)*.5+.3)
    for(let r=0;r<2;r++){
      const anchor=base.clone().addScaledVector(back,.13).addScaledVector(right,(r?-1:1)*.07).add(new T.Vector3(0,-.12,0))
      for(let i=0;i<n;i++){
        const k=r*n+i,p=this.sashPts[k],o=this.sashOld[k]
        if(!this.sashReady){p.copy(anchor).addScaledVector(back,i*seg*.6).add(new T.Vector3(0,-i*seg*.8,0));o.copy(p);continue}
        if(i===0){p.copy(anchor);o.copy(anchor);continue}
        const v=p.clone().sub(o).multiplyScalar(.965)
        o.copy(p)
        p.add(v).add(new T.Vector3(0,-6.5*dt*dt,0)).addScaledVector(wind,dt*dt*(2+Math.sin(t*3+i)*.8))
      }
      for(let it=0;it<4;it++)for(let i=1;i<n;i++){
        const a=this.sashPts[r*n+i-1],b=this.sashPts[r*n+i]
        const d=b.clone().sub(a),l=d.length()||1
        const fix=d.multiplyScalar((l-seg)/l)
        if(i===1)b.sub(fix)
        else{a.addScaledVector(fix,.5);b.addScaledVector(fix,-.5)}
        // Keep the cloth behind the back.
        const rel=b.clone().sub(base)
        const ahead=rel.dot(back)
        if(ahead<.08)b.addScaledVector(back,.08-ahead)
      }
    }
    this.sashReady=true
    const pos=this.sash.geometry.getAttribute('position') as T.BufferAttribute
    for(let r=0;r<2;r++)for(let i=0;i<n;i++){
      const p=this.sashPts[r*n+i],w=.045*(1-i/n*.35)
      const k=(r*n+i)*2
      pos.setXYZ(k,p.x+right.x*w,p.y+right.y*w,p.z+right.z*w)
      pos.setXYZ(k+1,p.x-right.x*w,p.y-right.y*w,p.z-right.z*w)
    }
    pos.needsUpdate=true
    this.sash.geometry.computeVertexNormals()
    this.sash.geometry.computeBoundingSphere()
  }
}
