import * as THREE from 'three'
import {group,piece,tint,Kit,chrome,dark,ivory,steel,rubber,TAU,type V,type Ring} from './actorsKit'
import {NO_MIRROR} from './perf'
export {makePerson,loadActors} from './actorsPeople'
export type RideKind = 'scooter'|'hatch'|'sport'|'taxi'|'police'|'van'
const {sin,cos,abs}=Math

function wheel(b:Kit,r:number,scooter:boolean,alloy:number){
  const w=scooter?.058:.087,n=scooter?32:28
  const ring=(x:number,rad:number):V[]=>Array.from({length:n},(_,i)=>[x,cos(i*TAU/n)*rad*r,sin(i*TAU/n)*rad*r])
  b.stitch(0x18191b,[ring(-w,.89),ring(-w*.7,.97),ring(-w*.29,.998),ring(w*.29,.998),ring(w*.7,.97),ring(w,.89)],false)
  for(const s of scooter?[-1,1]:[1]){
    b.stitch(0x202123,[ring(s*w,.89),ring(s*(w+.002),.844),ring(s*w,.717)],false)
    b.stitch(alloy,[ring(s*w,.722),ring(s*(w+.006),.699),ring(s*(w+.006),.675),ring(s*(w-.018),.63)],false)
    b.stitch(dark,[ring(s*(w-.018),.631),ring(0,.631)],false)
    b.tube(0x292e33,[s*(w-.043),0,0],[s*(w-.037),0,0],r*.49,r*.49,20)
    b.stitch(steel,[ring(s*(w-.034),.507),ring(s*(w-.033),.391)],false)
    const count=scooter?5:7
    for(let i=0;i<count;i++){
      const a=i*TAU/count
      const v=(ang:number,rad:number,x:number):V=>[s*x,cos(ang)*r*rad,sin(ang)*r*rad]
      const foot=v(a-.215,.14,w+.009),crown=v(a+.23,.14,w+.009)
      const inTip=v(a+.064,.672,w+.003),outTip=v(a+.209,.672,w+.003)
      b.quad(alloy,foot,crown,outTip,inTip)
      b.quad(steel,foot,inTip,v(a+.064,.66,w-.022),v(a-.23,.15,w-.023))
      b.quad(steel,crown,outTip,v(a+.209,.66,w-.022),v(a+.23,.15,w-.023))
      b.tube(chrome,v(a,.114,w+.017),v(a,.114,w+.023),.005,.005,5)
    }
    b.tube(steel,[s*(w-.01),0,0],[s*(w+.019),0,0],r*.202,r*.173,14)
    b.tube(chrome,[s*(w+.019),0,0],[s*(w+.023),0,0],r*.082,r*.077,12)
  }
}

// Interpolated profiles on exposed body panels, preserving the nominal collision envelope.
function rolled(b:Kit,tone:number,profile:Ring[],softness=.71){
  const rings:Ring[]=[]
  for(let i=0;i<profile.length-1;i++){
    const a=profile[Math.max(0,i-1)],p=profile[i],q=profile[i+1],d=profile[Math.min(profile.length-1,i+2)]
    const mid=p.map((v,j)=>((v!+q[j]!)*9-a[j]!-d[j]!)/16) as Ring
    mid[0]=(p[0]+q[0])*.5
    rings.push(p,mid)
  }
  rings.push(profile[profile.length-1])
  b.loft(tone,rings,32,softness)
}

