import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {Interior,black,steel,cream,tau} from './interiorsKit'
import {loftTop,stairHead,stairFoot,stairRail,steps,tread,riser,balcony,shelfX,shelfEnd} from './loft'
import {skyline,floorSurface} from './homesScenery'

const pi=Math.PI,both=[-1,1],ink=0x1c202a,warm=0xffcd83,ivory=0xefe5cf,gold=0xb38a4e
const spines=[0x77989c,0xacc6cb,0x727580,0xf1e6d6,0xa94635,0xc3843c,0xd4c7a9,0x283951]
class Flat extends Interior{
  oak:number
  trim:number
  paint:number
  high:number
  private pillow=this.track(new RoundedBoxGeometry(1,1,1,2,.17))
  private fabrics=new Map<number,T.MeshStandardMaterial>()
  constructor(public tier:number,public items:readonly string[],public night:boolean){
    super(tier)
    this.oak=[0xc39563,0x945d3b,0x674233][tier]
    this.trim=[0x435457,0x60493d,0x302c2a][tier]
    this.paint=[0xf3e8cb,0xe4d3c1,0x9b8d81][tier]
    this.high=[3.54,3.81,5.82][tier]
  }
  has(item:string){return this.items.includes(item)}
  soft(x:number,y:number,z:number,w:number,h:number,d:number,color:number,pitch=0,yaw=0,roll=0){
    let mat=this.fabrics.get(color)
    if(!mat){
      mat=this.track(new T.MeshStandardMaterial({color,roughness:.89}))
      this.fabrics.set(color,mat)
    }
    const mesh=new T.Mesh(this.pillow,mat)
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d)
    mesh.rotation.set(pitch,yaw,roll,'YXZ')
    mesh.castShadow=mesh.receiveShadow=true
    this.scene.add(mesh)
  }
  books(x:number,y:number,z:number,n:number,scale=1){
    for(let i=0;i<n;i++){
      const h=(.215+this.rng()*.109)*scale,w=(.033+this.rng()*.04)*scale
      const t=x+w/2
      this.box(t,y+h/2,z,w-.002,h,.196*scale,this.choice(spines))
      this.box(t,y+h*.87,z+.099*scale,w*.93,.015,.002,cream)
      if(i%2)this.box(t,y+h*.24,z+.099*scale,w*.93,.006,.002,ink)
      x+=w
    }
  }
  shrub(x:number,z:number,y:number,s:number){
    this.at(x,z,0,()=>{
      const pot=this.choice([ivory,0xb16d4e,0x384849])
      this.mesh('pot',0,y+.175*s,0,.179*s,.35*s,.179*s,pot)
      this.tube(0,y+.344*s,0,.181*s,.04*s,pot)
      this.tube(0,y+.365*s,0,.161*s,.008,0x453128)
      for(let i=0;i<18;i++){
        const h=(.37+.59*this.rng())*s,a=.19+i*2.4,k=.14+this.rng()*.91
        const col=this.choice([0x385632,0x517544,0x4f8141,0x739249])
        this.at(0,0,a,()=>{
          this.mesh('drum',0,y+.35*s+h*.34,h*.056,.007*s,h*.71,.007*s,col,1,.18)
          this.mesh('round',0,y+.35*s+h*(.68+.35*Math.cos(k)),h*.12+Math.sin(k)*.29*s,.096*s,h*.411,.028*s,col,1,k)
        })
      }
    })
    if(y<.1)this.solid(x,z,s*.39,s*.39)
  }
  pendant(x:number,z:number,bottom:number,col:number){
    const h=this.high-bottom
    this.tube(x,this.high-h/2,z,.009,h,black)
    this.tube(x,this.high-.047,z,.092,.085,this.trim)
    this.tube(x,bottom+.184,z,.029,.18,gold)
    this.mesh('cone',x,bottom+.091,z,.184,.162,.184,col)
    this.mesh('lamp',x,bottom,z,.153,.037,.153,warm,3.24)
  }
}

