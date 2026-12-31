import * as T from 'three'
export type Motion = {
  kind:'left'|'right'|'heavy'|'hit'|'down'|'guard'|'yield'|'take'|'palm'|'slash'|'glide'|'soar'|'zen'|'dash'
  phase:number
}

type Triple=[number,number,number]
type Rig=Record<string,T.Bone>
type Stance={
  // Root displacement, trunk pitch/yaw/roll, and where the two wrists go.
  hips:Triple, turn:Triple, left:Triple, right:Triple
  feet?: [Triple, Triple], arms?: [Triple,Triple]
  look?:number, headTurn?:number, fist?:number, palms?:boolean, toe?:number, knees?:[Triple,Triple]
}
type Frame={hips:T.Vector3, rot:T.Quaternion[],fist:number}
const xAxis=new T.Vector3(1,0,0)
const yAxis=new T.Vector3(0,1,0)
const k=new T.Quaternion()
const axis=(v:T.Vector3,r:number)=>new T.Quaternion().setFromAxisAngle(v,r)
const vec=(v:Triple)=>new T.Vector3(...v)
const world=(b:T.Bone)=>b.getWorldQuaternion(new T.Quaternion())
const place=(b:T.Bone)=>b.getWorldPosition(new T.Vector3())
function orient(b:T.Bone,q:T.Quaternion){
  b.quaternion.copy(b.parent!.getWorldQuaternion(k).invert()).multiply(q)
  b.updateWorldMatrix(false,false)
}
function basis(x:T.Vector3,y:T.Vector3){
  const z=x.clone().cross(y).normalize()
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z))
}
// Fold both links in the same plane, so twists stay continuous as the hand moves.
function solve(a:T.Bone,b:T.Bone,c:T.Bone,target:T.Vector3,pole:T.Vector3,leg=false){
  const from=place(a)
  const dir=target.clone().sub(from)
  const l1=b.position.length(),l2=c.position.length()
  const d=T.MathUtils.clamp(dir.length(),Math.abs(l1-l2)+.001,l1+l2-.00025)
  dir.normalize()
  const normal=pole.sub(from)
  normal.addScaledVector(dir,-normal.dot(dir)).normalize()
  const proj=(d*d+l1*l1-l2*l2)*.5/d
  const joint=from.clone().addScaledVector(dir,proj).addScaledVector(normal,Math.sqrt(Math.max(0,l1*l1-proj*proj)))
  const upper=joint.clone().sub(from).normalize()
  const lower=from.addScaledVector(dir,d).sub(joint).normalize()
  const x=upper.clone().cross(lower).normalize().multiplyScalar(leg?-1:1)
  orient(a,basis(x,upper))
  orient(b,basis(x,lower))
  return lower
}