function scooterShell(b:Kit,paint:number){
  const trim=tint(paint,.53),accent=0xffb956
  // Engine, center stand, stepped footboard and rear fairing.
  b.loft(dark,[[.158,.106,.245,-.277],[.243,.173,.288,-.316],[.428,.185,.3,-.339],[.502,.17,.269,-.34]],12,.54)
  b.loft(trim,[[.177,.139,.256,.166],[.21,.189,.292,.151],[.259,.197,.307,.144],[.28,.184,.306,.147]],24,.42)
  b.box(rubber,0,.283,.155,.388,.031,.608,.012)
  for(let i=-5;i<=5;i++)b.box(0x383a3b,i*.031,.3,.143,.007,.006,.442)
  for(const s of [-1,1]){
    b.tube(steel,[s*.096,.22,-.65],[s*.114,.284,-.19],.042,.068)
    b.tube(steel,[s*.108,.216,-.652],[s*.122,.549,-.401],.024,.018)
    for(let j=0;j<5;j++)b.tube(0x455a6a,[s*.111,.281+j*.036,-.61+j*.027],[s*.113,.30+j*.036,-.595+j*.027],.032,.032,7)
    b.tube(chrome,[s*.182,.24,-.07],[s*.184,.24,.371],.014,.014,6)
    b.tube(dark,[s*.197,.384,-.208],[s*.197,.357,-.328],.039,.026)
    b.tube(steel,[s*.221,.391,-.205],[s*.221,.37,-.336],.016,.015)
    b.tube(chrome,[s*.221,.361,-.337],[s*.221,.404,-.349],.01,.012)
  }
  rolled(b,paint,[[.285,.143,.187,-.218],[.34,.167,.225,-.242],[.405,.19,.328,-.367],[.474,.208,.415,-.422],[.562,.223,.442,-.421],[.637,.218,.433,-.422],[.69,.193,.421,-.41],[.721,.17,.378,-.397]],.72)
  for(const s of [-1,1]){
    const sweep:V[]=[[.16*s,.598,-.789],[.19*s,.578,-.735],[.207*s,.56,-.687],[.217*s,.548,-.625],[.224*s,.535,-.542],[.224*s,.519,-.408],[.218*s,.496,-.267],[.205*s,.482,-.204],[.189*s,.468,-.156]]
    for(let i=1;i<sweep.length;i++){
      const from=sweep[i-1],to=sweep[i]
      b.tube(trim,from,to,.008,.008,7)
      b.tube(chrome,[from[0],from[1]+.009,from[2]],[to[0],to[1]+.009,to[2]],.006,.006,6)
    }
    for(let j=0;j<4;j++) b.tube(0x244157,[s*(.214+.004*j),.535,-.213-j*.028],[s*(.211+.004*j),.584+j*.007,-.179-j*.028],.006,.006,6)
    b.tube(chrome,[s*.153,.666,-.633],[s*.131,.759,-.846],.014,.014)
    b.tube(chrome,[s*.131,.759,-.846],[s*.1,.764,-.87],.014,.014)
  }
  b.tube(chrome,[-.101,.764,-.87],[.101,.764,-.87],.014,.014,12)
  rolled(b,0x231f2d,[[.687,.177,.365,-.397],[.711,.193,.399,-.396],[.754,.19,.386,-.392],[.781,.156,.361,-.402],[.796,.134,.332,-.413]],.64)
  rolled(b,0x473237,[[.745,.176,.194,-.565],[.779,.182,.211,-.558],[.804,.161,.195,-.551],[.817,.12,.159,-.55]],.68)
  b.loft(0x796356,[[.716,.195,.397,-.396],[.721,.195,.397,-.396]],32,.64,false)
  for(let j=0;j<6;j++)b.tube(0x524044,[-.133,.814,-.443-j*.05],[.133,.814,-.443-j*.05],.0035,.0035,6)
  // Polished exhaust heat shield.
  b.tube(0x242738,[-.168,.251,-.247],[-.183,.352,-.819],.044,.072,10)
  b.tube(steel,[-.184,.343,-.781],[-.186,.359,-.842],.073,.058,10)
  b.tube(dark,[-.186,.359,-.842],[-.186,.362,-.854],.042,.04,10)
  b.tube(chrome,[-.211,.273,-.368],[-.219,.347,-.761],.024,.052,9)
  // Fender and rear registration.
  b.box(rubber,0,.417,-.878,.169,.294,.044,.012)
  b.box(dark,0,.447,-.91,.264,.154,.035,.009)
  b.box(0xfff7de,0,.445,-.93,.251,.14,.009)
  b.text('CS3-062',0,.443,-.936,.036,0x1e2a31,-1)
  for(const s of [-1,1])b.tube(steel,[s*.096,.494,-.938],[s*.096,.494,-.942],.007,.006)
  b.box(0x941735,0,.322,-.905,.115,.031,.014)
  b.box(chrome,0,.615,-.841,.279,.124,.077,.031)
  b.box(0x50132b,0,.62,-.854,.24,.107,.068,.029)
  b.lit=.91
  b.box(0xfa263b,0,.626,-.882,.181,.063,.023,.011)
  b.lit=1.65
  for(let j=0;j<3;j++)b.box(0xff5942,0,.609+j*.017,-.896,.144,.006,.006)
  b.lit=.81
  for(const s of [-1,1]){
    b.box(0xff9b38,s*.122,.612,-.871,.047,.055,.032,.012)
  }
  b.lit=0
  rolled(b,paint,[[.202,.116,.11,.386],[.274,.179,.125,.40],[.44,.183,.106,.461],[.636,.223,.104,.555],[.796,.206,.083,.557],[.892,.172,.07,.535],[.938,.111,.05,.525],[.953,.068,.036,.515]],.78)
  b.loft(trim,[[.323,.132,.047,.367],[.541,.168,.055,.433],[.843,.17,.044,.471],[.893,.132,.028,.477]],12,.7)
  b.loft(ivory,[[.465,.006,.016,.573],[.532,.014,.025,.606],[.661,.023,.026,.644],[.788,.029,.022,.627],[.864,.032,.022,.599]],12,.57)
  b.box(0x195058,0,.772,.65,.067,.077,.018,.008)
  b.box(chrome,0,.772,.661,.044,.013,.008)
  for(let j=0;j<3;j++){
    b.tube(steel,[-.041,.643+j*.023,.664],[.041,.643+j*.023,.664],.005,.005)
  }
  for(const s of [-1,1]){
    b.tube(chrome,[s*.177,.419,.469],[s*.202,.533,.531],.008,.008)
    b.tube(chrome,[s*.202,.533,.531],[s*.222,.643,.562],.008,.008)
    b.tube(chrome,[s*.222,.643,.562],[s*.208,.796,.557],.008,.008)
    b.tube(chrome,[s*.208,.796,.557],[s*.173,.892,.535],.008,.008)
    b.tube(chrome,[s*.142,.715,.633],[s*.154,.819,.604],.025,.023)
    b.lit=.23
    b.tube(accent,[s*.142,.715,.638],[s*.154,.819,.61],.021,.02,12)
    b.lit=0
  }
  b.tube(steel,[0,.836,.507],[0,1.059,.543],.051,.045)
}

