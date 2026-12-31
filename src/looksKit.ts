import * as T from 'three'
import {piece,steel,ivory,TAU,type Kit,type V} from './actorsKit'
import {packs} from './looksPacks'

const printCache=new Map<number,T.CanvasTexture>()
function chestPrint(id:number){
  const saved=printCache.get(id)
  if(saved)return saved
  const sheet=document.createElement('canvas')
  sheet.width=800;sheet.height=320
  const ctx=sheet.getContext('2d')!
  const text=(str:string,x:number,y:number,size:number,color:string,w:number,font='Arial')=>{
    ctx.fillStyle=color;ctx.font='900 '+size+'px '+font+', "Microsoft JhengHei", sans-serif'
    ctx.textAlign='center';ctx.fillText(str,x,y,w)
  }
  if(id===1){
    ctx.font='900 212px Georgia, serif';ctx.lineWidth=20;ctx.textAlign='center'
    ctx.strokeStyle='#cc702d';ctx.strokeText('NCU',400,200)
    ctx.fillStyle='#fff5d0';ctx.fillText('NCU',400,200)
    text('C O M P U T E R    S C I E N C E',400,290,46,'#fff5d0',730)
  }else if(id===2){
    ctx.fillStyle='#37271d';ctx.fillRect(15,15,770,290)
    ctx.strokeStyle='#edc190';ctx.lineWidth=12;ctx.strokeRect(32,32,736,256)
    text('TAOYUAN',400,220,168,'#fbd8a2',620)
  }else if(id===3){
    for(let j=0;j<41;j++){
      const h=8+Math.sin(j*.42)**2*60+Math.sin(j*.78)**2*59
      ctx.fillStyle=j%3===0?'#ffe3fa':'#75eeef'
      ctx.fillRect(36+j*18,100-h/2,10,h)
    }
    text('Z H O N G L I   F M',400,257,94,'#fff2f6',765)
    ctx.fillStyle='#75eeef';ctx.fillRect(34,286,730,9)
  }else if(id===4){
    ctx.save();ctx.transform(1,0,-.28,1,72,0)
    text('CS-03',398,212,260,'#fff2d5',750)
    ctx.fillStyle='#ff992e';ctx.fillRect(28,234,731,33)
    ctx.restore()
  }else{
    text('中  壢  夜  行',395,192,180,'#befdee',729)
    text('A F T E R   H O U R S   /   0 3',400,285,51,'#58f9d2',731)
  }
  const tex=new T.CanvasTexture(sheet)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  printCache.set(id,tex)
  return tex
}

