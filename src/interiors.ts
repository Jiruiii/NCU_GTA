import * as T from 'three'
import {Interior, black, iron, steel, cream, wood, tau} from './interiorsKit'
import {furnish} from './interiorsProps'
import {product} from './life'

const sides=[-1,1]
function flooring(r:Interior){
  const tex=document.createElement('canvas'),s=1024
  const g=tex.getContext('2d')!
  tex.width=tex.height=s
  const planks=r.cat==='tea'||[14,15,17,33,27].includes(r.id)
  const club=r.arcade,shop=r.heavy
  const paint=planks?'#b1845d':shop?'#8f9293':club?'#31333e':'#d2cbbd'
  const n=planks?42:shop?7:18, d=planks?6:n
  g.fillStyle=paint; g.fillRect(0,0,s,s)
  for(let y=0;y<n;y++){
    const ofs=planks?r.rng()*2:0
    for(let x=-2;x<d;x++){
      const a=(x+ofs)*s/d,b=y*s/n
      let col=(r.rng()>.55?'#faf3e6':'#241e19')
      g.fillStyle=col;g.globalAlpha=r.rng()*(planks?.22:.058)
      g.fillRect(a,b,s/d,s/n)
      if(planks){
        for(let i=0;i<33;i++){
          g.fillStyle=i%3?'#251c0f':'#e7d6b9';g.globalAlpha=r.rng()*.079
          g.fillRect(a+s/d*r.rng()*.4,b+r.rng()*s/n,r.rng()*.6*s/d,1)
        }
      }
      g.lineWidth=1.12;g.strokeStyle='#302823';g.globalAlpha=shop?.38:.23;g.strokeRect(a,b,s/d,s/n)
    }
  }
  g.globalAlpha=1
  const pixels=g.getImageData(0,0,s,s)
  for(let i=0;i<pixels.data.length;i+=4){
    const delta=(r.rng()-.5)*(shop?30:16)
    for(let j=0;j<3;j++)pixels.data[i+j]+=delta
  }
  g.putImageData(pixels,0,0)
  // Bake the diffuse contact shadow independently of the physical footprint.
  // Offset each caster off the canvas so only its blurred shadow is drawn.
  const sx=s/10.7,sz=s/11.3
  function shade(x:number,z:number,w:number,d:number,blur:number,color:string,round=false){
    g.shadowColor=color;g.shadowBlur=blur;g.shadowOffsetX=2*s
    const a=x*sx-1.5*s,b=z*sz+.5*s
    if(round){g.beginPath();g.ellipse(a,b,w*sx*.5,d*sz*.5,0,0,tau);g.fill()}
    else g.fillRect(a-w*.5*sx,b-d*.5*sz,w*sx,d*sz)
  }
  g.fillStyle='#000'
  for(const {x,z,w,d} of r.obstacles){
    const table=Math.abs(w-1.16)<.01&&Math.abs(d-1.714)<.01
    if(table){
      shade(x,z,1.51,1.947,55,'#25141294',true)
      shade(x,z,.71,.71,8,'#110d16af',true)
      for(const k of sides)shade(x,z+.64*k,.537,.498,15,'#110d1668',true)
    }else{
      shade(x,z,w,d,53,'#171522c8')
      shade(x,z,w+.035,d+.035,11,'#0f0c15a2')
    }
  }
  for(const k of sides){
    shade(k*5.7,0,.73,12,34,'#110d16b5')
    shade(0,k*6,11.1,.72,34,'#110d16b5')
  }
  g.shadowOffsetX=0;g.shadowBlur=0;g.shadowColor='transparent'
  g.translate(s/2,s/2);g.scale(sx,sz)
  if(shop){
    g.strokeStyle='#dcb251';g.lineWidth=.058;g.setLineDash([.49,.16])
    for(const k of sides){g.beginPath();g.moveTo(1.95*k,5.59);g.lineTo(1.95*k,-2.35);g.stroke()}
  }
  for(const k of sides){
    for(const z of [-2.7,.45,3.8]){
      const x=2.18*k,b=g.createRadialGradient(x,z,0,x,z,2.87)
      b.addColorStop(0,club?(k===1?'#ba23ff3e':'#27a2ff41'):'#fffaeb24');b.addColorStop(1,'#00000000')
      g.fillStyle=b;g.fillRect(x-3,z-3,6,6)
    }
  }
  const t=r.track(new T.CanvasTexture(tex))
  t.anisotropy=8;t.colorSpace=T.SRGBColorSpace
  const mat=r.track(new T.MeshStandardMaterial({map:t,roughness:shop?.83:planks?.45:.36,metalness:.027}))
  const floor=new T.Mesh(r.track(new T.PlaneGeometry(10.74,11.34).rotateX(-Math.PI/2)),mat)
  floor.receiveShadow=true;r.scene.add(floor)
}

