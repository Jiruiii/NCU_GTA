import * as THREE from 'three'
import {Town, type Point, bark, decal} from './streetsKit'
import {tree, cluster} from './streetsTrees'
import type {LakeObstacle} from './ncuLake'

const tau=2*Math.PI
const radial=(a:number,r:number,y:number):Point=>[Math.cos(a)*r,y,Math.sin(a)*r]

// One alpha-tested atlas shared with the building and the shore signs.
// The branch silhouette, blossom density and leaf angles are seeded.
export function floralAtlas(t:Town) {
  const rand=()=>t.rand()
  t.sheet.add('sakura',502,502,(g,w,h)=>{
    const twig=(x:number,y:number,angle:number,length:number,depth:number)=>{
      const tx=x+Math.sin(angle)*length,ty=y-Math.cos(angle)*length
      g.lineCap='round'
      g.strokeStyle=depth>1?'#533c32':'#984d49'
      g.lineWidth=.73+depth*.89
      g.beginPath();g.moveTo(x,y)
      g.quadraticCurveTo(x*.43+tx*.57+rand()*9,y*.51+ty*.49,tx,ty);g.stroke()
      if(depth) {
        for(let i=-1;i<=1;i++) twig(tx,ty,angle+i*(.59+rand()*.66)+rand()*.48-.24,length*(.52+rand()*.18),depth-1)
        return
      }
      for(let j=0;j<18;j++) {
        const x=tx+40*(rand()+rand()-1),y=ty+36*(rand()+rand()-1)
        if(x<11||x>w-11||y<11||y>h-11) continue
        const size=2+rand()*3.42
        const a=rand()*tau
        const sat=.71*rand()+.29
        g.fillStyle='hsl('+(334+rand()*20)+',81%,'+(49+43*sat)+'%)'
        for(let k=0;k<5;k++) {
          const angle=a+k*tau/5
          g.beginPath()
          g.ellipse(x+.83*size*Math.sin(angle),y-.83*size*Math.cos(angle),size*.62,size,angle,0,tau)
          g.fill()
        }
        g.fillStyle=rand()<.7?'#e26987':'#f3baa0'
        g.beginPath();g.arc(x,y,size*.4,0,tau);g.fill()
      }
    }
    for(let i=0;i<9;i++) twig(247,481,(i-4)*.24,117+rand()*74,3)
  })
  t.sheet.add('willow',464,638,(g,w,h)=>{
    for(let s=0;s<24;s++) {
      const start=w*(.34+rand()*.32)
      const reach=(rand()-.5)*w*.59
      const length=h*(.51+.47*rand())
      let prevX=start,prevY=0
      const phase=rand()*tau
      for(let j=1;j<=63;j++){
        const k=j/63
        const x=start+Math.sin(k*1.8)*reach+12*Math.sin(k*5+phase), y=length*k
        g.strokeStyle='#656438';g.lineWidth=(1-k)*1.23+.56
        g.beginPath();g.moveTo(prevX,prevY);g.lineTo(x,y);g.stroke()
        prevX=x;prevY=y
        g.fillStyle='hsl('+(70+rand()*24)+',46%,'+(20+23*rand()+13*k)+'%)'
        const dx=(j%2===0?1:-1)*(3+rand()*13)
        const dy=12+rand()*23
        g.beginPath();g.moveTo(x,y)
        g.bezierCurveTo(x+dx*.75,y+2,x+dx*1.2,y+.54*dy,x+dx,y+dy)
        g.quadraticCurveTo(x+dx*.45,y+dy*.64,x,y)
        g.fill()
      }
    }
  })
}