// The hero GLB packs the jacket and jeans into one atlas. Project each pattern
// in the rest pose, so lettering bends with the skeleton instead of floating.
function tailoring(original:T.MeshStandardMaterial){
  const cloth=original.clone(),look={value:0},label={value:null as T.CanvasTexture|null}
  cloth.onBeforeCompile=s=>{
    s.uniforms.cutID=look;s.uniforms.screenPrint=label
    s.vertexShader='varying vec4 cut;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      cut=vec4(position,uv.x<.6&&uv.y>.55?0.:1.);
    `)
    s.fragmentShader='varying vec4 cut; uniform int cutID; uniform sampler2D screenPrint;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float luma=dot(diffuseColor.rgb,vec3(.22,.66,.12));
      float fold=clamp(.19+2.93*sqrt(luma),.20,1.65);
      vec3 textile;
      float px=abs(cut.x),py=cut.y;
      // Across the arm in A pose. Quantities are in metres.
      float arm=px-.82*(1.46-py);
      float elbow=px-.78*(py-1.23);
      float trim=abs(cut.x);
      vec3 cream=vec3(.90,.78,.58),ink=vec3(.011,.017,.026),aqua=vec3(.055,.89,.68);
      vec3 trouser=vec3(.03,.045,.070);
      vec2 uvPrint=vec2(cut.x,py-1.304)/vec2(.210,.084)+.5;
      if(cutID==1){
        float jersey=mix(.012,.036,smoothstep(1.07,1.46,py));
        textile=vec3(jersey,jersey*2.1,jersey*5.);
        if(px>.185&&arm>.032)textile=mix(cream*.92,ink,step(.725,elbow));
        if((elbow>.274&&elbow<.321&&px>.21)||py<.948){
          float edge=px>.21?elbow-.274:py-.905;
          textile=mod(edge,.023)<.011?vec3(.72,.24,.025):vec3(.019,.044,.109);
        }
        if(trim<.012&&cut.z>.07)textile*=.67;
        trouser=vec3(.034,.043,.063);
      }else if(cutID==2){
        vec2 plaid=vec2(px+.35*cut.z,py)*10.6;
        vec2 cells=abs(fract(plaid)-.5);
        vec2 fine=vec2(1.)-smoothstep(vec2(.016),fwidth(plaid)+.016,abs(cells-.305));
        vec2 tartan=vec2(1.)-smoothstep(vec2(.11),fwidth(plaid)+.11,cells);
        textile=mix(vec3(.063,.228,.124),vec3(.010,.026,.038),.55*(tartan.x+tartan.y));
        textile=mix(textile,vec3(.68,.53,.303),.67*max(fine.x,fine.y));
        if(px<.012||py>1.485)textile*=.51;
        if(px>.48)textile=mix(textile,vec3(.064,.126,.086),.78);
        uvPrint=(cut.xy-vec2(.075,1.324))/vec2(.066,.0264)+.5;
        trouser=vec3(.245,.160,.085);
      }else if(cutID==3){
        float grad=smoothstep(.954,1.418,py+.043*sin(cut.x*14.));
        textile=mix(vec3(.018,.010,.055),vec3(.31,.062,.50),grad);
        if(px>.212){
          float stripe=abs(elbow-.328);
          if(stripe<.091)textile=mix(vec3(.62,.034,.26),vec3(.46,.19,.89),smoothstep(.29,.38,elbow));
          if(abs(stripe-.091)<.006)textile=vec3(.48,.84,.86);
          if(elbow>.66)textile=ink;
        }
        if(py<.942)textile=ink;
        if(trim<.011)textile*=.53;
        trouser=vec3(.013,.013,.025);
      }else if(cutID==4){
        float seam=py+.49*px;
        vec3 saffron=vec3(.9,.137,.011);
        textile=mix(ink,saffron,smoothstep(1.202,1.206,seam));
        if(seam>1.39)textile=ink;
        if(px>.19&&elbow>.14)textile=mix(saffron,ink,smoothstep(.39,.40,elbow));
        if(px>.215&&abs(elbow-.51)<.060)textile=mod(floor((elbow-.45)*25.)+floor(arm*25.),2.)<1.?cream:ink;
        if(px>.47)textile=saffron;
        if(px<.197&&abs(seam-1.37)<.062)textile=ink;
        if(px<.209&&(abs(seam-1.183)<.009||abs(seam-1.155)<.004))textile=cream;
        if(abs(px-.177)<.009&&py<1.262)textile=saffron;
        if(trim<.009)textile=vec3(.03);
        uvPrint=vec2(cut.x,py-1.308)/vec2(.184,.074)+.5;
        trouser=vec3(.012,.017,.021);
      }else{
        textile=vec3(.011,.022,.028);
        float chevron=py-.61*px;
        if(px>.199)textile=vec3(.018,.047,.052);
        if(px>.202&&abs(elbow-.262)<.096)textile=ink;
        if(px>.202&&(abs(elbow-.306)<.018||abs(elbow-.249)<.006))textile=aqua;
        if(px<.199&&abs(chevron-1.142)<.013)textile=aqua;
        if(px<.199&&abs(chevron-1.072)<.031)textile=vec3(.013,.14,.14);
        if(trim<.009||px>.49||py<.944)textile=ink;
        if(trim>.436&&abs(elbow-.589)<.017)textile=aqua;
        if(cut.z>0.&&trim<.005)textile=vec3(.1,.26,.26);
        trouser=vec3(.009,.018,.024);
      }
      vec4 labelColor=texture2D(screenPrint,uvPrint);
      if(cut.z>.075&&max(abs(uvPrint.x-.5),abs(uvPrint.y-.5))<.5)
        textile=mix(textile,labelColor.rgb,labelColor.a);
      float grain=.06*sin(cut.x*452.)*sin(py*638.)*max(0.,1.-fwidth(py)*228.);
      diffuseColor.rgb=mix(trouser,textile,cut.w)*(1.+grain)*fold;
    `)
  }
  return {cloth,choose:(id:number)=>{look.value=id;label.value=chestPrint(id)}}
}