function shell(r:Interior){
  const {arcade,cozy,heavy}=r,wall=arcade?0x35303f:cozy?0xf1d9b6:heavy?0x939fa6:0xeeeae4
  const trim=arcade?0x19131f:cozy?0x694632:heavy?0x3f474e:0xc6c9c5
  r.scene.background=new T.Color(0x2e4552)
  const sky=new T.HemisphereLight(arcade?0xb8c2eb:cozy?0xfff0d8:0xebf4ff,arcade?0x8f789d:0xc3b2a5,arcade?.82:1.13)
  const key=new T.DirectionalLight(arcade?0xaabaff:0xffebd9,arcade?.32:.53)
  key.position.set(-3,10,5);r.scene.add(sky,key)
  r.track(key);key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  key.shadow.normalBias=.018;key.shadow.bias=-.00018
  Object.assign(key.shadow.camera,{left:-7.6,right:7.6,bottom:-8,top:8,near:.5,far:24})
  key.shadow.camera.updateProjectionMatrix()
  r.point(0,3.19,-2.07,arcade?0xff82c4:cozy?0xffc78a:0xfff0d6,arcade?6:11,8)
  r.point(0,2.86,3.39,arcade?0x6fa7ff:0xcce7ff,arcade?7:9,7)
  for(const k of sides){
    r.point(k*3.64,2.92,.37,arcade?(k===1?0xdd42ff:0x2caaff):cozy?0xffb257:0xe2f7ff,arcade?10:8,6)
  }
  for(let i=0;i<4;i++){
    const wide=i%2===0?10.7:11.3,front=i===2
    const yaw=i*Math.PI/2
    r.at(-Math.sin(yaw)*(i%2===0?5.65:5.35),-Math.cos(yaw)*(i%2===0?5.65:5.35),yaw,()=>{
      if(front){
        for(const k of sides)r.box(k*3.715,1.93,-.08,3.27,3.86,.16,wall)
        r.box(0,3.282,-.08,4.16,1.138,.16,wall)
        // Glass sliding doors. The street view is projected onto a plane behind them.
        for(const k of sides){
          for(const edge of [.027,1.04,2.08]){
            r.box(k*edge,1.37,.045,.044,2.74,.086,iron,'metal')
            r.box(k*edge-.012,1.37,.091,.011,2.74,.011,steel)
          }
          r.box(.51*k,1.34,.032,1.02,2.64,.01,0xbcf4ff,'glass')
          r.box(1.56*k,1.34,.012,1.03,2.64,.01,0xbcf4ff,'glass')
          r.box(.51*k,.948,.06,1,.053,.011,r.bg)
          r.box(.51*k,1.009,.06,1,.016,.011,cream)
          r.print(r.label('自動門','#faf6ec','#26302d',3.5),.34*k,1.213,.069,.42,.12)
          r.print(r.label('營業中',r.bg,r.fg,2.83),1.56*k,1.48,.052,.66,.235)
          r.box(k*3.71,.54,.041,3.21,1.08,.08,trim)
        }
        r.box(0,.054,.044,4.16,.09,.065,steel)
        r.box(0,2.65,.062,4.28,.165,.141,iron)
        r.box(0,2.61,.15,.31,.084,.062,black)
        r.box(0,3.023,.085,1.28,.46,.17,black)
        r.print(r.label('出口　EXIT','#187748','#ffffff',3),0,3.023,.176,1.22,.403,1.85)
        r.print('mat',0,.009,.709,2.67,.928,.69,true)
        return
      }
      r.box(0,1.92,-.08,wide,3.84,.16,wall)
      r.box(0,.53,.032,wide,1.06,.066,trim)
      r.box(0,1.08,.064,wide,.041,.058,steel,'metal')
      r.box(0,.057,.069,wide,.114,.035,black)
      r.box(0,2.69,.017,wide,.175,.042,r.style)
      r.box(0,2.527,.017,wide,.056,.042,trim)
      r.box(0,3.61,.076,wide,.38,.146,trim)
      r.lamp(0,3.413,.085,wide,.032,.091,arcade?r.fg:0xffe3c3,arcade?3.2:1.2)
      for(const k of sides)r.box(k*(wide/2-.1),1.72,.09,.21,3.44,.18,trim)
    })
  }
  const dark=heavy||arcade
  r.box(0,3.86,0,10.9,.12,11.5,dark?0x33383d:0xc5c3b9)
  for(let i=-5;i<=5;i++){
    r.box(i*1.035,3.783,0,.026,.045,11.34,dark?iron:steel)
    r.box(0,3.779,i*1.019,10.71,.029,.022,dark?iron:steel)
  }
  for(const x of [-3.11,0,3.11])for(const z of [-3.61,-.19,3.18]){
    if(dark)for(const k of sides)r.tube(x+.58*k,3.46,z,.012,.35,black)
    const y=dark?3.453:3.75
    r.box(x,y,z,1.59,.084,.412,iron)
    for(const k of sides)r.lamp(x,y-.05,z+.077*k,1.45,.026,.089,arcade?(x<0?0x4dbbff:0xf863fc):cozy?0xffdeb3:0xf0faff,arcade?2.4:3)
  }
  for(const k of sides){
    const x=4.12*k
    r.box(x,3.15,-5.405,1.53,.46,.32,steel)
    r.box(x,3.032,-5.226,1.32,.132,.055,black)
    for(let j=0;j<4;j++)r.box(x,2.997+j*.028,-5.191,1.32,.012,.025,iron)
    r.lamp(x+.56,3.194,-5.225,.071,.029,.04,0x83f787)
  }
}

