import * as THREE from 'three'
import {random} from './map'
import concreteUrl from './assets/concrete.jpg'
import roomsUrl from './cityRooms.jpg'
import {shops} from './cityAtlas'

let aggregate:THREE.Texture

// A seamless four-channel mask shared by concrete, ceramic tile, aluminium
// and shop windows. R is pitting, G is water streaking and BA is relief.
export function agingMap(){
  const size=512, texels=new Uint8Array(size*size*4)
  const rand=random(1299541)
  const levels=[4,8,16,32,64,128,256].map(n=>({n,values:Float32Array.from({length:n*n},rand)}))
  function sample(k:number,x:number,y:number) {
    const {n,values}=levels[k]
    let u=x*n,v=y*n
    const x0=Math.floor(u),y0=Math.floor(v)
    u-=x0;v-=y0
    u=u*u*(3-2*u);v=v*v*(3-2*v)
    const a=x0&(n-1),b=(x0+1)&(n-1),m=(y0&(n-1))*n,p=((y0+1)&(n-1))*n
    return (values[a+m]*(1-u)+values[b+m]*u)*(1-v)+(values[a+p]*(1-u)+values[b+p]*u)*v
  }
  const relief=new Float32Array(size*size)
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){
    const x=i/size,y=j/size,k=j*size+i
    const broad=sample(0,x,y)*.35+sample(1,x,y)*.28+sample(2,x,y)*.18+sample(3,x,y)*.19
    const mid=sample(4,x,y)*.44+sample(5,x,y)*.31+sample(6,x,y)*.25
    const micro=rand()
    const depth=.51*broad+.29*mid+.2*micro
    const u=x+(broad-.5)*.014
    const streak=.54*sample(2,u*6,y)+.21*sample(3,u*4,y)+.25*sample(1,u*4,y)
    texels[k*4]=Math.max(0,Math.min(255,127+(depth-.5)*520))
    texels[k*4+1]=Math.max(0,Math.min(255,127+(streak-.5)*370))
    relief[k]=mid*.6+micro*.26+depth*.14
  }
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){
    const k=j*size+i
    texels[4*k+2]=128+124*(relief[k]-relief[j*size+((i+1)%size)])
    texels[4*k+3]=128+124*(relief[k]-relief[((j+1)%size)*size+i])
  }
  const tex=new THREE.DataTexture(texels,size,size)
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping
  tex.generateMipmaps=true
  tex.minFilter=THREE.LinearMipmapLinearFilter
  tex.magFilter=THREE.LinearFilter
  tex.needsUpdate=true
  return tex
}

const varying = 'varying vec3 vCityPosition, vCityNormal; varying vec2 vCityUV;\n'
const vertex = `
  #include <project_vertex>
  vec4 cityVec = vec4(transformed,1.);
  vec3 cityNormal = normal;
  #ifdef USE_INSTANCING
    cityVec = instanceMatrix * cityVec;
    cityNormal = mat3(instanceMatrix) * cityNormal;
  #endif
  vCityPosition = (modelMatrix*cityVec).xyz;
  vCityNormal = normalize(mat3(modelMatrix)*cityNormal);
  vCityUV = uv;
`
const fragment = varying+`
  uniform sampler2D uAge;
  vec2 surfaceUV(vec3 p, vec3 n){
    vec3 a=abs(n);
    if(a.y>.69) return p.xz;
    return vec2(dot(p.xz,vec2(n.z,-n.x)),p.y);
  }
`

