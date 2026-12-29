import * as T from './vendor/three.module.min.js'
import {boxShadow} from './stone.js'
import {groundHeight,walkable} from './map.js'

const {sin,cos,atan2,PI}=Math,sides=[-1,1]
const iron=0x25314c,ink=0x111627,brass=0xd3883f,steel=0x98b5cb
const wine=0x782039,gold=0xffcf69,red=0xff1a3d,ivory=0xfff5c9
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>x*x*(3-2*x)

// The ironwork and the warning lights share the stage's paired-face cube.
// Keep the dormant pass entirely out of the scene until the first brace.
export function createInterceptView(scene,s,cube,solid,glow){
 let shell,light
 const pen=new T.Object3D(),inkwell=new T.Color(),pivot=new T.Matrix4()
 const hot=new T.Color(),start=new T.Color(0xb51a37),end=new T.Color(ivory)
 function stream(material,capacity,name){
   const mesh=new T.InstancedMesh(cube,material,capacity)
   mesh.name=name;mesh.frustumCulled=false;mesh.count=0
   mesh.setColorAt(0,inkwell)
   mesh.instanceColor.setUsage(T.DynamicDrawUsage)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   scene.add(mesh)
   return mesh
 }
 function box(mesh,x,y,z,w,h,d,c,a=0,roll=0,local=true){
   pen.position.set(x,y,z);pen.rotation.set(0,a,roll,'YXZ')
   pen.scale.set(w,h,d);pen.updateMatrix()
   if(local)pen.matrix.premultiply(pivot)
   mesh.setMatrixAt(mesh.count,pen.matrix)
   mesh.setColorAt(mesh.count++,c===hot?hot:inkwell.setHex(c))
 }
 function shield(s,e,q,u){
   const k=e.tag==='elite'?1.14:1,raise=ease(clamp(u*4.5)),lock=ease(clamp((u-.5)*2))
   const f=.80+.038*raise-.052*lock
   const x=e.x+f*sin(q.a),z=e.z+f*cos(q.a)
   const y=groundHeight(s.m,e.x,e.z)+k*(.795+.18*raise)
   pen.position.set(x,y,z);pen.rotation.set(-.52+.32*raise,q.a,0,'YXZ')
   pen.scale.setScalar(k);pen.updateMatrix();pivot.copy(pen.matrix)
   // Faceted kite with overlapping lamellae narrowing into a brass shoe.
   box(shell,0,.113,0,1.21,.62,.197,ink)
   box(shell,0,.134,.087,1.11,.494,.102,wine)
   for(let i=0;i<4;i++){
     const w=1.1-.232*i,h=-.205-.128*i
     box(shell,0,h,.002,w,.174,.168,i%2?iron:ink)
     box(shell,0,h-.056,.097,w,.034,.063,i===3?gold:brass)
   }
   for(const d of sides){
     box(shell,d*.35,-.348,.098,.091,.813,.106,brass,0,-d*.71)
     box(shell,d*.31,.38,.033,.69,.122,.26,brass,0,d*.148)
     box(shell,d*.616,.139,0,.136,.546,.24,iron)
     box(shell,d*.626,.338,.144,.122,.122,.076,steel,0,PI/4)
     box(light,d*.32,.432,.074,.537,.049,.123,hot,0,d*.148)
     // Return lamps stay visible from behind the shield.
     box(light,d*.615,.124,-.126,.054,.354,.047,hot)
   }
   box(shell,0,.062,.169,.456,.456,.101,brass,0,PI/4)
   box(shell,0,.062,.23,.367,.367,.066,ink,0,PI/4)
   box(light,0,.062,.27,.166+.106*u,.166+.106*u,.043,hot,0,PI/4)
   // The three nested plungers extend gradually, then lock out together.
   for(let j=-1;j<=1;j++){
     const a=j*(.13+.24*raise),h=j?.154:.064
     const len=.15+.14*u+.332*lock+(j?0:.102)
     const x=j*.44,z=j?.14:.296
     box(shell,x,h,z,.198,.194,.241,iron,a,PI/4)
     box(shell,x+sin(a)*len*.5,h,z+cos(a)*len*.5,.123,.117,len,steel,a)
     box(light,x+sin(a)*len*.5,h+.071,z+cos(a)*len*.5,.066,.046,len,hot,a)
     box(shell,x+sin(a)*len,h,z+cos(a)*len,.155,.155,.139,brass,a,PI/4)
     box(light,x+sin(a)*(len+.114),h,z+cos(a)*(len+.114),.096,.096,.171,hot,a,PI/4)
   }
 }
 function line(x,y,z,w,d,c,a){
   box(light,x,y,z,w,.046,d,c,a,0,false)
 }
 // Clip each margin independently against solids and bridge edges. Merge
 // adjacent flat samples into one uninterrupted rail on ordinary floors.
 function margin(m,x,z,dx,dz,n,step,a){
   let first=-1,level=0
   for(let i=0;i<=n;i++){
     const mid=(i+.5)*step,px=x+dx*mid,pz=z+dz*mid
     const valid=i<n&&walkable(m,px,pz,0)
     const h=valid?groundHeight(m,px,pz):0
     if(first>=0&&(!valid||Math.abs(h-level)>.045)){
       const d=(first+i)*.5*step
       line(x+d*dx,level+.147,z+d*dz,.073,(i-first)*step,red,a)
       first=-1
     }
     if(valid&&first<0){first=i;level=h}
   }
 }
 function lane(m,q,u){
   const {x,z,dx,dz,length,r}=q
   if(length<=0)return
   const a=atan2(dx,dz),n=Math.ceil(length*4),step=length/n
   for(const d of sides){
     const off=d*(r-.0365)
     margin(m,x+dz*off,z-dx*off,dx,dz,n,step,a)
   }
   // A single stationary arrow and a closing fuse mark the far end.
   // No moving front: the entire lane strikes on the same simulation tick.
   const depth=Math.min(.13,length),dist=length-depth*.5
   const px=x+dist*dx,pz=z+dist*dz,h=groundHeight(m,px,pz)
   if(!walkable(m,px,pz,0))return
   line(px,h+.15,pz,2*r,depth,red,a)
   line(px,h+.201,pz,2*r*Math.max(.086,1-u),depth,u>.76?ivory:gold,a)
   if(length<.88)return
   const d=length-.53,bx=x+d*dx,bz=z+d*dz
   for(const k of sides){
     const cx=bx+k*.17*dz,cz=bz-k*.17*dx
     if(walkable(m,cx,cz,0))line(cx,groundHeight(m,cx,cz)+.168,cz,.098,.521,u>.82?ivory:0xff673a,a-k*.75)
   }
 }
 function draw(s,time,dt,alpha=1){
   let count=0
   for(const e of s.foes){
     const q=e.intercept
     if(!(e.hp>0&&q?.left>0))continue
     if(!shell){
       shell=stream(solid,96,'Intercept / kite')
       shell.castShadow=shell.receiveShadow=true;shell.customDepthMaterial=boxShadow
       // 2 guards × 3 lanes × (48 samples per side + 4 end markers),
       // plus eleven illuminated details on each shield.
       light=stream(glow,632,'Intercept / warning')
     }
     if(!count)shell.count=light.count=0
     const u=q.left===1?1:clamp((q.duration-q.left-1+alpha)/Math.max(1,q.duration-1))
     hot.copy(start).lerp(end,u*u*u)
     shield(s,e,q,u)
     for(const l of q.lanes)lane(s.m,l,u)
     if(++count===2)break
   }
   if(!shell)return
   shell.visible=light.visible=count>0
   if(!count)return
   for(const mesh of [shell,light])for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
     attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true
   }
 }
 function release(){
   if(!shell)return
   for(const mesh of [shell,light]){mesh.removeFromParent();mesh.dispose()}
   shell=light=null
 }
 return {draw,release}
}