const stances:Record<string,Stance>={
  ready:{hips:[0,-.045,0],turn:[.09,-.16,.02],left:[.171,1.395,.31],right:[-.15,1.375,.27],fist:1,look:.05},
  rest:{hips:[0,-.052,0],turn:[.10,-.15,.019],left:[.171,1.37,.31],right:[-.15,1.354,.27],fist:1,look:.065},
  duck:{hips:[-.037,-.09,-.035],turn:[.15,-.35,.093],left:[.21,1.267,.32],right:[-.165,1.345,.215],look:.12,fist:1},
  leftBack:{hips:[-.026,-.066,-.013],turn:[.08,.12,.042],left:[.214,1.321,.207],right:[-.123,1.433,.315],fist:1},
  rightBack:{hips:[.026,-.064,-.022],turn:[.09,-.313,-.062],left:[.132,1.4,.301],right:[-.235,1.302,.177],fist:1},
  left:{hips:[.007,-.042,.083],turn:[.257,-.53,-.036],left:[.037,1.427,.881],right:[-.185,1.305,.274],fist:1,look:.04},
  right:{hips:[-.009,-.06,.073],turn:[.25,.555,.026],left:[.145,1.337,.259],right:[-.027,1.395,.873],fist:1,look:.03},
  swing:{hips:[.051,-.115,-.089],turn:[.191,-.632,-.156],left:[.114,1.332,.36],right:[-.444,1.292,-.053],fist:1,look:.1},
  heavy:{hips:[-.027,-.069,.131],turn:[.377,.683,.15],left:[.256,1.243,.199],right:[.127,1.322,.965],fist:1,look:.09,
    feet:[[.21,0,.269],[-.207,.072,-.101]],toe:.18},
  follow:{hips:[-.059,-.098,.07],turn:[.291,.71,.132],left:[.251,1.266,.13],right:[.287,1.22,.565],fist:1,look:.117},
  flinch:{hips:[-.017,-.066,-.038],turn:[-.192,.324,-.134],left:[.313,1.192,.224],right:[-.362,1.075,.158],look:-.35,headTurn:.395},
  wince:{hips:[-.048,-.111,-.061],turn:[.305,.127,.185],left:[.241,1.197,.407],right:[-.102,1.189,.426],look:.429,headTurn:.22},
  surrender:{hips:[.012,-.047,-.052],turn:[-.064,-.09,.016],left:[.341,1.66,.166],right:[-.36,1.594,.18],palms:true,
    arms:[[.507,1.145,.002],[-.523,1.117,-.039]],look:.102},
  tremble:{hips:[.008,-.06,-.053],turn:[-.072,-.072,-.013],left:[.349,1.633,.18],right:[-.328,1.651,.195],palms:true,
    arms:[[.512,1.145,.03],[-.494,1.089,-.039]],look:.038},
  grab:{hips:[.024,-.102,.046],turn:[.343,.33,.069],left:[.255,1.013,.47],right:[-.076,1.04,.795],look:.48,fist:.07},
  pull:{hips:[-.011,-.078,.019],turn:[.212,-.105,-.084],left:[.14,1.135,.4],right:[-.031,1.123,.412],look:.432,fist:.7},
  buckle:{hips:[.034,-.229,-.113],turn:[.344,.17,-.101],left:[.393,.991,.329],right:[-.21,.935,.415],look:.66,fist:.28},
  stoop:{hips:[.042,-.373,-.093],turn:[.513,.027,-.063],left:[.346,.731,.437],right:[-.258,.716,.402],look:.79,fist:.16,
    feet:[[.185,.094,-.103],[-.189,.085,-.312]],toe:.394},
  kneel:{hips:[.045,-.491,-.091],turn:[.619,-.136,-.036],left:[.283,.42,.539],right:[-.309,.447,.444],look:.924,
    feet:[[.185,.109,-.406],[-.187,.108,-.398]],toe:.68},
  collapse:{hips:[.027,-.646,-.086],turn:[1.453,-.12,.054],left:[.25,.084,.445],right:[-.169,.082,.421],look:1.737,
    feet:[[.16,.11,-.161],[-.129,.11,-.165]],arms:[[.461,.255,.329],[-.377,.226,.284]],toe:.85,fist:.1},
  breathe:{hips:[.029,-.64,-.088],turn:[1.435,-.13,.063],left:[.25,.084,.445],right:[-.168,.082,.421],look:1.71,
    feet:[[.16,.11,-.161],[-.129,.11,-.165]],arms:[[.461,.255,.329],[-.377,.226,.284]],toe:.85,fist:.097},
  rise:{hips:[.015,-.373,-.084],turn:[.437,-.142,.035],left:[.293,.707,.381],right:[-.209,.694,.352],look:.757,
    feet:[[.205,.024,.195],[-.181,.077,-.284]],toe:.29},
  steady:{hips:[.008,-.183,-.044],turn:[.261,-.153,.031],left:[.221,.975,.352],right:[-.164,.931,.32],look:.422,
    feet:[[.197,.025,.178],[-.18,.031,-.21]],toe:.064},
  // Martial arts and light-body poses.
  palmDraw:{hips:[-.01,-.1,-.05],turn:[.04,-.42,.02],left:[.3,1.06,.06],right:[-.27,1.02,.02],palms:true,
    arms:[[.52,1.0,-.2],[-.5,1.0,-.22]],feet:[[.24,0,.2],[-.24,.02,-.22]],look:.02},
  palmPush:{hips:[.0,-.15,.09],turn:[.13,.08,0],left:[.15,1.33,.82],right:[-.15,1.31,.8],palms:true,
    arms:[[.42,1.12,.25],[-.42,1.1,.25]],feet:[[.26,0,.36],[-.25,0,-.34]],toe:.1,look:.02},
  slashUp:{hips:[0,-.07,0],turn:[.02,.62,.06],left:[.32,1.24,.24],right:[-.42,1.78,-.18],fist:.7,
    arms:[[.48,1.0,.0],[-.62,1.5,.1]],look:.05},
  slashCut:{hips:[.02,-.16,.11],turn:[.22,-.78,-.1],left:[.44,1.36,-.08],right:[.42,1.04,.74],fist:.7,
    arms:[[.6,1.2,-.2],[-.1,1.2,.5]],feet:[[.24,0,.34],[-.26,.04,-.3]],toe:.15,look:.08},
  glide:{hips:[0,-.02,-.02],turn:[.1,0,0],left:[.8,1.4,-.1],right:[-.8,1.4,-.1],
    arms:[[.5,1.6,-.25],[-.5,1.6,-.25]],feet:[[.11,.2,-.3],[-.1,.08,-.42]],toe:.6,look:-.35},
  soar:{hips:[0,.03,0],turn:[-.12,0,0],left:[.44,1.62,.16],right:[-.44,1.62,.16],
    arms:[[.6,1.3,.0],[-.6,1.3,.0]],feet:[[.16,.44,.26],[-.15,.3,-.06]],toe:.45,look:.15},
  dash:{hips:[0,-.1,.02],turn:[.42,0,0],left:[.34,1.02,-.42],right:[-.34,1.02,-.42],
    arms:[[.45,1.2,-.1],[-.45,1.2,-.1]],feet:[[.15,.12,.42],[-.15,.22,-.46]],toe:.4,look:-.3},
  zen:{hips:[0,-.6,-.03],turn:[.03,0,0],left:[.2,.58,.25],right:[-.2,.58,.25],palms:true,
    arms:[[.4,.9,.1],[-.4,.9,.1]],feet:[[-.15,.09,.2],[.15,.09,.14]],knees:[[.55,.32,.32],[-.55,.32,.32]],look:.1},
  zenB:{hips:[0,-.595,-.03],turn:[-.01,0,0],left:[.2,.6,.24],right:[-.2,.6,.24],palms:true,
    arms:[[.4,.9,.1],[-.4,.9,.1]],feet:[[-.15,.09,.2],[.15,.09,.14]],knees:[[.55,.32,.32],[-.55,.32,.32]],look:.06},
}

