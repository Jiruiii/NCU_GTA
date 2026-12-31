import {makeRide} from './actors'
import {Interior, black, iron, steel, cream, wood, tau} from './interiorsKit'

const both=[-1,1], red=0xad2927, gold=0xffce64
const packages=['#cc3137','#2d7183','#663830','#d57d2e','#3a7e4c','#524668','#e1c37c','#339dc2']
type Goods='drinks'|'fruit'|'bread'|'grocery'|'pharmacy'|'paper'|'tools'|'records'|'clocks'|'glasses'|'phones'|'flowers'|'books'

function greens(r:Interior,x:number,y:number,z:number,scale:number,flowers=false){
  const a=scale*.17,col=flowers?r.choice([0xfe6e7e,0xffdb67,0xef4f38,0xeec8ff,0xfffdea]):0
  r.tube(x,y+a*.8,z,a,1.6*a,flowers?cream:0x975038,'pot')
  r.tube(x,y+1.58*a,z,a*1.04,.29*a,flowers?steel:0x794531)
  r.tube(x,y+1.74*a,z,.94*a,.03*a,0x322016)
  for(let j=0;j<10;j++){
    const b=j*tau/5+.3*r.rng(),p=j<5?.64:.23
    const ax=Math.sin(b)*p*a,az=Math.cos(b)*p*a
    const l=(flowers?1.2:1.95)*a*(.67+r.rng()*.5)*(j<5?.7:1)
    r.mesh('round',x+ax,y+1.65*a+l,z+az,a*.28,l,.18*a,r.choice([0x477832,0x356636,0x5a8130]),1,p,0,b)
    if(flowers)r.mesh('round',x+1.78*ax,y+1.6*a+1.92*l,z+1.78*az,a*.41,a*.48,a*.41,col)
  }
}

function packageArt(r:Interior,kind:Goods,n:number){
  const products=kind==='pharmacy'?['健','益生菌','維他命','C','B群','鈣片','晶亮','維生素']:
    kind==='tools'?['MOTO','PRO','LED','EX','MAX','WAX','T-11','FIX']:
    kind==='records'?['FLOW','海岸','霓虹','BEAT','MIX','河流','夜市','SUN']:
    kind==='paper'?['A4','A3','B5','彩印','80g','B4','A4','90g']:
    kind==='drinks'?['烏龍','礦泉','咖啡','果汁','綠茶','葡萄','奶茶','氣泡']:
    ['紅茶','鮮乳','咖啡','麥片','綠茶','葡萄','牛奶','汽水']
  return r.tile(kind+n,63,kind==='records'?63:89,(g,w,h)=>{
    g.fillStyle=packages[n];g.fillRect(0,0,w,h)
    g.fillStyle=n%2?'#fff6df':'#ecdba5'
    g.beginPath();g.arc(w*.5,h*.36,25,0,tau);g.fill()
    g.fillStyle='#ffffff';g.fillRect(6,h-15,w-12,2)
    if(kind==='records'){
      g.fillStyle='#141427';g.fillRect(0,3*h/5,w,h/2)
      r.text(g,products[n],w*.5,h*.8,w-12,15,'#ffefdb')
    }else{
      r.text(g,products[n],w*.5,h*.37,w-9,25,packages[n],900)
      r.text(g,'TAIWAN',w*.5,h*.78,w-4,9,'#fffdf3')
    }
  })
}

