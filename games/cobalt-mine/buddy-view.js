import * as T from './vendor/three.module.min.js'
import {faceLighting} from './forward.js'
import {receiveSun,shadowDepth} from './stone.js'
import {mineLighting} from './minelight.js'

const sides=[-1,1],diamond=Math.PI/4,unit=1/16
const ink=0x10172b,iron=0x364564,gold=0xffc354,cream=0xffedb5
const copper=0xde702e,bronze=0x8b4029,fire=0xff5314,cyan=0x4efaff,white=0xf4ffff
const {sin,cos}=Math

// Author in sixteenths, +Z forward. All positions, including nested pivots,
// refer to the same rest pose so the icon can use the original cuboids.
function build(id){
 const blocks=[],links=[],origin=new T.Object3D()
 function part(x,y,z,parent){
   const node=new T.Object3D()
   node.position.set(x-(parent?.x??0),y-(parent?.y??0),z-(parent?.z??0))
   const anchor=parent?.node??origin
   anchor.add(node)
   const box=(a,b,c,w,h,d,color,glow=0,rz=0,rx=0,ry=0)=>{
     blocks.push([a*unit,b*unit,c*unit,w*unit,h*unit,d*unit,color,glow,rz,rx,ry])
     const local=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))
     local.scale(new T.Vector3(w,h,d)).setPosition(a-x,b-y,c-z)
     links.push({node,local})
   }
   return Object.assign(box,{x,y,z,node})
 }
 const body=part(0,6,0),legs=[],wings=[],pincers=[],wheels=[]
 let head,eyes,tail,bottle
 function lenses(parent,x,y,z,color,w=1.7,h=2.6){
   eyes=part(0,y,z,parent)
   for(const s of sides){
     eyes(s*x,y,z,w,h,.56,color,1)
     eyes(s*x-.16*w,y+.24*h,z+.32,.45*w,.31*h,.18,white,1)
   }
 }
 // Xiaoman's brass repair plates share the miner's inset diamond.
 function plate(parent,y,z,color){
   parent(0,y,z,4.23,4.23,.63,iron,0,diamond)
   parent(0,y,z-.39,3.36,3.36,.58,gold,0,diamond)
   parent(0,y,z-.79,2,2,.48,color,1,diamond)
 }
 function feet(count,width,gap,metal,shoe){
   for(const s of sides)for(let i=0;i<count;i++){
     const z=gap*(i-(count-1)/2)
     const foot=part(s*width,4,z,body),x=s*(width+.85)
     foot(x,3.1,z,2.25,3.5,2.1,metal,0,.48*s)
     foot(x+s,1.95,z,1.5,2.7,1.6,ink)
     foot(x+s,1,z+.36,2.55,2,2.95,shoe)
     foot(x+s,1.13,z+1.82,1.7,.78,.28,gold)
     legs.push({foot,side:s,phase:s*(i%2?-1:1)})
   }
 }
 if(id===0){
   // Riveted bellows, hot grate, chimney and a wagging pilot flame.
   feet(2,2.1,7,bronze,copper)
   body(0,6,-1.5,8,6,12,bronze)
   body(0,6,-2,8.6,5,8.5,copper)
   for(const s of sides){
     body(4.37*s,6,-2.5,.55,3.9,6.4,ink)
     for(let j=-1;j<=1;j++)body(4.69*s,6,-2.5+j*1.85,.36,2.64,.94,fire,1)
   }
   body(0,9.1,-4.3,6.5,1.5,5.5,gold)
   for(const s of sides)body(2.6*s,6,-7.47,1.23,2.61,.62,fire,1)
   body(0,11,-4.65,3.4,3.7,3.4,iron)
   body(0,12.8,-4.65,4.45,1.24,4.45,bronze)
   body(0,13.5,-4.65,3.15,.35,3.15,fire,1)
   tail=part(0,6,-7,body)
   tail(0,7,-8,1.65,4,1.65,iron,0,0,-.85)
   tail(0,9,-9.25,2.35,3,2.35,gold,0,0,-.38)
   tail(0,10.7,-9.85,1.48,1.6,1.48,fire,1)
   body(0,6.8,3,10.5,2.6,7,0x068990)
   head=part(0,7,4,body)
   head(0,10,4.6,11,7.7,8,copper)
   head(0,13.85,4.8,9,1.35,6.5,gold)
   head(0,10,8.64,10,5.85,.95,ink)
   for(const s of sides){
     head(s*5.45,13.3,3.3,3.2,6.6,3.1,bronze,0,-s*.36)
     head(s*5.63,14.1,4.95,1.81,3.9,.42,0xff9761,0,-s*.36)
     head(s*5.55,10,5,1.25,2.55,2.55,gold,0,0,diamond)
   }
   head(0,8.05,9.48,5.96,2.96,2.62,cream)
   head(0,8.95,10.83,2.56,1.74,1.18,ink)
   head(.5,6.31,10.53,1.68,1.76,1.26,0xff6171)
   lenses(head,3.04,10.76,9.23,cyan)
 }else if(id===1){
   const blue=0x2862ae,ice=0x90eaff
   body(0,5,-.6,9,8,7.5,blue)
   body(0,4,2.55,6,5,2,ice)
   body(0,4,3.69,2.5,2.5,.65,white,1,diamond)
   body(0,3.17,-4.66,3.21,5,2,ice,0,0,.51)
   body(0,1.56,-5.7,1.98,2.02,1.81,cyan,1,0,.51)
   head=part(0,8,0,body)
   head(0,10,.34,12,7.5,8.1,blue)
   head(0,13.35,.4,9.9,1.9,6.5,ice)
   plate(head,10.74,-3.78,cyan)
   for(const s of sides){
     body(2.41*s,.97,1,2.69,1.94,3.6,gold)
     body(2.55*s,4.44,-4.35,2.42,5.6,2.04,0x46c3f2,0,s*.22,.51)
     head(5.96*s,10.08,0,.92,3.51,3.51,iron,0,diamond)
     head(6.52*s,10.08,0,.54,2.33,2.33,cyan,1,diamond)
     head(5.08*s,14,.42,2.75,5.63,4,ice,0,-.58*s)
     head(6.52*s,16.13,.42,1.53,2.3,2.4,cyan,1,-.58*s)
     head(3.04*s,10,4.23,6,6.33,1.54,white)
     head(3.04*s,10,5.08,4.85,4.9,.84,ink)
     head(3.72*s,12.78,5.56,5.9,1.3,.62,ice,0,-.13*s)
     const wing=part(s*4.35,7,-.45,body)
     wing(s*6.42,6.18,-.56,5.67,3.31,4.7,blue,0,-.44*s)
     for(let j=0;j<3;j++){
       const x=s*(6.76+j*1.98),y=3.33+j*1.17
       wing(x,y,-.63,2.13,5.24,3.47,j%2?0x46c3f2:ice,0,.41*s)
       wing(x+.86*s,y-2.02,-.63,1.62,1.41,2.7,cyan,1,.41*s)
     }
     wings.push({wing,side:s})
   }
   head(0,8.34,5.71,2.2,2.2,1.96,gold,0,diamond)
   lenses(head,2.94,10,5.56,cyan,2.48,3.39)
 }else if(id===2){
   const plum=0x513792,bolt=0xffea34,violet=0xa969ff
   body(0,4,0,6,6.4,5,plum)
   body(0,3.63,2.59,3.33,3.33,.84,gold,0,diamond)
   body(0,3.63,3.17,2.1,2.1,.51,bolt,1,diamond)
   head=part(0,6,0,body)
   head(0,8,0,10.45,6.77,7,plum)
   head(0,8,3.36,9,5.75,1.59,ink)
   head(0,11.34,0,6,1.03,5.62,0x784abe)
   plate(head,8.36,-3.58,bolt)
   for(const s of sides){
     head(s*4.36,12.69,-.46,3.68,7.25,3.33,plum,0,-.37*s)
     head(s*4.54,13.28,1.24,1.8,4.4,.55,violet,1,-.37*s)
     head(s*1.54,5.78,4.33,1,1.55,.74,cream)
     head(s*5.24,8,-.53,1.21,3.23,3.23,iron,0,diamond)
     head(s*5.91,8,-.53,.58,1.92,1.92,bolt,1,diamond)
     body(s*1.79,.89,.55,1.68,1.78,2,iron)
     body(s*1.79,.84,1.71,1.41,1.39,.79,gold)
     const wing=part(s*3,6,-1.44,body)
     for(let j=0;j<4;j++){
       const h=[6.06,5.18,7.52,4.18][j]
       wing(s*(5.63+j*2.5),8+j*.95-h/2,-1.68,2.68,h,1.53,j%2?plum:0x7643c5)
     }
     wing(s*7.4,8.43,-1.68,9.6,1.92,2.54,ink,0,s*.43)
     wing(s*13.47,9.86,-1.68,5,1.91,2.6,plum,0,-s*.29)
     wing(s*10.44,9.96,-1.68,2.6,2.6,3,gold,0,diamond)
     for(const f of [-1,1]){
       const z=-1.68+1.42*f
       wing(s*7,6.54,z,5.62,1.12,.65,bolt,1,s*.76)
       wing(s*8.56,6.86,z,1.13,3.12,.65,bolt,1)
       wing(s*10.59,7.52,z,6.11,1.12,.65,bolt,1,s*.65)
     }
     wings.push({wing,side:s})
   }
   head(0,7.12,4.46,1.68,1.53,.83,0xff83ab,0,diamond)
   lenses(head,2.75,8.54,4.31,bolt)
 }else if(id===3){
   const jade=0x2dc485,teal=0x087c75,tonic=0xff407f
   feet(3,4,4,teal,iron)
   body(0,5.1,-1,11,5,13,ink)
   plate(body,6.18,-7.6,0x74ffd5)
   for(const s of sides){
     body(3.24*s,7,-2,5.86,5.35,10,teal,0,-s*.19)
     body(4.3*s,8,-2,3.66,4,8.44,jade,0,-s*.24)
     body(5.12*s,8,-2,2.47,4.6,1.53,gold,0,-s*.24)
   }
   bottle=part(0,9,-2.63,body)
   bottle(0,9,-2.63,7.39,1.79,7.39,bronze)
   bottle(0,12.09,-2.63,5.64,5.2,5.64,tonic,1)
   bottle(0,14.77,-2.63,5.92,1,5.92,0xb6f8fb)
   bottle(0,15.78,-2.63,3.8,1.24,3.8,iron)
   bottle(0,16.93,-2.63,4.38,1.5,4.38,gold)
   for(const s of sides){
     bottle(s*2,12.09,-5.54,.86,4.55,.33,0xffb9c8)
     bottle(2.9*s,12,-2.63,.38,3.7,1.1,white)
     bottle(2.9*s,12,-2.63,.42,1.1,3.7,white)
   }
   head=part(0,6,5,body)
   head(0,6.44,5.62,10,6,5,jade)
   head(0,6.18,8.11,9.66,4.58,1.12,ink)
   head(0,9.14,6,8.53,1.8,5.61,cream)
   for(const s of sides){
     head(s*3.68,11,5.91,.87,4.45,1.15,iron,0,-s*.66)
     head(s*5.09,12.8,5.91,1.97,1.97,1.97,tonic,1,diamond)
     head(s*1.64,4,8.69,1.67,1.55,1.8,cream,0,s*.38)
   }
   lenses(head,2.49,6.44,8.81,0x74ffd5)
 }else if(id===5){
   // Six driven wheels, twin headlamps, striped cowcatcher and a coal cab.
   const teal=0x14828a,edge=0x70e9d8,coal=0x192134
   body(0,4.34,0,11.2,2.69,16.9,coal)
   body(0,5.4,0,11.6,.72,17.21,gold)
   body(0,7.8,-4.2,10.81,4.54,7.2,teal)
   body(0,12.04,-4.15,9.27,4.64,6.42,ink)
   body(0,14.92,-4.15,12.44,1.55,8.47,copper)
   body(0,15.93,-4.15,11.36,.62,7.22,cream)
   body(0,8.23,2.74,8,6.85,9.5,iron)
   body(0,8.18,2.74,6.87,8.1,9.5,iron)
   for(const z of [0,6.5])body(0,8.23,z,8.47,7.71,.96,gold)
   body(0,13,4.5,3.2,3.1,3.2,bronze)
   body(0,15.35,4.5,4.97,2,4.97,ink)
   body(0,16.6,4.5,5.4,.61,5.4,gold)
   body(0,17.03,4.5,3.93,.42,3.93,coal)
   head=part(0,8.1,7.6,body)
   head(0,8.1,7.68,7.76,6.73,1.04,teal)
   head(0,8.1,8.22,6.28,4.69,.28,ink)
   lenses(head,1.66,8.13,8.58,cyan,1.25,2.39)
   for(const s of sides){
     body(4.88*s,12,-4.4,.84,4.21,5.83,cream,1)
     body(5.28*s,12,-4.4,.61,4.67,.83,bronze)
     for(const z of [-7.35,-1])body(4.99*s,12,z,1.29,4.5,1.03,bronze)
     for(const z of [-5.7,0,5.64]){
       const wheel=part(5.41*s,2.75,z,body)
       for(const a of [0,diamond])wheel(5.41*s,2.75,z,1.64,4.43,4.43,copper,0,0,a)
       wheel(6.34*s,2.75,z,1,2.08,2.08,coal)
       wheel(6.83*s,2.75,z+1.24,.43,.75,.86,cream)
       wheels.push(wheel)
     }
   }
   for(let j=-2;j<=2;j++)body(j*2,3.54,8.84,1.89,3.7,1.35,j%2?ink:gold,0,-.23,-.42)
 }else{
   const red=0xe33433,coral=0xff7338
   feet(3,5,3.66,red,iron)
   body(0,5.36,0,13,5.6,10,red)
   body(0,4.15,2,11.83,2.81,7.71,cream)
   body(0,8.13,-.84,10.68,2.61,7.47,coral)
   body(0,9.5,-1,5.38,1.1,5.38,iron,0,0,0,diamond)
   body(0,10.1,-1,3.39,.4,3.39,cyan,1,0,0,diamond)
   head=part(0,7,3.45,body)
   for(const s of sides){
     body(3*s,5.8,-5.11,4.72,3.44,.62,ink)
     for(let j=-1;j<=1;j++)body(s*(3+j*1.32),5.8,-5.56,.72,2.24,.34,j?gold:fire,1)
     head(2.96*s,8,3.5,1.8,4,1.97,iron)
     head(2.96*s,10,3.5,4.66,5.16,4.52,gold)
     head(2.96*s,10,5.8,3.84,4,.83,ink)
     const arm=part(5*s,5,2,body)
     arm(7.8*s,5.61,4,3.18,3.14,8.5,iron,0,0,1*s)
     arm(10*s,7,5.75,4.41,4.46,4.43,gold,0,diamond)
     arm(10*s,9.05,7.71,5.67,5.42,4.49,red,0,s*.21)
     arm(8.47*s,11.79,8.53,2.47,4.11,3.62,coral,0,-s*.18)
     const jaw=part(11*s,9,7.65,arm)
     jaw(12.17*s,12.58,7.83,2.81,6.44,4.15,coral,0,-s*.14)
     jaw(11.88*s,15.75,8.53,2.3,2.25,3.16,cream,0,s*.42)
     arm(10*s,9.3,10.04,2.22,2.22,.58,ink,0,diamond)
     arm(10*s,9.3,10.41,1.45,1.45,.27,cyan,1,diamond)
     pincers.push({arm,jaw,side:s})
   }
   lenses(head,2.96,10,6.31,cyan,2,2.83)
 }
 return {origin,blocks,links,body,head,eyes,tail,bottle,legs,wings,pincers,wheels}
}

