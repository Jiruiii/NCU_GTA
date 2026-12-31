import * as T from 'three'

/**
 * Three.js draws a transparent, double-sided material twice (back faces, then front faces) and
 * flags it for a shader-program check before each half, every frame. The rings, cards, lashes and
 * additive glows in this game look the same drawn once, so mark them single-pass.
 */
export function singlePass(root:T.Object3D){
  root.traverse(o=>{
    const m=(o as T.Mesh).material
    if(!m)return
    for(const x of Array.isArray(m)?m:[m])if(x.transparent&&x.side===T.DoubleSide)x.forceSinglePass=true
  })
}

/**
 * Layer for things the blurry wet-road mirror pass leaves out: pedestrians, small car parts,
 * ground decals and particles. The main camera, the scooter mirrors and the shop window view
 * enable it; the road mirror camera does not.
 */
export const NO_MIRROR=1
export function skipMirror(root:T.Object3D){
  root.traverse(o=>{if(!(o as T.Light).isLight)o.layers.set(NO_MIRROR)})
}

/**
 * Scenery that never moves: compute its matrices once, so the per-frame scene.updateMatrixWorld()
 * only walks past it instead of recomposing every matrix.
 */
export function freeze(roots:T.Object3D[]){
  // updateMatrix() also flags the world matrix, so the next scene update computes it once,
  // top-down, with the parents already in place.
  for(const root of roots)root.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix()})
}

const depth=new Map<string,T.MeshDepthMaterial>()
/**
 * Three.js renders every shadow caster with one shared depth material and re-resolves its shader
 * program whenever consecutive casters switch between skinned, instanced and plain meshes. Give
 * skinned and instanced casters a depth material of their own kind (same settings as the shared
 * one), so the program only changes along with the kind. Casters whose shadow needs the material's
 * alpha (alphaTest, alpha maps, displacement) keep three.js' own per-material copies.
 */
export function ownDepth(root:T.Object3D){
  root.traverse(o=>{
    const m=o as T.Mesh
    if(!m.isMesh||m.customDepthMaterial||Array.isArray(m.material))return
    const skinned=!!(m as T.SkinnedMesh).isSkinnedMesh,inst=!!(m as T.InstancedMesh).isInstancedMesh
    if(!skinned&&!inst)return
    const mat=m.material as T.MeshStandardMaterial
    if(mat.alphaTest>0||mat.alphaMap||mat.displacementMap||mat.alphaToCoverage)return
    const morph=m.geometry.morphAttributes.position?.length??0
    const key=`${skinned}|${inst}|${inst&&!!(m as T.InstancedMesh).instanceColor}|${morph}`
    let d=depth.get(key)
    if(!d){d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});depth.set(key,d)}
    m.customDepthMaterial=d
  })
}

/**
 * three.js recomputes a skeleton's bone matrices, and re-uploads its bone texture, once per
 * renderer.render call; the road-mirror, shadow and main passes of one frame all see the same
 * pose. View.render() calls nextFrame() first, and each skeleton is then computed once per frame.
 */
let frame=0
export function nextFrame(){frame++}
const poseBones=T.Skeleton.prototype.update
T.Skeleton.prototype.update=function(this:T.Skeleton&{frame?:number}){
  if(this.frame===frame)return
  this.frame=frame
  poseBones.call(this)
}

/** Switch an actor's real shadow on or off, leaving parts that never cast (eyes, tyres) alone. */
export function castShadows(root:T.Object3D,on:boolean){
  const u=root.userData
  if(u.casting===on)return
  if(!u.casters){
    const list:T.Object3D[]=[]
    root.traverse(o=>{if((o as T.Mesh).isMesh&&o.castShadow)list.push(o)})
    u.casters=list
  }
  for(const o of u.casters as T.Object3D[])o.castShadow=on
  u.casting=on
}