function scooterBars(b:Kit,paint:number){
  // Offset relative to the steering column axis at z=.54.
  rolled(b,paint,[[.385,.07,.197,.133],[.419,.094,.224,.119],[.451,.099,.21,.118],[.485,.083,.159,.12],[.503,.054,.095,.12]],.82)
  b.loft(ivory,[[.461,.021,.178,.136],[.503,.02,.093,.119],[.506,.014,.078,.119]],8)
  for(const s of [-1,1]){
    b.tube(steel,[.101*s,.224,.127],[.078*s,.59,.011],.026,.024)
    b.tube(chrome,[.1*s,.326,.099],[.077*s,.561,.017],.018,.017)
    b.tube(chrome,[.073*s,.224,.126],[.135*s,.224,.126],.024,.024)
    b.tube(chrome,[.064*s,1.053,0],[.24*s,1.054,-.103],.025,.023)
    b.tube(0x252937,[.222*s,1.055,-.096],[.363*s,1.047,-.138],.029,.028,9)
    b.tube(chrome,[.357*s,1.048,-.137],[.369*s,1.048,-.14],.029,.026,9)
    b.tube(chrome,[.223*s,1.047,-.064],[.348*s,1.022,-.051],.012,.009)
    b.tube(steel,[.197*s,1.073,-.065],[.224*s,1.178,-.054],.012,.011)
    b.tube(chrome,[.224*s,1.178,-.054],[.326*s,1.244,-.039],.011,.01)
    b.tube(chrome,[.324*s,1.246,-.052],[.324*s,1.246,-.029],.068,.061,24)
    b.oval(dark,.324*s,1.246,-.028,.063,.063,.024,20)
    b.tube(0xb5d2de,[.324*s,1.246,-.053],[.324*s,1.246,-.058],.057,.057,24)
    b.tube(0xffa53d,[.186*s,1.03,-.035],[.185*s,1.029,.005],.032,.029,10)
  }
  b.loft(paint,[[.947,.089,.077],[1.003,.163,.104],[1.086,.235,.1,-.031],[1.137,.131,.095,-.008],[1.151,.067,.053]],12,.61)
  b.tube(chrome,[0,1.053,.058],[0,1.053,.115],.115,.106,32)
  b.tube(dark,[0,1.053,.111],[0,1.053,.121],.099,.097,32)
  b.lit=.94
  b.tube(0xffe2ab,[0,1.053,.12],[0,1.053,.137],.095,.086,32)
  b.oval(0xfff8cf,0,1.053,.137,.082,.082,.021,22)
  b.lit=.46
  for(let i=-2;i<=2;i++){
    const span=Math.sqrt(.08**2-(i*.026)**2),y=1.053+i*.026
    for(const s of [-1,1])b.tube(ivory,[0,y,.14+.021*span/.08],[s*span,y,.14],.0015,.0015,5)
  }
  b.lit=0
  b.box(dark,0,1.075,-.108,.157,.104,.048,.019)
  b.lit=.58
  for(let i=0;i<=8;i++){
    const a=TAU*(i-4)/14
    b.tube(ivory,[.039*sin(a),1.058+.039*cos(a),-.136],[.049*sin(a),1.058+.049*cos(a),-.136],.003,.003,4)
  }
  b.oval(steel,0,1.056,-.138,.007,.007,.003,12)
  b.lit=0
}

