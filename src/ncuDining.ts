import * as T from 'three'
import { Town, font, brickwork as timber, ink, lit } from './streetsKit'
import { tree, cluster } from './streetsTrees'

// A fictional student food court. The middle service bay remains open for
// the shopkeeper and the centre aisle aligns with the door and order point.
type Block = { x:number, z:number, w:number, d:number }
const tau=Math.PI*2
const iron=0x344141, steel=0xbcc6c4, brass=0xc89d58, porcelain=0xfff8e6
const sage=0x336456, jade=0x204a40, rust=0xad3927, ash=0x867770
const oak=0xfce6c9, teak=0xc7a17f
const kai='"DFKai-SB","BiauKai","KaiTi",'+font
const stalls=[
  {name:'稻香自助餐',eng:'RICE  &  VEGETABLES',ink:'#184d44',menu:['香酥雞腿飯','家常滷肉飯','清炒時蔬']},
  {name:'松苑麵食',eng:'FRESH  NOODLES',ink:'#9c3023',menu:['熱湯麵   $55','油蔥酥・小白菜','每日熬煮高湯']},
  {name:'山嵐茶舖',eng:'FRESH  TEA',ink:'#77502c',menu:['高山青茶','鮮奶紅茶','古早味冬瓜茶']}
]
const tableRows=[-2.28,1.1,4.48]