function checkout(r:Interior){
  const {heavy,cozy,arcade}=r
  const wall=arcade?0x24202a:cozy?0x684739:heavy?iron:r.style
  r.at(0,-2.85,0,()=>{
    r.solid(0,0,3.42,.88)
    r.box(0,.415,0,3.29,.83,.77,wall)
    r.box(0,.087,0,3.32,.174,.794,black)
    r.box(0,.899,0,3.42,.12,.88,heavy?steel:cozy?wood:cream,'metal')
    r.box(0,.845,.434,3.41,.047,.016,black)
    r.lamp(0,.79,.398,3.29,.017,.015,r.fg,1.6)
    if(cozy)for(let i=-12;i<=12;i++)r.box(i*.126,.47,.391,.098,.579,.027,i%2?0x8d5b32:0x794c2e)
    r.box(0,.512,.43,1.68,.42,.055,black)
    r.print('brand',0,.512,.462,1.63,.382)
    // Two-sided POS, keypad, barcode scanner stand, receipt printer and change dish.
    r.at(-.805,0,.135,()=>{
      r.box(0,1.014,0,.486,.11,.422,black)
      r.box(0,1.016,.212,.427,.074,.024,iron)
      r.box(0,1.195,.023,.116,.278,.117,iron,'metal')
      r.box(0,1.336,.046,.573,.333,.079,black)
      r.box(0,1.314,.091,.295,.127,.035,iron)
      r.print('led',0,1.319,.112,.277,.095,1.47)
      r.at(0,0,Math.PI,()=>r.print('screen',0,1.336,-.002,.54,.299,1.02))
      r.box(.42,1.034,-.031,.19,.159,.225,black)
      r.box(.42,1.116,-.031,.166,.016,.024,iron)
      r.box(.42,1.147,-.028,.113,.064,.003,cream)
      r.box(-.4,.975,0,.142,.04,.142,black)
      r.tube(-.4,1.077,0,.025,.188,iron)
      r.box(-.4,1.17,0,.094,.084,.115,black)
      r.lamp(-.4,1.17,.062,.064,.012,.008,0xef5752)
    })
    r.tube(.322,.965,.24,.106,.025,steel,'pot')
    r.box(.73,1.124,.144,.237,.32,.048,steel)
    r.print('code',.73,1.124,.171,.215,.303)
    r.box(-1.458,1.126,.146,.264,.336,.038,black)
    r.print('special',-1.458,1.126,.169,.247,.319)
    r.box(1.282,1.019,-.02,.51,.114,.441,wall)
    for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
      const color=r.choice([0xc44232,0xffb430,0x69bda0,0x276c87,0xdbab8b])
      r.box(1.282+i*.088,1.112,.127-j*.142,.081,.175,.114,color)
      r.box(1.282+i*.088,1.125,.185-j*.142,.047,.057,.004,cream)
    }
  })
  r.box(0,2.725,-5.484,4.07,1.02,.266,black)
  r.print('brand',0,2.724,-5.34,3.983,.936,1.084)
  r.box(0,1.595,-5.55,3.301,1.12,.111,wall)
  r.print('board',0,1.595,-5.482,3.21,1.031,.84)
  for(const k of sides){
    r.box(1.108*k,2.986,-2.85,.026,1.394,.026,black)
    r.mesh('cone',1.108*k,2.182,-2.85,.192,.217,.192,wall)
    r.mesh('lamp',1.108*k,2.071,-2.85,.176,.022,.176,arcade?r.fg:0xffd795,2)
  }
}

