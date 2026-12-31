import * as THREE from 'three'

export type LakeMirror = {mirrorTex:{value:THREE.Texture}, wet:{value:number}}

// Disturb the same planar reflection as the road pass. This adds no camera
// passes. At low quality the moving normals still catch the sun and the HDR sky.
export function lakeWater(scene:THREE.Scene, outline:THREE.Vector2[], mirror?:LakeMirror) {
  const shape = new THREE.Shape(outline.map(p => new THREE.Vector2(p.x,-p.y)))
  const geometry = new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2)
  const water = new THREE.MeshStandardMaterial({
    color:0x44523e,roughness:.24,metalness:.07,envMapIntensity:.35
  })
  const clock = {value:0}
  const map: {value:THREE.Texture|null} = {value:null}, use = {value:0}
  water.onBeforeCompile = s => {
    Object.assign(s.uniforms,{clock, reflection:map,hasMirror:use})
    s.vertexShader = 'varying vec2 lake; varying vec4 clip;\n' + s.vertexShader.replace(
      '#include <project_vertex>', '#include <project_vertex>\n lake=position.xz; clip=gl_Position;')
    s.fragmentShader = `
      varying vec2 lake;
      varying vec4 clip;
      uniform sampler2D reflection;
      uniform float clock,hasMirror;
      float random2(vec2 cell){
        vec3 p=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float waves(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(random2(i),random2(i+vec2(1.,0.)),f.x),
                   mix(random2(i+vec2(0.,1.)),random2(i+1.),f.x),f.y);
      }
    ` + s.fragmentShader
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        vec2 q=lake*vec2(1.5,4.6);
        vec2 d=vec2(.61,1.15)*clock;
        mat2 rot=mat2(.86,.51,-.51,.86);
        float n=waves(q+d)+.47*waves(q*rot*2.7-d);
        float m=waves(q*rot*.83-d*.65)+.54*waves(q*3.1+d*1.35);
        vec2 ripple=vec2(n-.735,m-.77);
        normal=normalize(normal+mat3(viewMatrix)*vec3(ripple.x,0.,ripple.y)*.2);
      `).replace('#include <opaque_fragment>',`
        // Contact darkening at the foot of the island and under the arch.
        float island=smoothstep(6.3,8.8,length(lake-vec2(182.,-213.)));
        float arch=smoothstep(1.2,3.7,abs(lake.x-182.))+smoothstep(-220.,-215.,lake.y);
        float ambient=(.54+.46*island)*(.62+.38*min(1.,arch));
        if(hasMirror>.5) {
          vec2 uv=.5+.5*(clip.xy/clip.w)*vec2(1.,-1.);
          vec2 slope=(mat3(viewMatrix)*vec3(ripple.x,0.,ripple.y)).xz;
          uv+=slope*vec2(.016,.049);
          vec3 reflected=texture2D(reflection,clamp(uv,.002,.998)).rgb;
          float f=1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.);
          float weight=.215+.66*f*f;
          vec3 toned=min(reflected,vec3(2.7))*vec3(.76,.81,.69);
          outgoingLight=mix(outgoingLight,toned,weight);
        }
        outgoingLight*=ambient;
        #include <opaque_fragment>`)
  }
  const lake=new THREE.Mesh(geometry,water)
  lake.position.y=.012
  lake.receiveShadow=true
  let darkness=0
  lake.onBeforeRender=(renderer,renderScene)=>{
    const data: LakeMirror | undefined = mirror ?? scene.userData.lakeMirror
    const texture=data?.mirrorTex.value
    // Never sample the reflection buffer while the mirror camera is drawing it.
    const active=data && data.wet.value>.005 && texture && renderer.getRenderTarget()?.texture!==texture
    map.value=active ? texture : null
    use.value=active ? 1 : 0
    // Explicit map so the shader uses the lake's intensity instead of the
    // scene-wide HDR exposure, especially important after sunset.
    water.envMap=renderScene.environment
    water.envMapIntensity=(active ? .024 : .18)*(1-.982*darkness)
  }
  scene.add(lake)
  return (t:number,night:number)=>{
    clock.value=t
    darkness=night
  }
}