function lights(r:Flat){
  const night=r.night,side=r.tier===2
  r.scene.background=new T.Color(0x454756)
  r.scene.add(new T.HemisphereLight(night?0xb4c6ff:0xe4eaff,night?0xae7b6b:0xd6c7b4,night?.7:1.15))
  const key=r.track(new T.DirectionalLight(night?0x9fbefa:0xffddb3,night?.62:1.24))
  key.position.set(-4,10,-8);key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  key.shadow.normalBias=.016;key.shadow.bias=-.00018
  Object.assign(key.shadow.camera,{left:-8,right:8,bottom:-8,top:8,near:.5,far:28})
  key.shadow.camera.updateProjectionMatrix()
  r.scene.add(key)
  r.point(-2.37,1.41,-3.49,0xffbb66,night?5.3:2.2,4)
  r.point(.17,1.46,-4.15,r.has('pc')?0x49ccff:0x9fdfff,r.has('pc')?2.3:.72,3.7)
  r.point(-2.8,2.73,1.43,0xffc38e,night?9:4,6.8)
  r.point(3.3,2.35,1,side?0xffb968:0xffdaa4,night?8.3:4,6.3)
  r.point(1.21,2.58,-3.14,r.has('neon')?0xff487b:0xffcb8f,r.has('neon')?4.4:3.3,5)
}
function shell(r:Flat){
  const y=r.high,n=r.tier,loft=n===2
  const sash=n?0x29282b:0x929696,base=[1.14,.68,.16][n],h=y-base-.44,wide=[6.65,9.34,10.63][n]
  // Back glazing, a low sill, suspended blinds and the upstairs window band.
  skyline(r,n,r.night,wide,base,h)
  for(const k of both){
    const m=(10.9-wide)/2
    r.box(k*(wide+m)/2,y/2,-5.71,m,y,.12,r.paint)
    r.box(k*5.42,y/2,0,.14,y,11.44,k<0?[0x73888b,0xb9967f,0x685955][n]:r.paint)
    r.box(k*5.332,.074,0,.036,.148,11.3,r.trim)
    r.box(k*5.28,y-.118,0,.161,.24,11.3,r.trim)
    r.lamp(k*5.19,y-.163,0,.026,.044,11.3,cream,.96)
  }
  r.box(0,base/2,-5.71,wide,base,.12,r.paint)
  r.box(0,y-.22,-5.71,wide,.45,.12,r.paint)
  r.box(0,base-.054,-5.52,wide,.14,.28,r.oak)
  r.box(0,y+.065,0,11,.13,11.54,loft?0x48403c:0xeee7d6)
  const count=loft?8:n?6:5
  for(let i=0;i<=count;i++){
    const x=(i/count-.5)*wide
    r.box(x,base+h/2,-5.58,.068,h,.118,sash,'metal')
    r.box(x-.031,base+h/2,-5.505,.009,h,.032,steel)
  }
  for(const mark of [base,loft?2.92:base+.49,y-.473])r.box(0,mark,-5.57,wide,.067,.136,sash)
  if(!loft){
    r.box(0,y-.32,-5.41,wide+.28,.156,.22,r.trim)
    for(let i=0;i<(n===1?4:9);i++)r.mesh('box',0,y-.451-i*.069,-5.37,wide,.027,.094,n?0xe0c4a4:ivory,1,.38)
    for(const k of both)r.tube(k*wide*.382,y-.751,-5.324,.004,.83,r.trim)
    if(!n)for(const k of both){
      for(let i=0;i<5;i++)r.box(k*4.28,.83+i*.207,-5.355,1.4,.038,.48,r.trim)
      r.box(k*4.28,1.565,-5.552,1.52,2.66,.132,0x887059)
      r.box(k*4.28,1.692,-5.36,1.403,.048,.48,r.trim)
      for(const sign of both)r.box(k*4.28+sign*.694,1.25,-5.354,.043,.91,.49,r.trim)
      for(let i=0;i<4;i++)r.books(k*4.28-.615,.849+i*.207,-5.278,36,.593)
      r.box(k*4.28,2.132,-5.377,1.28,.787,.399,0xd2b28a)
      for(const sign of both){
        r.box(k*4.28+sign*.313,2.13,-5.165,.606,.724,.027,0xf1d7b3)
        r.box(k*4.28+sign*.065,1.99,-5.131,.025,.129,.032,gold)
      }
    }
  }
  if(n){
    for(const k of both){
      const hh=loft?y-.08:y-.38
      for(let i=0;i<10;i++){
        const x=k*(5.18-i*.105)
        r.mesh('drum',x,hh/2+.032,-5.23+.035*Math.sin(i*2),.094,hh,.12,loft?0x514a49:0xa38770)
      }
      r.box(k*4.73,y-.18,-5.23,1.48,.31,.42,r.trim)
    }
  }
  // Front wall and wide glazed sliding door. Scene cutout aligns with the
  // off-axis street render in ShopView, which owns the actual outside view.
  r.at(0,5.65,pi,()=>{
    for(const k of both){
      r.box(k*3.74,y/2,-.08,3.32,y,.16,r.paint)
      r.box(k*3.74,.062,.03,3.31,.124,.06,r.trim)
      for(const x of [.024,1.04,2.08]){
        r.box(x*k,1.37,.058,.048,2.74,.106,sash,'metal')
        r.box(x*k-.016,1.37,.116,.012,2.74,.008,steel)
      }
      for(const x of [.51,1.56])r.box(x*k,1.37,.031,1.03,2.72,.009,0xdbedff,'glass')
      r.tube(.118*k,1.21,.183,.019,.65,gold)
      for(const t of both)r.box(.118*k,1.21+t*.25,.124,.024,.029,.11,gold)
    }
    r.box(0,2.74+(y-2.74)/2,-.08,4.17,y-2.74,.16,r.paint)
    for(const yy of [2.729,.032])r.box(0,yy,.072,4.29,.086,.171,sash,'metal')
    r.box(0,2.983,.061,1.21,.33,.094,r.trim)
    r.print(r.label('外出　／　EXIT','#332e29','#faeacb',4),0,2.983,.111,1.12,.276,1.12)
    r.box(-2.31,1.33,.034,.153,.263,.073,ivory)
    r.box(-2.31,1.365,.073,.12,.095,.01,black)
    r.lamp(-2.31,1.26,.076,.039,.009,.007,0x79ff9d)
  })
  if(loft)mezzanine(r)
  else if(n===1){
    // Timber ceiling ribs, recessed track lights and a slatted feature wall.
    for(let j=-4;j<=4;j++)r.box(0,y-.079,j*1.18,10.6,.169,.088,r.oak)
    for(let j=0;j<38;j++)r.box(-5.28,1.87,-4.64+.1*j,.12,3.74,.056,r.oak)
    for(const k of both)r.pendant(2.67*k,2.4,2.42,ink)
  }else{
    for(const z of [-2.51,2.1]){
      r.tube(0,y-.069,z,.417,.14,steel)
      r.mesh('lamp',0,y-.142,z,.39,.061,.39,0xfff3ce,1.8)
    }
    for(let i=-2;i<=2;i++)r.box(0,y-.006,i*2.21,10.6,.018,.036,0xb6afa1)
  }
}