const brakeMat=new THREE.MeshBasicMaterial({color:0xff6e58})
const redMat=new THREE.MeshBasicMaterial({color:0xff344a})
const blueMat=new THREE.MeshBasicMaterial({color:0x489aff})
function motorbike(paint:number){
  const root=group(),steering=group(root,0,0,.54)
  piece(root,'bike'+paint,b=>scooterShell(b,paint))
  piece(steering,'handle'+paint,b=>scooterBars(b,paint))
  root.userData.handlebar=steering
  const needle=piece(steering,'gaugeNeedle',b=>{b.lit=.81;b.tube(0xff4c29,[0,0,0],[0,.04,0],.0023,.0013,6)},0,1.056,-.14)
  needle.castShadow=false
  needle.layers.set(NO_MIRROR)
  const radius=.224
  const makeTire=(b:Kit)=>wheel(b,radius,true,chrome)
  const rear=piece(root,'bikeTire',makeTire,0,radius,-.653)
  const front=piece(steering,'bikeTire',makeTire,0,radius,.127)
  const brake=piece(root,'bikeStop',b=>b.box(ivory,0,.627,-.901,.157,.048,.007),0,0,0,brakeMat)
  brake.visible=false
  brake.castShadow=false
  brake.layers.set(NO_MIRROR)
  let spin=0
  function update(speed:number,steer:number,braking:boolean,_t:number,dt:number){
    spin=(spin+speed*dt/radius)%TAU
    front.rotation.x=rear.rotation.x=spin
    steering.rotation.y=steer*(.055+.155/(1+abs(speed)*.29))
    needle.rotation.z=-1.795+Math.min(abs(speed)*3.6/140,1)*3.59
    brake.visible=braking
  }
  return {root,update}
}

type CarKind=Exclude<RideKind,'scooter'>
interface Dimensions{
  half:number
  wide:number
  roof:number
  belt:number
  radius:number
  axle:number
  frontBase:number
  frontTop:number
  rearBase:number
  rearTop:number
  topWidth:number
}
function spec(kind:CarKind):Dimensions{
  if(kind==='sport')return {half:2.25,wide:.96,roof:1.277,belt:.795,radius:.337,axle:1.373,frontBase:.978,frontTop:.072,rearBase:-1.716,rearTop:-.854,topWidth:.638}
  if(kind==='hatch')return {half:2.065,wide:.89,roof:1.51,belt:.904,radius:.318,axle:1.267,frontBase:1.141,frontTop:.446,rearBase:-1.903,rearTop:-1.425,topWidth:.705}
  if(kind==='van')return {half:2.47,wide:.98,roof:2.12,belt:1.13,radius:.363,axle:1.578,frontBase:1.769,frontTop:1.344,rearBase:-2.377,rearTop:-2.25,topWidth:.856}
  return {half:2.29,wide:.90,roof:1.489,belt:.891,radius:.326,axle:1.385,frontBase:.913,frontTop:.205,rearBase:-1.632,rearTop:-.975,topWidth:.691}
}