function cherry(t:Town,x:number,z:number,scale:number) {
  const fork:Point=[-.32,1.74*scale,.37]
  t.at(x,z,t.rand()*tau,()=>{
    t.beam([0,-.04,0],fork,scale*.205,0x897671,9,.16*scale,bark)
    for(let k=0;k<8;k++) {
      const a=2.4*k+t.rand()*.36
      const r=scale*(1.42+t.rand())
      const h=(2.06+k*.21)*scale
      const mid=radial(a,.55*r,h+.17*scale)
      const tip=radial(a,r,h+.86*scale)
      t.beam(fork,mid,.096*scale,0x916f68,6,.058*scale,bark)
      t.beam(mid,tip,.072*scale,0x82645a,5,.026*scale,bark)
      for(let j=-1;j<=1;j++){
        const main=j===0
        const twig=main?tip:radial(a+j*.52,r*.85,h+.83*scale+t.rand()*.42)
        if(!main)t.beam(mid,twig,.035*scale,0x816c60,4,.016*scale,bark)
        const [px,y,pz]=twig
        t.at(px,pz,a+t.rand()*3,()=>{
          const w=(main?1.73:1.27)*scale
          for(let s=0;s<3;s++) t.at(0,0,s*1.047,()=>{
            const low=y-.68*scale,high=y+w*.93
            const tilt=(t.rand()-.5)*w
            t.face([-w,low,-tilt],[w,low,-tilt],[w,high,tilt],[-w,high,tilt],
              0xffefed,decal,.69+k*.049+t.rand()*.35,t.sheet.coords.get('sakura'))
          })
        })
      }
    }
    t.shadow(0,0,7*scale,7*scale,.031)
  })
}

function willow(t:Town,x:number,z:number,angle:number,size=1) {
  t.at(x,z,angle,()=>{
    const fork:Point=[.32,2.26*size,1.05]
    t.beam([0,-.08,0],fork,.295*size,0x93816e,8,.201*size,bark)
    t.beam(fork,[.11,4.86*size,1.09],.18*size,0x8d765c,7,.098,bark)
    for(let i=0;i<8;i++) {
      const a=i*2.4, r=(2.14+t.rand()*1.09)*size
      const mid=radial(a,.51*r,(3.8+t.rand())*size)
      const head=radial(a,r,(3.64+t.rand())*size)
      mid[2]+=1.23;head[2]+=1.19
      t.beam(fork,mid,.139*size,0x918069,7,.068*size,bark)
      t.beam(mid,head,.082*size,0x977c64,6,.029*size,bark)
      cluster(t,...mid,1.98*size,2.01*size,1.03,0xfbffab)
      cluster(t,...head,1.27*size,1.88*size,1.39,0xf4ff9a)
      for(let j=0;j<4;j++){
        const angle=a+(j-1.5)*.43
        const dx=.73*Math.cos(angle),dz=.73*Math.sin(angle)
        const y=head[1]+.31, h=Math.min(y-.12,(2.37+t.rand()*2.25)*size)
        t.at(head[0]+dx,head[2]+dz,t.rand()*tau,()=>{
          for(let k=0;k<2;k++) t.at(0,0,k*Math.PI/2,()=>{
            const w=size*(.82+.39*t.rand())
            t.face([.23-w,y-h,-.27],[.23+w,y-h,-.27],[w,y,.2],[-w,y,.2],
              0xedffcf,decal,.76+.56*t.rand(),t.sheet.coords.get('willow'))
          })
        })
      }
    }
    cluster(t,.13,5.1*size,1.17,2.99*size,3.97*size,1.46,0xefefac)
    t.shadow(0,0,6.6,6.6,.04)
  })
}

function pine(t:Town,x:number,z:number,h:number,y=0) {
  t.at(x,z,t.rand()*tau,()=>{
    t.pole(0,y-.08,0,h,.233,0x7e7264,7,.043,bark)
    for(let i=0;i<10;i++){
      const height=h*(.23+.082*i)+y
      const r=(.245-.014*i)*h
      for(let k=0;k<4;k++){
        const a=1.571*k+i*2.4+t.rand()*.3
        const head=radial(a,r*.65,height+.1*h)
        t.beam([0,height,0],head,.051,0x7e6a59,5,.012,bark)
        cluster(t,...head,r*.57,h*(.16-.003*i),.58+.05*i,0x8fc39f)
      }
    }
    cluster(t,0,h+y,0,.92,h*.18,1,0xa9ceaa)
    t.shadow(0,0,5,5,y+.027)
  })
}