function mezzanine(r:Flat){
  const mid=(stairFoot+stairHead)/2,run=stairFoot-stairHead
  r.box(3.92,2.86,-2.47,2.86,.188,6.32,0x584536)
  r.box(2.472,2.88,-2.48,.091,.266,6.34,ink)
  for(let i=0;i<34;i++)r.box(3.92,loftTop+.003,.576-i*.186,2.86,.006,.181,i%5===0?0x674638:0x75503b)
  r.point(3.79,5.04,-1.899,0xffc784,4.9,4.51)
  for(let j=0;j<3;j++){
    r.tube(3.86,5.652,.13-2.068*j,.097,.189,ink)
    r.mesh('lamp',3.86,5.544,.13-2.068*j,.077,.039,.077,0xffdaa1,2.73)
  }
  r.at(3.891,5.65,pi,()=>{
    for(let j=0;j<24;j++)r.box((j-11.5)*.107,2.873,.067,.063,5.716,.119,r.oak)
    r.box(0,2.559,.153,1.473,1.84,.098,r.trim)
    r.print('poster',0,2.559,.218,1.355,1.716,1.03)
  })
  r.at(5.35,2.75,-pi/2,()=>{
    for(let j=0;j<3;j++){
      const z=-1.163+j*1.25,y=3.758-j*.951
      r.box(z,y,.061,1.021,.664,.071,ink)
      r.print(j===1?'projection':'wallpaper',z,y,.101,.961,.591,.86)
    }
  })
  r.lamp(2.413,2.801,-2.48,.012,.041,6.32,warm,1.75)
  for(let i=0;i<9;i++){
    const z=-5.37+i*.724
    r.box(2.564,3.491,z,.036,1.08,.034,gold,'metal')
    r.box(2.566,3.49,z+.36,.014,.91,.69,0xcadfff,'glass')
  }
  r.box(balcony,4.023,-2.47,.071,.068,6.23,gold,'metal')
  const edge=(balcony+stairRail)/2,width=stairRail-balcony
  r.box(edge,4.023,stairHead,width,.068,.063,gold,'metal')
  r.box(edge,3.49,stairHead,width,.93,.018,0xcadfff,'glass')
  for(let i=0;i<steps;i++){
    const z=stairFoot-(i+1)*tread,h=riser*(1+i)
    r.box(4.641,h-.039,z,1.326,.078,tread+.025,r.oak)
    r.box(4.625,h-.092,z,1.14,.104,tread-.012,ink)
    r.box(stairRail,h+.481,z,.023,1.056,.027,gold,'metal')
    r.lamp(4.627,h-.038,z+tread*.5+.014,1.116,.019,.009,0xffcb89,1.53)
  }
  const length=Math.hypot(run,loftTop),angle=Math.atan2(loftTop,run)
  r.mesh('box',stairRail,1.025+loftTop/2,mid,.073,.064,length,gold,1,angle)
  for(const k of both)r.mesh('box',4.62+.471*k,loftTop/2-.175,mid,.061,.118,length,ink,1,angle)
  for(const k of both){
    r.box(2.548,1.386,-2.45+k*3.058,.092,2.77,.101,ink)
    r.solid(2.548,-2.45+k*3.058,.092,.101)
  }
  for(let j=0;j<3;j++)r.mesh('lamp',3.627,2.747,-.41-j*1.96,.117,.035,.117,0xffd798,2.2)
  r.solid(4.652,mid-.21,1.344,run-.42)
  for(let i=0;i<4;i++){
    const z=shelfEnd-.4-i*.826
    r.box(5.03,3.97,z,.524,2.021,.8,r.trim)
    r.lamp(4.727,4.861,z,.024,.016,.793,0xffd38a,1.75)
    r.box(4.899,4.897,z,.536,.062,.8,r.oak)
    for(let j=0;j<4;j++){
      r.box(shelfX+.302,3.12+j*.441,z,.604,.047,.8,r.oak)
      if((i+j)%3!==0)r.at(4.771,z,-pi/2,()=>r.books(-.297,3.154+j*.441,0,9))
    }
  }
  for(let i=-1;i<=1;i++){
    const x=-1.55+i*.475,y=3.76+i*.366
    r.tube(x,(r.high+y)/2,-1.17,.009,r.high-y,gold)
    r.tube(x,y+.16,-1.17,.052,.12,gold)
    r.mesh('round',x,y,-1.17,.137,.215,.137,cream,2)
    r.mesh('lamp',x,y-.04,-1.17,.143,.087,.143,0xffcea3,2.9)
  }
  for(let i=-2;i<=2;i++)r.box(0,r.high-.102,i*2.33,10.7,.212,.141,r.trim)
}


