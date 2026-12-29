import * as T from './vendor/three.module.min.js'
import {groundHeight,stairHeight,stairRun} from './map.js'
import {FLOORS} from './floors.js'
import {downLight,upLight} from './floor-view.js'

const shape=new T.Object3D(),color=new T.Color(),scope=new T.Sphere(new T.Vector3(),8)
// One extra instanced draw for all moving rail lights, direction guides
// and supply beacons, independent of the number of loaded rooms.
export function floorSignals(scene,m,cube,material){
  if(!m.stairs)return null
  const mesh=new T.InstancedMesh(cube,material,m.stairs.length*14+m.caches.length*18)
  mesh.name='Mine / landings'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,color)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  function put(x,y,z,w,h,d,c,angle=0,roll=0){
    shape.position.set(x,y,z);shape.scale.set(w,h,d)
    shape.rotation.set(0,angle,roll);shape.updateMatrix()
    mesh.setMatrixAt(mesh.count,shape.matrix)
    mesh.setColorAt(mesh.count++,color.setHex(c))
  }
  return function draw(frustum,time){
    mesh.count=0
    for(const a of m.stairs){
      const {dx,dz,dir,x,z}=a
      scope.center.set(x+dx*3,dir*1.38,z+dz*3)
      if(!frustum.intersectsSphere(scope))continue
      const tint=dir>0?upLight:downLight
      for(let i=0;i<4;i++){
        const d=(i*2+time*2.48)%stairRun
        const y=.897+dir*d*stairHeight/stairRun
        for(const sign of [-1,1]){
          put(x+dx*d+sign*dz*2.04,y,z+dz*d-sign*dx*2.04,
            dx?.389:.143,.11,dz?.389:.143,0xfffeda)
        }
      }
      const angle=Math.atan2(dx,dz)
      for(let i=0;i<3;i++){
        const d=-2.6+.601*i
        for(const sign of [-1,1]){
          put(x+dx*d+sign*dz*.269,.167,z+dz*d-sign*dx*.269,
            .648,.068,.138,i===Math.floor(time*3.12)%3?0xffffea:tint,angle+sign*.56)
        }
      }
    }
    for(const c of m.caches){
      if(c.spent)continue
      const {x,z}=c
      scope.center.set(x,1,z)
      if(!frustum.intersectsSphere(scope))continue
      const hue=FLOORS[m.floor-1].hue
      const y=.928+.092*Math.sin(time*3.5)
      // Locked cage, then an animated icon of the actual resource available.
      const a=.646
      if(!c.ready){
        put(x,y,z,.466,.47,.291,0x874349,a)
        put(x+.128,y+.018,z+.172,.108,.128,.104,0xffba72,a)
        put(x,y+.425,z,.346,.071,.08,0xd5815e,a)
        for(const d of [-1,1])put(x+.116*d,y+.316,z-.088*d,.065,.243,.079,0xd5815e,a)
      }else if(m.floor===2){
        put(x,y,z,.678,.206,.141,hue,a)
        put(x,y,z,.19,.688,.164,0xcaffd6,a)
      }else if(m.floor===3){
        for(const d of [-1,0,1]){
          const u=x+.16*d,w=z-.12*d
          put(u,y,w,.05,.74,.062,hue,a)
          put(u,y+.36,w,.133,.133,.112,0xffed95,a,.785)
        }
      }else if(m.floor===4){
        put(x,y,z,.462,.467,.44,hue,time*1.57,.785)
        put(x,y,z,.268,.28,.535,0xfff8ff,time*1.57,.785)
      }else{
        for(let j=0;j<10;j++){
          const u=j*Math.PI*.2
          put(x+.193*Math.sin(u),y+.276*Math.cos(u),z-.144*Math.sin(u),.196,.104,.11,j===0?hue:0xffbe49,a,-u)
        }
      }
      for(let j=0;j<8;j++){
        const u=j*Math.PI*.25+time*(c.ready?.88:.184)
        put(x+1.165*Math.sin(u),.164,z+1.165*Math.cos(u),.53,.06,.079,c.ready?hue:0xab6857,u)
      }
    }
    mesh.visible=mesh.count>0
    if(!mesh.visible)return
    for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true
    }
  }
}

// FX rebuild their active prefix every frame. Offset only the freshly
// streamed samples, keeping the deterministic 2D collision data untouched.
export function followSteps(m,mesh){
  const a=mesh.instanceMatrix.array
  for(let i=12;i<mesh.count*16;i+=16)a[i+1]+=groundHeight(m,a[i],a[i+2])
}
export function combatHeight(m,combat){
  for(const layer of combat.layers){
    if(!layer.mesh.visible)continue
    if(layer.mesh.isInstancedMesh)followSteps(m,layer.mesh)
    else{
      const a=layer.xyz.array
      for(let i=0;i<layer.n*6;i+=3)a[i+1]+=groundHeight(m,a[i],a[i+2])
    }
  }
}