const icons=new Map()
export function buddyBlocks(id){
 if(!icons.has(id))icons.set(id,build(id).blocks)
 return icons.get(id)
}

function pose(rig,time,walk,stride,action){
 const {body,head,eyes,tail,bottle,legs,wings,pincers}=rig
 for(const w of rig.wheels)w.node.rotation.x=stride*1.64+action*5.8
 const look=sin(time*1.89)*cos(time*.93)*(1-walk),breath=sin(time*3.7)
 const flutter=sin(time*(rig.id===1?7.1:12.2))
 const lift=wings.length?6.4+breath*.95-flutter*.57:walk*.45*Math.abs(sin(stride))
 body.node.position.y=body.y+lift+action*1.7
 body.node.rotation.set(.049*breath+.062*walk-.15*action,.03*look,.052*walk*cos(stride))
 head.node.rotation.set(rig.id===5?0:-.28+.048*breath-.21*action,.38*look,.14*look)
 // Close the lenses around their centre without a singular instance matrix.
 eyes.node.scale.y=Math.max(.065,Math.min(1,Math.abs((time+.53)%3.71-1.8)*14))
 if(tail)tail.node.rotation.y=(.57+.41*action)*sin(time*9.3)
 if(bottle)bottle.node.rotation.z=.077*sin(time*6)+.21*action
 for(const {foot,side,phase} of legs){
   const swing=walk*phase*sin(stride)
   foot.node.position.y=foot.y-body.y+Math.max(0,walk*phase*cos(stride))*1.42
   foot.node.rotation.set(-swing*.58,0,-side*.14*Math.abs(swing))
 }
 for(const {wing,side} of wings){
   const flap=rig.id===1 ? .66+.52*flutter : .44*flutter
   wing.node.rotation.z=side*(flap+.35*action)
   wing.node.rotation.y=side*(.18*walk+.08*breath)
 }
 for(const {arm,jaw,side} of pincers){
   arm.node.rotation.x=-.19+.11*sin(time*4+side)-.46*action
   jaw.node.rotation.z=side*(.19*sin(time*5+side)-.23+.52*action)
 }
 rig.origin.updateMatrixWorld()
}

