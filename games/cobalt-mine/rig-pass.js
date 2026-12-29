import {depthOnly} from './stone.js'
import * as T from './vendor/three.module.min.js'

// One indexed stream per character style. Rigid parts keep independent
// pivots, lighting normals and attachment transforms. An 8-joint palette
// fits in the WebGL2 minimum vertex-uniform budget without a bone texture.
const capacity=8,library=new Map()
export function rigGeometry(name,bones){
 if(library.has(name))return library.get(name)
 if(!bones.length||bones.length>capacity)throw Error('unsupported rig size')
 const geometry=new T.BufferGeometry(),indices=[]
 // On an orthographic view the opposite face is never visible with the
 // front one. Pair the pretransformed vertices, retaining the exact float32
 // positions of both sides. UVs and material data are shared across a pair.
 const count=bones.reduce((n,b)=>n+b.geometry.attributes.position.count/2,0)
 const slots=new Uint8Array(count),opposite=new Float32Array(3*count)
 for(const [key,attr] of Object.entries(bones[0].geometry.attributes)){
   const data=new Float32Array(count*attr.itemSize)
   geometry.setAttribute(key,new T.BufferAttribute(data,attr.itemSize))
 }
 let offset=0
 bones.forEach(({geometry:part},i)=>{
   const pos=part.attributes.position
   if(pos.count%24!==0||part.index.count!==pos.count*1.5)throw Error('rig requires paired cuboid faces')
   for(let from=0;from<pos.count;from+=8){
     for(const [key,attr] of Object.entries(part.attributes)){
       const width=attr.itemSize
       geometry.attributes[key].array.set(attr.array.subarray(from*width,(from+4)*width),offset*width)
     }
     opposite.set(pos.array.subarray((from+4)*3,(from+8)*3),offset*3)
     for(let j=0;j<6;j++)indices.push(offset+part.index.array[from*1.5+j]-from)
     slots.fill(i,offset,offset+4)
     offset+=4
   }
 })
 geometry.setAttribute('rigOpposite',new T.BufferAttribute(opposite,3))
 geometry.setAttribute('rigSlot',new T.BufferAttribute(slots,1))
 geometry.setIndex(indices);library.set(name,geometry)
 return geometry
}
const mv=new T.Matrix4(),nm=new T.Matrix3()
export function rigPass(name,bones,material,packed){
 const geometry=rigGeometry(name,bones)
 const mesh=new T.Mesh(geometry,material)
 // Let opaque bodies write depth before the terrain behind them. Keep
 // any transparent rig in its original blending order.
 if(!material.transparent)mesh.renderOrder=-1
 mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false
 mesh.matrixAutoUpdate=false
 const depth=mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,colorWrite:packed})
 if(!packed)depth.onBeforeCompile=depthOnly
 const views=new Float32Array(16*capacity),worlds=new Float32Array(16*capacity),normals=new Float32Array(9*capacity)
 const uniforms={rigView:{value:views},rigWorld:{value:worlds},rigNormal:{value:normals}}
 for(const pass of [material,depth]){
   const setup=pass.onBeforeCompile.bind(pass)
   pass.onBeforeCompile=(shader,renderer)=>{
     setup(shader,renderer)
     Object.assign(shader.uniforms,uniforms)
     shader.vertexShader=shader.vertexShader.replace('void main() {',`
       attribute float rigSlot;
       attribute vec3 rigOpposite;
       uniform mat4 rigView[${capacity}];
       uniform mat4 rigWorld[${capacity}];
       uniform mat3 rigNormal[${capacity}];
       void main() {
         int joint=int(rigSlot);
         #define modelViewMatrix rigView[joint]
         #define modelMatrix rigWorld[joint]
         #define normalMatrix rigNormal[joint]
     `)
     if(pass===material){
       shader.vertexShader=shader.vertexShader
         .replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
          bool otherSide=transformedNormal.z<0.;
          if(otherSide)transformedNormal=-transformedNormal;`)
         .replace('#include <begin_vertex>',`#include <begin_vertex>
          if(otherSide)transformed=rigOpposite;`)
     }else{
       shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
         if((normalMatrix*normal).z>0.)transformed=rigOpposite;`)
     }
   }
 }
 function upload(camera,lit){
   for(let i=0;i<bones.length;i++){
     const matrix=bones[i].matrixWorld
     mv.multiplyMatrices(camera.matrixWorldInverse,matrix).toArray(views,i*16)
     if(lit)matrix.toArray(worlds,i*16)
     nm.getNormalMatrix(mv).toArray(normals,i*9)
   }
 }
 mesh.onBeforeShadow=(renderer,object,view,camera)=>upload(camera,false)
 mesh.onBeforeRender=(renderer,scene,camera)=>upload(camera,true)
 // A single, depth-tested second silhouette only for a miner in danger
 // of disappearing behind a nearby large foe. Reuse the pose uniforms
 // uploaded for the main pass. Bias toward the camera to reject most
 // self-overlap and leave armor details untouched in the visible half.
 let focus
 if(name.startsWith('hero:')){
   const veil=new T.ShaderMaterial({
     uniforms,depthFunc:T.GreaterDepth,depthWrite:false,transparent:true,
     vertexShader:`attribute float rigSlot;
       attribute vec3 rigOpposite;
       uniform mat4 rigView[8];
       uniform mat3 rigNormal[8];
       varying float rim;
       void main(){
         int k=int(rigSlot);
         float facing=(rigNormal[k]*normal).z;
         vec4 q=rigView[k]*vec4(facing<0.?rigOpposite:position,1.);
         q.z+=1.12;
         rim=abs(facing);
         gl_Position=projectionMatrix*q;
       }`,
     fragmentShader:`varying float rim;
       void main(){
         vec3 light=mix(vec3(.96,1.,.93),vec3(.15,.95,1.),smoothstep(.1,1.,rim));
         gl_FragColor=vec4(light,.63+.17*step(2.,mod(gl_FragCoord.y,4.)));
       }`})
   focus=mesh.focus=new T.Mesh(geometry,veil);mesh.add(focus)
   focus.visible=false;focus.frustumCulled=false;focus.renderOrder=3;focus.matrixAutoUpdate=false
 }
 mesh.release=()=>{material.dispose();depth.dispose();focus?.material.dispose()}
 return mesh
}