function lettering(t:Town) {
  // Bold, high-contrast bilingual fascia, lit up like an old Taiwanese light box.
  stalls.forEach((shop,i)=>t.sheet.add('stall'+i,667,146,(g,w,h)=>{
    const cream='#ffefc8'
    const grad=g.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,shop.ink);grad.addColorStop(.7,shop.ink);grad.addColorStop(1,'#42291e')
    g.fillStyle=grad;g.fillRect(0,0,w,h)
    g.strokeStyle='#e3bd7b';g.lineWidth=2;g.strokeRect(7,7,w-14,h-14)
    g.lineWidth=1;g.strokeRect(12,12,w-24,h-24)
    g.fillStyle=cream;g.font='bold 48px Georgia';g.fillText('0'+(i+1),65,63)
    g.font='17px '+font;g.fillText('松  苑',65,102)
    g.fillRect(117,26,2,h-52)
    g.font='bold 77px '+kai
    g.fillText([...shop.name].join(' '),w*.575,59,477)
    g.font='bold 17px Georgia';g.fillText(shop.eng,w*.575,113)
  }))
  t.sheet.add('exit',670,139,(g,w,h)=>{
    g.fillStyle='#25493d';g.fillRect(0,0,w,h)
    g.fillStyle='#ffdfa2';g.font='bold 75px '+kai;g.fillText('松 苑 餐 廳',w/2,51)
    g.font='bold 19px Georgia';g.fillText('S O N G   Y U A N    /    C A M P U S    D I N I N G',w/2,111)
    g.strokeStyle='#cead77';g.lineWidth=3;g.strokeRect(6,6,w-12,h-12)
  })
  t.sheet.add('returns',436,91,(g,w,h)=>{
    g.fillStyle='#21483e';g.fillRect(0,0,w,h)
    g.fillStyle='#fff0cc';g.font='bold 37px '+font;g.fillText('餐 具 回 收',w*.5,32)
    g.font='bold 15px Georgia';g.fillText('T R A Y   R E T U R N',w*.5,70)
  })
  t.sheet.add('order',438,107,(g,w,h)=>{
    g.fillStyle='#f2d398';g.fillRect(0,0,w,h)
    g.fillStyle='#882b1c';g.font='bold 72px '+kai;g.fillText('熱湯麵',146,57)
    g.font='bold 64px Georgia';g.fillText('$55',339,56)
    g.lineWidth=3;g.strokeStyle='#8e3e28';g.strokeRect(6,6,w-12,h-12)
  })
  t.sheet.add('open',326,107,(g,w,h)=>{
    g.fillStyle='#297058';g.fillRect(0,0,w,h)
    g.fillStyle='#f8ffdd';g.font='bold 51px '+font;g.fillText('出 口   EXIT',w/2,h/2)
  })
  stalls.forEach((shop,i)=>t.sheet.add('menu'+i,452,306,(g,w,h)=>{
    g.fillStyle='#fff1d0';g.fillRect(0,0,w,h)
    g.strokeStyle=shop.ink;g.lineWidth=4;g.strokeRect(9,9,w-18,h-18)
    g.fillStyle=shop.ink;g.fillRect(17,17,w-34,54)
    g.fillStyle='#ffe9bd';g.font='bold 29px '+font
    g.fillText(['今日菜色','松苑招牌','冷飲・現泡'][i],w/2,45)
    for(let k=0;k<3;k++) {
      g.fillStyle=shop.ink
      g.font='bold '+(i===1&&k===0?55:41)+'px '+font;g.fillText(shop.menu[k],w/2,116+k*67)
      if(k<2){g.fillStyle='#bfa58a';g.fillRect(43,148+67*k,w-86,2)}
    }
  }))
  t.sheet.add('notice',432,306,(g,w,h)=>{
    g.fillStyle='#855936';g.fillRect(0,0,w,h)
    g.fillStyle='#36564e';g.fillRect(4,4,w-8,h-8)
    g.fillStyle='#ffedc2';g.font='bold 32px '+font;g.fillText('校 園 公 告 欄',w/2,34)
    const themes=['程式社','吉他社','攝影展','校園市集','路跑','讀書會','換書日','電影夜']
    for(let j=0;j<8;j++){
      g.save()
      g.translate(60+j%4*104,116+Math.floor(j/4)*116);g.rotate((t.rand()-.5)*.22)
      g.fillStyle=['#f8d68a','#f9efdb','#d3e5dd','#edac88'][j%4];g.fillRect(-44,-52,88,104)
      g.fillStyle='#922d1b';g.beginPath();g.arc(0,-48,3,0,tau);g.fill()
      g.fillStyle='#213c38';g.font='bold 17px '+font;g.fillText(themes[j],0,-26)
      for(let k=0;k<6;k++) g.fillRect(-31,k*8-7,35+t.rand()*26,2.6)
      g.restore()
    }
  })
  // A painted noodle bowl illustration for the counter skirt and wall posters.
  t.sheet.add('noodles',514,556,(g,w,h)=>{
    g.fillStyle='#f5dfb1';g.fillRect(0,0,w,h)
    g.fillStyle='#c85132'
    for(let i=0;i<26;i++){
      g.beginPath();g.moveTo(257,371)
      for(const a of [i*tau/26,(i+.44)*tau/26])g.lineTo(257+728*Math.cos(a),371+728*Math.sin(a))
      g.fill()
    }
    const oval=(x:number,y:number,rx:number,ry:number,c:string,angle=0)=>{
      g.beginPath();g.ellipse(x,y,rx,ry,angle,0,tau);g.fillStyle=c;g.fill()
    }
    oval(257,369,202,164,'#1b5a54')
    oval(257,341,194,139,'#f9efd3')
    oval(257,344,179,123,'#b8733c')
    g.strokeStyle='#ffe095';g.lineWidth=6
    for(let i=0;i<44;i++){
      g.beginPath();g.ellipse(172+t.rand()*152,289+t.rand()*117,40+t.rand()*37,13+t.rand()*9,t.rand()*1.3,0,tau);g.stroke()
    }
    for(let k=0;k<7;k++)oval(134+25*t.rand(),298+52*t.rand(),19,55,k%2?'#5e922d':'#21542d',t.rand()*2)
    oval(343,342,52,43,'#fff2d0',-.55);oval(345,342,27,25,'#ec8628')
    for(let k=0;k<57;k++)oval(183+128*t.rand(),283+122*t.rand(),7,4,k%2?'#458240':'#6b4321',t.rand()*2)
    g.fillStyle='#812d1d';g.fillRect(0,0,w,177)
    g.fillStyle='#fff0c3';g.font='bold 99px '+kai;g.fillText('熱 湯 麵',w/2,69)
    g.font='bold 30px '+font;g.fillText('松 苑 招 牌     /     55 元',w/2,143)
  })
  t.sheet.add('tea',430,552,(g,w,h)=>{
    g.fillStyle='#1b5649';g.fillRect(0,0,w,h)
    g.fillStyle='#ffebc0';g.font='bold 75px '+kai;g.fillText('山 嵐 茶',w/2,67)
    g.font='bold 24px '+font;g.fillText('台 灣 高 山 茶   /   現 泡',w/2,132)
    g.fillStyle='#508169';g.beginPath();g.arc(w/2,360,171,0,tau);g.fill()
    for(let j=0;j<3;j++){
      const x=w/2+(j-1)*102,y=226+(j%2)*48
      g.fillStyle=['#d79757','#eed6a3','#a75726'][j];g.fillRect(x-43,y,86,198)
      g.fillStyle='#f1e8d5';g.fillRect(x-47,y-7,94,12)
      g.fillStyle='#f7e6bc';g.fillRect(x-37,y+24,9,133)
      g.fillStyle='#964330';g.fillRect(x+21,y-55,8,49)
      g.fillStyle='#332e23'
      for(let k=0;k<14;k++){g.beginPath();g.arc(x-33+t.rand()*66,y+164+t.rand()*26,6,0,tau);g.fill()}
    }
  })
  t.sheet.add('wash',410,95,(g,w,h)=>{
    g.fillStyle='#264f45';g.fillRect(0,0,w,h)
    g.fillStyle='#fff3d4';g.font='bold 39px '+font;g.fillText('飲 水 區',w/2,32)
    g.font='bold 17px Georgia';g.fillText('DRINKING WATER',w/2,73)
  })
}