export function grove(t:Town,blocks:LakeObstacle[]) {
  const trunk=(x:number,z:number,s=.44)=>blocks.push({x,z,w:s,d:s})
  const cherries=[
    [156,-190,1.2],[164,-185,.97],[172,-187.5,1.07],[191,-186.1,1.15],[198,-183.8,1.12],
    [206,-187.7,.89],[155,-231,1.2],[177,-239,.97],[186,-238,1.13],[208,-235,1.13],
    [224,-220,1.2],[230,-211,1.16],[239,-173,.93]
  ]
  for(const [x,z,h] of cherries) {cherry(t,x,z,h);trunk(x,z)}
  for (const [x,z,a,s] of [[161,-199,1.21,1.2],[206,-191,-2.74,1.04],[196,-231,.31,1.25],[220,-203,-1.69,1.19],[159,-215,1.19,1.07]]) {
    willow(t,x,z,a,s)
    trunk(x,z,.62)
  }
  for(const [x,z,h] of [[178,-212,12.7],[218,-190,15.7],[223,-200,14.6],[215,-189,12.4],
      [165,-236,13.1],[160,-238,14.6],[231,-229,14.1],[237,-212,13],[150,-180,13.4],[155,-176,14.9],[206,-174,11.4]]){
    pine(t,x,z,h,x===178?.48:0)
    trunk(x,z)
  }
  for(const [x,z,h] of [
    [152,-239,1.63],[151,-228,1.32],[152,-219,1.89],[150,-204,1.41],[150,-194,1.88],
    [158,-183,1.66],[162,-176,1.52],[169,-174,1.36],[197,-174,1.25],[201,-176,1.4],
    [169,-240,1.67],[173,-238,1.16],[190,-242,1.82],[198,-240,1.86],[204,-241,1.16],
    [211,-239,1.84],[216,-236,1.35],[222,-238,1.61],[228,-237,1.42],[239,-235,1.65],
    [235,-226,1.45],[240,-220,1.47],[232,-218,1.33],[162,-222,1.18],[205,-230,1.38]
  ]) {
    tree(t,x,z,h)
    t.pole(x,-.08,z,.41,.18*h,0x96846b,7,.16*h,bark)
    trunk(x,z,h*.32)
  }
  // The leaning banyan and its pendant aerial roots on the island.
  t.at(185.7,-211.5,.28,()=>{
    const fork:Point=[1.35,3.32,.47]
    t.beam([0,.32,0],fork,.48,0x908471,8,.29,bark)
    for(let k=0;k<8;k++){
      const a=k*2.4,h=3.72+t.rand()*1.45
      const p=radial(a,2.96,h)
      p[0]+=1.31
      t.beam(fork,p,.19,0x98805f,7,.062,bark)
      cluster(t,...p,2.53,2.74,.87,0xf9ffc6)
      cluster(t,p[0]*.74,h+.51,p[2]*.74,2.48,3.12,1.18)
      for(let j=0;j<4;j++){
        const x=p[0]+t.rand()*.33,z=p[2]+t.rand()*.41
        t.beam([x,h,z],[x+.06,.59+t.rand()*3,z+.07],.017,0x67533d,4,.008)
      }
    }
  })
  trunk(185.7,-211.5,.8)
  return cherries
}

export function fallingPetals(scene:THREE.Scene, trees:number[][]){
  const points:number[]=[]
  for(const [x,z,scale] of trees) for(let i=0;i<26;i++)
    points.push(x+Math.cos(i*2.4)*scale*2.12,5*scale*i/26,z+Math.sin(i*2.4)*scale*2.12)
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
  const time={value:0},dark={value:0}
  const petals=new THREE.Points(g,new THREE.ShaderMaterial({
    uniforms:{time,dark},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time;
      varying float alpha;
      void main(){
        float t=time+position.z*7.13;
        float age=fract(position.y*.2+time*.108);
        vec3 p=position+vec3(.6*sin(2.*t)+age*1.4,0.,cos(1.31*t)*.73);
        p.y=4.54*(1.-age);
        vec4 vp=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*vp;
        gl_PointSize=clamp((27.+13.*sin(4.*t))/max(-vp.z,.05),1.,8.);
        alpha=smoothstep(0.,.14,age)*(1.-smoothstep(.86,1.,age))*(1.-smoothstep(12.,33.,-vp.z));
      }`,
    fragmentShader:`
      varying float alpha;
      uniform float dark;
      void main(){
        float a=1.-smoothstep(.21,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(vec3(1.,.51,.53)*(1.-.72*dark),a*alpha);
      }`
  }))
  scene.add(petals)
  return (t:number,night:number)=>{time.value=t;dark.value=night}
}