function carShell(b:Kit,paint:number,kind:CarKind,d:Dimensions){
  const {half:l,wide:w,belt:y,axle,radius:r,frontBase:f,frontTop:g,rearBase:a,rearTop:m,topWidth:u,roof:h}=d
  const sport=kind==='sport',van=kind==='van',cop=kind==='police',cab=kind==='taxi'
  const yN=van?.934:sport?.554:y-.176, yR=y-(sport?.012:.042)
  const body=paint, lip=tint(body,.67), hood=tint(body,1.1)
  const roof=cop?0x143763:body
  // Each successive ring is a transverse section from rear bumper to front lip.
  const sections:Ring[]=[
    [-l,w-.163,yR,.204],[-l+.04,w-.083,yR+.017,.165],[-l+.135,w-.03,yR+.032,.149],
    [a,w-.013,y,.152],[-axle,w+.006,y+.015,.147],[-.64,w,y,.152],[.53,w,y,.152],[f,w,y,.152],
    [l-.455,w-.012,yN+.111,.145],[l-.21,w-.027,yN+.073,.145],
    [l-.074,w-.076,yN+.039,.15],[l,w-.175,yN,.162]
  ]
  sections.sort((lhs,rhs)=>lhs[0]-rhs[0])
  b.stitch(body,sections.map(([z,x,t,bot=0]):V[]=>[
    [-x+.074,bot,z],[-x+.022,bot+.065,z],[-x+.006,bot+.126,z],[-x,t-.163,z],
    [-x+.009,t-.092,z],[-x+.056,t-.025,z],[-x+.125,t-.005,z],[-x+.233,t+.008,z],
    [0,t+.028,z],[x-.233,t+.008,z],[x-.125,t-.005,z],[x-.056,t-.025,z],
    [x-.009,t-.092,z],[x,t-.163,z],[x-.006,bot+.126,z],[x-.022,bot+.065,z],[x-.074,bot,z]
  ]).map(row=>row.reverse()))
  b.box(dark,0,.173,0,w*1.82,.083,l*1.85,.038)
  // Cabin, continuous window band and pillars.
  const waist=w-.062
  const glass=0x203047
  function cabin(x:number,Y:number,n:number,p:number):V[]{
    return [[0,Y+.034,p+.028],[x-.15,Y+.012,p],[x-.05,Y,p-.012],[x,Y,p-.089],[x,Y,n+.082],
      [x-.05,Y,n+.016],[x-.14,Y+.011,n],[0,Y+.035,n-.034],[-x+.14,Y+.011,n],[-x+.05,Y,n+.016],
      [-x,Y,n+.082],[-x,Y,p-.089],[-x+.05,Y,p-.012],[-x+.15,Y+.012,p]]
  }
  const low=y-.028,high=h-.09
  b.stitch(glass,[cabin(waist,low,a,f),cabin(.45*waist+.55*u+.015,.45*low+.55*high,.45*a+.55*m,.45*f+.55*g),cabin(u,high,m,g)],false)
  b.stitch(roof,[cabin(u+.022,high-.008,m-.035,g+.031),cabin(u+.018,high+.023,m-.032,g+.028),cabin(u-.028,h-.03,m+.045,g-.031),cabin(u-.132,h-.01,m+.129,g-.122)])
  const glassEdge=(t:number,rear:boolean):V=>[waist+(u-waist)*t+.014*sin(Math.PI*t),low+(high-low)*t,rear?a+(m-a)*t:f+(g-f)*t]
  for(const s of [-1,1]){
    const panel=(t:number,offset:number,back=false):V=>{
      const [x,yy,z]=glassEdge(t,back)
      return [s*(x+.008),yy,z+(back?offset:-offset)]
    }
    b.quad(0x11171f,panel(.921,.089),panel(.921,.082,true),panel(.999,.082,true),panel(.999,.089))
    for(const back of [true,false]){
      const top=panel(1,.081,back),base=panel(0,.082,back)
      b.tube(body,base,top,.054,.042,10)
    }
    b.tube(sport?dark:chrome,[s*(waist+.006),y+.001,a+.101],[s*(waist+.006),y+.001,f-.11],.012,.014,6)
    const seam=van?.39:sport?-.654:-.261
    b.quad(dark,[s*(waist+.019),low,seam+.06],[s*(waist+.019),low,seam-.058],[s*(u+.018),high,seam-.158],[s*(u+.018),high,seam-.036])
    if(van||kind==='hatch'){
      b.quad(body,panel(.01,.097,true),panel(.01,.429,true),panel(.55,.39,true),panel(.55,.087,true))
      b.quad(body,panel(.55,.087,true),panel(.55,.39,true),panel(.99,.358,true),panel(.99,.087,true))
      if(van)b.box(body,s*(u+.03),1.63,-.982,.075,.895,.099)
    }else{
      b.quad(roof,panel(.02,.045,true),panel(.02,sport?.56:.441,true),panel(.59,.183,true),panel(.59,.045,true))
      b.quad(roof,panel(.59,.045,true),panel(.59,.183,true),panel(.99,.149,true),panel(.99,.045,true))
    }
    // Door cut lines, waist trim, handles, mirrors, fender details.
    const x=s*(w+.002)
    b.box(lip,x,(y+.133)/2,seam,.009,y-.327,.013)
    b.tube(lip,[x,.237,seam],[x,.249,.838],.005,.005,4)
    b.tube(lip,[x,.249,.838],[x,y-.171,f-.1],.005,.005,4)
    const band=cop?0x12366a:cab?0x202737:lip
    if(cab||cop)b.box(band,x,cop?.605:.395,0,.014,cop?.263:.047,l*2-.415)
    else b.box(lip,x,.258,0,.014,.022,2*(axle-.358))
    if(cop){
      b.box(0x12366a,x,.381,0,.018,.212,l*2-.458)
      b.tube(0xf2c454,[x,.593,.331],[s*(w+.017),.593,.331],.118,.099,8)
      b.tube(0x315389,[s*(w+.018),.593,.331],[s*(w+.025),.593,.331],.069,.066,8)
      b.box(ivory,s*(w+.019),.59,-.71,.012,.035,.521)
    }
    if(cab)for(let k=0;k<15;k++){
      b.box(0x1c1d26,s*(w+.012),.568+((k%2)*.061),-.923+.114*k,.01,.06,.108)
    }
    for(const z of sport?[seam+.138]:[seam+.205,van?-.602:-.975]){
      b.box(sport?lip:chrome,s*(w+.006),y-.167,z,.024,.035,.177,.008)
    }
    b.tube(dark,[s*(waist-.021),y+.03,f-.225],[s*(w+.057),y+.124,f-.234],.032,.03)
    b.oval(body,s*(w+.07),y+.15,f-.247,.111,.062,.077,14)
    b.box(0x95afbe,s*(w+.07),y+.15,f-.321,.145,.064,.011)
    b.box(dark,s*(w-.029),.161,0,.098,.088,2*(axle-r),.029)
    for(const z of [-axle,axle]){
      b.tube(dark,[s*(w-.031),r,z],[s*(w+.015),r,z],r+.067,r+.044,20)
      const pts=(angle:number,R:number):V=>[s*(w+.019),r+cos(angle)*R,z+sin(angle)*R]
      for(let j=-6;j<6;j++){
        const p=j*.303
        b.quad(sport?lip:body,pts(p,r+.054),pts(p+.303,r+.054),pts(p+.303,r+.033),pts(p,r+.033))
      }
    }
  }
  // Raked windshield, rear-window heating filaments and wiper arms.
  for(const rear of [false,true]){
    const glassPoint=(t:number,fx:number):V=>{
      const [x,Y,z]=glassEdge(t,rear)
      return [fx*(x-.097),Y+.036,(rear?-.042:.042)+z]
    }
    if(!rear){
      for(const s of [-1,1])b.tube(rubber,glassPoint(.07,.36*s-.218),glassPoint(.16,.36*s+.201),.009,.009,5)
    }else{
      b.tube(0x211824,glassPoint(.859,-.19),glassPoint(.859,.19),.021,.021,7)
      if(!van)for(let j=0;j<5;j++){
        const t=.218+j*.114
        b.tube(0x2c333a,glassPoint(t,-.831),glassPoint(t,.831),.002,.002,4)
      }
    }
  }
  // Grilles, license plates and segmented lamps are separate insets.
  const grilleY=yN-.121
  b.box(steel,0,grilleY,l+.007,.778,sport?.076:.165,.071,.033)
  b.box(0x0e1219,0,grilleY,l+.025,.751,sport?.059:.146,.052,.022)
  for(let j=0;j<(sport?1:4);j++)b.box(0x4d5861,0,grilleY+(sport?0:j*.031-.046),l+.052,.693,.008,.009)
  b.oval(chrome,0,grilleY,l+.061,.052,.034,.01,14)
  b.oval(0x15344e,0,grilleY,l+.067,.032,.017,.009,10)
  b.box(0x11151d,0,.284,l-.019,w*.968,.167,.081,.031)
  b.box(dark,0,.251,-l+.018,w*1.544,.137,.079,.025)
  b.box(sport?dark:lip,0,.163,l-.05,w*1.67,.068,.195,.027)
  b.box(rubber,0,.161,-l+.052,w*1.67,.058,.185,.023)
  b.box(0x222932,0,.493,-l-.011,.484,.211,.046,.02)
  if(sport){
    b.box(dark,0,.661,-l-.007,1.633,.122,.061,.018)
    b.lit=.74
    b.box(0xf52b27,0,.678,-l-.041,1.139,.019,.013,.005)
    b.lit=0
    for(let j=-4;j<=4;j++)b.box(0x282c33,.096*j,.231,-l-.009,.018,.134,.092,.008)
  }
  for(const s of [-1,1]){
    const X=w-.32
    b.box(0x111820,s*X,yN-.103,l-.036,.375,sport?.102:.147,.137,.041)
    b.box(0x501521,s*X,yR-.132,-l+.023,.384,.14,.114,.036)
    const nose:V=[s*(w-.154),yN-.112,l+.023],wing:V=[s*(w-.022),yN+.023,l-.226]
    b.tube(dark,nose,wing,.068,.027,10)
    b.tube(0x581326,[s*(w-.158),yR-.135,-l-.019],[s*(w-.027),yR-.138,-l+.209],.067,.042,10)
    b.box(dark,s*(w-.293),.292,l-.026,.252,.136,.088,.029)
    for(let j=0;j<3;j++)b.box(0x424756,s*(w-.293),.263+j*.031,l+.022,.209,.01,.013)
    b.lit=2.05
    for(const off of [-.096,.005])b.tube(sport?0xe9f9ff:0xfff2cd,[s*(X+off),yN-.101,l+.025],[s*(X+off),yN-.101,l+.047],sport?.027:.045,sport?.026:.033,14)
    b.tube(0xe2f6ff,[s*(X-.148),yN-.066,l+.051],[s*(X+.136),yN-.056,l+.049],.008,.011)
    b.tube(0xe2f6ff,[s*(X+.136),yN-.056,l+.049],[s*(w-.013),yN+.047,l-.194],.012,.005)
    b.lit=1.01
    b.oval(0xffa035,s*(w-.162),yN-.122,l+.065,.024,.024,.013)
    b.tube(0xff2339,[s*(X-.141),yR-.107,-l-.044],[s*(X+.149),yR-.107,-l-.044],.024,.024)
    b.tube(0xff2339,[s*(X+.149),yR-.107,-l-.044],[s*(w-.007),yR-.103,-l+.169],.024,.014)
    b.box(0xff8c37,s*(X+.082),yR-.154,-l-.058,.096,.027,.023)
    b.box(ivory,s*(X-.082),yR-.154,-l-.058,.098,.018,.019)
    b.box(0x921022,s*(w-.242),.339,-l-.026,.126,.021,.017)
    b.lit=0
    if(!van){
      b.tube(steel,[s*.6,.211,-l+.034],[s*.6,.211,-l-.055],.066,.063,10)
      b.tube(rubber,[s*.6,.211,-l-.055],[s*.6,.211,-l-.06],.046,.046,10)
    }
  }
  for(const s of [-1,1]){
    const Y=s>0?.283:.492
    b.box(dark,0,Y,s*(l+.044),.416,.158,.035)
    b.box(0xfffee8,0,Y,s*(l+.067),.39,.139,.019)
    b.text(cop?'CS3-826':cab?'TC2-038':sport?'NCU-730':van?'CS6-380':'NCU-603',0,Y,s*(l+.079),.057,0x1e2a31,s)
  }
  if(sport){
    b.box(dark,0,.941,-1.993,1.779,.045,.228,.021)
    for(const s of [-1,1]){
      b.box(steel,s*.59,.861,-1.982,.029,.154,.149)
      b.box(dark,s*.872,.941,-1.993,.019,.098,.256,.007)
      b.tube(hood,[s*.518,y+.025,1.006],[s*.647,yN+.139,1.755],.021,.012,8)
      for(let j=0;j<4;j++){
        b.box(0x272c32,s*.369,.813-j*.009,.995+j*.048,.215-j*.011,.018,.024,.007)
      }
      b.box(dark,s*(w+.005),.496,-.677,.05,.17,.271,.02)
      for(let j=0;j<3;j++)b.box(steel,s*(w+.036),.451+j*.044,-.677,.015,.009,.237)
    }
  }
  if(van){
    b.box(dark,0,.759,-l-.006,.022,.64,.012)
    b.box(chrome,.138,.798,-l-.013,.169,.049,.039)
    for(const s of [-1,1])b.box(steel,s*.684,h+.012,-.435,.037,.031,3.155)
  }
  if(cab){
    b.box(dark,0,h+.017,-.375,.56,.035,.219,.011)
    b.lit=.85
    b.box(0xffeaab,0,h+.083,-.375,.48,.126,.173,.021)
    b.lit=0
    for(const s of [-1,1])b.text('TAXI',0,h+.085,-.375+s*.088,.084,0x322d27,s)
  }
  if(cop){
    b.box(dark,0,h+.024,-.302,1.218,.053,.227,.014)
    b.box(0x94253d,-.3,h+.083,-.302,.573,.088,.216,.025)
    b.box(0x23429b,.3,h+.083,-.302,.573,.088,.216,.025)
  }
}

