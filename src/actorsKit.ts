import * as THREE from 'three'

export type V = [number, number, number]
export type Ring = [number, number, number, number?, number?] // height, half-width, depth, center z, center x

export const TAU = Math.PI*2
const {sin,cos,abs,min} = Math
export const dark = 0x141829, rubber = 0x191b26, steel = 0x687888, chrome = 0xc9dbe2, ivory = 0xffefcf
export const baseMat = new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide})
// Merge light fixtures and ornamental details into the main draw call.
baseMat.onBeforeCompile = shader => {
  shader.vertexShader = 'attribute vec3 finish; varying vec3 vFinish;\n'+shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvFinish=finish;')
  shader.fragmentShader = 'varying vec3 vFinish;\n'+shader.fragmentShader
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vFinish.x;')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=vFinish.y;')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=vFinish.z;')
}
const tones = new Map<number,THREE.Color>()
function rgb(c:number){
  if(!tones.has(c)) tones.set(c,new THREE.Color(c))
  return tones.get(c)!
}
export function tint(c:number,v:number){ return rgb(c).clone().multiplyScalar(v).getHex() }
export function group(parent?:THREE.Object3D,x=0,y=0,z=0){
  const g=new THREE.Group()
  g.position.set(x,y,z)
  parent?.add(g)
  return g
}

// Lettering on the jacket, bag, plates, and taxi sign is geometry, legible without texture loading.
const alphabet:Record<string,string> = {
  'N':'10001110011100110101100111001110001','C':'01111100001000010000100001000001111',
  'U':'10001100011000110001100011000101110','S':'01111100001000001110000010000111110',
  'T':'11111001000010000100001000010000100','A':'01110100011000111111100011000110001',
  'X':'10001100010101000100010101000110001','I':'11111001000010000100001000010011111',
  '0':'01110100011000110001100011000101110','2':'11110000010000101110100001000011111',
  '3':'11110000010000101110000010000111110','6':'01110100001000011110100011000101110',
  '7':'11111000010001000100001000010000100','8':'01110100011000101110100011000101110',
  '-':'00000000000000011111000000000000000',
}