function art(r:Flat){
  r.tile('screen',736,399,(g,w,h)=>{
    g.fillStyle='#0a1624';g.fillRect(0,0,w,h)
    g.fillStyle='#1d3642';g.fillRect(0,0,w,29)
    for(let i=0;i<3;i++){
      g.fillStyle=['#ff8981','#ffd46b','#76e9ad'][i]
      g.beginPath();g.arc(16+i*20,14,5,0,tau);g.fill()
    }
    r.text(g,'CSIE　/　CAPSTONE PROJECT  03',w/2,14,393,15,'#dbf5ff')
    g.fillStyle='#101f30';g.fillRect(0,29,162,h-29)
    g.textAlign='left'
    const labels=['NCU · TEAM 07','›  dist','›  assets','⌄  src','   ◇  Main.ts','   ◇  Render.ts','   ◇  Input.ts','   ◇  City.ts','   ◇  Player.ts','   ◇  Scene.ts','▤  README.md']
    labels.forEach((t,i)=>r.text(g,t,18,57+i*24,132,16,i===4?'#98f1ff':'#99a6c3'))
    const rand=()=>r.rng()
    for(let i=0;i<14;i++){
      const yy=58+20*i
      r.text(g,String(i+1),176,yy,25,14,'#586f89')
      if([1,8].includes(i))continue
      let x=211+Math.floor(3*Math.sin(i*.56)**2)*28
      for(let k=0;k<2+rand()*6&&x<554;k++){
        const a=19+64*rand()
        g.fillStyle=r.choice(['#8dd2ec','#f8dc9f','#f992bb','#78f1c8','#ddb7e9'])
        g.fillRect(x,yy-4,a,9);x+=a+8
      }
    }
    g.fillStyle='#113148';g.fillRect(161,335,w,64)
    r.text(g,'> Build complete. Ready to demo.',187,369,449,21,'#8bffcc')
  })
  r.tile('graph',427,306,(g,w,h)=>{
    g.fillStyle='#0c1525';g.fillRect(0,0,w,h)
    r.text(g,'GPU  01     /     REALTIME',w/2,35,w-22,24,'#ccefff')
    for(let j=0;j<9;j++)for(let i=0;i<28;i++){
      const v=r.rng();g.fillStyle=v>.45?'#226083':v>.19?'#4ccece':'#ff9484'
      g.fillRect(20+i*14,62+j*14,10,10)
    }
    for(let i=0;i<44;i++){
      g.fillStyle=i%5?'#7adcda':'#df7cb5'
      g.fillRect(21+i*8.9,277,5,-12-r.rng()*52)
    }
  })
  r.tile('wallpaper',496,306,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,'#131134');grad.addColorStop(.57,'#c95e7e');grad.addColorStop(1,'#45345a')
    g.fillStyle=grad;g.fillRect(0,0,w,h)
    g.fillStyle='#ffc17e';g.beginPath();g.arc(w*.68,h*.46,60,0,tau);g.fill()
    for(let i=0;i<2;i++){
      g.fillStyle=i?'#0f142f':'#493461'
      for(let x=0;x<w;x+=15)g.fillRect(x,h,16,-42-79*r.rng()-43*(1-i))
    }
    r.text(g,'03 : 17',w/2,h*.39,w-29,79,'#f6ffff',500)
    r.text(g,'ZHONGLI    /    TAIWAN',w/2,h*.68,w-29,20,'#fff3da')
  })
  if(r.has('neon'))r.tile('neon',844,217,(g,w,h)=>{
    g.fillStyle='#211128';g.fillRect(0,0,w,h)
    g.shadowBlur=25;g.shadowColor='#ff347c'
    for(let i=0;i<3;i++)r.text(g,'中　壢　夜　行',w/2,h*.423,w*.91,127,i===2?'#ffe7f4':'#ff2b7a',500)
    g.shadowColor='#29e8ff';g.shadowBlur=19
    for(let i=0;i<2;i++)r.text(g,'Z H O N G L I    /    A F T E R   H O U R S',w/2,h*.858,w-77,25,'#8ffffa',600)
  })
  r.tile('poster',479,592,(g,w,h)=>{
    g.fillStyle='#f1deba';g.fillRect(0,0,w,h)
    g.fillStyle='#de734e';g.beginPath();g.arc(w*.66,h*.34,115,0,tau);g.fill()
    for(let j=0;j<4;j++){
      g.fillStyle=['#7ca099','#486876','#304752','#24363c'][j]
      g.beginPath();g.moveTo(0,h)
      for(let x=0;x<w+10;x+=5)g.lineTo(x,237+j*52+Math.sin(x/99+j*2)*44+Math.sin(x/46+j)*28+r.rng()*14)
      g.lineTo(w,h);g.fill()
    }
    r.text(g,'中 央 大 學',w/2,h-91,w-29,52, '#ffedcc')
    r.text(g,'NCU    ·    24°58′ N　121°11′ E',w/2,h-32,w-29,21,'#ffedcc')
  })
  r.tile('projection',848,477,(g,w,h)=>{
    g.fillStyle='#10162c';g.fillRect(0,0,w,h)
    const grad=g.createLinearGradient(0,0,w,h)
    grad.addColorStop(0,'#112741');grad.addColorStop(.78,'#723549');grad.addColorStop(1,'#ff975f')
    g.fillStyle=grad;g.fillRect(0,0,w,h)
    for(let j=0;j<7;j++){
      g.beginPath();g.moveTo(0,h)
      g.fillStyle='rgba(10,21,42,.36)'
      for(let x=0;x<w+3;x+=3)g.lineTo(x,303+22*j+62*Math.sin(x/144+j/2)+23*Math.sin(x/79-j))
      g.lineTo(w,h);g.fill()
    }
    r.text(g,'中 壢 夜 行',w/2,209,w-38,85,'#fff1d6')
    r.text(g,'C I T Y　　A F T E R　　H O U R S',w/2,293,w-38,24,'#ffe4bb')
    g.fillStyle='#fff6';g.fillRect(43,h-42,w-86,4)
    g.fillStyle='#fff';g.fillRect(43,h-42,w*.39,4)
  })
}
function workspace(r:Flat){
  const pc=r.has('pc'),top=r.tier===2?ink:r.oak,tint=pc?0x67dbff:warm
  r.at(0,-4.58,0,()=>{
    r.solid(0,0,2.79,.948)
    r.box(0,.756,0,2.81,.091,.946,top)
    for(const k of both){
      r.box(1.26*k,.377,0,.062,.73,.79,ink,'metal')
      r.box(1.26*k,.045,0,.179,.072,.818,black)
    }
    r.box(-.95,.42,.004,.514,.57,.74,r.trim)
    for(let j=0;j<3;j++){
      r.box(-.95,.244+j*.18,.387,.499,.166,.033,r.oak)
      r.box(-.95,.304+j*.18,.412,.206,.022,.042,steel,'metal')
    }
    r.box(0,.801,.196,1.392,.009,.46,black)
    r.box(-.07,.822,.234,.519,.028,.153,pc?ink:steel)
    for(let i=0;i<13;i++)for(let j=0;j<4;j++){
      const x=-.295+i*.038,z=.18+j*.032
      if(pc)r.lamp(x,.837,z,.031,.006,.027,i<4?0xea60ab:i<9?0x75ccff:0xb3fbbb,1.68)
      r.box(x,.844,z,.029,.011,.024,pc?0x545565:ivory)
    }
    r.mesh('round',.364,.823,.201,.046,.029,.069,pc?steel:ink)
    if(pc)r.lamp(.364,.847,.198,.005,.004,.069,tint,1.6)
    const monitor=(x:number,z:number,yaw:number,w:number,h:number,art:string)=>{
      r.at(x,z,yaw,()=>{
        r.box(0,.813,.012,w*.57,.024,.222,ink,'metal')
        r.box(0,1.04,-.026,.059,.431,.059,black)
        r.box(0,1.218,0,w+.036,h+.042,.058,ink)
        r.print(art,0,1.222,.032,w,h,1.81)
        r.lamp(w*.44,1.211-h/2,.031,.011,.004,.005,tint)
      })
    }
    monitor(0,-.17,0,pc?.838:.696,pc?.456:.386,'screen')
    if(pc){
      monitor(-.763,-.06,.314,.644,.42,'graph')
      monitor(.763,-.06,-.314,.644,.42,'wallpaper')
      r.lamp(0,.714,.476,2.73,.01,.011,0xb179ff)
      r.box(.543,.382,.018,.346,.59,.631,black)
      r.box(.543,.063,.018,.287,.127,.527,ink)
      r.box(.543,.385,.334,.319,.54,.022,ink)
      for(let i=0;i<3;i++){
        r.mesh('lamp',.543,.214+i*.169,.349,.077,.011,.077,[0x56d8ff,0x9e63ff,0xff5787][i],2.1,pi/2)
        r.mesh('drum',.543,.214+i*.169,.355,.061,.014,.061,ink,1,pi/2)
        r.mesh('lamp',.543,.214+i*.169,.361,.019,.008,.019,tint,1.51,pi/2)
      }
      r.box(0,1.483,-.166,.094,.049,.046,black)
      r.lamp(.022,1.481,-.141,.013,.012,.008,0x82ff78)
    }else{
      r.books(-1.25,.805,-.2,9)
      r.tube(.896,.836,-.176,.14,.072,black)
      r.tube(.896,1.076,-.176,.018,.494,black)
      r.mesh('box',.802,1.358,-.176,.296,.021,.037,gold,1,0,-.36)
      r.mesh('cone',.657,1.398,-.176,.112,.114,.112,black)
      r.mesh('lamp',.657,1.331,-.176,.093,.016,.093,0xffe9bf,2)
    }
    r.tube(-.574,.875,.284,.047,.142,0xe8eee2)
    r.tube(-.574,.949,.284,.039,.004,0x472613)
    r.box(-.625,.891,.284,.042,.062,.023,0xe8eee2)
    r.box(.982,.817,.279,.409,.024,.243,ivory)
    r.box(.953,.837,.241,.223,.012,.018,ink)
    // Chair tucked under the right hand side keeps the approach clear.
    const x=1.063,z=.754
    r.solid(x,z,.524,.523)
    r.tube(x,.279,z,.034,.396,steel)
    for(let t=0;t<5;t++)r.at(x,z,t*tau/5,()=>{
      r.box(0,.1,.138,.035,.041,.258,black)
      r.tube(0,.054,.246,.032,.078,ink)
    })
    r.box(x,.503,z,.51,.118,.488,pc?ink:r.trim)
    r.mesh('box',x,.852,z+.214,.466,.621,.071,ink,1,.135)
    for(const k of both){
      r.box(x+k*.244,.657,z,.038,.222,.048,black)
      r.box(x+k*.244,.776,z,.061,.044,.283,black)
      if(pc)r.mesh('box',x+k*.196,.859,z+.262,.017,.574,.015,0x269ab2,1,.135)
    }
    if(r.has('plants'))r.shrub(1.249,-.11,.816,.366)
  })
  if(r.has('neon')){
    const y=r.tier===2?2.734:2.374
    r.box(0,y,-5.136,2.823,.781,.064,ink)
    r.print('neon',0,y,-5.101,2.76,.711,2.38)
    for(const k of both)r.tube(k*.92,(r.high+y)/2,-5.169,.012,r.high-y,ink)
  }
}


