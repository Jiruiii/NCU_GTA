import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import {singlePass} from './perf'
import {Kit, group, piece, dark, chrome, steel, ivory, type V} from './actorsKit'
import studentURL from './actors/student.glb?url&inline'
import walkerURL from './actors/walker.glb?url&inline'
import runnerURL from './actors/runner.glb?url&inline'
import {bindActions, type Motion} from './actorsMotion'
import {wearables} from './looksKit'
export type {Motion} from './actorsMotion'

type Pose = 'walk'|'ride'|'jump'
function helmet(b:Kit,coat:number,hero:boolean){
  const shell=hero?0xffefd7:coat,teal=hero?0x298f86:0x2b3444
  // Open face shell, padded earpieces, and a raised peak.
  b.loft(dark,[[.077,.136,.117,-.064],[.118,.162,.134,-.058],[.206,.17,.158,-.042]],28)
  b.loft(shell,[[.084,.14,.117,-.07],[.113,.166,.139,-.059],[.208,.176,.16,-.048],[.23,.168,.159,-.039]],28)
  b.loft(shell,[[.195,.177,.197,-.006],[.247,.175,.192,-.011],[.309,.151,.164,-.014],[.356,.104,.127,-.016],[.381,.041,.064,-.015]],28,.94)
  b.loft(dark,[[.185,.176,.191,-.005],[.202,.178,.199,-.006]],28,.89,false)
  b.loft(teal,[[.218,.178,.201,-.007],[.239,.179,.197,-.01]],28,.89,false)
  b.oval(teal,0,.206,.156,.162,.014,.084,14)
  for(const s of [-1,1]){
    b.tube(dark,[s*.108,.079,.024],[s*.046,.023,.069],.013,.011)
    b.tube(dark,[s*.154,.169,.017],[s*.177,.169,.017],.044,.043,12)
    b.tube(teal,[s*.176,.169,.017],[s*.183,.169,.017],.032,.031,12)
    b.tube(chrome,[s*.182,.169,.017],[s*.185,.169,.017],.013,.013,8)
  }
  b.tube(dark,[-.049,.024,.069],[.049,.024,.069],.011,.011)
  if(hero){
    b.box(0x314458,0,.152,-.202,.114,.052,.012,.005)
    b.text('CS3',0,.152,-.21,.035,ivory,-1)
    b.box(0xfd5a29,0,.108,-.201,.082,.012,.007)
  }
}