function map(size:number,paint:(g:CanvasRenderingContext2D)=>void) {
  const c=document.createElement('canvas')
  c.width=c.height=size
  paint(c.getContext('2d')!)
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=8
  return tex
}

function wood(t:Town) {
  return map(512,g=>{
    g.fillStyle='#cc905c';g.fillRect(0,0,512,512)
    for(let i=0;i<2500;i++){
      const y=t.rand()*512
      g.strokeStyle=t.rand()<.5?'#572f13':'#ffe5b6'
      g.globalAlpha=.025+t.rand()*.098
      g.lineWidth=t.rand()*1.1+.25
      g.beginPath();g.moveTo(0,y);g.bezierCurveTo(190,y+t.rand()*8,310,y-t.rand()*7,512,y);g.stroke()
    }
    g.globalAlpha=.21;g.fillStyle='#5e3b1a'
    for(let i=0;i<12;i++)g.fillRect(0,i*512/12,512,.83)
  })
}

function flooring(t:Town,scene:T.Scene) {
  const tex=map(1536,g=>{
    const s=1536
    g.fillStyle='#99907b';g.fillRect(0,0,s,s)
    for(let j=0;j<27;j++)for(let i=0;i<24;i++) {
      const y=j*s/27
      g.fillStyle=(i===9||i===14)?'#bd9875':'#dbcdb5'
      g.fillRect(i*64+.7,y+.69,63.08,s/27-.91)
      g.fillStyle='rgba(128,100,67,'+t.rand()*.09+')'
      g.fillRect(i*64+1,y+.82,62.87,s/27-1)
    }
    for(let i=0;i<53000;i++){
      g.fillStyle=['#634c312d','#ffffed73','#7e655038','#f6f2c754'][i%4]
      g.fillRect(t.rand()*s,t.rand()*s,.47+t.rand()*1.9,.67+t.rand()*1.83)
    }
    g.scale(s/16,s/18);g.translate(8,9)
    // Contact shadows and window light are baked into the terrazzo, so that
    // moving the player never makes shadows pop across the tabletops.
    function pool(x:number,z:number,w:number,d:number,c:string) {
      g.save();g.translate(x,z);g.scale(w,d)
      const shade=g.createRadialGradient(0,0,0,0,0,1)
      shade.addColorStop(0,c);shade.addColorStop(1,'transparent')
      g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore()
    }
    for(const side of [-1,1]){
      for(const z of tableRows){
        pool(side*3.25,z,2.34,1.89,'rgba(64,40,18,.69)')
        pool(side*6.89,z,2.44,2.35,'rgba(54,38,23,.83)')
        pool(side*4.93,z+.33,.93,1.79,'rgba(255,246,203,.32)')
      }
      pool(side*8,0,1.21,15,'rgba(35,31,27,.59)')
      pool(side*5.8,8.38,4.4,1.66,'rgba(35,28,25,.7)')
    }
    pool(0,-6.4,17,1.82,'rgba(51,34,21,.85)')
    pool(0,9,15,.71,'rgba(68,53,41,.69)')
    for(let j=0;j<4;j++)pool(0,-4.4+j*3.32,2.11,2.85,'rgba(255,244,199,.24)')
  })
  const floor=new T.Mesh(new T.PlaneGeometry(16.25,18.15).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map:tex,roughness:.52,metalness:.04}))
  floor.receiveShadow=true;scene.add(floor)
}