// Each body template is fitted once before attachment to an actor's world transform.
function library(bones:Rig,names:string[]){
  const {Hips:hips}=bones
  const standing=hips.position.clone()
  const ankle=place(bones.LeftFoot).y
  const size=standing.y/.973
  const footQ=[world(bones.LeftFoot),world(bones.RightFoot)]
  const neutral=names.map(n=>bones[n].quaternion.clone())
  const reset=()=>{
    hips.position.copy(standing)
    for(let i=0;i<names.length;i++)bones[names[i]].quaternion.copy(neutral[i])
  }
  const poses:Record<string,Frame>={}
  for(const [id,s] of Object.entries(stances)){
    reset()
    const [pitch,yaw,roll]=s.turn
    hips.position.addScaledVector(vec(s.hips),size)
    const torso=(joint:T.Bone,r:number)=>{
      const delta=new T.Quaternion().setFromEuler(new T.Euler(r*pitch,r*yaw,r*roll,'YXZ'))
      joint.quaternion.premultiply(delta)
    }
    torso(hips,.27)
    torso(bones.Spine,.21)
    torso(bones.Spine1,.24)
    torso(bones.Spine2,.28)
    const headYaw=s.headTurn??yaw*.16
    const headPitch=s.look??pitch*.41
    const counter=new T.Quaternion().setFromEuler(new T.Euler((headPitch-pitch)*.5,(headYaw-yaw)*.5,-roll*.27,'YXZ'))
    bones.Neck.quaternion.premultiply(counter)
    bones.Head.quaternion.premultiply(counter)
    hips.updateWorldMatrix(true,true)
    const collapsed=id==='collapse'||id==='breathe'
    for(let i=0;i<2;i++){
      const side=i?'Right':'Left',sign=i?-1:1
      const b=(n:string)=>bones[side+n]
      const wrist=vec(i?s.right:s.left).multiplyScalar(size)
      const pole=vec(s.arms?.[i]??[sign*.433,1.018,.056]).multiplyScalar(size)
      const dir=solve(b('Arm'),b('ForeArm'),b('Hand'),wrist,pole)
      if(s.palms){
        const up=new T.Vector3(sign*.043,1,.038).normalize()
        const q=basis(new T.Vector3(0,0,sign),up)
        orient(b('Hand'),q)
      }else if(collapsed){
        orient(b('Hand'),basis(new T.Vector3(0,-sign,0),new T.Vector3(-sign*.352,-.353,.865).normalize()))
      }else{
        // Keep the hand aligned with the end of the forearm.
        const grip=new T.Quaternion().setFromAxisAngle(dir,sign*.071)
        orient(b('Hand'),grip.multiply(world(b('ForeArm'))))
      }
      if(b('HandMiddle1')){
        for(const finger of ['Index','Middle','Ring','Pinky'])for(let j=1;j<=3;j++){
          const joint=b('Hand'+finger+j)
          const angle=(s.fist||0)*[0,1.18,1.23,.99][j]
          joint.rotateZ(-sign*angle)
        }
        if(s.fist){
          const palm=world(b('Hand'))
          const thumb:Triple[]=[[sign*.025,.013,.018],[sign*.024,.028,-.013],[sign*.004,.013,-.027]]
          for(let j=0;j<thumb.length;j++){
            const joint=b('HandThumb'+(j+1))
            const from=yAxis.clone().applyQuaternion(world(joint))
            const to=vec(thumb[j]).normalize().applyQuaternion(palm)
            const target=new T.Quaternion().setFromUnitVectors(from,to).multiply(world(joint))
            orient(joint,world(joint).slerp(target,s.fist))
          }
        }
      }
      const target=vec(s.feet?.[i]??[sign*.181,0,sign*.156]).multiplyScalar(size)
      target.y+=ankle+.006
      const knee=s.knees?vec(s.knees[i]):collapsed?new T.Vector3(sign*.16+.026,.086,.261):new T.Vector3(sign*.229,.473,.593)
      solve(b('UpLeg'),b('Leg'),b('Foot'),target,knee.multiplyScalar(size),true)
      const toe=s.feet&&s.feet[i][1]>.025?s.toe||0:0
      const q=axis(yAxis,sign*.11).multiply(axis(xAxis,toe)).multiply(footQ[i])
      orient(b('Foot'),q)
    }
    poses[id]={hips:hips.position.clone(),rot:names.map(name=>bones[name].quaternion.clone()),fist:s.fist||0}
  }
  reset()
  hips.updateWorldMatrix(true,true)
  return poses
}