/** Sewn canvas laptop pack. Origin is the base of the thoracic spine. */
function backpack(b:Kit){
  b.fabric=true
  const cloth=0x2b3338, rim=0x161c21, flap=0x404a50, stitch=0x858985, pull=0xc8783e
  b.loft(rim,[[-.172,.127,.056,-.153],[-.133,.154,.089,-.155],[.122,.161,.092,-.153],[.231,.153,.085,-.142],[.266,.108,.067,-.136],[.278,.061,.041,-.134]],24,.48)
  b.loft(cloth,[[-.162,.119,.045,-.202],[-.152,.133,.062,-.202],[-.127,.148,.075,-.202],[-.101,.154,.077,-.201],[-.019,.151,.076,-.2],[.044,.155,.082,-.196],[.131,.149,.079,-.194],[.192,.144,.076,-.187],[.225,.13,.068,-.179],[.245,.111,.06,-.167],[.263,.092,.053,-.152],[.269,.044,.029,-.15]],28,.54)
  b.loft(rim,[[-.13,.098,.035,-.266],[-.093,.129,.047,-.258],[-.012,.126,.047,-.254],[.032,.091,.043,-.249]],20,.5)
  b.loft(flap,[[-.119,.084,.032,-.273],[-.108,.112,.045,-.265],[-.086,.126,.05,-.261],[-.041,.125,.052,-.26],[-.015,.119,.048,-.257],[.009,.101,.042,-.25]],24,.55)
  b.box(0x202222,0,.103,-.273,.159,.076,.013,.006)
  b.box(0xf4eee2,0,.104,-.282,.153,.069,.004)
  b.box(0x253436,0,.103,-.285,.148,.064,.004)
  b.text('NCU',0,.104,-.288,.046,0xfff9ea,-1)
  b.box(0xb45431,.061,-.065,-.311,.05,.034,.006)
  b.box(0xd7c6ad,.061,-.065,-.315,.034,.006,.003)
  b.box(0x0a1014,0,-.006,-.303,.177,.008,.006)
  for(let i=-11;i<12;i++)b.box(stitch,i*.0075,-.006,-.307,.0028,.003,.002)
  b.box(steel,-.067,-.015,-.312,.011,.033,.004)
  b.box(pull,-.067,-.039,-.313,.013,.033,.005)
  b.box(rim,0,.312,-.133,.102,.019,.021,.008)
  b.box(rim,0,.194,-.261,.216,.013,.006)
  b.box(0x616568,0,.195,-.265,.21,.002,.002)
  b.box(steel,.067,.187,-.268,.009,.028,.005)
  b.box(pull,.067,.17,-.269,.011,.027,.005)
  for(const s of [-1,1]){
    const path:V[]=[[s*.139,-.094,-.183],[s*.19,-.062,-.021],[s*.173,.04,.175],[s*.144,.141,.209],[s*.125,.237,.184],[s*.118,.305,.148],[s*.116,.348,.062],[s*.119,.318,-.052],[s*.113,.236,-.137]]
    const line=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p))).getPoints(23)
    for(let i=1;i<line.length;i++){
      const {x,y,z}=line[i-1],{x:X,y:Y,z:Z}=line[i],w=i<7?.016:.025
      b.quad(rim,[x-w,y,z],[x+w,y,z],[X+w,Y,Z],[X-w,Y,Z])
      for(const e of [-1,1]) b.tube(cloth,[x+e*w,y,z],[X+e*w,Y,Z],.005,.005,5)
    }
    b.box(flap,s*.112,.099,-.266,.019,.165,.015,.005)
    b.box(dark,s*.112,.051,-.275,.03,.035,.015,.005)
    b.box(steel,s*.112,.059,-.281,.027,.012,.011,.005)
    b.box(0x96603b,s*.112,.042,-.284,.016,.017,.009)
    b.box(steel,.16*s,.091,.199,.054,.019,.016,.005)
    b.box(dark,.16*s,.092,.209,.043,.008,.003)
    b.tube(rim,[.079*s,.24,-.139],[.047*s,.307,-.133],.014,.01)
    const side=.143*s
    b.loft(rim,[[-.137,.026,.046,-.167,side],[-.119,.037,.068,-.166,side],[-.029,.042,.072,-.164,side],[.016,.037,.071,-.164,side]],16)
    b.loft(flap,[[-.016,.043,.073,-.164,side],[.005,.04,.074,-.164,side]],16,.72,false)
    b.box(rim,side,.113,-.183,.045,.021,.149,.009)
    b.box(steel,.167*s,.112,-.21,.011,.029,.041,.003)
    b.box(dark,.174*s,.112,-.21,.005,.022,.027)
    b.tube(rim,[side,.212,-.201],[.107*s,.253,-.177],.005,.006)
    b.tube(rim,[side,-.106,-.221],[side,.213,-.201],.006,.006)
    b.box(steel,side,.20,-.219,.008,.041,.008)
    b.box(pull,side,.177,-.221,.011,.03,.01)
  }
  b.fabric=false
  b.tube(0x265459,[.149,.011,-.157],[.149,.073,-.157],.039,.039,18)
  b.tube(chrome,[.149,.072,-.157],[.149,.086,-.157],.039,.031,18)
  b.tube(rim,[.149,.086,-.157],[.149,.109,-.157],.033,.033,18)
}

const packMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.86})
packMat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 clothPosition;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nclothPosition=position;')
  s.fragmentShader='varying vec3 clothPosition;\n'+s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    vec2 thread=clothPosition.xy*2350.;
    float weave=sin(thread.x+.47*thread.y)*cos(thread.y);
    vec3 cell=floor(clothPosition*145.);
    float noise=fract(sin(dot(cell,vec3(8.185,78.233,4.164)))*43758.545);
    float wrinkle=.036*sin(102.*clothPosition.y+sin(43.*clothPosition.x)+sin(53.*clothPosition.z));
    diffuseColor.rgb*=1.+.17*weave*max(0.,1.-length(fwidth(thread))*.13)+.156*(noise-.5)+wrinkle;
  `)
}

// The three local GLBs were created for this project with MakeHuman CC0 data via Ara 3D Gen.
// Walk, run, and jump motion data from mocap.cs.cmu.edu (NSF EIA-0196217).
let base:GLTF[]|undefined
let loading:Promise<void>|undefined
export function loadActors(){
  if(!loading)loading=Promise.all([studentURL,walkerURL,runnerURL].map(url=>new GLTFLoader().loadAsync(url))).then(data=>{base=data})
  return loading
}

function attach(joint:THREE.Object3D){
  const holder=group(joint)
  joint.getWorldQuaternion(holder.quaternion).invert()
  return holder
}

function aim(joint:THREE.Object3D,child:THREE.Object3D,target:THREE.Vector3){
  const a=joint.getWorldPosition(new THREE.Vector3())
  const current=child.getWorldPosition(new THREE.Vector3()).sub(a).normalize()
  const rotation=new THREE.Quaternion().setFromUnitVectors(current,target.clone().sub(a).normalize())
  const world=joint.getWorldQuaternion(new THREE.Quaternion())
  joint.quaternion.copy(joint.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(rotation).multiply(world)
  joint.updateWorldMatrix(true,true)
}

/** Two-link IK, used just once per rig to fit the riding clip to our scooter. */
function reach(a:THREE.Object3D,b:THREE.Object3D,c:THREE.Object3D,to:V,pole:V){
  const end=new THREE.Vector3(...to),h=a.getWorldPosition(new THREE.Vector3())
  const x=b.position.length(),y=c.position.length(),axis=end.clone().sub(h)
  const d=Math.min(x+y-.00001,axis.length())
  axis.normalize()
  const normal=new THREE.Vector3(...pole).sub(h)
  normal.addScaledVector(axis,-normal.dot(axis)).normalize()
  const projection=(d*d+x*x-y*y)/(2*d)
  const mid=h.clone().addScaledVector(axis,projection).addScaledVector(normal,Math.sqrt(Math.max(0,x*x-projection*projection)))
  aim(a,b,mid)
  aim(b,c,end)
}

const palettes=[
  [4.7,.96,.55],[1,1,1],[1.8,1.1,.6],[.56,1.5,1.22],[2.3,.7,.43],
  [.41,.59,.52],[.68,1.28,2.2],[1.65,.86,1.4],[.53,1.45,1.13],[.69,.84,.83],
  [2.8,2.8,2.35],[1.64,1.17,1.05],[.55,.65,.67],[1.14,.64,.68],[.98,1.48,1.8]
]

const officer=21
function patrolCap(b:Kit){
  const navy=0x17243b,band=0x0e1828,gold=0xd5aa56
  b.loft(navy,[[.064,.093,.12,.002],[.083,.102,.13,.003],[.135,.119,.147,.007],[.146,.116,.143,.008],[.161,.074,.091,.006],[.169,.008,.012,.005]],32,.86)
  b.loft(band,[[.054,.095,.121,-.002],[.077,.103,.131,.003]],28)
  b.oval(band,0,.059,.117,.096,.008,.078,22)
  b.loft(gold,[[.075,.104,.132,.003],[.079,.105,.133,.003]],28,.92,false)
  b.oval(gold,0,.11,.146,.015,.018,.004,10)
  b.oval(navy,0,.11,.149,.012,.014,.003,10)
  for(const s of [-1,1])b.tube(gold,[0,.106,.152],[s*.009,.116,.151],.003,.002,6)
}

// Project onto bind-pose coordinates so the print follows the shirt as it folds.
let uniform:THREE.MeshStandardMaterial|undefined
function patrolUniform(m:THREE.MeshStandardMaterial){
  if(uniform)return uniform
  const c=document.createElement('canvas')
  c.width=512
  c.height=128
  const ctx=c.getContext('2d')!
  ctx.fillStyle='#111e32'
  ctx.fillRect(0,0,c.width,c.height)
  ctx.strokeStyle='#76849e'
  ctx.lineWidth=4
  ctx.strokeRect(4,4,504,120)
  ctx.fillStyle='#fcfcf3'
  ctx.font='900 122px Arial, sans-serif'
  ctx.textAlign='center'
  ctx.fillText('POLICE',256,108,483)
  const label=new THREE.CanvasTexture(c)
  label.colorSpace=THREE.SRGBColorSpace
  const mat=m.clone()
  mat.onBeforeCompile=s=>{
    s.uniforms.patrol={value:label}
    s.vertexShader='varying vec3 garment;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngarment=position;')
    s.fragmentShader='varying vec3 garment; uniform sampler2D patrol;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float shade=.38+2.3*sqrt(dot(diffuseColor.rgb,vec3(.23,.65,.12)));
      vec3 ink=garment.y>1.02?vec3(.017,.036,.078):vec3(.009,.016,.032);
      vec2 printUV=garment.z>0. ? (garment.xy-vec2(.092,1.345))/vec2(.11,.031) : (garment.xy-vec2(0.,1.374))/vec2(-.261,.066);
      if(max(abs(printUV.x),abs(printUV.y))<.5)ink=texture2D(patrol,printUV+.5).rgb;
      vec2 crest=(garment.xy-vec2(-.092,1.347))*vec2(1.,.78);
      if(garment.z>.08 && length(crest)<.015){
        if(length(crest)>.012 || abs(crest.y-.75*abs(crest.x)+.004)<.002)ink=vec3(.7,.53,.22);
      }
      diffuseColor.rgb=ink*shade;
    `)
  }
  uniform=mat
  return mat
}