function diningRoom(t:Town) {
  t.box(0,4.17,0,16.36,.2,18.5,0xe8e1cd)
  t.box(0,2,-9.11,16.31,4.28,.22,porcelain)
  for(const s of [-1,1]) {
    t.at(8*s,0,-s*tau/4,()=>{
      t.box(0,.39,-.094,18.34,.8,.2,0xddd2bb)
      t.box(0,3.685,-.094,18.34,.97,.2,0xf6eacf)
      t.box(0,.104,.03,18.14,.2,.074,iron)
      t.box(0,.8,.033,18.16,.14,.26,oak,timber)
      t.box(0,3.24,.061,18.16,.2,.27,teak,timber)
      for(const end of [-1,1])t.box(end*6.66,2,-.087,4.74,2.46,.2,porcelain)
      for(let i=-4;i<=4;i++){
        const x=i*1.066
        t.box(x,2.03,.016,.069,2.38,.114,iron)
        if(i%4===0){
          t.box(x,1.99,.063,.252,4.03,.17,teak,timber)
          t.box(x,3.83,.23,.34,.36,.61,oak,timber)
        }
      }
      t.box(0,2.87,.016,8.61,.068,.13,iron)
      t.box(0,1.65,.019,8.61,.038,.132,0x909c97)
      // A shallow three-dimensional garden behind the mullions gives a
      // changing view through the windows as the player walks past.
      t.floor(0,-.1,-6,31,13,0x839856)
      t.panel(0,3.49,-11.4,64,26,0xc9e1ef,lit)
      for(const side of [-1,1])t.at(side*12,-5.6,-side*tau/4,()=>{
        t.panel(0,2.12,0,11.5,21,0xb6bf9e,lit)
        for(let i=-4;i<=4;i++)t.panel(i*1.26,1.62,.02,.96,1.61,0x819d9f,lit)
      })
      t.box(0,2.63,-10.92,29,6.94,.71,0xe8d8b9)
      for(let j=0;j<2;j++)for(let k=-9;k<=9;k++){
        t.panel(k*1.5,1.65+j*2.56,-10.53,1.17,1.58,0x7d989b,lit)
        t.panel(k*1.5,1.65+j*2.56,-10.51,.045,1.58,steel)
      }
      for(let i=-2;i<=2;i++)tree(t,i*3.69+.61,-4.65-t.rand()*1.95,.83+t.rand()*.37)
      for(let i=-9;i<=9;i++)cluster(t,i*.92,.69,-2.45,.82,1.37,1.12,0xe1f592)
      for(const j of [-1,1]){
        t.box(j*5.98,2.15,.056,1.68,1.95,.081,teak,timber)
        t.print(j>0?'noodles':'tea',j*5.98,2.15,.105,1.54,1.82)
      }
    })
    // Timber ceiling slats with shadow gaps over the seating bays.
    for(let k=0;k<21;k++){
      const x=s*(1.71+.303*k)
      t.box(x,3.994,1.68,.22,.12,14.69,oak,timber)
    }
    t.box(s*1.58,3.858,1.71,.168,.38,14.56,teak,timber)
    t.box(s*1.468,3.88,1.64,.06,.058,14.67,0xffdb94,lit)
  }
  for(const z of [-4.18,-.59,2.79,6.18]) {
    t.box(0,3.921,z,15.9,.18,.21,0xe3ceac)
    t.box(0,3.812,z,2.18,.064,.25,iron)
    t.box(0,3.771,z,2.08,.031,.198,0xfff5d8,lit)
  }
  // The entry door sits on the centre line of the walkable aisle.
  t.at(0,8.94,Math.PI,()=>{
    for(const s of [-1,1]){
      t.box(s*4.82,2,-.129,6.48,4.23,.2,0xf4e6ca)
      for(let j=0;j<10;j++)t.box(s*4.82,.061+j*.111,.035,6.48,.106,.083,oak,timber)
      t.box(s*4.82,1.16,.064,6.48,.078,.135,teak,timber)
      t.panel(s*.772,1.28,-.045,1.52,2.53,0x607575)
      t.panel(s*.772,1.56,-.029,1.34,1.84,0xa5b4aa)
      t.box(s*.118,1.23,.048,.044,.57,.136,steel)
      t.box(s*1.57,1.37,.01,.14,2.75,.18,iron)
      t.box(s*.78,1.37,.014,1.49,.089,.066,iron)
      t.box(s*.79,.35,.014,1.47,.68,.05,iron)
    }
    t.box(0,3.36,-.068,3.18,1.54,.19,porcelain)
    t.box(0,2.63,.058,3.26,.132,.17,iron)
    t.box(0,3.42,.094,4.31,.95,.14,teak,timber)
    t.print('exit',0,3.42,.177,4.15,.83)
    t.print('open',0,2.8,.091,.92,.27)
  })
}