function product(r:Interior,kind:Goods,i:number,y:number,x:number,z:number,width:number){
  const n=i%8,col=packages[n],h=.192+.018*((n+3)%4)
  if(kind==='drinks'){
    const cap=n%3===0
    r.tube(x,y+h*.5,z,.053,h,col)
    r.tube(x,y+h+.009,z,.047,cap?.014:.041,cap?steel:col,'cone')
    if(!cap)r.tube(x,y+h+.038,z,.026,.024,n%2?cream:gold)
    r.print(packageArt(r,kind,n),x,y+h*.52,z+.054,.08,.132)
  }else if(kind==='fruit'||kind==='bread'){
    const tint=kind==='fruit'?[0xdb4131,0xe3cc63,0xf29c37,0x9dca47,0xbc3231,0xf7d849,0x739747,0xeb9765][n]:n%2?0xe2a557:0xb1652c
    for(let j=0;j<3;j++){
      const a=width*(.37+.09*r.rng())
      r.mesh('round',x+r.rng()*.023,y+a+.02,z-.156*j,a,a*.94,a,tint)
      if(kind==='fruit')r.tube(x,y+2*a+.018,z-.156*j,.01,.039,0x54702b)
      else for(let k=-1;k<=1;k++)r.mesh('round',x+k*.48*a,y+1.83*a,z-.156*j,.011,.015,.53*a,0xffcf90)
    }
  }else if(kind==='books'){
    const count=4
    for(let j=0;j<count;j++){
      const a=x+width*((j+.5)/count-.5),b=.222+r.rng()*.09
      r.box(a,y+.5*b,z,width/count-.004,b,.22,r.choice(packages))
      r.box(a,y+b-.047,z+.11,width/count-.014,.013,.006,cream)
      r.box(a,y+.035,z+.11,width/count-.01,.034,.006,steel)
    }
  }else if(kind==='flowers')greens(r,x,y,z,.52,true)
  else if(kind==='phones'){
    r.box(x,y+.083,z,.083,.166,.019,black)
    r.print('phone',x,y+.083,z+.011,.072,.151,1.24)
    r.box(x,y+.023,z+.019,.049,.024,.061,steel)
  }else if(kind==='glasses'){
    for(const k of both){
      r.mesh('round',x+.041*k,y+.051,z,.039,.032,.008,n%3?iron:black)
      r.box(x+.076*k,y+.068,z-.075,.008,.012,.15,iron)
    }
    r.box(x,y+.064,z,.03,.006,.006,iron)
  }else if(kind==='clocks'){
    r.mesh('drum',x,y+.105,z,.1,.05,.1,n%2?gold:black,1,tau/4)
    r.mesh('drum',x,y+.105,z+.03,.089,.01,.089,cream,1,tau/4)
    r.mesh('box',x+.029,y+.127,z+.04,.071,.008,.006,black,1,0,.648)
    r.mesh('box',x-.014,y+.121,z+.04,.045,.009,.006,black,1,0,-.824)
  }else if(kind==='records'){
    r.box(x,y+.135,z,.264,.27,.07,col)
    r.print(packageArt(r,kind,n),x,y+.135,z+.037,.261,.265)
  }else{
    const w=width*.875
    r.box(x,y+h/2,z,w,h,.183,col)
    r.print(packageArt(r,kind,n),x,y+.5*h,z+.094,w*.98,h*.99)
    if(n%3===1)r.box(x,y+h+.012,z,.061,.023,.061,cream)
  }
}

function rack(r:Interior,w:number,kind:Goods,island=false){
  const fridge=kind==='drinks',tall=!island,record=kind==='records'
  const height=tall?(fridge?2.28:2.05):1.32
  const woodwork=['books','bread','fruit','records','flowers'].includes(kind)
  const frame=woodwork?0x734127:fridge?black:iron
  const board=woodwork?wood:steel
  const depth=fridge?.73:.63
  const count=kind==='flowers'?2:kind==='fruit'||kind==='bread'?3:tall?5:3
  r.solid(0,0,w,depth)
  r.box(0,.083,0,w,.166,depth,frame)
  r.box(0,height/2,-depth*.47,w,height,.037,woodwork?0x543728:fridge?0x37434b:0x989698)
  for(const k of both)r.box(k*(w-.044)/2,height/2,0,.044,height,depth,frame)
  const step=((tall?2:1.264)-.17)/count
  const width=w-.119
  const cols=Math.floor(width/(kind==='flowers'?.41:record?.306:kind==='clocks'?.238:kind==='glasses'?.215:kind==='drinks'?.137:.18))
  const batch=Math.floor(r.rng()*8)
  for(let j=0;j<count;j++){
    const y=.189+step*j
    r.box(0,y-.023,0,width+.043,.046,depth-.023,board,'metal')
    r.box(0,y-.021,depth*.5-.007,width+.054,.036,.013,r.style)
    for(let k=-1;k<=1;k++)r.box((width/3)*k,y-.02,depth*.5+.003,.177,.032,.009,k?cream:gold)
    for(let i=0;i<cols;i++){
      if((j+i*2)%7===0&&r.rng()>.64)continue
      const x=width*((i+.5)/cols-.5)
      const index=batch+j*3+Math.floor(i/(record?1:3))+r.id
      product(r,kind,index,y,x,kind==='flowers'?0:fridge?.18:.154,width/cols)
    }
  }
  r.box(0,height-.026,0,w,.052,depth,frame)
  if(island&&kind==='flowers'){
    greens(r,-.51,height,-.02,.66)
    greens(r,.36,height,0,.87,r.rng()>.45)
  }
  if(fridge){
    r.box(0,height-.157,0,w,.261,depth,black)
    r.print(r.label('冷 藏 飲 品    /    CHILLED','#196e81','#f1ffff',7),0,height-.159,depth/2+.004,w-.069,.215,1.7)
    for(const k of both){
      r.lamp((w/2-.067)*k,1.088,.264,.023,1.779,.018,0xdfffff,2)
      r.box(k*w*.25,1.084,.32,w*.5-.043,1.809,.013,0xa2e2ff,'glass')
      r.box(.012*k,1.084,.328,.025,1.845,.061,iron)
      r.box(.051*k,1.055,.375,.023,.466,.05,black)
    }
  }
}

