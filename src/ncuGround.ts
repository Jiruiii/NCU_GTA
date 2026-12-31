import * as T from 'three'
import { Town, font, pavement, tiled, bark, lit, brickwork, type Point } from './streetsKit'
import { cluster, tree } from './streetsTrees'
import { paint } from './sky'
import { random } from './map'
import { campusElevation } from './terrain'
import { district, academic, walks, spots, type Blocker, type Building } from './campusPlan'

const pi=Math.PI,white=0xeee8d8
function lawn(scene:T.Scene){
  const r=random(227)
  const texture=paint(512,(c,s)=>{
    c.fillStyle='#829553';c.fillRect(0,0,s,s)
    for(let i=0;i<123000;i++){
      const v=r()
      c.fillStyle=v<.25?'#425b2b80':v<.65?'#4e782f80':v<.93?'#beba6a88':'#ddd49e88'
      c.fillRect(r()*s,r()*s,.55+r()*2,1+r()*5)
    }
  })
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(230,230)
  const g=new T.PlaneGeometry(510,520,340,347).rotateX(-pi/2),a=g.getAttribute('position')
  texture.repeat.set(130,133)
  const cols=[]
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),z=a.getZ(i),m=.9+.14*Math.sin(x/8+2*Math.sin(z/11))+.09*Math.cos(.13*z)+.15*r()
    a.setY(i,campusElevation(x+12,z-196))
    cols.push(m*.82,m*1.04,m*.79)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  const grass=new T.Mesh(g,new T.MeshLambertMaterial({map:texture,vertexColors:true}))
  g.computeVertexNormals()
  grass.position.set(12,-.067,-196);grass.receiveShadow=true;scene.add(grass)
  // The roof bake marks lawn cells so the wind-swept blades only grow on grass.
  grass.userData.lawn=true
}
function campusPath(t:Town){
  for(const [x,z,u,v,w] of walks){
    const d=Math.hypot(x-u,z-v),road=w>6.5,axis=x===u
    const y=axis?-.01:0
    t.at((x+u)/2,(z+v)/2,Math.atan2(u-x,v-z),()=>{
      t.floor(0,y-.012,0,w+1.03,d+.96,0xa48b79)
      t.floor(0,y,0,w,d+.71,road?0x555659:w<4?0xc0a384:0xa49b8e)
      for(const s of [-1,1]){
        t.floor(s*(w*.5-.08),y+.006,0,.13,d,road?0xbb5549:0x7c6c5d)
        if(road)t.floor(s*(w*.5-.44),y+.008,0,.08,d,0xe4ded2)
      }
      if(road)for(let i=-d/2+5;i<d/2-2;i+=5.3)t.floor(0,y+.008,i,.12,2.45,0xf5d582)
      else if(w>=4)for(let i=-d/2;i<d/2;i+=3.3)t.floor(0,y+.004,i,w-.4,.026,0x645e57)
    })
  }
  for(const [name,x,z,w,d] of [...academic,...district]){
    // Extend masonry down to the low edge of each terrace.
    if(name!=='大禮堂')t.level(x,z,()=>t.box(x,-2,z,w,4,d,0x807970))
    const ext=name==='依仁堂'||name==='羽球館'?1:4
    t.floor(x,-.034,z,w+ext*2,d+2*ext,0xd3bfaa,tiled,[0,0,(w+ext*2)/4,(d+ext*2)/4])
    t.shadow(x,z,w*1.85,d*1.88,.023)
    t.floor(x,-.023,z+d/2+2,Math.min(w*.67,15),5.3,0xad9e8d)
  }
  for(const x of [-118,-32,32,131])for(let j=-3;j<=3;j++)t.floor(x+j*.55,.024,-24,.32,6.6,0xe2dbcd)
}
function letter(t:Town,key:string,label:string,sub:string,bg='#1b4343',fg='#f8ebc2'){
  t.sheet.add(key,384,96,(c,w,h)=>{
    c.fillStyle=bg;c.fillRect(0,0,w,h)
    c.fillStyle=fg;c.font='bold 44px '+font;c.fillText(label,w/2,34,w-30)
    c.font='bold 19px Arial,'+font;c.fillText(sub,w/2,74,w-20)
  })
}
function annex(t:Town,[name,x,z,w,d,n]:Building){
  const gym=name==='依仁堂'||name==='羽球館',red=x< -125||name.includes('文'),roof=red?0xd4ccbc:0xe9e3d9
  const h=3.34*n+.85,base=red?0xf0d0bd:0xc4c3bb
  letter(t,name,name,'NATIONAL CENTRAL UNIVERSITY',red?'#742c21':'#163f47')
  t.at(x,z,0,()=>{
    t.box(0,h/2,0,w,h,d,base,red?brickwork:0)
    t.box(0,.33,0,w+.21,.66,d+.21,0x726f68)
    t.box(0,h-.55,0,w+1.64,.36,d+1.65,roof)
    t.box(0,h+.07,0,w+.66,.19,d+.66,roof)
    if(!gym){
      t.box(w*.21,h+1.45,-.2*d,w*.32,3,d*.37,0xafaead)
      t.box(w*.21,h+3,-.2*d,w*.33,.19,d*.38,roof)
      for(let j=0;j<4;j++){
        t.pole(-.24*w+j*1.88,h,0,2.06,.79,0x9ca9a8,10,.79,0,true)
        t.pole(-.24*w+j*1.88,h+2,0,.4,.8,0xced5ca,10,.2,0,true)
      }
    }
    for(let side=0;side<4;side++){
      const a=side%2?d:w,b=side%2?w:d,m=Math.max(2,Math.floor(a/4)),span=(a-1.6)/m
      t.at(0,0,side*pi/2,()=>{
        const f=b/2
        for(let k=0;k<n;k++){
          const y=2.15+k*3.34
          if(gym&&k===1)continue
          t.panel(0,y,f+.026,a-1.6,1.86,0x303738)
          for(let j=0;j<m;j++){
            const u=(j+.5-m/2)*span
            const glass=[0x40575e,0x3e505a,0x637c83,0x384852,0x536361]
            const light=t.rand()<.09
            t.panel(u,y,f+.05,span-.5,1.74,light?0xeac293:glass[Math.floor(t.rand()*5)],light?lit:0)
            t.panel(u,y,f+.057,.063,1.74,roof)
            if(!gym&&t.rand()<.165)t.box(u+span*.21,y-.77,f+.29,.9,.55,.49,0xaaa79b)
          }
          t.box(0,y+.99,f+.23,a-.83,.17,.65,roof)
          t.box(0,y-.96,f+.13,a-.83,.12,.44,0xa7a59d)
        }
        for(let j=0;j<=m;j++)t.box((j-m/2)*span,h/2,f+.18,gym?.62:.36,h-.4,.54,roof)
        if(!side){
          t.box(0,1.73,f+.39,6.8,3.46,.66,0x344a4d)
          for(let j=-2;j<=2;j++)t.box(1.18*j,1.47,f+.75,.09,2.94,.09,0x989697)
          t.box(0,3.61,f+1.3,9.4,.37,3.26,roof)
          t.box(0,4.55,f+.78,7.6,2,.49,0x7f7668)
          t.print(name,0,4.53,f+1.04,7.37,1.84)
          for(const sign of [-1,1])t.box(sign*4,1.74,f+2.26,.39,3.48,.39,0xb7ada1)
        }
      })
    }
    if(gym){
      for(let i=0;i<16;i++){
        const edge=(j:number):Point=>[0,h+Math.sin(j*pi/16)*2.3,(j/16-.5)*(d+1)]
        const [,y,z1]=edge(i),[,v,z2]=edge(i+1)
        t.face([-w/2,y,z1],[w/2,y,z1],[w/2,v,z2],[-w/2,v,z2],0xbcc6c9)
      }
    }
  })
}
function ribbon(t:Town,x:number,z:number,r:number,width:number,y:number,color:number,from=0,to=2*pi){
  const pt=(a:number,d:number):Point=>[x+Math.sin(a)*d,y,z-Math.cos(a)*d]
  for(let j=0;j<52;j++){
    const a=from+(to-from)*j/52,b=from+(to-from)*(j+1)/52
    t.face(pt(a,r),pt(a,r+width),pt(b,r+width),pt(b,r),color,pavement)
  }
}
function field(t:Town,obs:Blocker[]){
  t.at(8,-279,0,()=>{
    t.floor(0,-.028,0,62,69,0xb55640)
    t.floor(0,-.018,0,62,51,0x527c48)
    for(const sign of [-1,1]){
      const a=sign>0?0:pi
      ribbon(t,sign*31,0,.001,25.5,-.019,0x527c48,a,a+pi)
      ribbon(t,sign*31,0,25.5,9,-.028,0xb55640,a,a+pi)
      for(let i=0;i<=8;i++){
        const r=25.5+i*1.1
        t.floor(0,.002,sign*r,62,.074,white)
        ribbon(t,sign*31,0,r,.074,.002,white,a,a+pi)
      }
      t.floor(0,.01,sign*19.5,91,.12,white)
      t.floor(sign*45.5,.01,0,.12,39,white)
      t.floor(sign*32,.01,0,.12,26,white)
      for(const s of [-1,1]){
        t.floor(sign*38.75,.01,s*13,13.5,.12,white)
        t.pole(sign*45.5,0,s*3.67,2.44,.066,white)
        t.beam([sign*45.5,2.44,3.67*s],[sign*47.3,.03,3.67*s],.045,white)
      }
      t.box(sign*45.5,2.44,0,.11,.11,7.45,white)
      for(let j=-18;j<=18;j++)t.beam([sign*45.5,2.44,j*.2],[sign*47.3,0,j*.2],.012,white,3)
      for(let j=1;j<=12;j++)t.box(sign*(45.5+.15*j),2.44-j*.2,0,.017,.017,7.31,white)
    }
    for(let i=0;i<8;i++){
      const num=String(i+1)
      t.sheet.add(num,56,76,(c,w,h)=>{c.fillStyle='#fffbea';c.font='bold 68px Arial';c.fillText(num,w/2,h/2)})
      t.at(-1,-26.03-i*1.1,pi/2,()=>t.print(num,0,.02,0,.71,.99,true))
    }
    t.floor(0,.01,-30,.13,8.96,white)
    t.floor(0,.01,0,.12,39,white)
    ribbon(t,0,0,6,.115,.011,white)
    for(let j=-5;j<=5;j++)t.floor(j*8,-.009,0,8,40,j%2?0x73934b:0x638444)
    for(const s of [-1,1])for(const sign of [-1,1]){
      const x=s*55,z=sign*31
      t.pole(x,0,z,18,.22,0x7c8480,8,.108)
      t.box(x,18,z,4.96,2,.31,0x36383b)
      for(let i=-3;i<=3;i++)for(const j of [-.5,.5])t.box(x+i*.67,18+j*.85,z,.52,.65,.42,0xffebcb,lit)
      obs.push({x:x+8,z:z-279,w:.5,d:.5})
    }
    // Graduated terrace and cantilevered canopy facing the finish straight.
    for(let j=0;j<10;j++)t.box(0,.21+j*.2,-36-j*.86,69,.42+j*.4,.89,0xb3b0a5)
    for(let j=1;j<10;j++)for(let i=-3;i<=3;i++){
      t.box(i*9.5,.55+j*.4,-36-j*.86,8,.24,.46,j%3===0?0xaf7556:0x476c89)
    }
    for(let i=-3;i<=3;i++){
      t.pole(i*10,0,-44,9,.23,0xb0a899)
      t.beam([i*10,6,-44],[i*10,9,-35],.12,white,5)
    }
    t.box(0,9,-40,66,.31,11,0xe4e1d8)
    t.box(0,8.78,-34.51,66,.67,.21,0x5c747c)
    obs.push({x:8,z:-319,w:69,d:9.4})
  })
  // Outdoor basketball courts.
  for(const x of [93,114])for(const z of [-263,-301])t.at(x,z,0,()=>{
    t.floor(0,-.02,0,20.5,35,0x65816c)
    t.floor(0,-.01,0,15,28,0xaa604a)
    ribbon(t,0,0,1.8,.08,.001,white)
    t.floor(0,.002,0,15,.08,white)
    for(const s of [-1,1]){
      t.floor(0,.007,14*s,15,.08,white);t.floor(7.5*s,.007,0,.08,28,white)
      t.floor(0,-.001,11*s,5,5.9,0x7e9687)
      t.pole(0,0,s*14.8,3.44,.091,0x345748)
      t.box(0,3.43,s*13,.11,.11,3.66,white)
      t.box(0,3.56,s*11.2,1.78,1.11,.087,white)
      ribbon(t,0,s*10.9,.24,.035,3.05,0xd2533d)
      obs.push({x,z:z+s*14.8,w:.28,d:.28})
    }
  })
}