function pendant(t:Town,x:number,z:number,brim:number) {
  t.pole(x,brim+.31,z,3.95-brim-.29,.015,iron)
  t.pole(x,brim+.31,z,.125,.074,brass,12)
  t.pole(x,brim+.028,z,.337,.373,iron,18,.116)
  t.pole(x,brim+.007,z,.043,.385,brass,18,.375)
  t.pole(x,brim,z,.023,.346,0xffdfaa,18,.354,lit,true)
  t.oval(x,brim-.005,z,.105,.092,.105,0xfff3cf,9,0,lit)
}

function teaCup(t:Town,x:number,y:number,z:number,col:number) {
  t.pole(x,y,z,.146,.038,col,10,.049,ink,true)
  t.pole(x,y+.139,z,.016,.052,porcelain,10,.052,ink,true)
  t.pole(x+.017,y+.153,z,.067,.005,0x622821)
  t.pole(x,y+.042,z,.053,.044,0xdca764,10,.047)
}

function bowl(t:Town,x:number,y:number,z:number,full:boolean) {
  t.pole(x,y,z,.017,.061,0xe9dfc6,14)
  t.pole(x,y+.012,z,.074,.062,porcelain,16,.124)
  t.pole(x,y+.086,z,.01,.125,0x356e71,16)
  t.pole(x,y+.096,z,.012,.125,porcelain,16,.128,ink,true)
  if(!full)return
  t.pole(x,y+.106,z,.005,.117,0xb67a38,16,.118,ink,true)
  for(let j=0;j<10;j++){
    const a=j*2.4,r=.059*t.rand()
    t.oval(x+r*Math.cos(a),y+.114,z+r*Math.sin(a),.041,.017,.026,
      [0xf2ce82,0xe7b655,0x4d8638,0x672d16,0xf0e3b5][j%5],5,.34)
  }
  for(const side of [-1,1])t.beam([x-.1,y+.127,z+.07+side*.008],[x+.15,y+.127,z+.059+side*.008],.004,teak,5)
}

function meal(t:Town,x:number,z:number,s:number){
  t.at(x,z,s,()=>{
    t.box(0,.787,0,.47,.022,.335,sage)
    bowl(t,-.046,.8,-.013,true)
    teaCup(t,.146,.8,-.084,t.rand()>.5?0x935129:0xcd915d)
  })
}

function seasonings(t:Town,x:number,z:number,y:number){
  t.box(x,y+.012,z,.421,.025,.173,teak,timber)
  t.box(x-.11,y+.086,z,.149,.133,.122,0x7e9270)
  t.box(x-.11,y+.166,z,.093,.065,.011,porcelain)
  for(let j=0;j<2;j++){
    const p=x+.037+.098*j
    t.pole(p,y+.024,z,.169,.038,j?0x603221:0xb04a24,9)
    t.pole(p,y+.193,z,.05,.038,j?iron:rust,9,.019)
    t.pole(p,y+.239,z,.031,.008,porcelain,8)
  }
}

function seat(t:Town,x:number,z:number,a:number) {
  t.at(x,z,a,()=>{
    const hue=t.rand()>.4?sage:0xab622f
    for(const i of [-1,1]) {
      for(const j of [-1,1]){
        t.beam([i*.215,.016,j*.209],[i*.187,.436,j*.163],.021,iron)
        t.pole(i*.215,.007,j*.209,.033,.026,iron)
      }
      t.beam([i*.184,.266,-.182],[i*.19,.836,-.249],.023,iron)
      t.beam([i*.19,.362,-.16],[i*.19,.362,.17],.018,iron)
    }
    t.box(0,.44,0,.47,.058,.446,hue)
    t.box(0,.696,-.239,.45,.077,.047,hue)
    t.box(0,.817,-.25,.456,.131,.045,hue)
    t.shadow(0,0,1.06,.94,.005)
  })
}