function dress(mesh:THREE.SkinnedMesh,idx:number){
  const m=mesh.material as THREE.MeshStandardMaterial
  if(m.name!=='Outfit')return
  if(idx===officer){
    mesh.material=patrolUniform(m)
    return
  }
  // The rest-pose garment and denim share one atlas. Color the upper garment only.
  const mat=m.clone(),tint=palettes[idx%palettes.length]
  mesh.material=mat
  mat.onBeforeCompile=s=>{
    s.uniforms.topColor={value:new THREE.Vector3(...tint)}
    s.uniforms.outfit={value:idx===0?0:idx%2===0?1:2}
    s.vertexShader='uniform int outfit;varying float shirt;\n'+s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      bool jeans=outfit==0?(uv.x<.60&&uv.y>.55):outfit==1?(uv.x>.35&&uv.x<.714):(uv.y>.431&&uv.x<.758&&position.y<.98);
      shirt=jeans?0.:1.;
    `)
    s.fragmentShader='uniform vec3 topColor;varying float shirt;\n'+s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float redTrim=smoothstep(.005,.09,diffuseColor.r-diffuseColor.g);
      diffuseColor.rgb*=mix(vec3(.69,.68,.72),mix(topColor,vec3(.62,.67,.73),redTrim),shirt);
    `)
  }
}