function bedroom(r:Flat){
  const n=r.tier,duvet=[0x4d7482,0xc89872,0x54626a][n],x=-3.59,z=-2.952,w=[1.54,1.82,2.15][n]
  r.solid(x,z,w,2.368)
  r.box(x,.213,z,w,.277,2.332,r.trim)
  r.box(x,.135,z,w-.126,.268,2.217,ink)
  r.box(x,.637,z-1.124,w+.1,1.165,.146,r.oak)
  if(n){
    for(let k=-2;k<=2;k++){
      r.soft(x+k*w/5,.882,z-1.034,w/5-.016,.614,.134,n===1?0x986f51:0x75665b)
    }
    r.lamp(x,1.214,z-1.091,w,.018,.029,warm,1.6)
    r.lamp(x,.17,z+1.158,w-.24,.015,.022,warm,1.34)
  }
  r.soft(x,.474,z+.033,w+.004,.299,2.154,0xf7ede0)
  r.soft(x,.616,z+.328,w+.048,.181,1.575,duvet)
  r.soft(x,.697,z-.324,w+.036,.093,.244,ivory)
  for(const k of both){
    r.soft(x+k*w*.51,.497,z+.38,.077,.337,1.395,duvet)
    r.soft(x+k*w*.238,.742,z-.728,w*.443,.219,.426,ivory,k*.016+.156,k*.077)
  }
  r.soft(x,.719,z+.787,w+.081,.062,.376,n?0xba7447:0xd2b899)
  for(let i=-3;i<=3;i++)r.box(x+i*w*.134,.753,z+.794,.008,.005,.321,0xffe2b1)
  const lx=-2.239,lz=-3.762
  r.solid(lx,lz,.485,.549)
  r.box(lx,.283,lz,.485,.566,.549,r.oak)
  r.box(lx,.51,lz+.284,.205,.016,.036,gold)
  r.tube(lx,.589,lz,.104,.037,gold)
  r.tube(lx,.754,lz,.018,.322,r.trim)
  r.mesh('cone',lx,.911,lz,.17,.253,.17,0xffd482,1.69)
  r.mesh('lamp',lx,.826,lz,.161,.09,.161,warm,1.93)
  if(r.has('plants'))r.shrub(-4.84,-4.534,0,1.277)
  if(n===1){
    for(const k of both)r.pendant(x+k*1.213,z-.753,1.758,gold)
  }
  r.at(-5.35,-2.862,pi/2,()=>{
    r.box(0,1.957,.063,1.02,1.265,.132,ink)
    r.box(0,1.957,.141,.961,1.195,.024,ivory)
    r.print('poster',0,1.957,.162,.853,1.061,.85)
    if(!n){
      for(const k of both)r.box(1.211*k,1.92,.021,.77,1.073,.03,0xe9b983)
      for(let i=0;i<11;i++){
        const x=i<7?1.26:-1.213
        r.mesh('box',x+.44*(r.rng()-.5),1.895+.762*(r.rng()-.5),.051+i*.0014,.24,.271,.002,r.choice([0xffe590,ivory,0xc5d6e6]),1,0,(r.rng()-.5)*.5)
      }
    }
  })
}
function wardrobe(r:Flat){
  const n=r.tier
  r.at(4.758,-1.4,-pi/2,()=>{
    r.solid(0,0,2.742,.961)
    r.box(0,1.23,0,2.742,2.46,.915,r.trim)
    for(let i=-2;i<=2;i++){
      const x=i*.534
      r.box(x,1.241,.469,.526,2.301,.035,n===1?0xc29875:n===2?0x46352c:0xd8bd95)
      if(n===2)for(let j=-4;j<=4;j++)r.box(x+j*.051,1.241,.493,.014,2.201,.017,0x594232)
      if(i!==0){
        const dx=x+(Math.abs(i)===1?.194:-.194)*Math.sign(i)
        r.box(dx,1.182,.548,.026,n?.73:.268,.049,n?gold:ink,'metal')
        for(const k of both)r.box(dx,1.182+k*(n?.296:.092),.512,.021,.041,.052,n?gold:ink)
      }else{
        r.box(x,1.189,.518,.478,1.827,.032,0x8e9f9e,'metal')
        r.box(x,1.189,.549,.446,1.795,.008,0xffeac7,'glass')
        r.print(r.label('衣　櫃','#332c2b','#fff6dc',2.3),x,2.25,.522,.312,.134)
      }
    }
    r.lamp(0,2.447,.465,2.616,.021,.023,0xffd8af,1.66)
    for(const k of both){
      const height=.344
      if(n!==2)r.box(k*.682,2.46+height/2,-.148,.724,height,.455,0xa98c63)
      if(!n)r.box(k*.682,2.46+height/2,.087,.077,height,.012,0xc4a985)
    }
  })
  r.at(5.35,-3.87,-pi/2,()=>{
    r.box(0,2.187,.129,1.386,.472,.297,ivory)
    r.box(0,2.026,.286,1.211,.097,.023,black)
    for(const j of [-1,0,1])r.box(0,2.022+j*.021,.305,1.14,.007,.022,0x989e9d)
    r.lamp(.51,2.199,.285,.061,.018,.011,0x8affa2)
  })
}
function collection(r:Flat){
  r.at(2.977,-4.971,0,()=>{
    if(!r.has('rack')){
      if(r.has('plants')&&r.tier!==0)r.shrub(0,.218,0,1.332)
      if(r.tier===0){
        for(let j=0;j<3;j++){
          const x=j===0?0:j===1?-.739:-.394,y=j===2?.483:.161
          r.box(x,y,.007,.71,.32,.49,0xac875b)
          r.box(x,y,.255,.082,.32,.012,0xcfa777)
          r.box(x,y+.161,.007,.082,.006,.498,0xcfa777)
          r.box(x+.187,y,.257,.169,.096,.012,ivory)
        }
        r.solid(-.371,.007,1.45,.49)
        if(r.has('plants'))r.shrub(.572,.002,0,.893)
      }
      return
    }
    r.solid(0,0,2.24,.534)
    r.box(0,1.151,-.246,2.226,2.302,.048,r.trim)
    for(let j=0;j<24;j++)r.box((j-11.5)*.092,1.186,-.21,.021,2.217,.026,r.oak)
    for(const k of both)r.box(k*1.11,1.162,0,.066,2.324,.527,ink)
    for(let i=0;i<4;i++){
      const y=.381+i*.624
      r.box(0,y,0,2.194,.054,.526,r.oak)
      r.lamp(0,y-.032,.206,2.103,.016,.017,warm,1.89)
    }
    r.box(0,.183,0,2.21,.366,.489,r.trim)
    for(let i=-1;i<=1;i++){
      const x=i*.619,y=1.655,col=[0xafbfc6,0xe7b963,0xba7152][i+1]
      r.box(x,y+.045,.02,.284,.09,.234,ink)
      r.box(x,y+.049,.142,.227,.051,.008,gold,'metal')
      r.mesh('cone',x,y+.139,.02,.092,.099,.092,col)
      r.tube(x,y+.213,.02,.034,.094,col)
      r.mesh('pot',x,y+.319,.02,.131,.171,.131,col)
      for(const k of both)r.mesh('round',x+k*.139,y+.327,.019,.031,.068,.024,col)
      r.tube(x,y+.411,.02,.14,.018,col)
      r.tube(x,y+.421,.02,.119,.004,0x775131)
    }
    r.books(-1.03,1.035,.07,11,1.14)
    r.books(.387,1.035,.07,11,1.14)
    r.box(0,1.272,.01,.575,.423,.06,gold)
    r.print(r.label('資工專題','#f4eac9','#523e2a',4),0,1.272,.044,.506,.126)
    r.books(-1.036,.412,.02,27,1.27)
    r.box(.793,.612,.04,.429,.395,.359,0xbca78c)
  })
}
function stereo(r:Flat){
  if(!r.has('hifi'))return
  r.at(2.889,1.413,-.671,()=>{
    r.solid(0,0,1.52,.494)
    r.box(0,.439,0,1.52,.714,.483,r.oak)
    for(const s of both)for(const k of both)r.tube(.648*s,.052,.175*k,.038,.104,r.trim)
    for(const k of both){
      r.box(k*.369,.453,.245,.672,.563,.013,ink)
      for(let j=0;j<29;j++){
        const h=.375+r.rng()*.121
        r.box(k*.369-.305+j*.021,.186+h/2,.261,.016,h,.048,r.choice(spines))
      }
      r.box(k*.531,1.071,0,.346,.543,.313,ink)
      for(const j of [0,1]){
        const y=j?1.207:.969,rad=j?.068:.123
        r.mesh('drum',k*.531,y,.166,rad,.022,rad,0x514b48,1,pi/2)
        r.mesh('drum',k*.531,y,.183,rad*.794,.023,rad*.794,0x13141a,1,pi/2)
        r.mesh('round',k*.531,y,.204,rad*.421,rad*.421,.031,j?gold:0x494444)
      }
    }
    r.box(0,.856,0,.548,.097,.399,black)
    r.tube(-.043,.922,.013,.182,.023,ink)
    r.tube(-.043,.936,.013,.067,.006,0xcd6d46)
    r.tube(-.043,.951,.013,.01,.036,steel)
    r.mesh('metal',.143,.97,0,.017,.019,.268,steel,1,0,0,-.615)
    r.lamp(.193,.854,.203,.024,.012,.009,0x49ffe1)
  })
}