function tables(t:Town,blocks:Block[]) {
  for(const side of [-1,1])for(const z of tableRows){
    for(const booth of [false,true]){
      const x=side*(booth?6.83:3.1),w=booth?1.84:2.37
      blocks.push({x,z,w:w+.025,d:booth?2.47:2.01})
      t.at(x,z,0,()=>{
        t.box(0,.733,0,w,.083,.86,oak,timber)
        t.box(0,.681,0,w-.091,.041,.79,teak,timber)
        for(const s of [-1,1]){
          t.box(s*w*.27,.357,0,.083,.661,.085,iron)
          t.box(s*w*.27,.044,0,.127,.056,.679,iron)
          t.shadow(s*w*.27,0,.45,1.14,.003)
          if(booth) {
            t.box(0,.227,s*.913,w,.46,.56,teak,timber)
            t.box(0,.452,s*.866,w,.108,.65,sage)
            t.box(0,.809,s*1.149,w,.769,.144,jade)
            t.box(0,1.229,s*1.149,w,.073,.164,oak,timber)
            for(let i=-3;i<=3;i++)t.box(i*.237,.827,s*1.072,.008,.69,.014,sage)
          }else for(const j of [-1,1]){
            seat(t,j*.59,s*(.722+t.rand()*.071),s>0?Math.PI+t.rand()*.19-.1:t.rand()*.19-.1)
          }
        }
        seasonings(t,0,0,.775)
        if(t.rand()<.42)meal(t,w*.285,.197,0)
        if(t.rand()<.22)meal(t,-w*.267,-.197,Math.PI)
        pendant(t,0,0,2.5)
      })
    }
  }
}

function register(t:Town,x:number,z:number,y:number) {
  t.box(x,y+.045,z,.39,.091,.26,iron)
  t.box(x,y+.149,z,.092,.15,.104,steel)
  t.box(x,y+.261,z,.315,.192,.063,iron)
  t.panel(x,y+.26,z+.034,.27,.132,0x183432)
  for(let i=0;i<4;i++)t.panel(x-.036+i*.029,y+.26,z+.041,.019,.047,0x9bf18c,lit)
}

function buffet(t:Town) {
  // A two-row stainless bain-marie, cooked rice, greens and hot dishes.
  const food=[0xdd8132,0x5c9438,0xb85c2b,0xf2d667,0x7aa145,0x974e26,0xffe8c2,0x61a33a]
  for(let j=0;j<2;j++)for(let k=0;k<4;k++){
    const x=k*.68-.88,z=j*.39-.236
    t.box(x,1.099,z,.659,.128,.374,steel)
    t.box(x,1.166,z,.594,.026,.319,food[k+4*j])
    for(let i=0;i<14;i++)t.oval(x-.223+t.rand()*.44,1.193,z-.129+t.rand()*.236,
      .069,.023+t.rand()*.044,.052,food[k+4*j],5,.47)
    t.beam([x+.13,1.198,z],[x+.229,1.295,z+.22],.014,steel,5)
  }
  for(const x of [-1.29,1.626])t.box(x,1.383,0,.034,.7,.064,iron)
  t.box(.16,1.733,0,2.987,.087,.54,steel)
  t.box(.16,1.678,.136,2.811,.037,.147,0xffe4ac,lit)
  for(const x of [-1.63,-1.99]){
    for(let j=0;j<6;j++)t.pole(x,1.06+j*.028,.083,.027,.127,porcelain,12,.162,ink,true)
  }
}

function teahouse(t:Town){
  // Refrigerated display with individually stocked bottles and milk teas.
  t.box(.76,1.225,-2.21,2.15,2.45,.69,iron)
  t.panel(.76,1.3,-1.852,1.91,2.012,0x60766e)
  for(let s=0;s<5;s++) {
    const y=.31+s*.382
    t.box(.76,y,-1.684,1.971,.044,.353,steel)
    t.box(.76,y-.026,-1.553,1.876,.016,.046,0xc4ebf1,lit)
    for(let i=0;i<12;i++){
      const x=-.076+i*.152
      const hue=[0xd17126,0x519263,0xd08949,0xa14729,0x5c987e][(s+Math.floor(i/4))%5]
      t.pole(x,y+.024,-1.688,.229,.053,hue,8)
      t.pole(x,y+.253,-1.688,.056,.053,hue,8,.025)
      t.pole(x,y+.309,-1.688,.023,.027,porcelain,8)
      t.pole(x,y+.088,-1.688,.091,.055,0xf1db9c,8)
    }
  }
  for(const x of [-.23,.76,1.74])t.box(x,1.252,-1.494,.067,2.257,.05,iron)
  for(let k=0;k<3;k++){
    const x=.31+.55*k
    t.pole(x,1.061,-.122,.686,.232,steel,14)
    t.pole(x,1.65,-.122,.064,.243,iron,14,.241,ink,true)
    t.pole(x,1.711,-.122,.069,.099,iron,10,.066,ink,true)
    t.beam([x,1.222,.11],[x,1.222,.209],.027,iron)
    t.pole(x,1.199,.21,.082,.029,rust)
    t.panel(x,1.429,.118,.239,.125,[jade,rust,0xc59f51][k])
  }
  for(let i=0;i<7;i++)teaCup(t,-1.61+.171*i,1.062,.233,i%2?0xc17d3c:0x956432)
}

