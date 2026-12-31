import * as T from 'three'
import {shops} from './cityAtlas'
import {random} from './map'

export type Obstacle={x:number,z:number,w:number,d:number}
type RGB=number|string
type UV=[number,number,number,number]
type Group={source:T.BufferGeometry,mat:T.Material,transforms:number[],rgb:number[]}
export const tau=Math.PI*2
export const black=0x22262c, iron=0x545f63, steel=0xc9d0cc, wood=0xb37a49, cream=0xfff3d5
const vec=new T.Vector3(),rot=new T.Euler(0,0,0,'YXZ'),matrix=new T.Matrix4()
const font='"Microsoft JhengHei","Noto Sans TC","PingFang TC",sans-serif'
const geometry=()=>{
  const cube=new T.BoxGeometry(),drum=new T.CylinderGeometry(1,1,1,14),ball=new T.SphereGeometry(1,8,5)
  // Modulate the brightness near the base of larger wall and cabinet faces.
  const cone=new T.CylinderGeometry(.6,1,1,14),pot=new T.CylinderGeometry(1,.75,1,14)
  for(const geo of [cube,cone,pot,ball,drum]){
    const pos=geo.attributes.position,tint=new T.BufferAttribute(new Float32Array(pos.count*3),3)
    for(let i=0;i<pos.count;i++){
      const light=pos.getY(i)>0?1:.76
      tint.setXYZ(i,light,light,light)
    }
    geo.setAttribute('color',tint)
  }
  const regular=new T.MeshStandardMaterial({roughness:.66,vertexColors:true})
  const polished=new T.MeshStandardMaterial({roughness:.29,metalness:.22,vertexColors:true})
  const glowing=new T.MeshBasicMaterial()
  const glass=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.13,side:T.DoubleSide,forceSinglePass:true})
  return {box:[cube,regular],bright:[cube,glowing],metal:[cube,polished],glass:[cube,glass],drum:[drum,regular],round:[ball,polished],
    lamp:[drum,glowing],cone:[cone,regular],pot:[pot,regular]} as const
}
type Shape=keyof ReturnType<typeof geometry>
export class Interior {
  info:typeof shops[number]
  name:string
  bg:string
  fg:string
  cat:typeof shops[number][5]
  arcade:boolean
  cozy:boolean
  auto:boolean
  garage:boolean
  electronics:boolean
  heavy:boolean
  style:number
  rng:()=>number
  scene=new T.Scene()
  obstacles:Obstacle[]=[]
  private disposables=new Set<{dispose:()=>void}>()
  private groups=new Map<Shape,Group>()
  private shapes=geometry()
  private sheet=document.createElement('canvas')
  private ctx=this.sheet.getContext('2d')!
  private images=new Map<string,UV>()
  private px=2
  private py=2
  private row=0
  private position:number[]=[]
  private uv:number[]=[]
  private colors:number[]=[]
  private quads:number[]=[]
  private x=0
  private z=0
  private angle=0
  private c=1
  private s=0
  constructor(public id:number){
    this.info=shops[id]??shops[10]
    this.name=this.info[0]; this.bg=this.info[3];this.fg=this.info[4];this.cat=this.info[5]
    this.style=new T.Color(this.bg).lerp(new T.Color(0x44373a),.16).getHex()
    this.arcade=this.cat==='fun'
    this.cozy=this.cat==='tea'||this.cat==='food'||id===17||id===14||id===27
    this.auto=id===0||id===42
    this.garage=this.auto||this.cat==='warehouse'
    this.heavy=this.cat==='warehouse'||this.auto||id===26
    this.electronics=id===3||id===22||id===43||id===29
    this.rng=random(13371+id*937)
    this.sheet.width=this.sheet.height=2048
    for(const [geo,mat] of Object.values(this.shapes)){this.track(geo);this.track(mat)}
  }
  track<A extends {dispose:()=>void}>(obj:A){this.disposables.add(obj);return obj}
  dispose=()=>{for(const obj of this.disposables)obj.dispose();this.disposables.clear();this.sheet.width=this.sheet.height=1}
  choice<A>(v:A[]){return v[Math.floor(v.length*this.rng())]}
  at(x:number,z:number,yaw:number,fn:()=>void){
    const old=[this.x,this.z,this.angle,this.c,this.s]
    this.x+=this.c*x+this.s*z;this.z+=this.c*z-this.s*x
    this.angle+=yaw;this.c=Math.cos(this.angle);this.s=Math.sin(this.angle)
    fn()
    ;[this.x,this.z,this.angle,this.c,this.s]=old
  }
  world(x:number,y:number,z:number){
    return [this.x+this.c*x+this.s*z,y,this.z+this.c*z-this.s*x] as const
  }
  solid(x:number,z:number,w:number,d:number){
    const [X,,Z]=this.world(x,0,z)
    this.obstacles.push({x:X,z:Z,w:Math.abs(w*this.c)+Math.abs(d*this.s),d:Math.abs(w*this.s)+Math.abs(d*this.c)})
  }
  mesh(shape:Shape,x:number,y:number,z:number,w:number,h:number,d:number,paint:RGB,energy=1,pitch=0,roll=0,yaw=0){
    let g=this.groups.get(shape)
    if(!g){
      const [source,mat]=this.shapes[shape]
      g={source,mat,transforms:[],rgb:[]};this.groups.set(shape,g)
    }
    matrix.makeRotationFromEuler(rot.set(pitch,yaw+this.angle,roll))
      .scale(vec.set(w,h,d)).setPosition(...this.world(x,y,z))
    matrix.toArray(g.transforms,g.transforms.length)
    const col=new T.Color(paint).multiplyScalar(energy)
    g.rgb.push(col.r,col.g,col.b)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,col:RGB,kind:Shape='box'){
    this.mesh(kind,x,y,z,w,h,d,col)
  }
  lamp(x:number,y:number,z:number,w:number,h:number,d:number,col:RGB,intensity=2.1){
    this.mesh('bright',x,y,z,w,h,d,col,intensity)
  }
  tube(x:number,y:number,z:number,r:number,h:number,col:RGB,kind:Shape='drum'){
    this.mesh(kind,x,y,z,r,h,r,col)
  }
  point(x:number,y:number,z:number,color:RGB,power:number,reach:number){
    const o=new T.PointLight(color,power,reach,1.85)
    o.position.set(...this.world(x,y,z));this.scene.add(o)
  }
  // All product labels and menus for one location share a single texture.
  tile(key:string,w:number,h:number,draw:(ctx:CanvasRenderingContext2D,w:number,h:number)=>void){
    if(this.images.has(key))return key
    const size=this.sheet.width
    if(this.px+w+2>size){this.px=2;this.py+=this.row+4;this.row=0}
    if(this.py+h+2>size)throw new Error('Interior artwork atlas overflow: '+key)
    this.row=Math.max(this.row,h)
    const g=this.ctx
    g.save();g.translate(this.px,this.py);g.beginPath();g.rect(0,0,w,h);g.clip()
    g.textAlign='center';g.textBaseline='middle';draw(g,w,h);g.restore()
    this.images.set(key,[(this.px+1)/size,1-(this.py+h-1)/size,(this.px+w-1)/size,1-(this.py+1)/size])
    this.px+=w+4
    return key
  }
  text(g:CanvasRenderingContext2D,str:string,x:number,y:number,w:number,size:number,paint:string,weight=700){
    g.font=weight+' '+size+'px '+font;g.fillStyle=paint;g.fillText(str,x,y,w)
  }
  label(str:string,bg:string,fg:string,ratio=4){
    const w=Math.min(600,Math.round(82*ratio))
    return this.tile('txt'+str+bg+fg+w,w,82,(g,w,h)=>{
      g.fillStyle=bg;g.fillRect(0,0,w,h)
      this.text(g,str,w*.5,h*.52,w*.91,h*.66,fg)
    })
  }
  print(name:string,x:number,y:number,z:number,w:number,h:number,energy=.74,flat=false){
    const [u0,v0,u1,v1]=this.images.get(name)!
    const i=this.position.length/3
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      this.position.push(...this.world(x+a*w*.5,y+(flat?0:b*h*.5),z-(flat?b*h*.5:0)))
      this.colors.push(energy,energy,energy)
    }
    this.uv.push(u0,v0,u1,v0,u1,v1,u0,v1)
    this.quads.push(i,i+1,i+2,i,i+2,i+3)
  }
  finish(){
    for(const [name,{source,mat,transforms,rgb}] of this.groups){
      const mesh=this.track(new T.InstancedMesh(source,mat,rgb.length/3))
      mesh.name='interior '+name
      mesh.instanceMatrix.array.set(transforms)
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(rgb),3)
      mesh.receiveShadow=true
      this.scene.add(mesh)
    }
    const texture=this.track(new T.CanvasTexture(this.sheet))
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
    const board=this.track(new T.BufferGeometry())
    board.setAttribute('position',new T.Float32BufferAttribute(this.position,3))
    board.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    board.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    board.setIndex(this.quads)
    const decal=this.track(new T.MeshBasicMaterial({map:texture,vertexColors:true,alphaTest:.48,side:T.DoubleSide}))
    this.scene.add(new T.Mesh(board,decal))
    this.groups.clear()
    this.position=[];this.colors=[];this.quads=[];this.uv=[]
    this.images.clear()
    return {scene:this.scene,obstacles:this.obstacles,dispose:this.dispose}
  }
}