function table(r:Interior,round:boolean){
  const cafe=r.cat==='tea'||r.arcade
  const top=cafe?0x995e32:r.choice([0xdba777,0xbd7d43,0xc69761])
  const chair=cafe?0x603e2b:r.id%2===0?0xae2025:0x2c788f
  r.solid(0,0,1.16,1.714)
  if(round)r.tube(0,.743,0,.55,.073,top)
  else r.box(0,.743,0,1.156,.07,.813,top)
  r.tube(0,.36,0,.063,.69,iron);r.tube(0,.035,0,.324,.07,black)
  for(const k of both){
    const z=.638*k
    r.tube(0,.435,z,.218,.071,chair)
    for(const a of both)for(const b of both)r.box(.128*a,.206,z+.113*b,.046,.412,.046,chair)
    if(cafe){
      for(const a of both)r.box(.143*a,.631,z+.166*k,.038,.452,.044,chair)
      r.box(0,.819,z+.166*k,.38,.17,.043,chair)
    }
    if(!cafe){
      if(k===-1||r.rng()>.54){
        r.tube(-.103,.795,k*.22,.129,.026,cream)
        r.tube(-.103,.859,k*.22,.111,.114,cream,'pot')
        r.tube(-.103,.916,k*.22,.1,.008,0x914526)
        for(let i=0;i<7;i++)r.mesh('round',r.rng()*.11-.16,.928,r.rng()*.11+k*.22-.055,.017,.009,.016,i%3?0xaade69:0x653a29)
        for(let j=0;j<2;j++)r.box(.062+j*.018,.79,k*.212,.011,.01,.241,0x482d1d)
      }
    }else{
      r.tube(-.141,.8,k*.219,.114,.026,cream)
      r.tube(-.141,.861,k*.219,.069,.123,r.id%3?cream:r.style,'pot')
      r.tube(-.141,.921,k*.219,.062,.008,0x362319)
      r.tube(-.063,.863,k*.219,.018,.064,cream)
    }
  }
  if(cafe)greens(r,.24,.778,0,.339,true)
  else{
    r.tube(.314,.86,.051,.074,.162,0x9f2924)
    for(let i=0;i<13;i++)r.tube(.271+.083*r.rng(),.956,.011+.08*r.rng(),.009,.248+.032*r.rng(),0xd19b59)
    r.tube(.309,.865,-.091,.045,.17,0x372523,'cone')
    r.tube(.309,.966,-.091,.024,.042,red)
  }
  r.box(-.34,.827,.018,.149,.101,.168,cream)
  r.box(-.34,.894,.018,.099,.049,.017,0xffffff)
}

function cartons(r:Interior){
  r.solid(0,0,1.23,1.42)
  for(let i=-2;i<=2;i++)r.box(.244*i,.119,0,.216,.05,1.42,wood)
  for(let i=-1;i<=1;i++)r.box(0,.049,i*.643,1.23,.098,.126,0x8c582b)
  for(const i of both)for(const j of both){
    const count=Math.ceil(r.rng()*3)+1
    for(let l=0;l<count;l++){
      const y=.145+.381*(l+.5)
      r.box(i*.292,y,j*.346,.57,.38,.675,r.choice([0x96603d,0xba8752,0xad784f,0xc48d5a]))
      r.box(i*.292,y,j*.346,.063,.385,.679,0xeac99c)
      r.print(r.label('↑↑  易碎','#eee5d7','#3a3126',3),i*.292+.137,y+.051,j*.346+.342,.173,.066)
    }
  }
}


function tires(r:Interior){
  r.solid(0,0,2.21,.63)
  for(const x of [-.77,-.25,.25,.77]){
    const n=5+Math.floor(6*r.rng())
    for(let i=0;i<n;i++){
      const y=.136*(i+.5)
      r.tube(x,y,0,.248,.13,black)
      for(const k of both)r.tube(x,y+.027*k,0,.252,.032,0x15171a)
    }
    r.tube(x,n*.136,0,.158,.005,0x171719)
  }
  // A single sample rim hung above the stack.
  for(const [radius,z,col] of [[.317,-.221,black],[.218,-.165,steel],[.18,-.157,iron],[.056,-.116,steel]]){
    r.mesh('drum',0,1.994,z,radius,.1,radius,col,1,tau/4)
  }
  for(let i=0;i<4;i++)r.mesh('box',0,1.994,-.093,.403,.031,.013,steel,1,0,tau*i/8)
  for(const k of both)r.print(r.label(k===-1?'原廠認證':'精選輪胎','#bd3022','#fff6d7',3.2),k*.726,1.991,-.281,.673,.22)
}