function kitchen(t:Town) {
  for(const s of [-1,1]) {
    // The customer and staff align at x=0. Dishes stay to either side.
    t.pole(1.29*s,1.06,-.077,.323,.264,steel,18,.275,ink,true)
    t.pole(1.29*s,1.365,-.077,.049,.287,iron,18,.283,ink,true)
    t.pole(1.29*s,1.405,-.077,.015,.26,s<0?0xb97837:0xeac27c,18,.26,ink,true)
    for(const d of [-1,1])t.box(1.29*s+d*.29,1.293,-.077,.112,.04,.143,iron)
    t.beam([1.29*s,1.359,-.077],[1.29*s+.171,1.637,-.119],.017,0x806141,7)
  }
  for(let j=0;j<5;j++)bowl(t,-.81,1.065+j*.044,.124,false)
  bowl(t,.46,1.067,.156,true)
  seasonings(t,.835,.242,1.062)
  t.print('order',0,.602,.566,2.23,.541)
  for(const s of [-1,1]){
    const x=s*1.851
    t.box(x,.582,.559,.573,.686,.041,teak,timber)
    t.print('noodles',x,.582,.585,.511,.615)
  }
}

function services(t:Town,blocks:Block[]) {
  blocks.push({x:0,z:-7.385,w:16,d:3.23})
  t.box(0,3.854,-7.11,16,.47,3.14,0xf6dfb4)
  t.box(0,2.014,-8.912,16,4.06,.102,0xd7c6aa)
  for(let j=0;j<10;j++)t.box(0,.986+.167*j,-8.842,16,.008,.018,ash)
  for(let i=-22;i<=22;i++)t.box(i*.35,1.83,-8.841,.009,1.84,.013,ash)
  for(const i of [-1,1])t.box(i*2.62,1.66,-6.982,.31,3.33,3.79,teak,timber)
  for(let i=0;i<3;i++){
    const x=(i-1)*5.24
    t.at(x,-6.34,0,()=>{
      t.box(0,.524,0,5.18,.984,1.052,teak,timber)
      t.box(0,.094,.438,5.147,.18,.208,iron)
      for(let j=-17;j<=17;j++)t.box(.143*j,.562,.536,.107,.803,.026,oak,timber)
      t.box(0,1.002,0,5.167,.114,1.16,steel)
      t.box(0,.934,.551,5.111,.031,.063,0xffdf9b,lit)
      t.box(0,.983,.584,5.18,.032,.021,iron)
      t.shadow(0,.52,7.13,1.16,.002)
      t.box(0,3.139,.884,5.21,1.246,.226,teak,timber)
      t.print('stall'+i,0,3.153,1.004,5.04,1.104)
      t.box(0,2.482,.879,5.208,.098,.318,iron)
      t.box(0,2.417,.871,4.733,.032,.103,0xffecc2,lit)
      t.box(0,.452,-2.142,4.93,.91,.721,steel)
      t.box(0,.934,-2.114,4.96,.074,.808,iron)
      t.box(-1.56,1.92,-2.429,1.47,1.018,.071,oak,timber)
      t.print('menu'+i,-1.56,1.92,-2.383,1.38,.952)
      t.box(0,2.443,-2.119,4.935,.094,.773,steel)
      if(i<2){
        t.box(.81,2.101,-2.353,2.731,.425,.368,steel)
        for(let k=0;k<12;k++)t.panel(-.432+k*.223,2.111,-2.154,.127,.244,iron)
        for(const j of [-1,1]){
          t.pole(.743+j*.55,.975,-2.041,.309,.27,steel,12)
          t.pole(.743+j*.55,1.269,-2.041,.055,.291,iron,12,.116,ink,true)
        }
      }
      if(i===0)buffet(t)
      if(i===1)kitchen(t)
      if(i===2)teahouse(t)
      register(t,i===1?-2.05:2.058,.153,1.061)
    })
  }
}