function headwear(b:Kit,id:number){
  const navy=0x0f2450,orange=0xea883e,silver=0xc7ced1,ink=0x121820,mint=0x43d8c2
  if(id===1){
    b.fabric=true
    b.loft(navy,[[.057,.101,.124,.003],[.074,.108,.129,.003],[.12,.103,.125,.005],[.156,.083,.112,.007],[.183,.045,.058,.016],[.187,.009,.012,.014]],32,.9)
    b.loft(0x142948,[[.057,.102,.125,.003],[.071,.108,.13,.004]],32,.91,false)
    b.oval(navy,0,.188,.015,.011,.006,.011,12)
    b.oval(orange,0,.06,.139,.096,.007,.074,28)
    b.oval(navy,0,.062,.14,.096,.006,.073,28)
    b.text('NCU',0,.103,.134,.032,ivory)
    for(const k of [-1,1]){
      const bands:V[]=[[.096*k,.067,.065],[.093*k,.119,.065],[.069*k,.158,.08],[.022*k,.185,.062],[0,.19,.012]]
      for(let i=1;i<bands.length;i++)b.tube(0x324563,bands[i-1],bands[i],.0016,.0016,6)
      b.oval(0x07254d,.077*k,.129,-.083,.009,.008,.009)
    }
  }else if(id===2||id===4){
    // The lenses in the thin wire frames are clear. The riding glasses get a solid tint.
    const sun=id===4,border=sun?0x111a21:0x453c37
    for(const k of [-1,1]){
      const point=(i:number):V=>{
        const a=TAU*i/28,curved=(n:number)=>Math.sign(n)*Math.abs(n)**(sun?.72:.88)
        const x=.034+(sun?.028:.026)*curved(Math.cos(a))
        return [k*x,.042+.02*curved(Math.sin(a)),.114-.133*x]
      }
      for(let i=0;i<28;i++){
        const p=point(i),q=point(i+1)
        const thickness=sun&&p[1]>.04?.0036:.0017
        b.tube(border,p,q,thickness,thickness,6)
        if(sun)b.tri(p[1]<.033?0x29313d:0x202732,[k*.033,.042,.11],p,q)
      }
      b.tube(sun?orange:steel,[0,.049,.115],[k*.012,.049,.112],.0028,.002)
      b.tube(border,[k*.058,.049,.106],[k*.071,.048,.057],.0027,.0027)
      b.tube(border,[k*.071,.048,.057],[k*.078,.047,.012],.0028,.0028)
      b.tube(sun?orange:steel,[k*.064,.049,.102],[k*.069,.048,.083],.0033,.003)
    }
  }else if(id===3){
    for(const k of [-1,1]){
      for(let i=0;i<14;i++){
        const pt=(i:number,r:number):V=>[k*r*Math.sin(i*1.51/14),.061+(r+.016)*Math.cos(i*1.51/14),.016]
        b.tube(ink,pt(i,.103),pt(i+1,.103),.014,.014)
        b.tube(silver,pt(i,.115),pt(i+1,.115),.007,.007)
      }
      b.tube(ink,[k*.076,.022,.012],[k*.108,.022,.012],.056,.055,24)
      b.tube(silver,[k*.106,.022,.012],[k*.121,.022,.012],.054,.05,24)
      b.tube(0x39415a,[k*.121,.022,.012],[k*.125,.022,.012],.04,.039,24)
      b.tube(mint,[k*.125,.022,.012],[k*.126,.022,.012],.027,.025,24)
      b.tube(0x211432,[k*.126,.022,.012],[k*.127,.022,.012],.023,.023,24)
      b.tube(silver,[k*.127,.022,.012],[k*.128,.022,.012],.009,.009,24)
    }
  }else if(id===5){
    b.fabric=true
    b.loft(ink,[[.065,.114,.137,.003],[.17,.096,.112,.007],[.187,.087,.106,.008],[.19,.069,.082,.01]],32,.94)
    b.loft(0x1b3035,[[.072,.114,.137,.003],[.101,.108,.134,.003]],32,.96,false)
    b.loft(mint,[[.073,.115,.139,.003],[.077,.114,.14,.003]],32,.96,false)
    b.loft(ink,[[.061,.151,.174,.004],[.066,.153,.175,.004],[.074,.13,.154,.004],[.075,.108,.13,.003]],40,1)
    b.text('03',0,.133,.137,.027,mint)
    for(const k of [-1,1])for(const t of [-1,1]){
      b.oval(steel,.102*k,.133,.032*t,.003,.006,.006)
      b.oval(ink,.104*k,.133,.032*t,.003,.004,.004)
    }
  }
}

export function wearables(shirt:T.SkinnedMesh,head:T.Group,spine:T.Group,backpack:(b:Kit)=>void,fabric:T.Material){
  const original=shirt.material as T.MeshStandardMaterial
  const tailored=tailoring(original)
  const accessories=new Map<number,T.Mesh>(),bags=new Map<number,T.Mesh>()
  let id=0,bag=0,riding=false
  const standard=piece(spine,'pack',backpack,0,0,-.006,fabric)
  bags.set(0,standard)
  function headState(){
    const obj=accessories.get(id)
    if(obj)obj.visible=!riding||id===2||id===4
  }
  return {
    ride(seated:boolean){
      if(seated===riding)return
      riding=seated
      headState()
    },
    set(style:number,pack:number){
      const next=Number.isInteger(style)&&style>0&&style<6?style:0
      if(id!==next){
        const prev=accessories.get(id)
        if(prev)prev.visible=false
        id=next
        if(id===0)shirt.material=original
        else{
          shirt.material=tailored.cloth
          tailored.choose(id)
          if(!accessories.has(id))accessories.set(id,piece(head,'look'+id,b=>headwear(b,id)))
          headState()
        }
      }
      const size=Number.isInteger(pack)&&pack>0&&pack<4?pack:0
      if(bag!==size){
        bags.get(bag)!.visible=false
        bag=size
        if(!bags.has(bag))bags.set(bag,piece(spine,'travel'+bag,b=>packs(b,bag),0,0,-.006,fabric))
        bags.get(bag)!.visible=true
      }
    }
  }
}