function workbench(r:Interior){
  r.solid(0,0,2.145,.724)
  r.box(0,.462,0,2.112,.924,.658,black)
  r.box(0,.921,0,2.145,.084,.724,steel,'metal')
  for(const k of both){
    r.box(.514*k,.472,.335,.993,.794,.026,r.style)
    for(let j=0;j<5;j++){
      const y=.131+.153*j
      r.box(.514*k,y,.356,.946,.023,.025,black)
      r.box(.514*k,y+.036,.365,.822,.036,.037,steel,'metal')
    }
  }
  const panel=r.tile('pegboard',464,214,(g,w,h)=>{
    g.fillStyle='#717d7d';g.fillRect(0,0,w,h)
    for(let x=6;x<w;x+=11)for(let y=8;y<h;y+=11){
      g.fillStyle='#a6abaf';g.fillRect(x,y+1,4,4)
      g.fillStyle='#232327';g.fillRect(x,y,4,4)
    }
  })
  r.box(0,1.476,-.289,2.08,1.091,.084,iron)
  r.print(panel,0,1.471,-.243,1.963,1.008)
  r.box(0,2.03,-.117,2.119,.079,.475,black)
  r.lamp(0,1.981,.05,1.94,.033,.041,cream)
  for(let j=0;j<8;j++){
    const x=-.837+j*.103,h=.19+.032*j
    r.mesh('drum',x,1.848,-.209,.039,.036,.039,steel,1,tau/4)
    r.mesh('drum',x,1.848,-.185,.023,.019,.023,iron,1,tau/4)
    r.box(x,1.816-h/2,-.209,.025,h,.016,steel,'metal')
    r.box(x,1.826-h,-.207,.032,.084,.022,j%2?black:red)
  }
  for(const x of [.213,.584]){
    r.mesh('drum',x,1.596,-.196,.156,.08,.156,black,1,tau/4)
    r.mesh('drum',x,1.596,-.141,.123,.032,.123,steel,1,tau/4)
    r.mesh('drum',x,1.596,-.109,.07,.036,.07,iron,1,tau/4)
  }
  for(let j=0;j<5;j++){
    const x=-.903+j*.144
    r.tube(x,1.084,.034,.06,.242,packages[j])
    r.tube(x,1.211,.034,.047,.055,black,'cone')
    r.print(packageArt(r,'tools',j),x,1.078,.097,.088,.139)
  }
  for(const x of [.216,.67]){
    const tint=r.choice([red,cream,black,r.style])
    r.mesh('round',x,1.117,.038,.171,.169,.179,tint)
    r.mesh('round',x,1.099,.117,.173,.105,.142,0x19303c)
    r.mesh('round',x-.032,1.146,.237,.088,.011,.013,0x82a6aa)
    r.tube(x,1.003,.038,.163,.063,black)
  }
}

function freight(r:Interior){
  r.solid(0,0,2.19,.747)
  for(const k of both)for(const j of both)r.box(k*1.057,1.21,j*.329,.07,2.42,.073,0x19548c)
  for(let i=0;i<4;i++){
    const y=.114+i*.587
    r.box(0,y,0,2.143,.082,.687,0xb95416)
    r.box(0,y,.352,1.934,.038,.012,gold)
    for(let j=-2;j<=2;j++){
      const h=.32+.171*r.rng(),x=j*.394
      if(i>1&&r.rng()>.78)continue
      r.box(x,y+.041+h/2,0,.389,h,.594,r.choice([0xaf8757,0xcc924f,0xb48d68]))
      r.box(x,y+.041+h/2,0,.058,h+.003,.597,0xe1bf8b)
      r.print(r.label('↑↑  易碎','#eee5d7','#3a3126',3),x+.105,y+.186,.302,.122,.064)
    }
  }
}

function keyRack(r:Interior){
  r.solid(0,0,2.096,.624)
  r.box(0,1.052,0,2.089,2.104,.589,0x543722)
  r.box(0,1.306,.297,1.935,1.408,.019,0x392a24)
  for(let i=-3;i<=3;i++){
    for(let j=0;j<=3;j++){
      const x=i*.268,y=.773+.336*j
      r.box(x,y,.315,.243,.301,.035,0x704731)
      r.print(r.label((6-j)+'0'+(i+4),'#e8bf71','#543018',1.72),x,y+.045,.336,.126,.074)
      if(r.rng()>.45){
        r.box(x,y-.061,.36,.013,.113,.016,gold)
        r.box(x,y-.105,.36,.054,.055,.019,gold)
      }
    }
  }
}