export class Kit {
  p:number[]=[]
  c:number[]=[]
  l:number[]=[]
  lit=0
  fabric=false
  point(color:number,a:V){
    const col=rgb(color)
    const metal=color===chrome||color===steel||color===0xb5d2de
    const glass=color===0x203047||color===0x455973||color===0x344960
    const matte=this.fabric||color===rubber||color===dark||color===0x231f2d||color===0x473237
    this.p.push(...a); this.c.push(col.r,col.g,col.b)
    this.l.push(this.lit,metal?.19:glass?.105:matte?.84:.31,metal?.78:glass?.46:matte?.02:.21)
  }
  tri(color:number,a:V,b:V,c:V){
    this.point(color,a); this.point(color,b); this.point(color,c)
  }
  quad(color:number,a:V,b:V,c:V,d:V){
    this.tri(color,a,b,c); this.tri(color,c,d,a)
  }
  stitch(color:number,rows:V[][],caps=true){
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i]
      for(let j=0;j<a.length;j++){
        const k=(j+1)%a.length
        this.quad(color,a[j],a[k],b[k],b[j])
      }
    }
    if(caps){
      const a=rows[0],b=rows[rows.length-1]
      for(let j=2;j<a.length;j++){
        this.tri(color,a[0],a[j],a[j-1]); this.tri(color,b[0],b[j-1],b[j])
      }
    }
  }
  box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,r=0){
    const a=w/2,b=h/2,c=d/2
    r=min(r,a*.9,b*.9,c*.9)
    if(!r){
      this.stitch(color, [-b,b].map(dy=>[[x-a,y+dy,z+c],[x+a,y+dy,z+c],[x+a,y+dy,z-c],[x-a,y+dy,z-c]]))
      return
    }
    this.stitch(color, [-b,-b+r,b-r,b].map(dy=>{
      const k=abs(dy)===b?r*.8:0
      return [[x-a+r,y+dy,z+c-k],[x+a-r,y+dy,z+c-k],[x+a-k,y+dy,z+c-r],[x+a-k,y+dy,z-c+r],
              [x+a-r,y+dy,z-c+k],[x-a+r,y+dy,z-c+k],[x-a+k,y+dy,z-c+r],[x-a+k,y+dy,z+c-r]]
    }))
  }
  loft(color:number,rows:Ring[],n=12,softness=.74,caps=true){
    const pow=(x:number)=>Math.sign(x)*Math.pow(abs(x)<1e-8?0:abs(x),softness)
    this.stitch(color,rows.map(([y,w,d,z=0,x=0])=>Array.from({length:n},(_,i)=>{
      const a=i*TAU/n
      return [x+w*pow(sin(a)),y,z+d*pow(cos(a))]
    })),caps)
  }
  oval(color:number,x:number,y:number,z:number,w:number,h:number,d:number,n=10){
    this.loft(color,[-1.32,-.65,0,.65,1.32].map(a=>[y+h*sin(a),w*cos(a),d*cos(a),z,x]),n,1)
  }
  tube(color:number,a:V,b:V,r:number,r2=r,n=8){
    const u=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize()
    const tangent = new THREE.Vector3(abs(u.y)>.9?1:0,abs(u.y)>.9?0:1,0).cross(u).normalize()
    const bitangent = tangent.clone().cross(u)
    this.stitch(color,[a,b].map((p,j)=>Array.from({length:n},(_,i)=>{
      const ang=i*TAU/n,s=(j?r2:r)*sin(ang),c=(j?r2:r)*cos(ang)
      return [p[0]+s*tangent.x+c*bitangent.x,p[1]+s*tangent.y+c*bitangent.y,p[2]+s*tangent.z+c*bitangent.z]
    })))
  }
  text(str:string,x:number,y:number,z:number,height:number,color:number,facing=1){
    const s=height/7
    for(let i=0;i<str.length;i++){
      const glyph=alphabet[str[i]]
      if(!glyph) continue
      for(let row=0;row<7;row++) for(let j=0;j<5;j++){
        const begin=j
        if(glyph[5*row+j]!=='1') continue
        while(j<4 && glyph[5*row+j+1]==='1') j++
        const a=x+facing*s*(i*6+begin-(str.length*6-1)/2), b=a+facing*s*(j-begin+1)
        const t=y+s*(3.5-row)
        this.quad(color,[a,t,z],[a,t-s,z],[b,t-s,z],[b,t,z])
      }
    }
  }
  geometry(){
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3))
    g.setAttribute('finish',new THREE.Float32BufferAttribute(this.l,3))
    g.computeVertexNormals()
    // Blend adjacent patches around rolled metal and upholstered edges, retaining hard creases.
    const edges=new Map<number,number[]>(),n=g.getAttribute('normal')
    for(let i=0;i<n.count;i++){
      const key=Math.round(this.p[i*3]*1e4)*1e10+Math.round(this.p[i*3+1]*1e4)*1e5+Math.round(this.p[i*3+2]*1e4)
      const row=edges.get(key)
      if(row)row.push(i)
      else edges.set(key,[i])
    }
    const result=n.clone()
    for(const row of edges.values())for(const i of row){
      let x=0,y=0,z=0
      for(const j of row){
        const dot=n.getX(i)*n.getX(j)+n.getY(i)*n.getY(j)+n.getZ(i)*n.getZ(j)
        if(dot<.49)continue
        x+=n.getX(j);y+=n.getY(j);z+=n.getZ(j)
      }
      const mag=Math.hypot(x,y,z)||1
      result.setXYZ(i,x/mag,y/mag,z/mag)
    }
    g.setAttribute('normal',result)
    g.computeBoundingSphere()
    return g
  }
}

const parts=new Map<string,THREE.BufferGeometry>()
function geometry(key:string,build:(k:Kit)=>void){
  if(!parts.has(key)){
    const kit=new Kit()
    build(kit)
    parts.set(key,kit.geometry())
  }
  return parts.get(key)!
}
export function piece(parent:THREE.Object3D,key:string,build:(k:Kit)=>void,x=0,y=0,z=0,mat:THREE.Material=baseMat){
  const m=new THREE.Mesh(geometry(key,build),mat)
  m.position.set(x,y,z)
  m.castShadow=true
  m.receiveShadow=true
  parent.add(m)
  return m
}