const poseCache=new Map<string,Record<string,Frame>>()
const clamp=(v:number)=>Math.min(1,Math.max(v,0))
const smooth=(x:number)=>x*x*(3-2*x)
const ramp=(low:number,high:number,x:number)=>smooth(clamp((x-low)/(high-low)))
type Track=[number,string][]
const tracks:Record<string,Track>={
  left:[[0,'ready'],[.16,'leftBack'],[.4,'left'],[.47,'left'],[.81,'ready'],[1,'rest']],
  right:[[0,'rest'],[.155,'rightBack'],[.4,'right'],[.475,'right'],[.868,'ready'],[1,'rest']],
  heavy:[[0,'duck'],[.193,'swing'],[.403,'heavy'],[.56,'follow'],[.87,'duck'],[1,'ready']],
  hit:[[0,'ready'],[.185,'flinch'],[.62,'wince'],[1,'ready']],
  down:[[0,'flinch'],[.04,'buckle'],[.065,'stoop'],[.092,'kneel'],[.126,'collapse'],[.164,'breathe'],[.299,'collapse'],[.458,'breathe'],[.597,'collapse'],[.79,'breathe'],[.88,'collapse'],[.914,'kneel'],[.936,'stoop'],[.96,'rise'],[.98,'steady'],[1,'rest']],
  guard:[[0,'ready'],[.5,'rest'],[1,'ready']],
  yield:[[0,'surrender'],[.5,'tremble'],[1,'surrender']],
  take:[[0,'grab'],[.52,'pull'],[1,'grab']],
  palm:[[0,'ready'],[.2,'palmDraw'],[.4,'palmPush'],[.74,'palmPush'],[1,'ready']],
  slash:[[0,'ready'],[.18,'slashUp'],[.42,'slashCut'],[.74,'slashCut'],[1,'ready']],
  glide:[[0,'glide'],[1,'glide']],
  soar:[[0,'soar'],[.7,'soar'],[1,'glide']],
  dash:[[0,'dash'],[1,'dash']],
  zen:[[0,'zen'],[.5,'zenB'],[1,'zen']],
}