export function exterior(age:THREE.Texture,atlas?:THREE.Texture){
  if(!aggregate) {
    aggregate=new THREE.TextureLoader().load(concreteUrl)
    aggregate.wrapS=aggregate.wrapT=THREE.RepeatWrapping
    aggregate.anisotropy=4
  }
  const mat=new THREE.MeshPhongMaterial({vertexColors:!!atlas,map:atlas??null,specular:0x373739,shininess:24})
  mat.onBeforeCompile=s=>{
    s.uniforms.uAge={value:age}
    s.uniforms.uAggregate={value:aggregate}
    s.vertexShader=varying+s.vertexShader.replace('#include <project_vertex>',vertex)
    s.fragmentShader=fragment+'uniform sampler2D uAggregate;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec2 st=surfaceUV(vCityPosition,vCityNormal);
      vec4 age=texture2D(uAge,st/5.2);
      vec4 pore=texture2D(uAge,st/1.15);
      vec3 substrate=texture2D(uAggregate,st/3.86).rgb;
      float porch=1.-smoothstep(.07,1.26,vCityPosition.y);
      float lip=smoothstep(.75,1.,fract((vCityPosition.y-4.4)/3.12));
      float run=smoothstep(.41,.84,age.g+age.r*.12);
      float stains = smoothstep(.55,.96,age.r*.75+pore.r*.38);
      float weather = clamp(stains*.4+run*(.2+lip*.21+porch*.24),0.,.72);
      vec3 grime=mix(vec3(.73,.63,.52),vec3(.46,.49,.37),age.r);
      diffuseColor.rgb*=mix(vec3(1.),grime,weather);
      diffuseColor.rgb*=.95+.26*(pore.r-.5)+.36*(age.r-.5)-.12*weather;
      diffuseColor.rgb*=.47+.7*substrate;
      float shadow=1.-.37*porch;
      #ifndef USE_MAP
        vec2 edge=min(vCityUV,1.-vCityUV);
        // Thin mouldings catch light along the chamfer. mPerUV reconstructs
        // a metric edge width independently of the scaled box instance.
        float size=length(fwidth(vCityPosition));
        vec2 mPerUV=min(vec2(25.),size/max(fwidth(vCityUV),vec2(.0001)));
        float edgeDist=min(edge.x*mPerUV.x,edge.y*mPerUV.y);
        float rim=1.-smoothstep(0.,.014+size*.2,edgeDist);
        diffuseColor.rgb+=vec3(.045)*rim*max(.25,pore.r);
        shadow*=.87+.13*smoothstep(.01,.18,vCityUV.y);
      #else
        shadow*=1.-.11*lip;
      #endif
      diffuseColor.rgb*=shadow;
      vec2 bump=(pore.ba-.5)*.44+(age.ba-.5)*.58;
      bump+=vec2(dFdx(substrate.g),dFdy(substrate.g))*.24;
      vec3 side=normalize(vec3(vCityNormal.z,.0001,-vCityNormal.x));
      vec3 perturb=side*bump.x+cross(vCityNormal,side)*bump.y;
      normal=normalize(normal+mat3(viewMatrix)*perturb);
      specularStrength*=clamp(.6+.5*age.r-.54*weather,.13,1.);
    `)
  }
  return mat
}

// Windows look into a recessed room. Use the observer's angle for restrained
// reflections of the opposite row of buildings, plus daylight fading.
export function glazing(age:THREE.Texture,atlas:THREE.Texture) {
  const mat=new THREE.MeshBasicMaterial({map:atlas,vertexColors:true,toneMapped:false})
  const night={value:0}
  // Four CC0 Poly Haven panoramas, tone mapped and packed in this order:
  // Workshop, Comfy Cafe, Phone Shop, Warm Bar. Direction, exposure and
  // amount of retail display furniture are specific to each business.
  const rooms=new THREE.TextureLoader().load(roomsUrl)
  rooms.colorSpace=THREE.SRGBColorSpace
  rooms.wrapS=THREE.RepeatWrapping
  rooms.anisotropy=4
  const profiles=shops.map((entry,i)=>{
    const kind=entry[5]
    if(i===24) return new THREE.Vector4(1,.38,.68,.2)
    if(i===0||i===42) return new THREE.Vector4(0,i===0 ? .89 : .49,.62,1.0)
    if(i===43) return new THREE.Vector4(0,.5,.56,.76)
    if(kind==='repair') return new THREE.Vector4(2,.83+i%3*.044,.68,.97)
    if(kind==='mart') return new THREE.Vector4(2,.87+i%4*.035,.97,.42)
    if(kind==='fun') return new THREE.Vector4(3,.65+i%4*.055,.42,.69)
    if(kind==='tea') return new THREE.Vector4(1,.26+i%6*.085,.64,.88)
    if(kind==='food') return i%3===0||i===16 ? new THREE.Vector4(1,.27+i%5*.075,.61,.88) :
      new THREE.Vector4(3,.68+i%6*.04,.46,.9)
    return new THREE.Vector4(1,.34+i%4*.19,.78,.91)
  })
  mat.onBeforeCompile=s=>{
    s.uniforms.uAge={value:age}
    s.uniforms.uCityNight=night
    s.uniforms.uRooms={value:rooms}
    s.uniforms.uProfile={value:profiles}
    s.vertexShader=varying+s.vertexShader.replace('#include <project_vertex>',vertex)
    s.fragmentShader=fragment+'uniform float uCityNight;uniform sampler2D uRooms;uniform vec4 uProfile[48];\n'+s.fragmentShader
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 st=surfaceUV(vCityPosition,vCityNormal);
      vec4 wear=texture2D(uAge,st/2.25);
      vec3 ray=normalize(cameraPosition-vCityPosition);
      float facing=max(.01,dot(ray,vCityNormal));
      vec2 px=vMapUv*vec2(4096.,-2048.)+vec2(0.,2048.);
      vec2 local=mod(px,vec2(512.,256.));
      bool high=px.y>1536.&&px.y<1792.&&(px.x<2048.||px.x>2560.);
      bool low=px.y<1536.&&local.y>90.&&local.x<414.;
      if (high||low) {
        vec3 reflected=reflect(-ray,vCityNormal);
        vec2 offset=surfaceUV(reflected,vCityNormal)/max(.15,facing);
        if(low){
          // Ray-box intersection behind the glass, with the shop's painted
          // shelves on the rear wall and deliberately darker side walls.
          vec2 room=vec2((local.x-4.)/408.,(252.-local.y)/160.);
          vec2 dir=offset/vec2(6.41,2.91);
          vec2 edge=mix(room,1.-room,step(vec2(.0),dir));
          vec2 t=edge/max(vec2(.0001),abs(dir));
          float depth=2.42;
          float hit=min(min(t.x,t.y),depth);
          vec2 hitUV=room+dir*hit;
          vec2 at=hitUV;
          float inset=1.-hit/depth;
          at.x+=inset*.26*sign(.5-at.x);
          at.y+=inset*.095*sign(.5-at.y);
          vec2 q=px-local+vec2(4.,252.)+clamp(at,.012,.988)*vec2(408.,-160.);
          vec3 back=texture2D(map,vec2(q.x/4096.,1.-q.y/2048.)).rgb;
          float ao=min(min(room.x,1.-room.x),min(room.y,1.-room.y));
          float shadow=mix(.48,1.,smoothstep(0.,.12,ao));
          if(t.y<hit+.0001) {
            vec2 grid=abs(fract(vec2(at.x*10.,hit*1.8))-.5);
            float seam=smoothstep(.47,.5,max(grid.x,grid.y));
            vec3 floorColor=vec3(.16,.14,.12)*(.78+.45*wear.r-.25*seam);
            vec3 ceilingColor=vec3(.24,.25,.27);
            back=mix(back,at.y<.5?floorColor:ceilingColor,.73);
          }
          int id=int(floor(px.x/512.)+floor(px.y/256.)*8.);
          vec4 profile=uProfile[id];
          vec3 boxRay=vec3((hitUV-.5)*vec2(6.41,2.91),hit+.18);
          float u=atan(boxRay.x,boxRay.z)*.15915494+profile.y;
          float v=atan(boxRay.y,length(boxRay.xz))*.31830989+.5;
          vec3 pano=texture2D(uRooms,vec2(u,(3.-profile.x+v)*.25)).rgb;
          if(profile.x>2.5) pano=mix(pano*vec3(.62,1.15,1.42),vec3(dot(pano,vec3(.29,.57,.14))),.41);
          if(profile.x<.5) pano*=vec3(.87,.98,1.1);
          float edgeFade=mix(.54,1.08,smoothstep(0.,.22,1.-inset));
          diffuseColor.rgb=mix(back,pano*profile.z,profile.w)*shadow*edgeFade;
        }
        vec2 remote=st+offset*21.+(wear.ba-.5)*.21;
        vec2 windowUV=fract((remote-vec2(0.,4.45))/vec2(3.8,3.12));
        vec2 atlasUV=(vec2(10.,264.)+windowUV*vec2(236.,236.))/vec2(4096.,2048.);
        vec3 bldg=texture2D(map,atlasUV).rgb;
        vec3 sunset=mix(vec3(.66,.52,.43),vec3(.033,.046,.094),uCityNight);
        float sky=smoothstep(11.,19.,remote.y+sin(remote.x*.21)*3.);
        vec3 viewTint=mix(bldg*mix(1.35,.5,uCityNight),sunset,sky);
        float fres=.085+.59*pow(1.-clamp(facing,0.,1.),3.);
        diffuseColor.rgb=mix(diffuseColor.rgb,viewTint,fres);
        diffuseColor.rgb*=.90+(wear.r-.5)*.20+(wear.g-.5)*.13;
      } else if(px.y<1536.) {
        float stain=smoothstep(.42,.88,wear.g)*.14;
        float panel=local.x<414.?local.x:local.y;
        float bulb=.93+.05*cos(panel*.085);
        diffuseColor.rgb*=bulb-stain+.11*(wear.r-.5);
      }
    `)
  }
  return {mat,night}
}