function lantern(r:Interior){
  r.tube(0,3.285,0,.012,.979,black)
  r.tube(0,2.798,0,.107,.079,black)
  r.tube(0,2.211,0,.107,.079,black)
  for(let i=-5;i<=5;i++){
    const radius=Math.sqrt(1-i*i/39)*.209
    r.tube(0,2.505+.049*i,0,radius,.051,0xea4d1c,'lamp')
    r.tube(0,2.491+.049*i,0,radius+.002,.006,0xb12a14)
  }
  for(let i=-3;i<=3;i++)r.tube(i*.011,2.119,0,.004,.176,red)
  r.print(r.label(r.info[1],'#e94b23','#311412',3),0,2.52,.213,.35,.122)
}

function pendant(r:Interior){
  r.tube(0,3.248,0,.011,1.097,black)
  r.tube(0,2.624,0,.219,.191,r.id===7?0x412a1c:r.style,'cone')
  r.mesh('lamp',0,2.519,0,.19,.03,.19,0xffdf99,2.3)
}
function scooter(r:Interior,x:number,z:number,side:number){
  const vehicle=makeRide('scooter',r.choice([0x264b68,red,0xeeeeeb,gold])).root
  vehicle.position.set(x,.17,z);vehicle.rotation.y=-side*.25
  r.scene.add(vehicle)
  r.solid(x,z,1.25,2.11)
  r.box(x,.057,z,1.16,.114,2,black)
  r.box(x,.14,z,1.25,.056,2.11,r.id===0?red:iron,'metal')
  for(const k of both)r.lamp(x+k*.55,.17,z,.018,.008,2.06,gold)
}

function screenArt(r:Interior){
  if(!r.arcade&&!r.electronics&&r.id!==31&&r.id!==17)return
  r.tile('play',384,218,(g,w,h)=>{
    const bg=g.createLinearGradient(0,0,0,h)
    bg.addColorStop(0,'#081425');bg.addColorStop(.49,'#823881');bg.addColorStop(.7,'#ef7b76')
    g.fillStyle=bg;g.fillRect(0,0,w,h)
    for(let i=0;i<60;i++){g.fillStyle='#ffe5dc';g.fillRect(r.rng()*w,r.rng()*114,1,1)}
    g.fillStyle='#ffb25f';g.beginPath();g.arc(w/2,133,42,0,tau);g.fill()
    g.fillStyle='#140e2f';g.fillRect(0,141,w,h-141)
    for(let i=0;i<100;i++)g.fillRect(r.rng()*w,96+45*r.rng(),r.rng()*9+2,67)
    g.strokeStyle='#3666bd';g.lineWidth=1;g.beginPath()
    for(let i=-14;i<=14;i++){g.moveTo(w/2+8*i,145);g.lineTo(w/2+67*i,h)}
    for(let i=0;i<9;i++){g.moveTo(0,145+i*i);g.lineTo(w,145+i*i)}
    g.stroke()
    r.text(g,r.arcade?'N E O N   R U N':'FORMOSA',w*.5,69,w-34,36,'#f8fff3',900)
    r.text(g,r.arcade?'PRESS  START':'DIGITAL     DISPLAY',w*.5,179,w-16,16,'#ffefe0')
    g.fillStyle='#00122933'
    for(let i=0;i<h;i+=3)g.fillRect(0,i,w,1)
  })
  r.tile('phone',71,148,(g,w,h)=>{
    g.fillStyle='#175982';g.fillRect(0,0,w,h)
    r.text(g,'19:54',w*.5,28,w-2,18,'#eefffb')
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      g.fillStyle=packages[(i+j*3)%8];g.fillRect(6+16*i,91+16*j,11,11)
    }
  })
  if(!r.arcade)return
  r.tile('dance',384,218,(g,w,h)=>{
    const bg=g.createLinearGradient(0,0,w,h)
    bg.addColorStop(0,'#08132a');bg.addColorStop(.68,'#125562');bg.addColorStop(1,'#ee7e93')
    g.fillStyle=bg;g.fillRect(0,0,w,h)
    for(let i=0;i<32;i++){
      const x=i*12
      g.fillStyle=['#08526a','#3a88a3','#34a29f'][i%3]
      for(let j=0;j<6+Math.sin(.82*i)*4;j++)g.fillRect(x,212-j*8,9,5)
    }
    r.text(g,'BEAT   SYNC',w*.5,58,w-45,43,'#fff8e1',900)
    r.text(g,'←    ↑    ↓    →',w*.5,112,w-42,43,'#f7b291')
    r.text(g,'SELECT   SONG',w*.5,182,w-28,14,'#fffbec')
    g.fillStyle='#00122933'
    for(let i=0;i<h;i+=3)g.fillRect(0,i,w,1)
  })
}