export function makeRide(kind:RideKind,color?:number){
  if(kind==='scooter')return motorbike(color??0x29d5b6)
  const paint=kind==='police'?0xecf3fa:kind==='taxi'?0xffb81c:color??(kind==='hatch'?0x5f90c9:kind==='van'?0xeceadf:0xff4639)
  const d=spec(kind)
  const root=group()
  piece(root,kind+paint,b=>carShell(b,paint,kind,d))
  const wheels:THREE.Mesh[]=[]
  for(const z of [-d.axle,d.axle])for(const s of [-1,1]){
    const tire=piece(root,kind+'Tire',b=>wheel(b,d.radius,false,kind==='sport'?0xf3b359:chrome),s*(d.wide-.069),d.radius,z)
    tire.scale.x=s
    tire.rotation.order='YXZ'
    // The body's shadow already covers the wheels; four extra shadow draws per car bought nothing.
    tire.castShadow=false
    tire.layers.set(NO_MIRROR)
    wheels.push(tire)
  }
  const stop=piece(root,kind+'Stop',b=>{
    for(const s of [-1,1])b.box(ivory,s*(d.wide-.317),d.belt-(kind==='sport'?.119:.149),-d.half-.072,.289,.042,.008)
  },0,0,0,brakeMat)
  stop.visible=false
  stop.castShadow=false
  stop.layers.set(NO_MIRROR)
  const flashes:THREE.Mesh[]=[]
  if(kind==='police'){
    for(const s of [-1,1]){
      const bar=piece(root,'bar',b=>b.box(ivory,0,0,0,.568,.084,.224,.018),s*.3,d.roof+.091,-.302,s<0?redMat:blueMat)
      bar.castShadow=false
      bar.layers.set(NO_MIRROR)
      flashes.push(bar)
    }
  }
  let spin=0
  function update(speed:number,steer:number,braking:boolean,t:number,dt:number){
    spin=(spin+speed*dt/d.radius)%TAU
    for(const w of wheels)w.rotation.x=spin
    wheels[2].rotation.y=wheels[3].rotation.y=steer*.32
    stop.visible=braking
    if(flashes.length){
      const flash=Math.floor(t*13)%6
      flashes[0].visible=flash===0||flash===2
      flashes[1].visible=flash===3||flash===5
    }
  }
  return {root,update}
}
