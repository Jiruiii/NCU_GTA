import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

const vertexShader=`varying vec2 st;
void main(){
  st=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`
const blur=`varying vec2 st;
uniform sampler2D source;
uniform vec2 delta;
uniform float cut;
void main(){
  vec3 sum=vec3(0.);
  float tot=0.;
  for(int i=-6;i<=6;i++){
    float f=float(i);
    vec3 px=min(texture2D(source,st+delta*f).rgb,vec3(5.));
    float weight=exp(-.055*f*f);
    sum+=max(px-vec3(cut),vec3(0.))*weight;
    tot+=weight;
  }
  gl_FragColor=vec4(sum/tot,1.);
}`
// Crepuscular rays: march from each pixel toward the sun and gather unoccluded sky.
const rays=`varying vec2 st;
uniform sampler2D source, depthTex;
uniform vec2 sunUV;
uniform float strength;
void main(){
  vec2 delta=(sunUV-st)/40.;
  vec2 uv=st;
  float decay=1.,sum=0.;
  for(int i=0;i<40;i++){
    uv+=delta;
    if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)break;
    float sky=step(.99999,textureLod(depthTex,uv,0.).r);
    vec3 c=min(textureLod(source,uv,0.).rgb,vec3(4.));
    sum+=sky*dot(c,vec3(.3,.55,.15))*decay;
    decay*=.955;
  }
  gl_FragColor=vec4(vec3(sum/40.*strength),1.);
}`
const composite=`
varying vec2 st;
uniform sampler2D source, lightTex, depthTex, softTex, raysTex;
uniform vec2 inv, lens, sunUV;
uniform float time, focus, quality, boost, night, zNear, art, sunOn, rain, mistDensity, mistBase;
uniform vec3 sunCol, mistCol, sunDir, camPos;
uniform mat4 camWorld;
float rand(vec2 q){return fract(52.982*fract(dot(q,vec2(.06711056,.00583715))));}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float zAt(vec2 uv){
  float v=textureLod(depthTex,uv,0.).r;
  return zNear/(1.-v*(1.-zNear/540.));
}
vec3 viewPoint(vec2 uv){
  float z=zAt(uv);
  return vec3(lens*(uv*2.-1.),-1.)*z;
}
float ao(vec2 uv,vec3 pos,float seed){
  vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
  if(-pos.z>60.)return 1.;
  float obsc=0.;
  vec2 r=vec2(cos(seed*6.283),sin(seed*6.283));
  vec2 rad=.42/lens/max(.9,-pos.z);
  for(int i=0;i<16;i++){
    float t=(float(i)+.51)/16.;
    vec3 dv=viewPoint(uv+r*rad*t*t)-pos;
    float d=dot(dv,dv);
    obsc+=max(0.,dot(n,dv)/sqrt(d+.0001)-.13)*max(1.-d,0.);
    r=mat2(-.73737,.67549,-.67549,-.73737)*r;
  }
  return 1.-min(obsc*.107,.66)*smoothstep(-60.,-7.,pos.z);
}
vec3 film(vec3 c){
  c=max(vec3(0.),c-.002);
  vec3 mapped=c*(1.85*c+.31)/(c*(1.78*c+.92)+.19);
  vec3 tint=mix(vec3(.89,.98,1.06),vec3(1.055,1.018,.957),smoothstep(.03,.69,mapped.g));
  vec3 col=mapped*tint;
  col=mix(vec3(dot(col,vec3(.23,.67,.1))),col,.82);
  return col+vec3(.003,.005,.008);
}
// A softer, warmer curve for the painterly look: gentle shoulder, lifted toe.
vec3 filmSoft(vec3 c){
  c=max(vec3(0.),c);
  vec3 m=c*(1.62*c+.24)/(c*(1.5*c+.86)+.27);
  return m;
}
float edgeAt(vec2 uv,float z){
  float l=zAt(uv-vec2(inv.x,0.)),r=zAt(uv+vec2(inv.x,0.)),d=zAt(uv-vec2(0.,inv.y)),u=zAt(uv+vec2(0.,inv.y));
  float e=(abs(l+r-2.*z)+abs(u+d-2.*z))/max(z,.5);
  return smoothstep(.06,.22,e)*(1.-smoothstep(80.,220.,z));
}
vec3 wuxiaGrade(vec3 c,float n){
  float l=dot(c,vec3(.2126,.7152,.0722));
  vec3 cool=mix(vec3(.86,.99,1.02),vec3(.8,.9,1.1),n);
  vec3 warm=mix(vec3(1.07,1.0,.86),vec3(1.0,.97,1.02),n);
  c*=mix(cool,warm,smoothstep(.12,.78,l));
  float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
  c=mix(vec3(l),c,1.12+.28*(1.-smoothstep(0.,.5,mx-mn)));
  c=c*.975+vec3(.016,.014,.01)*(1.-n*.5);
  return clamp(c,0.,1.);
}
void main(){
  vec2 uv=st;
  vec3 point=viewPoint(uv);
  float depth=textureLod(depthTex,uv,0.).r;
  float isSky=step(.99999,depth);
  float grain=rand(gl_FragCoord.xy);
  vec3 color=texture2D(source,uv).rgb;
  float occ=1.;
  if(quality>.5){
    occ=ao(uv,point,grain);
    float radius=focus>0. ? 3.25*smoothstep(.55,4.,abs(-point.z-focus)):0.;
    vec2 motion=(uv-.5)*boost*.026*smoothstep(.07,.43,distance(uv,vec2(.5)));
    if(radius>.12||boost>.01){
      vec2 r=vec2(cos(grain*6.28),sin(grain*6.28));
      vec3 tot=color;
      float sc=1.;
      for(int i=1;i<=14;i++){
        float k=float(i)/14.;
        vec2 q=uv+inv*r*radius*sqrt(k)+motion*k;
        float ok=smoothstep(.2,1.25,abs(zAt(q)-focus));
        tot+=min(textureLod(source,q,0.).rgb,vec3(6.))*ok;
        sc+=ok;
        r=mat2(-.73737,.67549,-.67549,-.73737)*r;
      }
      color=tot/sc;
    }
  }
  color*=occ;
  vec2 edge=(uv-.5);
  if(art<.5){
    color+=texture2D(lightTex,uv).rgb*(.33+.26*night);
    color*=1.-.69*dot(edge,edge);
    color=film(color*(.93+.38*night));
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(rand(gl_FragCoord.xy+mod(time,3.))-.5)*.014;
    return;
  }
  // Aerial perspective: a height fog that pools in hollows and glows toward the sun.
  vec3 wp=(camWorld*vec4(point,1.)).xyz;
  vec3 dir=normalize(wp-camPos);
  float dist=length(point);
  float sunward=pow(max(dot(dir,sunDir),0.),6.);
  vec3 fogc=mix(mistCol,sunCol,sunward*.55*(1.-night*.7));
  float hfall=exp(-max(wp.y-mistBase,0.)*.045);
  float mist=(1.-exp(-dist*mistDensity*(.3+.7*hfall)))*(1.-isSky);
  float shaft=texture2D(raysTex,uv).r;
  vec3 soft=texture2D(softTex,uv).rgb;
  float ink=art>1.5?1.:0.;
  float lines=quality>.5&&isSky<.5?edgeAt(uv,-point.z):0.;
  color=mix(color,fogc,clamp(mist,0.,.92));
  // Sky near the horizon dissolves into the same mist: mountains melt into it.
  color=mix(color,fogc*1.04,isSky*(1.-smoothstep(-.02,.3,dir.y))*.55);
  color+=texture2D(lightTex,uv).rgb*(.42+.3*night);
  color+=sunCol*shaft*sunOn*(1.-rain*.8);
  if(ink>.5){
    vec3 c=pow(filmSoft(color*1.05),vec3(1./2.2));
    float L=dot(c,vec3(.3,.59,.11));
    vec2 q=gl_FragCoord.xy;
    float fiber=vnoise(q*.35)*.5+vnoise(q*.09)*.5;
    vec3 paper=vec3(.94,.91,.84)*(.95+.06*fiber);
    float wash=pow(1.-smoothstep(-.04,.96,L),1.2);
    wash=mix(wash,floor(wash*4.+fiber*.6)/4.,.4);
    float bleed=vnoise(q*.02+wp.xz*.05)*.12;
    vec3 col=mix(paper,vec3(.08,.08,.09),clamp(wash*.95+bleed*wash,0.,1.));
    col=mix(col,vec3(.04,.04,.05),lines*.85);
    float red=clamp((c.r-max(c.g,c.b))*2.4-.42,0.,1.)*smoothstep(.3,.55,c.r);
    col=mix(col,mix(vec3(.66,.14,.1),vec3(.86,.3,.18),L)*(.9+.1*fiber),red*.9);
    col=mix(col,paper,clamp(mist*1.15+isSky*.75,0.,1.)*(1.-red*.5));
    col*=1.-.42*dot(edge,edge);
    gl_FragColor=vec4(pow(col,vec3(2.2)),1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(rand(gl_FragCoord.xy+mod(time,3.))-.5)*.02;
    return;
  }
  color*=1.-.5*dot(edge,edge);
  vec3 c=pow(filmSoft(color*(.95+.34*night)),vec3(1./2.2));
  c=wuxiaGrade(c,night);
  // Orton glow: screen in a soft copy of the frame for a dreamy bloom.
  vec3 s2=pow(filmSoft(soft*(.95+.34*night)),vec3(1./2.2));
  c=1.-(1.-c)*(1.-s2*(.13+.08*night));
  c*=1.-lines*.1;
  vec2 q=gl_FragCoord.xy;
  c*=.985+.03*vnoise(q*.6);
  gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(rand(gl_FragCoord.xy+mod(time,3.))-.5)*.012;
}`
export type Look={art:number,sunUV:T.Vector2,sunOn:number,sunCol:T.Color,mistCol:T.Color,sunDir:T.Vector3,mistDensity:number,mistBase:number,rain:number}
export class Film {
  sceneRT=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(2,2),samples:4})
  a=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:false})
  b=this.a.clone()
  c=this.a.clone()
  d=this.a.clone()
  r=this.a.clone()
  blur=new FullScreenQuad(new T.ShaderMaterial({vertexShader,fragmentShader:blur,depthWrite:false,depthTest:false,
    uniforms:{source:{value:this.sceneRT.texture},delta:{value:new T.Vector2()},cut:{value:0}}}))
  shafts=new FullScreenQuad(new T.ShaderMaterial({vertexShader,fragmentShader:rays,depthWrite:false,depthTest:false,
    uniforms:{source:{value:this.sceneRT.texture},depthTex:{value:this.sceneRT.depthTexture},sunUV:{value:new T.Vector2()},strength:{value:1}}}))
  params={
    source:{value:this.sceneRT.texture},lightTex:{value:this.b.texture},depthTex:{value:this.sceneRT.depthTexture},
    softTex:{value:this.d.texture},raysTex:{value:this.r.texture},
    inv:{value:new T.Vector2()},lens:{value:new T.Vector2()},time:{value:0},focus:{value:0},
    zNear:{value:.075},quality:{value:1},boost:{value:0},night:{value:0},
    art:{value:1},sunUV:{value:new T.Vector2()},sunOn:{value:0},rain:{value:0},mistDensity:{value:.004},mistBase:{value:0},
    sunCol:{value:new T.Color()},mistCol:{value:new T.Color()},sunDir:{value:new T.Vector3(0,1,0)},camPos:{value:new T.Vector3()},
    camWorld:{value:new T.Matrix4()}
  }
  output=new FullScreenQuad(new T.ShaderMaterial({uniforms:this.params,vertexShader,fragmentShader:composite,depthTest:false,depthWrite:false}))
  size(w:number,h:number,q:number){
    if(this.params.quality.value!==q)this.sceneRT.dispose()
    this.sceneRT.samples=q===0?0:4
    this.sceneRT.setSize(w,h)
    this.a.setSize(Math.floor(w/4),Math.floor(h/4));this.b.setSize(this.a.width,this.a.height)
    this.c.setSize(Math.floor(w/4),Math.floor(h/4));this.d.setSize(this.c.width,this.c.height)
    this.r.setSize(Math.floor(w/3),Math.floor(h/3))
    this.params.quality.value=q; this.params.inv.value.set(1/w,1/h)
  }
  private gauss(r:T.WebGLRenderer,from:T.Texture,via:T.WebGLRenderTarget,to:T.WebGLRenderTarget,cut:number){
    const u=(this.blur.material as T.ShaderMaterial).uniforms
    u.source.value=from;u.cut.value=cut
    u.delta.value.set(1/via.width,0)
    r.setRenderTarget(via);this.blur.render(r)
    u.source.value=via.texture;u.cut.value=0
    u.delta.value.set(0,1/to.height)
    r.setRenderTarget(to);this.blur.render(r)
  }
  render(r:T.WebGLRenderer,scene:T.Scene,c:T.PerspectiveCamera,title:boolean,t:number,night:number,boost:boolean,look?:Look){
    r.setRenderTarget(this.sceneRT)
    r.render(scene,c)
    const p=this.params,art=look?.art??0
    p.art.value=art
    this.gauss(r,this.sceneRT.texture,this.a,this.b,art?.5:.61)
    const rich=p.quality.value>0
    if(art&&look){
      if(rich){
        this.gauss(r,this.sceneRT.texture,this.c,this.d,0)
        // A second, wider pass for the soft glow.
        this.gauss(r,this.d.texture,this.c,this.d,0)
      }else{
        r.setRenderTarget(this.d);r.setClearColor(0x000000,1);r.clear(true,false,false)
      }
      p.sunUV.value.copy(look.sunUV);p.sunOn.value=look.sunOn
      p.sunCol.value.copy(look.sunCol);p.mistCol.value.copy(look.mistCol);p.sunDir.value.copy(look.sunDir)
      p.mistDensity.value=look.mistDensity;p.mistBase.value=look.mistBase;p.rain.value=look.rain
      if(look.sunOn>.01&&rich){
        const u=(this.shafts.material as T.ShaderMaterial).uniforms
        u.sunUV.value.copy(look.sunUV);u.strength.value=art>1.5?.35:.62
        r.setRenderTarget(this.r);this.shafts.render(r)
      }else{
        r.setRenderTarget(this.r);r.setClearColor(0x000000,1);r.clear(true,false,false)
      }
      p.camWorld.value.copy(c.matrixWorld);p.camPos.value.setFromMatrixPosition(c.matrixWorld)
    }
    this.params.lens.value.set(1/c.projectionMatrix.elements[0],1/c.projectionMatrix.elements[5])
    this.params.focus.value=title?3.75:0
    this.params.zNear.value=c.near
    this.params.time.value=t;this.params.night.value=night
    this.params.boost.value+=(Number(boost)-this.params.boost.value)*.14
    r.setRenderTarget(null)
    this.output.render(r)
  }
}