function gameDesk(r:Interior,arcade:boolean){
  const display=r.arcade&&r.rng()>.57?'dance':'play'
  if(arcade){
    r.solid(0,0,.976,.736)
    const tint=r.choice([0xff4477,0x55d1ff,0x7c72ff])
    r.box(0,.452,0,.886,.904,.648,black)
    r.box(0,.946,.029,.954,.101,.688,iron)
    r.box(0,1.412,-.11,.86,.829,.47,black)
    r.print(display,0,1.398,.129,.77,.466,1.73)
    r.box(0,1.839,0,.946,.29,.649,black)
    r.print(r.label('GALAXY','#261338','#ff87ec',4),0,1.841,.331,.796,.211,2.3)
    for(const k of both){
      r.box(k*.462,1.02,-.034,.068,1.942,.626,black)
      r.lamp(.459*k,1.049,.285,.024,1.816,.017,tint)
      r.tube(.216*k,1.046,.24,.013,.114,steel)
      r.mesh('round',.216*k,1.133,.24,.046,.046,.046,red)
      for(let j=1;j<=2;j++)r.tube(.209*k+.07*j,1,.207,.026,.024,tint,'lamp')
      r.box(.142*k,.643,.329,.092,.149,.023,iron)
      r.lamp(.142*k,.661,.344,.047,.049,.009,red)
    }
  }else{
    r.solid(0,0,1.117,.69)
    r.box(0,.366,0,1.105,.732,.597,iron)
    r.box(0,.379,.302,1.002,.555,.018,black)
    r.box(0,.772,0,1.117,.084,.676,r.arcade?black:steel)
    r.box(0,.834,-.132,.36,.041,.22,black)
    r.box(0,.935,-.132,.081,.187,.081,iron)
    r.box(0,1.216,-.111,1.012,.574,.069,black)
    r.print(display,0,1.216,-.074,.951,.531,1.23)
    r.box(-.07,.826,.167,.498,.027,.163,black)
    for(let j=0;j<4;j++)for(let i=0;i<13;i++)r.box(-.285+i*.036,.848,.112+j*.036,.032,.013,.032,(i+j)%3?iron:steel)
    r.mesh('round',.288,.84,.167,.045,.031,.067,black)
    r.lamp(0,.712,.306,1.058,.027,.016,r.fg)
  }
}

function pool(r:Interior){
  r.solid(0,0,1.443,2.612)
  r.box(0,.716,0,1.4,.217,2.58,0x502725)
  r.box(0,.822,0,1.315,.044,2.518,0x107359)
  for(const k of both){
    r.box(.673*k,.843,0,.097,.119,2.612,0x5d3829)
    r.box(0,.84,1.245*k,1.318,.115,.121,0x5d3829)
    for(const s of both)r.tube(k*.548,.316,s*1.089,.093,.632,black,'pot')
    for(let i=-1;i<=1;i++)r.tube(k*.612,.87,i*1.176,.058,.059,black)
  }
  const colors=[cream,0xeeaa44,red,0x265ba6,0xe9479c,0xffffff,black]
  for(let j=0;j<10;j++)r.mesh('round',(r.rng()-.5)*1.087,.883,(r.rng()-.5)*2.021,.041,.041,.041,colors[j%7])
  for(const k of both)r.tube(0,2.961,k*.713,.013,1.6,black)
  r.box(0,2.163,0,.4,.17,1.631,r.style)
  r.lamp(0,2.071,0,.373,.018,1.545,cream)
}

function sofa(r:Interior){
  r.solid(0,0,2.112,.754)
  const col=r.arcade?0x701c49:0x744431
  r.box(0,.219,0,2.096,.404,.69,black)
  r.box(0,.668,-.29,2.096,.545,.172,col)
  for(const k of both){
    r.box(.475*k,.444,.087,.918,.147,.581,col)
    r.box(.992*k,.46,0,.13,.35,.752,col)
    r.box(.439*k,.7,-.186,.842,.419,.081,col)
  }
}
function television(r:Interior){
  r.box(0,1.845,-.218,1.752,1.034,.112,black)
  r.print('play',0,1.845,-.158,1.67,.946,1.357)
  r.lamp(.725,1.357,-.158,.032,.011,.016,0x62ff83)
}

