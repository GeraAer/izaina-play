import * as T from './vendor/three.module.min.js'
import {distance} from './map.js'
export function createPorts(scene,cube,glow){
 let mesh
 const pen=new T.Object3D(),ink=new T.Color()
 function draw(s,time){
   const v=s.voyage
   if(v.cleared!==s.floor||s.floor>=3)return
   if(!mesh){
     mesh=new T.InstancedMesh(cube,glow,96)
     mesh.frustumCulled=false
     mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
     scene.add(mesh)
   }
   mesh.count=0
   function box(x,y,z,w,h,d,c,yaw=0,roll=0){
     pen.position.set(x,y,z);pen.scale.set(w,h,d)
     pen.rotation.set(0,yaw,roll,'YXZ');pen.updateMatrix()
     mesh.setMatrixAt(mesh.count,pen.matrix)
     mesh.setColorAt(mesh.count++,ink.set(c))
   }
   for(const p of v.ports){
     const active=distance(p,s.p)<1.48,c=p.color
     for(let j=0;j<20;j++){
       const a=j*Math.PI/10+time*.37
       box(p.x+1.48*Math.sin(a),.18,p.z+1.48*Math.cos(a),.38,.055,.087,active?'#fffbda':c,a)
     }
     for(let j=0;j<4;j++){
       const a=j*Math.PI/2+time*1.3
       box(p.x+1.2*Math.sin(a),.31+.14*Math.sin(time*3+j),p.z+1.2*Math.cos(a),.15,.28,.15,c,a,.55)
     }
     if(!active){
       box(p.x,.7+.1*Math.sin(time*3),p.z,.47,.47,.47,c,time,.785)
       box(p.x,.7+.1*Math.sin(time*3),p.z,.19,.75,.19,'#fff4dd',time,.785)
     }
   }
   mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
 }
 return {draw,release(){if(mesh){mesh.removeFromParent();mesh.dispose();mesh=null}}}
}