// A single draw for the metal shell and the hot inlays. Keep the same
// physical light response, sun sampler and mine field as the miner.
function model(id){
 const rig=build(id),count=rig.blocks.length
 const geometry=new T.BoxGeometry()
 const glow=new T.InstancedBufferAttribute(new Float32Array(count),1)
 geometry.setAttribute('inlay',glow)
 const material=new T.MeshStandardMaterial({roughness:.56,metalness:.22})
 const pulse={value:1}
 material.onBeforeCompile=shader=>{
   shader.uniforms.buddyPulse=pulse
   shader.vertexShader=shader.vertexShader
     .replace('#include <common>','#include <common>\nattribute float inlay; varying float vInlay;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\nvInlay=inlay;')
   shader.fragmentShader=shader.fragmentShader
     .replace('#include <common>','#include <common>\nuniform float buddyPulse; varying float vInlay;')
     .replace('#include <color_fragment>','#include <color_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vInlay*buddyPulse;')
   faceLighting(shader)
   receiveSun(shader)
   mineLighting(shader,false)
 }
 const mesh=new T.InstancedMesh(geometry,material,count)
 mesh.name='buddy-'+id
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.castShadow=mesh.receiveShadow=true
 mesh.customDepthMaterial=shadowDepth
 mesh.scale.setScalar(unit)
 // Conservative bound includes the hover and the full arc of both wings.
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,10,0),26)
 const color=new T.Color()
 rig.blocks.forEach((block,i)=>{
   mesh.setColorAt(i,color.setHex(block[6]))
   glow.setX(i,block[7])
 })
 return Object.assign(rig,{id,mesh,pulse})
}