function character(model:GLTF,root:THREE.Group,idx:number){
  const humanoid=clone(model.scene)
  const hero=idx===0
  const bones:Record<string,THREE.Bone>={}
  let hair:THREE.Mesh|undefined
  let skin:THREE.SkinnedMesh|undefined
  let shirt:THREE.SkinnedMesh|undefined
  // Every part of a character is skinned to the same bones with the same bind pose, but the
  // loader gives each part its own Skeleton. Share one so the bone matrices and the bone
  // texture are computed once per draw pass instead of once per part (13 for the hero, 8 for
  // pedestrians).
  let rig:THREE.SkinnedMesh|undefined
  const sameRig=(m:THREE.SkinnedMesh)=>{
    const a=m.skeleton,b=rig!.skeleton
    return m.bindMode===rig!.bindMode&&m.bindMatrix.equals(rig!.bindMatrix)&&a.bones.length===b.bones.length&&
      a.bones.every((bone,i)=>bone===b.bones[i]&&a.boneInverses[i].equals(b.boneInverses[i]))
  }
  humanoid.traverse(o=>{
    const m=o as THREE.SkinnedMesh
    if(m.isSkinnedMesh){
      if(!rig)rig=m
      else if(sameRig(m))m.skeleton=rig.skeleton
    }
    if(m.isMesh){
      // Eyes, lashes, brows, mouth and shoe trims sit inside the silhouette of a bigger part,
      // so their shadows were invisible extra draws in the shadow pass.
      m.castShadow=!/Eyes|Eyebrows|Eyelashes|Mouth|Skin details|laces|midsole|outsole/i.test((m.material as THREE.Material).name)
      m.receiveShadow=true
      m.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.92,0),1.25)
      if((m.material as THREE.Material).name==='Hair')hair=m
      if((m.material as THREE.Material).name==='Skin')skin=m
      if((m.material as THREE.Material).name==='Outfit')shirt=m
      dress(m,idx)
    }else if((o as THREE.Bone).isBone)bones[o.name]=o as THREE.Bone
  })
  singlePass(humanoid)
  humanoid.updateMatrixWorld(true)
  const actions=bindActions(bones,skin)
  if(hero)root.userData.head=bones.Head
  const cap=attach(bones.Head)
  const hat=idx===officer?piece(attach(bones.Head),'patrolCap',patrolCap,0,.014,0,packMat):null
  const shell=piece(cap,hero?'studentHelmet':'lid'+idx%4,b=>helmet(b,[0xe8dfca,0x212737,0x724238,0x35585d][idx%4],hero),0,-.073,-.018)
  shell.scale.set(.722,.731,.741)
  const wardrobe=hero&&shirt?wearables(shirt,attach(bones.Head),attach(bones.Spine2),backpack,packMat):null
  if(hero){
    piece(bones.LeftHand,'watch',b=>{
      b.tube(0x171924,[0,-.028,0],[0,-.006,0],.037,.036,20)
      b.box(steel,.034,-.017,0,.016,.039,.037,.008)
      b.box(0x1c2935,.043,-.017,0,.005,.034,.032,.002)
      b.box(ivory,.047,-.02,0,.002,.003,.015)
    })
  }
  const mixer=new THREE.AnimationMixer(humanoid)
  const action=(name:string)=>mixer.clipAction(model.animations.find(a=>a.name===name)!)
  const idle=action('Idle'),walk=action('Walk'),run=action('Run'),ride=action('Ride motorcycle')
  const jump=hero?action('Jump'):undefined
  const feet=['LeftFoot','RightFoot'].map(name=>bones[name].getWorldQuaternion(new THREE.Quaternion()))
  // Cache the fitted limb rotations so rig helpers never need world-space IK in the game loop.
  ride.play()
  mixer.update(.01)
  const hips=bones.Hips
  hips.position.set(0,.907,-.149)
  bones.Spine.rotation.x-=.194
  bones.Neck.rotation.x+=.183
  humanoid.updateMatrixWorld(true)
  for(const [i,side] of ['Left','Right'].entries()){
    const s=i===0?1:-1
    const joint=(name:string)=>bones[side+name]
    reach(joint('UpLeg'),joint('Leg'),joint('Foot'),[s*.122,.395,.127],[s*.23,.68,.61])
    const foot=joint('Foot')
    foot.quaternion.copy(foot.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(feet[i])
    reach(joint('Arm'),joint('ForeArm'),joint('Hand'),[s*.29,1.064,.38],[s*.49,.873,.018])
    const finger=joint('HandMiddle1')
    if(finger)aim(joint('Hand'),finger,new THREE.Vector3(s*.29,1.06,.451))
  }
  const fitted=Object.values(bones).map(b=>({b,q:b.quaternion.clone()}))
  const grip=(yaw:number)=>{
    for(const {b,q} of fitted)b.quaternion.copy(q)
    humanoid.updateMatrixWorld(true)
    for(const [i,side] of ['Left','Right'].entries()){
      const s=i===0?1:-1
      const coord=(z:number)=>new THREE.Vector3(s*.29,1.066,z-.54).applyAxisAngle(new THREE.Vector3(0,1,0),yaw).add(new THREE.Vector3(0,0,.54))
      const target=coord(.38)
      reach(bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'],[target.x,target.y,target.z],[s*.49,.873,.018])
      const finger=bones[side+'HandMiddle1']
      if(finger)aim(bones[side+'Hand'],finger,coord(.451))
    }
    return fitted.map(({b})=>b.quaternion.clone())
  }
  const poses=hero?[grip(-.21),grip(.21)]:null
  for(const {b,q} of fitted)b.quaternion.copy(q)
  mixer.stopAllAction()
  const idlePhase=1.879*idx
  for(const a of [idle,walk,run]){
    a.time=idlePhase%a.getClip().duration
    a.play()
  }
  if(jump){jump.play();jump.paused=true}
  const height=hero?1:.95+((idx*43)%9)*.011
  const width=hero?1:.93+((idx*23)%7)*.026
  root.add(humanoid)
  let onBike=false,air=0
  function update(speed:number,pose:Pose,t:number,dt:number,motion?:Motion){
    const seated=pose==='ride'
    actions.reset(seated)
    cap.visible=seated
    if(hat)hat.visible=!seated
    if(hair)hair.visible=!seated
    wardrobe?.ride(seated)
    humanoid.scale.set(seated?1:width,seated?1:height,seated?1:height)
    if(seated){
      if(!onBike){
        mixer.stopAllAction()
        for(const {b,q} of fitted)b.quaternion.copy(q)
        onBike=true
      }
      if(poses){
        const steer=root.userData.steer||0
        const target=poses[steer>0?1:0]
        for(let i=0;i<fitted.length;i++){
          const {b,q}=fitted[i]
          if(/Arm|Hand$/.test(b.name))b.quaternion.copy(q).slerp(target[i],Math.min(Math.abs(steer)/.21,1))
        }
      }
      hips.position.set(0,.907+Math.sin(t*49)*.001,-.149)
      bones.Head.rotation.y=Math.sin(t*1.58)*.078
      return
    }
    if(onBike){
      for(const a of [idle,walk,run])a.play()
      if(jump){jump.play();jump.paused=true}
      onBike=false
    }
    const v=Math.abs(speed)
    const moving=Math.min(1,v/.67)
    const running=Math.max(0,Math.min(1,(v-1.9)/1.45))
    const airborne=jump&&pose==='jump'
    air=airborne?air+dt:0
    const weight=airborne?0:1
    idle.setEffectiveWeight((1-moving)*weight)
    walk.setEffectiveWeight(moving*(1-running)*weight).setEffectiveTimeScale(Math.max(.43,Math.min(1.55,v/1.42)))
    run.setEffectiveWeight(moving*running*weight).setEffectiveTimeScale(Math.max(.78,Math.min(1.61,v/4.35)))
    if(jump){
      jump.setEffectiveWeight(airborne?1:0)
      if(airborne)jump.time=.793+Math.min(.66,.937*air)
    }
    mixer.update(dt)
    if(airborne)hips.position.y=.963
    actions.apply(motion,t,moving,dt)
  }
  update(0,'walk',0,0)
  return {update,wardrobe}
}

export function makePerson(variant:number) {
  const root=group()
  let animate:ReturnType<typeof character>|undefined
  let id=0,bag=0
  const init=()=>{
    animate=character(base![variant===0?0:variant===officer?1:1+variant%2],root,variant)
    animate.wardrobe?.set(id,bag)
  }
  if(base)init()
  else void loadActors().then(init)
  const update=(speed:number,pose:Pose,t:number,dt:number,motion?:Motion)=>animate?.update(speed,pose,t,dt,motion)
  const setOutfit=(outfit:number,pack:number)=>{
    if(variant!==0||id===outfit&&bag===pack)return
    id=outfit;bag=pack
    animate?.wardrobe?.set(id,bag)
  }
  return {root,update,setOutfit}
}