function selfService(t:Town,blocks:Block[]) {
  t.at(-5.131,8.262,Math.PI,()=>{
    t.box(0,.445,0,4.188,.887,1.15,sage)
    t.box(0,.923,0,4.244,.077,1.18,steel)
    for(let i=-1;i<=1;i++){
      t.box(i*1.31,.469,.587,1.278,.711,.04,jade)
      t.panel(i*1.31,.667,.612,.39,.094,brass)
      t.floor(i*1.31,.966,0,1.096,.779,iron)
      for(let k=0;k<4;k++)t.box(i*1.31,.983+.028*k,0,.549,.024,.389,k%2?iron:sage)
    }
    t.print('returns',0,2.107,-.551,2.746,.577)
    t.box(0,1.521,-.313,4.18,.056,.527,steel)
    for(let i=-2;i<=2;i++){
      const x=i*.81
      t.box(x,1.185,-.302,.034,.621,.039,steel)
      for(let j=0;j<4;j++)bowl(t,x,1.556+.039*j,-.247,false)
    }
  })
  blocks.push({x:-5.131,z:8.262,w:4.244,d:1.18})
  t.at(5.131,8.262,Math.PI,()=>{
    t.box(0,.45,0,4.188,.909,1.11,teak,timber)
    t.box(0,.924,0,4.248,.062,1.156,steel)
    t.print('notice',-1.057,1.953,-.549,1.939,1.379)
    t.print('wash',1.059,2.279,-.551,1.797,.417)
    t.box(1.07,1.479,-.126,1.484,1.028,.697,steel)
    t.panel(1.07,1.416,.233,1.339,.708,iron)
    for(let j=-1;j<=1;j++) {
      const x=1.07+j*.39
      t.beam([x,1.533,.169],[x,1.533,.347],.034,steel)
      t.pole(x,1.459,.347,.157,.031,[0x477891,steel,rust][j+1])
      t.panel(x,1.764,.238,.129,.067,[0x477891,steel,rust][j+1])
    }
    t.box(1.071,1.046,.366,1.339,.054,.34,iron)
    for(let i=0;i<6;i++)for(let k=0;k<6;k++){
      t.pole(-1.77+i*.228,.956+k*.033,.021,.084,.059,porcelain,9,.084,ink,true)
    }
  })
  blocks.push({x:5.131,z:8.262,w:4.248,d:1.156})
}

// Slow wisps just above the stockpots, batched in a single draw.
function steam(scene:T.Scene) {
  const positions:number[]=[]
  for(const x of [-1.29,1.29])for(let i=0;i<16;i++)positions.push(x,i/16,-6.415)
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const clock={value:0}
  const mist=new T.Points(geom,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{clock},vertexShader:`
      varying float alpha;
      uniform float clock;
      void main(){
        float phase=fract(position.y+clock*.69);
        float t=clock*1.4+position.y*24.+position.x;
        vec3 p=vec3(position.x+.13*sin(t)+.08*sin(t*.61)*phase,1.419+.74*phase,position.z+.096*cos(t));
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((118.+147.*phase)/max(-v.z,.05),1.,143.);
        alpha=.094*(1.-phase)*smoothstep(.0,.12,phase);
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        float edge=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.,.94,.81,edge*alpha);
      }`
  }))
  mist.onBeforeRender=()=>{clock.value=performance.now()*.001}
  scene.add(mist)
}

export function buildDining(scene:T.Scene):Block[] {
  const blocks:Block[]=[]
  const t=new Town()
  lettering(t)
  flooring(t,scene)
  diningRoom(t)
  services(t,blocks)
  tables(t,blocks)
  selfService(t,blocks)
  steam(scene)
  const start=scene.children.length
  t.finish(scene)
  for(const mesh of scene.children.slice(start) as T.Mesh[]) {
    mesh.name=mesh.name.replace('Zhongli','NCU Song Yuan')
    if(mesh.name.endsWith('brick')){
      // Reuse the district batch's world-space UVs for varnished oak.
      const material=mesh.material as T.MeshLambertMaterial
      material.map?.dispose()
      material.map=wood(t);material.color.setRGB(1.28,1.26,1.21)
      mesh.name='NCU Song Yuan / woodwork'
    }
    if(mesh.name.endsWith('lighting')) (mesh.material as T.MeshBasicMaterial).color.setScalar(1.61)
    mesh.castShadow=false
  }
  return blocks
}