function washer(r:Interior,printer=false){
  r.solid(0,0,1.016,.73)
  if(printer){
    r.box(0,.557,0,.881,1.114,.71,cream)
    for(let i=0;i<4;i++){
      r.box(0,.128+.198*i,.362,.83,.181,.014,steel)
      r.box(0,.152+.198*i,.369,.264,.038,.032,iron)
    }
    r.box(0,.926,.277,.85,.25,.192,black)
    r.box(.092,.836,.294,.44,.024,.246,0xffffff)
    r.box(0,1.106,0,1.001,.164,.673,iron)
    r.box(0,1.207,-.038,.872,.087,.481,steel)
    r.box(.274,1.229,.256,.261,.083,.132,black)
    r.lamp(.274,1.231,.326,.191,.066,.01,0x9efbfc)
    return
  }
  for(let i=0;i<(r.id===24?2:1);i++){
    const y=i*1.162
    r.box(0,y+.571,0,.958,1.142,.713,steel,'metal')
    r.box(0,y+.959,.345,.945,.21,.078,r.style)
    r.box(.201,y+.961,.389,.295,.113,.018,black)
    r.lamp(.201,y+.966,.402,.162,.045,.014,0xc0ffe1)
    for(let j=0;j<4;j++)r.box(-.359+j*.081,y+.955,.389,.056,.036,.027,cream)
    for(const [radius,z,col] of [[.331,.36,black],[.308,.377,iron],[.274,.39,steel],[.242,.401,0x173041]])
      r.mesh('drum',0,y+.481,z,radius,.043,radius,col,1,tau/4)
    r.mesh('round',-.073,y+.59,.425,.122,.04,.006,0x537682,1,0,.561)
  }
}

function salon(r:Interior){
  r.solid(0,.465,1.351,1.523)
  r.box(0,1.537,-.234,1.28,1.924,.128,0x583327)
  r.box(0,1.65,-.146,1.12,1.54,.052,0xb0c9cb,'metal')
  r.box(0,.819,-.062,1.348,.083,.474,wood)
  r.tube(0,.066,.817,.317,.132,black)
  r.tube(0,.354,.817,.062,.461,steel)
  r.box(0,.581,.817,.641,.119,.687,black)
  r.box(0,.931,1.118,.624,.681,.107,black)
  for(const k of both){
    r.lamp(k*.513,1.65,-.107,.024,1.424,.021,cream)
    r.box(.321*k,.765,.817,.079,.117,.488,iron)
    r.box(.321*k,.641,.917,.064,.234,.06,black)
    for(let i=0;i<3;i++){
      r.tube((.282+i*.133)*k,.961,0,.033,.2,r.choice(packages))
      r.tube((.282+i*.133)*k,1.08,0,.026,.038,steel)
    }
  }
}

function foodPrep(r:Interior){
  r.solid(0,0,2.149,.737)
  r.box(0,.45,0,2.072,.9,.681,steel,'metal')
  r.box(0,.925,0,2.149,.058,.737,iron)
  for(const k of both){
    r.box(k*.51,.455,.344,.978,.756,.024,iron)
    r.box(k*.131,.584,.371,.039,.262,.041,steel)
  }
  if(r.cat==='tea'){
    for(let i=-2;i<=2;i++){
      r.tube(.382*i,.985,-.09,.155,.073,black)
      r.tube(.382*i,1.231,-.09,.145,.445,steel)
      r.tube(.382*i,1.452,-.09,.162,.056,black)
      r.box(.382*i,1.121,.082,.04,.083,.074,black)
      r.box(.382*i,1.254,.059,.18,.077,.011,r.style)
    }
  }else{
    // Stainless serving trays with separate, freshly prepared portions.
    for(let i=-2;i<=2;i++){
      r.box(i*.385,.997,-.031,.357,.119,.544,steel)
      r.box(i*.385,1.046,-.031,.32,.035,.499,iron)
      for(let j=-1;j<=1;j++)for(let a=-2;a<=2;a++){
        r.mesh('round',i*.385+.092*j,1.076+r.rng()*.025,a*.094-.031,.056,.056,.055,[0x9f4d27,0xd8aa56,0x7b9831,0xf9deac,0xb06133][i+2])
      }
    }
    for(const k of both)r.box(1.041*k,1.243,.276,.05,.636,.041,steel)
    r.box(0,1.555,0,2.139,.05,.691,iron)
    r.lamp(0,1.525,.237,1.913,.023,.023,0xffc381)
    r.box(0,1.276,.303,2.056,.528,.016,0xd7fcff,'glass')
  }
}


function stock(r:Interior):Goods{
  switch(r.id){
    case 5:return 'paper'
    case 9:return 'pharmacy'
    case 12:return 'glasses'
    case 15:return 'records'
    case 18:return 'fruit'
    case 20:return 'flowers'
    case 21:return 'books'
    case 27:return 'clocks'
    case 40:case 45:return 'bread'
  }
  return r.heavy?'tools':r.electronics?'phones':'grocery'
}