function lounge(r:Flat){
  const n=r.tier,up=r.has('sofa')
  if(up){
    const color=n===2?0x936a53:n?0xb8987a:0x515f73
    const x=-3.681,z=.924
    r.solid(x,z,2.145,.918)
    r.soft(x,.306,z,2.182,.415,.974,color)
    for(const s of both)for(const k of both)r.tube(x+s*.934,.061,z+k*.36,.046,.122,r.trim)
    r.soft(x,.653,z-.365,2.163,.711,.225,color,-.127)
    for(const k of both){
      r.soft(x+.989*k,.54,z,.208,.446,.928,color)
      r.soft(x+.445*k,.506,z+.09,.857,.201,.681,color)
      r.soft(x+.446*k,.819,z-.206,.848,.448,.243,color,-.175)
      r.soft(x+.65*k,.807,z+.064,.44,.425,.199,k>0?ivory:0x385866,-.223,.19*k,.17*k)
    }
    r.solid(x,2.593,1.449,.758)
    r.tube(x,.189,2.593,.246,.281,ink)
    r.mesh('drum',x,.369,2.593,.742,.077,.421,r.oak)
    r.box(x+.049,.429,2.618,.359,.031,.243,ivory)
    r.box(x+.067,.458,2.629,.37,.021,.23,0x4a6975)
    r.tube(x-.327,.477,2.611,.061,.14,ivory)
    r.at(-3.708,5.65,pi,()=>{
      r.box(0,1.582,.107,2.829,1.613,.132,ink)
      r.print('projection',0,1.582,.181,2.751,1.546,1.25)
      r.solid(0,.359,2.724,.57)
      r.box(0,.326,.337,2.718,.477,.531,r.oak)
      r.box(0,.054,.32,2.45,.108,.412,r.trim)
      for(const k of both)r.box(k*.669,.327,.628,1.307,.398,.057,r.trim)
      r.box(0,.626,.419,1.301,.119,.204,ink)
      r.lamp(.573,.637,.526,.07,.013,.009,0x619dfe)
    })
    r.box(x,2.943,.81,.489,.156,.298,ivory)
    r.tube(x,(3.019+r.high)/2,.81,.024,r.high-3.019,ink)
    r.mesh('lamp',x,2.94,.971,.049,.04,.049,0xcdf0ff,2.57,pi/2)
  }else{
    r.at(-4.258,2.736,pi/2,()=>{
      r.solid(0,0,1.52,.721)
      r.box(0,.773,0,1.547,.076,.749,r.oak)
      for(const k of both)for(const j of both)r.tube(k*.659,.4,j*.282,.036,.759,ink)
      r.books(-.668,.814,-.138,6)
      r.box(.198,.822,.024,.492,.018,.313,ivory)
      r.tube(.548,.896,-.118,.064,.171,r.trim)
      for(const k of both){
        r.solid(k*.446,.728,.418,.418)
        r.tube(k*.446,.277,.728,.095,.447,steel)
        r.tube(k*.446,.048,.728,.182,.035,ink)
        r.tube(k*.446,.516,.728,.221,.077,n?0xb2784d:0x9f3d32)
      }
    })
    r.at(-3.66,5.65,pi,()=>{
      r.box(0,1.837,.051,1.213,1.49,.099,r.trim)
      r.print('poster',0,1.84,.101,1.112,1.37,.92)
    })
  }
  if(r.has('plants')){
    r.shrub(-4.769,-.633,0,1.51)
    r.shrub(-4.698,4.321,0,1.36)
    r.shrub(1.856,-4.662,0,1.189)
  }
  if(n<2){
    // Compact Taiwanese kitchenette near the entry.
    r.at(3.82,5.65,pi,()=>{
      r.solid(0,.416,2.69,.793)
      r.box(0,.443,.418,2.688,.877,.758,r.trim)
      r.box(0,.912,.418,2.722,.071,.817,ivory)
      for(let j=0;j<4;j++){
        const x=j*.653-.978
        r.box(x,.461,.824,.643,.749,.044,n?r.oak:0xcabda8)
        r.box(x,.735,.86,.27,.024,.031,gold)
        r.box(x,2.265,.245,.644,.764,.448,r.oak)
        r.box(x,1.978,.483,.277,.021,.042,gold)
      }
      r.lamp(0,1.869,.261,2.597,.023,.073,0xffe5c7,1.39)
      r.box(.525,.953,.465,.704,.015,.476,steel,'metal')
      r.box(.525,.961,.465,.622,.011,.413,0x717677,'metal')
      r.tube(.525,1.102,.157,.024,.312,steel)
      r.box(.525,1.247,.274,.048,.038,.263,steel,'metal')
      r.box(-.708,1.147,.336,.663,.391,.417,ivory)
      r.box(-.749,1.157,.554,.481,.29,.019,ink)
      r.lamp(-.438,1.182,.56,.095,.048,.007,0x54d3ae)
      r.tube(-.094,1.061,.425,.157,.222,cream)
      r.tube(-.094,1.189,.425,.164,.051,steel)
    })
  }
}

export function makeHome(tier:number,items:readonly string[],night:boolean){
  const r=new Flat(tier,items,night)
  art(r)
  shell(r)
  lights(r)
  workspace(r)
  bedroom(r)
  wardrobe(r)
  collection(r)
  stereo(r)
  lounge(r)
  floorSurface(r,tier,night,r.has('sofa'))
  return r.finish()
}