function goose() {
  const group = new THREE.Group()
  const sphere = new THREE.SphereGeometry(1,13,9)
  const feather = new THREE.MeshLambertMaterial({color:0xf3eed8})
  const wing = new THREE.MeshLambertMaterial({color:0xd4d1be})
  const black = new THREE.MeshLambertMaterial({color:0x141816})
  const bill = new THREE.MeshLambertMaterial({color:0xe97e25})
  function part(m:THREE.Material,x:number,y:number,z:number,a:number,b:number,c:number,angle=0){
    const mesh=new THREE.Mesh(sphere,m)
    mesh.position.set(x,y,z);mesh.scale.set(a,b,c);mesh.rotation.x=angle
    group.add(mesh)
  }
  part(feather,0,.086,0,.171,.149,.346,-.09)
  part(feather,0,.145,-.236,.119,.078,.192,.37)
  part(feather,0,.253,.189,.086,.163,.083,.32)
  part(feather,0,.409,.213,.06,.178,.061,-.092)
  part(feather,0,.527,.235,.073,.084,.112,.19)
  part(bill,0,.504,.361,.05,.033,.102,.19)
  for(const side of [-1,1]){
    part(wing,.101*side,.149,-.063,.068,.096,.24,.11)
    part(black,.068*side,.541,.272,.012,.012,.012)
  }
  // Reuse one indexed mesh for each bird instead of drawing separate pieces.
  const positions:number[] = [], colors:number[] = [], indices:number[] = []
  for(const child of group.children as THREE.Mesh<THREE.SphereGeometry,THREE.MeshLambertMaterial>[]){
    child.updateMatrix()
    const offset=positions.length/3, g=child.geometry.clone().applyMatrix4(child.matrix)
    positions.push(...g.attributes.position.array)
    for(let i=0;i<g.attributes.position.count;i++) colors.push(...child.material.color.toArray())
    for(const n of g.index!.array) indices.push(n+offset)
  }
  const g=new THREE.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}))
}

export function flock(scene:THREE.Scene){
  const model=goose()
  const tracks=[
    [187,-199,6.6,3.5,.102,1,1],
    [187.8,-199.6,6.7,3.6,.102,1.2,.87],
    [187.2,-200.1,6.4,4,.102,.86,.68],
    [203,-212,8,7.6,-.066,3,1],
    [202,-212,8,7,-.066,2.94,.86],
  ]
  const birds=tracks.map(()=>model.clone())
  const wake=new THREE.InstancedMesh(new THREE.RingGeometry(.94,1,40).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:0xc6dbbf,transparent:true,opacity:.27,depthWrite:false}),birds.length*3)
  const matrix=new THREE.Matrix4()
  scene.add(...birds,wake)
  return (time:number,night:number)=>{
    wake.material.opacity=.19-.153*night
    tracks.forEach(([x,z,w,d,v,start,size],i)=>{
      const a=time*v+start
      const b=birds[i]
      b.position.set(x+w*Math.cos(a),.018+.011*Math.sin(time*2+i),z+d*Math.sin(a))
      b.rotation.set(0,Math.atan2(-w*v*Math.sin(a),d*v*Math.cos(a)),0)
      b.scale.setScalar(size)
      for(let k=0;k<3;k++){
        const age=((time*.41+k/3)%1)
        const prev=a-v*age*2.6
        const radius=(.17+age*.83)*size
        matrix.makeScale(radius,1,radius)
        matrix.setPosition(x+w*Math.cos(prev),.017,z+d*Math.sin(prev))
        wake.setMatrixAt(i*3+k,matrix)
      }
    })
    wake.instanceMatrix.needsUpdate=true
  }
}