function interpolate(a,b,t){return a==null||t>=1?b:a+(b-a)*t}

export function createBuddy(scene){
 let rig,walk=0,stride=0
 const matrix=new T.Matrix4()
 function release(){
   if(!rig)return
   const {mesh}=rig
   mesh.removeFromParent()
   mesh.dispose()
   mesh.geometry.dispose()
   mesh.material.dispose()
   rig=null
 }
 function draw(s,time,dt,alpha=1){
   const b=s.buddy
   if(!b){
     if(rig)rig.mesh.visible=false
     return
   }
   if(!rig||rig.id!==b.id){
     release()
     rig=model(b.id)
     rig.mesh.visible=false
     scene.add(rig.mesh)
   }
   const {mesh,links,pulse}=rig
   const x=interpolate(b.prevX,b.x,alpha),z=interpolate(b.prevZ,b.z,alpha)
   const y=interpolate(b.prevY,b.y??0,alpha)
   const distance=Math.hypot(x-mesh.position.x,z-mesh.position.z)
   if(!mesh.visible||distance>2){
     walk=stride=0
   }else if(dt>0){
     const speed=Math.min(1,distance/(dt*3))
     walk+=(speed-walk)*(1-Math.exp(-dt*19))
     stride+=Math.min(dt*21,distance*4.5)
   }
   mesh.visible=true
   mesh.position.set(x,y+.045,z)
   mesh.rotation.y=b.angle??0
   const action=b.action??0
   pulse.value=.91+.09*sin(time*5.5)+action*1.45
   pose(rig,time,walk,stride,action)
   for(let i=0;i<links.length;i++){
     const link=links[i]
     mesh.setMatrixAt(i,matrix.multiplyMatrices(link.node.matrixWorld,link.local))
   }
   mesh.instanceMatrix.needsUpdate=true
 }
 return {draw,release}
}