function campusTrees(t:Town,obs:Blocker[]){
  const rand=()=>t.rand()
  const pine=(x:number,z:number,s:number,far=false)=>{
    const h=(7+rand()*3)*s,k=(rand()-.5)*1.42
    t.beam([x,-.09,z],[x+k,h*.89,z-.3],.29*s,0xb1a090,7,.096*s,bark)
    for(let i=0;i<(far?3:6);i++){
      const a=i*2.39+x,dx=Math.sin(a)*s*1.73,dz=Math.cos(a)*s*1.73,y=h*(.55+.06*i)
      if(!far)t.beam([x+k*.66,y-1.6,z-.2],[x+k+dx,y,z+dz],.118*s,0x978278,5,.034,bark)
      cluster(t,x+k+dx,y+.8*s,z+dz,2.22*s,3.48*s,.76+.083*i,0xe0ffcc)
    }
    cluster(t,x+k,h,z,2.86*s,4.13*s,1.26,0xfff4cf)
    if(!far)t.shadow(x,z,8*s,8*s,.046)
    obs.push({x,z,w:.54*s,d:.54*s})
  }
  for(let row=0;row<3;row++){
    for(let i=-200;i<265;i+=6+rand()*3){
      pine(i,-418-row*9-rand()*4,1+rand()*1.05,true)
      if(Math.abs(i)>17)pine(i,68+row*9+rand()*3,1+rand()*1.05,true)
    }
    for(let i=-410;i<65;i+=7+rand()*2){
      pine(-198-row*10-rand()*5,i,1+rand(),true)
      pine(246+row*10+rand()*5,i,1+rand(),true)
    }
  }
  function grow(x:number,z:number,major=false){
    if(spots.some(s=>Math.hypot(x-s.x,z-s.z)<3))return
    if([...academic,...district].some(([,a,b,w,d])=>Math.abs(a-x)<w/2+.9&&Math.abs(b-z)<d/2+.9))return
    if(major&&rand()<.55){
      tree(t,x,z,1.45+rand()*.57)
      obs.push({x,z,w:.58,d:.58})
    }else pine(x,z,.89+rand()*.57)
  }
  for(const x of [-125,-113,-36,-28,27.81,36.16,126.6,137.7]){
    for(let z=-32;z>(Math.abs(x)>100?-328:-221);z-=6.75+rand()*2.65){
      if([-69,-108,-143,-162,-176,-181,-193,-223,-232,-251].some(q=>Math.abs(z-q)<3.75))continue
      grow(x+rand()*.5,z,Math.abs(x)<40)
    }
  }
  for(const z of [-18.25,-28.84,-65.4,-72.8,-104.7,-111.3,-139,-146.8,-219,-327.24,-337,-345.2]){
    for(let x=-171;x<(z< -215?130:218);x+=7+rand()*4){
      if((z===-219&&x<41)||[-118,-68,-32,0,32,70,132].some(q=>Math.abs(q-x)<5.1))continue
      if(z===-18.25&&Math.abs(x)<19)continue
      grow(x,z+rand()*.32,z> -152)
    }
  }
  for(let i=0;i<125;i++){
    const x=73+rand()*160,z=rand()*54-10
    if(Math.abs(z-16)<4)continue
    grow(i%2?x:-x,z)
  }
  for(let j=0;j<100;j++){
    const z=-338-rand()*70,x=rand()*433-190
    if(Math.abs(z+349)>4&&Math.abs(x+68)>5)grow(x,z)
  }
  for(const s of [-1,1])for(let i=0;i<42;i++){
    const x=83+s*(37+rand()*4),z=-152-rand()*62
    if(i%4===0)grow(x,z,true)
    cluster(t,x,.49,z,1.06,1.4,.92)
  }
}
function garden(t:Town,obs:Blocker[]){
  // A linear canal with flower borders and two short crossings.
  for(const [a,b] of [[39,68],[72,96],[100,125],[-111,-78],[-71,-42]]){
    const x=(a+b)/2,w=b-a
    t.floor(x,.002,-132,w,2.71,0x54796f)
    t.box(x,.05,-132,w,.12,2.05,0x498479,pavement)
    obs.push({x,z:-132,w,d:3.42})
    for(const s of [-1,1]){
      const z=-132+s*1.21
      t.box(x,.15,z,w,.39,.34,0xb9aa9b)
      t.box(x,.79,z,w,.08,.09,0x67534a)
      for(let k=a+.5;k<b;k+=2.62)t.pole(k,.26,z,.57,.057,0x645343)
      for(let k=a+.5;k<b;k+=.68){
        cluster(t,k,.44,z+s*.56,.64,.76,1.14)
        const hue=[0xdb6790,0xff955d,0xe0d469,0xf6ebd9][Math.floor((k-a)/5)%4]
        for(let i=0;i<4;i++)t.oval(k+t.rand()*.32,.62+t.rand()*.28,z+s*(.41+.29*t.rand()),.164,.14,.143,hue,4,.39)
      }
    }
  }
  t.floor(82,-.006,-127,87,3.7,0xdcc9b5,tiled,[0,0,25,1])
  for(const sign of [-1,1])t.floor(70+sign*14,-.012,-119,22,2,0xb5a394)
  // A pair of abstract, weathered bronze forms.
  t.at(84,-121,0,()=>{
    t.pole(0,-.05,0,.49,4.1,0xada292,18,3.9,0,true)
    for(const s of [-1,1]){
      t.at(1.5*s,0,s*pi/2,()=>{
        const bronze=0x344c49
        t.beam([-.92,.41,.6],[0,1.46,0],.41,bronze,5,.6)
        t.beam([.64,.41,-.44],[0,1.46,0],.37,bronze,5,.61)
        t.oval(-.16,1.99,-.25,.97,1.26,.98,bronze,6,.39)
        t.oval(.04,3.08,-.39,.47,.52,.54,bronze,5,.39)
        t.beam([0,2.15,.13],[.91,2.36,-1.36],.43,bronze,5,.25)
        t.beam([0,2.06,.13],[-.96,1.77,-1.11],.43,bronze,5,.22)
      })
    }
  })
  obs.push({x:84,z:-121,w:6,d:5})
}
function furniture(t:Town,obs:Blocker[]){
  const lamps:{x:number,z:number}[]=[]
  letter(t,'banner','松 濤','PINE   •   CAMPUS','#f3e8d9','#303e47')
  for(const [x,z,xx,zz,w] of walks){
    if(Math.hypot(x-xx,z-zz)<42)continue
    t.at(x,z,Math.atan2(xx-x,zz-z),()=>{
      for(let j=8;j<Math.hypot(x-xx,z-zz)-4;j+=24){
        const dx=w/2+.65
        const [px,,pz]=t.world([dx,0,j])
        if((pz<-245&&pz> -314&&px>-58&&px<74)||spots.some(s=>Math.hypot(px-s.x,pz-s.z)<3))continue
        lamps.push({x:px,z:pz})
        t.pole(dx,-.04,j,4.55,.087,0x475351,7,.058)
        t.pole(dx,0,j,.49,.17,0x394641)
        t.box(dx-.35,4.45,j,.73,.096,.105,0x445152)
        t.box(dx-.84,4.41,j,.63,.122,.34,0x3a4145)
        t.box(dx-.84,4.326,j,.59,.051,.31,0xffdea3,lit)
        if(x===32||x===-32||z===-69){
          t.box(dx-.48,3.9,j,.97,.054,.047,0x635249)
          t.box(dx-.48,3.04,j,.74,1.7,.023,0x33485a)
          t.box(dx-.48,2.39,j,.74,.4,.029,0xb65744)
          t.print('banner',dx-.48,3.24,j+.033,.75,.28)
        }
        if(t.rand()<.62){
          t.at(-dx-.42,j,.5*pi,()=>{
            for(const s of [-1,1])t.box(s*.78,.23,0,.115,.42,.61,0x444849)
            for(let i=-2;i<=2;i++)t.box(0,.465,i*.118,2.11,.076,.11,0x9a6941)
            for(let i=0;i<3;i++)t.box(0,.64+i*.124,.27,2.11,.11,.069,0x815c47)
            const [bx,,bz]=t.world([0,0,0])
            obs.push({x:bx,z:bz,w:x===xx?.53:2.12,d:x===xx?2.12:.53})
          })
        }
      }
    })
  }
  for(const [x,z,a,txt,en] of [
    [-7,-28,0,'總圖書館　→','MAIN LIBRARY'], [37,-84,-pi/2,'中大湖　↑','ZHONG-DA LAKE'],
    [37,-151,0,'大草坪　→','THE LAWN'],[-37,-201,pi/2,'工程五館　↑','ENGINEERING V'],
    [40,-218,pi,'←　田徑場','ATHLETICS'],[-55,-344,0,'中央資工　←','COMPUTER SCIENCE'],
    [142,-174,-pi/2,'中大湖　→','ZHONG-DA LAKE'],[-113,-187,pi/2,'松苑餐廳　→','DINING HALL']
  ] as const){
    letter(t,txt,txt,en)
    t.at(x,z,a,()=>{
      t.box(0,1.37,0,3,.85,.14,0x30413e)
      t.print(txt,0,1.37,.08,2.96,.79)
      for(const s of [-1,1])t.pole(1.25*s,0,0,1.4,.045,0x464d47)
    })
  }
  return lamps
}
export function buildGround(scene:T.Scene,glow:T.Material){
  const t=new Town(),obs:Blocker[]=[]
  t.surface=campusElevation
  lawn(scene);campusPath(t)
  district.forEach(b=>t.level(b[1],b[2],()=>annex(t,b)))
  t.level(8,-279,()=>field(t,obs))
  garden(t,obs);campusTrees(t,obs)
  const lamps=furniture(t,obs)
  t.finish(scene)
  const group=new T.InstancedMesh(new T.PlaneGeometry(12,12).rotateX(-pi/2),glow,lamps.length)
  lamps.forEach((a,i)=>group.setMatrixAt(i,new T.Matrix4().makeTranslation(a.x,campusElevation(a.x,a.z)+.041,a.z)))
  scene.add(group)
  return obs
}
