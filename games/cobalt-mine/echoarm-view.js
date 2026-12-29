import * as T from './vendor/three.module.min.js'
import {groundHeight} from './map.js'

const gold=0xffb636,white=0xfff6ca,silver=0xc8ecff,blue=0x334b77,ink=0x17223a
const sides=[-1,1],clamp=x=>Math.min(1,Math.max(0,x))

// The stage owns both materials and the paired-face terrain cube.
// Only allocate the two instance streams on the first successful cast.
export function createEchoView(scene,s,cube,solid,glow){
 const pen=new T.Object3D(),color=new T.Color()
 let body,lit
 function stream(material,name){
   // A perfect dodge can reset cooldown while an earlier trio folds up.
   const mesh=new T.InstancedMesh(cube,material,144)
   mesh.name=name;mesh.frustumCulled=false;mesh.receiveShadow=material===solid
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.setColorAt(0,color);mesh.instanceColor.setUsage(T.DynamicDrawUsage)
   scene.add(mesh)
   return mesh
 }
 function draw(s,time,dt,alpha=1){
   const v=s.weaponState,echoes=v?.echoes
   if(!echoes?.length||v.floor!==s.floor||v.cacheWave!==s.spar?.wave){
     if(body)body.visible=lit.visible=false
     return
   }
   body??=stream(solid,'Echo / clockwork')
   lit??=stream(glow,'Echo / sights')
   body.count=lit.count=0
   for(const q of echoes){
     const {x,z,a}=q,sn=Math.sin(a),cs=Math.cos(a),base=groundHeight(s.m,x,z)
     const t=s.tick-1+alpha,age=t-q.born,shot=t-q.fire
     const open=Math.max(.04,Math.min(clamp((age+1)/5),clamp((8-shot)/6)))
     const kick=shot<0?0:.26*clamp(1-shot/5)
     // Repeated shots from one spot form a three-tier emplacement.
     const y=(.91+.052*(q.fire-q.born-5))*open
     function box(mesh,u,h,f,w,b,d,c,yaw=0,roll=0){
       const i=mesh.count++
       pen.position.set(x+cs*u+sn*f,base+h,z+cs*f-sn*u)
       pen.scale.set(w,b,d);pen.rotation.set(0,a+yaw,roll,'YXZ');pen.updateMatrix()
       mesh.setMatrixAt(i,pen.matrix)
       mesh.setColorAt(i,color.setHex(c))
     }
     box(body,0,.14,0,.63,.2,.63,blue,Math.PI/4)
     box(lit,0,.23,0,.54,.055,.54,gold,Math.PI/4)
     box(body,0,y*.5,0,.17,y,.17,silver)
     box(body,0,y,-kick,.34,.28,1.18,ink)
     box(lit,0,y+.148,.05-kick,.088,.06,1.05,shot<0?white:gold)
     for(const d of sides){
       const u=d*open
       box(body,u*.52,y,.12-kick,.93*open,.15,.22,blue,d*.34)
       box(lit,u*.52,y+.08,.12-kick,.89*open,.064,.09,gold,d*.34)
       for(let i=0;i<3;i++){
         const r=u*(.53+i*.21)
         box(body,r,y,.1-i*.12-kick,.16*open,.12,.51-i*.045,i===2?silver:ink,d*.47)
         box(lit,r+.06*u,y+.07,.23-i*.12-kick,.09*open,.045,.16,i===2?white:gold,d*.47)
       }
       box(body,u*.245,y+.08,.27-kick,.33,.21,.33,ink,Math.PI/4)
       box(lit,u*.245,y+.198,.27-kick,.22,.065,.22,shot<0?gold:white,Math.PI/4)
       box(body,u*.245,y+.241,.27-kick,.073,.04,.155,ink)
     }
     if(shot<0){
       box(lit,0,y+.042,.72,.17,.17,.22,white,0,Math.PI/4)
     }else if(shot<3){
       for(const d of sides)box(lit,d*.13,y+.14,.7,.07,.12,.51,white,d*.43)
     }
   }
   for(const mesh of [body,lit]){
     mesh.visible=true
     for(const attr of [mesh.instanceColor,mesh.instanceMatrix]){
       attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize)
       attr.needsUpdate=true
     }
   }
 }
 function release(){
   for(const mesh of [body,lit])if(mesh){mesh.removeFromParent();mesh.dispose()}
   body=lit=null
 }
 return {draw,release}
}