function graphics(r:Interior){
  const {item,cost}=product({brand:r.id})
  r.tile('special',156,202,(g,w,h)=>{
    g.fillStyle='#ffefc0';g.fillRect(0,0,w,h)
    g.fillStyle='#af3628';g.fillRect(0,0,w,53)
    r.text(g,'本店推薦',w*.5,27,w-17,29,'#ffefc0')
    r.text(g,item,w*.5,96,w-14,34,'#523535')
    r.text(g,'$'+cost,w*.5,157,w-14,52,'#b0281e',900)
  })
  r.tile('brand',900,213,(g,w,h)=>{
    g.fillStyle=r.bg;g.fillRect(0,0,w,h)
    g.strokeStyle=r.fg;g.lineWidth=4;g.strokeRect(12,12,w-24,h-24)
    r.text(g,r.name.split('').join(' '),w*.5,h*.407,w*.92,112,r.fg,900)
    r.text(g,r.info[2],w*.5,h*.791,w*.92,31,r.fg)
  })
  r.tile('code',102,144,(g,w,h)=>{
    g.fillStyle='#f6efe1';g.fillRect(0,0,w,h)
    r.text(g,'行動支付',w/2,17,w-8,18,'#1f634d')
    g.fillStyle='#212830'
    for(let i=0;i<20;i++)for(let j=0;j<20;j++)if(r.rng()>.5)g.fillRect(11+4*i,35+4*j,4,4)
    for(const [x,y] of [[10,34],[10,89],[65,34]])for(let i=0;i<3;i++){g.fillStyle=i%2?'#f6efe1':'#162827';g.fillRect(x+5*i,y+5*i,26-10*i,26-10*i)}
    r.text(g,'PAY',w/2,129,w-8,15,'#1f634d')
  })
  r.tile('screen',292,162,(g,w,h)=>{
    g.fillStyle='#141c28';g.fillRect(0,0,w,h)
    for(let j=0;j<4;j++)for(let i=0;i<7;i++){g.fillStyle=['#2d6554','#8995a4','#b76251','#3b738e'][Math.floor(r.rng()*4)];g.fillRect(5+i*41,35+j*32,37,28)}
    r.text(g,r.name+'  POS  /  01',w/2,18,w-9,19,'#fff')
  })
  r.tile('led',154,58,(g,w,h)=>{
    g.fillStyle='#102723';g.fillRect(0,0,w,h)
    r.text(g,'歡迎光臨',w/2,h/2,w-6,31,'#8ffdc7')
  })
  r.tile('mat',430,149,(g,w,h)=>{
    g.fillStyle='#242427';g.fillRect(0,0,w,h);g.strokeStyle='#47474b';g.lineWidth=2
    for(let x=0;x<w+h;x+=6){g.beginPath();g.moveTo(x,0);g.lineTo(x-h,h);g.stroke()}
    r.text(g,'謝 謝 光 臨',w/2,h/2,w-40,40,'#cecabb')
  })
  r.tile('board',811,264,(g,w,h)=>{
    g.fillStyle='#26322e';g.fillRect(0,0,w,h);g.textAlign='left'
    const footer=r.cat==='food'||r.cat==='tea'&&r.id!==20?'現點現做  ·  歡迎外帶':r.auto?'中大店  ·  全年無休':'中壢店  ·  歡迎光臨'
    r.text(g,footer,29,44,w-49,34,'#eec277')
    g.fillStyle='#dfcea3';g.fillRect(24,72,w-48,2)
    r.text(g,item,28,135,379,56,'#f2e7cf')
    r.text(g,'NT$ '+cost,29,215,288,52,'#f8ca89',900)
    g.textAlign='right'
    r.text(g,'營業中',w-32,133,220,48,'#a4deb5')
    r.text(g,'OPEN   •   服務台',w-32,211,234,27,'#c2cbb3')
  })
}

export function makeShop(brand:number){
  const r=new Interior(brand)
  graphics(r)
  shell(r)
  checkout(r)
  furnish(r)
  flooring(r)
  return r.finish()
}