function wallBay(r:Interior,i:number,side:number){
  if(r.auto&&i%2===0)return tires(r)
  if(r.auto&&i===1)return workbench(r)
  if(r.cat==='warehouse')return freight(r)
  if(r.garage&&i%2===1)return rack(r,2.23,'tools')
  const dining=r.cat==='food'||r.cat==='tea'&&r.id!==20
  if(dining&&i===0&&side===1)return foodPrep(r)
  if(dining&&i===0&&side===-1)return rack(r,2.21,'drinks')
  if(dining&&[40,45].includes(r.id)&&i>=2)return rack(r,2.19,'bread')
  if(r.id===14&&side===1)return salon(r)
  if(r.id===24||r.id===43&&side===1||r.id===5&&side===-1){
    for(const k of both)r.at(.548*k,0,0,()=>washer(r,r.id===5))
    return
  }
  if(r.id===11||r.id===35||r.electronics){
    for(const k of both)r.at(.57*k,0,0,()=>gameDesk(r,r.id===11))
    return
  }
  if([14,17,19,33,44,31].includes(r.id)||dining){
    if(r.id===19||r.id===31||r.id===17&&i===2)television(r)
    else{
      const message=dining?['店 內 招 牌','精 選 推 薦','用 心 手 作','在 地 風 味'][i]:r.info[1]
      r.box(0,1.828,-.322,1.655,.829,.059,black)
      r.print(r.label(message,r.bg,r.fg,4),0,1.861,-.285,1.604,.606,1.085)
      r.lamp(0,1.483,-.282,1.601,.017,.012,r.fg)
    }
    return sofa(r)
  }
  rack(r,2.196,r.id===10&&side===-1?'drinks':stock(r))
}

function island(r:Interior,k:number){
  // Keep a clear metre in front of the checkout for side access.
  if(r.auto){
    for(const z of [-.361,2.457])scooter(r,k*2.699,z,k)
    return
  }
  if(r.id===44)return r.at(k*2.673,.817,0,()=>pool(r))
  if(r.id===14&&k===1)return
  if(r.id===17||r.id===14||r.id===24||r.id===31){
    r.at(k*2.869,.891,-k*tau/4,()=>sofa(r))
    return
  }
  if(r.id===11||r.id===35||r.electronics){
    for(const z of [-.814,.459,1.732,3.005])r.at(k*2.699,z,-k*tau/4,()=>{
      if(r.id===11||r.id===35||r.id===3)gameDesk(r,r.id===11)
      else if(r.id===43)washer(r)
      else rack(r,1.148,'phones',true)
    })
    return
  }
  if(r.garage){
    for(const z of [-.687,1.126,2.939])r.at(k*2.715,z,0,()=>cartons(r))
    return
  }
  if((r.cozy&&![20,27].includes(r.id))||r.id===33||r.id===19){
    for(const z of [-.543,1.641,3.825])r.at(k*2.684,z,0,()=>{
      table(r,r.id%2===1)
      if(r.cat==='food'&&![6,13,46].includes(r.id))lantern(r)
      else pendant(r)
    })
    return
  }
  for(const z of [-.579,1.169,2.917])r.at(k*2.703,z,-k*tau/4,()=>{
    rack(r,1.639,stock(r),true)
  })
}

export function furnish(r:Interior){
  screenArt(r)
  for(const k of both){
    // Visible behind checkout, leaving room for the clerk to walk around.
    r.at(k*3.317,-5.218,0,()=>{
      if(r.auto&&k===1)return tires(r)
      if(r.auto)return workbench(r)
      if(r.cat==='warehouse')return freight(r)
      if(r.id===17)return keyRack(r)
      if(r.garage)return rack(r,2.111,'tools')
      if(r.id===24||r.id===5){
        for(const n of both)r.at(.531*n,0,0,()=>washer(r,r.id===5))
        return
      }
      if(r.id===11||r.id===35){
        for(const n of both)r.at(.519*n,0,0,()=>gameDesk(r,true))
        return
      }
      if(r.cat==='food'||r.cat==='tea'&&r.id!==20){
        if(k===-1)return foodPrep(r)
        return rack(r,2.091,stock(r)==='bread'?'bread':'drinks')
      }
      rack(r,2.091,r.id===10||r.arcade&&r.id!==15?'drinks':stock(r))
    })
    const counters=r.id===10||r.cat==='mart'||r.id===15
    for(let i=0;i<4;i++){
      r.at(k*4.922,-3.514+2.351*i,-k*tau/4,()=>{
        const number=(k===1?'B':'A')+'0'+(i+1)
        const line=counters?number+'  /  '+r.info[1]:i%2===0?r.name:r.info[2]
        r.box(0,2.921,-.345,2.149,.437,.071,black)
        r.print(r.label(line,r.bg,r.fg,5.3),0,2.921,-.303,2.09,.393,1.123)
        wallBay(r,i,k)
      })
    }
    island(r,k)
    r.at(k*3.321,5.212,Math.PI,()=>{
      r.box(0,2.215,-.317,1.972,.533,.116,black)
      r.print('brand',0,2.215,-.252,1.895,.461)
      if(r.garage)return
      greens(r,0,0,0,.926,r.id===20)
      r.solid(0,0,.37,.37)
    })
  }
}