// The two low-detail pedestrian rigs only have wrists. Bake a shared curl morph
// in hand space once for each mesh. Only the weight varies between instances.
function handMorph(skin:T.SkinnedMesh,height:number){
  const g=skin.geometry
  if(!g.morphAttributes.position){
    const src=g.getAttribute('position')
    const result=new T.Float32BufferAttribute(new Float32Array(src.count*3),3)
    const handScale=height<.9?.8:1
    const hands=['LeftHand','RightHand'].map(name=>{
      const index=skin.skeleton.bones.findIndex(b=>b.name===name)
      const inv=skin.skeleton.boneInverses[index]
      return {inv,bind:inv.clone().invert(),side:name==='LeftHand'?1:-1}
    })
    const v=new T.Vector3()
    for(let i=0;i<src.count;i++){
      v.fromBufferAttribute(src,i)
      const {inv,bind,side}=hands[v.x>0?0:1]
      v.applyMatrix4(inv).divideScalar(handScale)
      if(v.y>.047&&Math.abs(v.x)<.09&&Math.abs(v.z)<.1){
        const x=v.x*side
        if(v.z>.043&&x>.03&&v.y<.116){
          v.z=.046-(x-.031)*.67
          v.x=side*(.035+(x-.031)*.59)
          v.y=.035+v.y*.54
        }else if(v.y>.093){
          const angle=(v.y-.093)*31
          const radius=.029-x*.44
          v.x=side*(.031-radius*Math.cos(angle))
          v.z*=1-.29*ramp(.093,.161,v.y)
          v.y=.093+radius*Math.sin(angle)-.027*ramp(.135,.19,v.y)
        }
      }
      v.multiplyScalar(handScale).applyMatrix4(bind)
      result.setXYZ(i,v.x,v.y,v.z)
    }
    g.morphAttributes.position=[result]
  }
  skin.updateMorphTargets()
  return skin.morphTargetInfluences
}

export function bindActions(bones:Rig,skin?:T.SkinnedMesh){
  const names=Object.keys(bones).filter(n=>!/(_End|Weapon|Hand\w+4)$/.test(n))
  const key=bones.Hips.position.y.toFixed(5)
  let poses=poseCache.get(key)
  if(!poses){poses=library(bones,names);poseCache.set(key,poses)}
  const joints=names.map(name=>bones[name])
  const legs=names.map(n=>/UpLeg|Leg|Foot|Toe/.test(n))
  const base=joints.map(b=>b.quaternion.clone())
  const offset=new T.Vector3(),active=new T.Vector3()
  const hips=bones.Hips
  const curl=skin&&!bones.LeftHandMiddle1?handMorph(skin,hips.position.y):undefined
  const blended=new T.Quaternion()
  let staged=false
  let hold:Motion|undefined,strength=0
  return {
    // The mixer skips writes to constant tracks, so restore the sampled pose first.
    reset(riding:boolean){
      if(riding){hold=undefined;strength=0}
      if(!staged)return
      if(curl)curl[0]=0
      hips.position.copy(offset)
      for(let i=0;i<joints.length;i++)joints[i].quaternion.copy(base[i])
      staged=false
    },
    apply(motion:Motion|undefined,t:number,moving:number,dt:number){
      const state=motion||hold
      if(!state)return
      const {kind}=state
      const track=tracks[kind]
      if(!track)return
      const phase=clamp(state.phase)
      const sustain=kind==='guard'||kind==='yield'||kind==='take'||kind==='glide'||kind==='zen'||kind==='dash'
      const down=kind==='down'
      let weight=ramp(0,down?.023:.138,phase)*(1-ramp(down?.977:.79,1,phase))
      if(sustain){
        strength=clamp(strength+(motion?1:-1)*dt*9)
        hold=strength?state:undefined
        weight=smooth(strength)
      }else{
        strength=0
        hold=undefined
      }
      let i=1
      while(i+1<track.length&&phase>track[i][0])i++
      const [t0,a]=track[i-1],[t1,b]=track[i]
      const blend=ramp(t0,t1,phase)
      const prev=poses[a],next=poses[b]
      if(curl)curl[0]=weight*T.MathUtils.lerp(prev.fist,next.fist,blend)
      offset.copy(hips.position)
      const footWeight=weight*(down?1:1-moving*.91)
      active.lerpVectors(prev.hips,next.hips,blend)
      if(sustain) active.y+=.007*Math.sin(t*5.8)
      for(let i=0;i<joints.length;i++){
        const q=joints[i].quaternion
        base[i].copy(q)
        blended.slerpQuaternions(prev.rot[i],next.rot[i],blend)
        q.slerp(blended,legs[i]?footWeight:weight)
      }
      hips.position.lerp(active,footWeight)
      staged=true
    }
  }
}

