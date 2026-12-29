// Stream repeated rigid transforms straight into the instance buffer.
// Dust shares an orientation. Gate columns only translate and scale.
import * as T from './vendor/three.module.min.js'
import {roomAt,route,distance,walkable,alongStair,acrossStair} from './map.js'

const basis=new T.Object3D()
function orient(x,y,z){
 basis.rotation.set(x,y,z)
 basis.updateMatrix()
 return basis.matrix.elements
}
function store(a,i,m,x,y,z,sx,sy,sz){
 let k=i*16
 a[k++]=m[0]*sx;a[k++]=m[1]*sx;a[k++]=m[2]*sx;a[k++]=0
 a[k++]=m[4]*sy;a[k++]=m[5]*sy;a[k++]=m[6]*sy;a[k++]=0
 a[k++]=m[8]*sz;a[k++]=m[9]*sz;a[k++]=m[10]*sz;a[k++]=0
 a[k++]=x;a[k++]=y;a[k++]=z;a[k]=1
}
function commit(mesh,count){
 mesh.visible=count>0
 mesh.count=count
 if(!count)return
 const attr=mesh.instanceMatrix
 attr.clearUpdateRanges()
 attr.addUpdateRange(0,count*16);attr.needsUpdate=true
}
export function dust(mesh,specks,time,camera,x,z){
 const m=orient(time,0,time),a=mesh.instanceMatrix.array,v=camera.matrixWorldInverse.elements
 // Orthographic clip coordinates are affine. Leave a guard band larger
 // than the maximum diagonal of a particle, including MSAA edge samples.
 // Three sorts transparent draws by the first frame's bounding sphere.
 // Keep that original full-cloud sphere even as the upload is compacted.
 const w=mesh.boundingSphere?camera.right+.2:Infinity,h=mesh.boundingSphere?camera.top+.2:Infinity
 let n=0
 for(let i=0;i<specks.length;i++){
   const p=specks[i],dx=p[0],dz=p[2]
   const px=dx+Math.round((x-dx)/42)*42+Math.sin(time+dx)*.5
   const py=(p[1]+time*.39)%8-1,pz=dz+Math.round((z-dz)/40)*40
   if(Math.abs(px*v[0]+py*v[4]+pz*v[8]+v[12])>w||
      Math.abs(px*v[1]+py*v[5]+pz*v[9]+v[13])>h)continue
   const size=(.026+p[3]*.045)*(.82+.3*Math.cos(3*time+dx))
   store(a,n++,m,px,py,pz,size,size,size)
 }
 commit(mesh,n)
}
const identity=new T.Matrix4().elements
export function gateStream(mesh,time,cut=0){
 const a=mesh.instanceMatrix.array
 for(let i=0;i<15;i++){
   const y=(1.19+.23*Math.sin(i*.74+time*3.1))*(1-cut*.64)
   store(a,i,identity,(i-7)*.18,y+.11,-.85,.13*(1-cut*.73),y*2,.16)
 }
 commit(mesh,15)
}
export function pathStream(mesh,p,theta,time){
 const a=mesh.instanceMatrix.array,m=orient(.4,theta,.7),dx=Math.sin(theta),dz=Math.cos(theta)
 for(let i=0;i<12;i++){
   const d=.8+((time*2.8+i*.54)%6.48)
   store(a,i,m,p.x+d*dx,.34+.09*Math.sin(d*2+time),p.z+d*dz,.116,.12,.176)
 }
 commit(mesh,12)
}

function clear(m,a,b){
 const n=Math.ceil(distance(a,b)/.18)
 for(let i=1;i<n;i++){
   const u=i/n
   if(!walkable(m,a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u,.391))return false
 }
 return true
}

// The mine's collision grid is static. Build a small return tree only for
// rooms where a miner actually walks behind cover, never in the simulation.
const returns=new WeakMap()
function returnTree(m,r){
 if(returns.has(r))return returns.get(r)
 const cells=new Map(),root={x:r.x,z:r.z,next:null},queue=[root]
 const key=(x,z)=>(z-r.z+16)*128+(x-r.x+16)*2
 const directions=[[.5,0],[-.5,0],[0,.5],[0,-.5]]
 cells.set(key(r.x,r.z),root)
 for(let i=0;i<queue.length;i++){
   const next=queue[i]
   for(const [dx,dz] of directions){
     const x=next.x+dx,z=next.z+dz,k=key(x,z)
     if(Math.abs(x-r.x)>15||Math.abs(z-r.z)>15||cells.has(k))continue
     if(!walkable(m,x,z)||!walkable(m,x-dx*.5,z-dz*.5))continue
     const q={x,z,next}
     queue.push(q);cells.set(k,q)
   }
 }
 const get=(x,z)=>cells.get(key(x,z))
 returns.set(r,get)
 return get
}

// An optional detour to the clear axes keeps the first bend out of a cart
// or workshop when a miner starts behind cover. Never steer across a void.
function approach(m,p,r,points){
 if(distance(p,r)<.28)return true
 if(!clear(m,p,r)){
   const get=returnTree(m,r)
   let best=Infinity,q=null
   const cx=Math.round(p.x*2)*.5,cz=Math.round(p.z*2)*.5
   for(let i=-1;i<=1;i+=.5)for(let j=-1;j<=1;j+=.5){
     const v=get(cx+i,cz+j)
     if(!v)continue
     const cost=distance(p,v)+distance(v,r)*.72
     if(cost<best&&clear(m,p,v)){best=cost;q=v}
   }
   if(!q)return false
   while(q?.next){
     const a=points.at(-1)
     while(q.next&&clear(m,a,q.next))q=q.next
     if(q.next)points.push(q)
     q=q.next
   }
 }
 points.push(r)
 return true
}

// A lit lift can be directly between the arrival stairs and the next
// bridge. Round its capture circle while climbing, before channel starts.
function skirtLift(points,r,exit){
 if(points.at(-1)===r)points.pop()
 const p=points.at(-1),d=distance(p,r)
 if(d<1.7)return
 const a=Math.atan2(p.x-r.x,p.z-r.z)
 const turn=Math.atan2(exit.x-r.x,exit.z-r.z)-a
 const arc=Math.atan2(Math.sin(turn),Math.cos(turn))
 if(Math.abs(arc)<Math.PI/3)return
 // Short chords in the clear central area keep each leg outside 1.7m.
 const n=Math.ceil(Math.abs(arc)/(Math.PI/4))
 for(let i=0;i<n;i++){
   const theta=a+arc*i/n
   points.push({x:r.x+2.9*Math.sin(theta),z:r.z+2.9*Math.cos(theta)})
 }
}

export function guidePoints(m,p,target){
 const r=roomAt(m,p),points=[p]
 if(!r)return points
 const ids=route(m,r.id,target.room)
 const lift=!!(target.stair||target.objective)&&m.gates.some(g=>g.room===r.id&&g.on)
 if(ids.length<=1){
   if(target.flight){
     const a=target.flight
     // Join the centreline before the rails. On the flight itself keep
     // moving outward until stepFloors hands control to the other map.
     if(alongStair(a,p.x,p.z)<-1||Math.abs(acrossStair(a,p.x,p.z))>1.53){
       const entry={x:a.x-a.dx,z:a.z-a.dz}
       if((lift||!clear(m,p,entry))&&!approach(m,p,r,points))return points
       if(lift)skirtLift(points,r,entry)
       points.push(entry)
     }
     points.push(target)
   }else if(target.objective||m.tide||m.sky){
     if(!clear(m,p,target)&&!approach(m,p,r,points))return points
     points.push(target)
   }else approach(m,p,r,points)
   return points
 }
 const next=m.rooms[ids[1]]
 const dx=(next.x-r.x)/32,dz=(next.z-r.z)/32
 const along=(p.x-r.x)*dx+(p.z-r.z)*dz
 const lateral=Math.abs((p.x-r.x)*dz-(p.z-r.z)*dx)
 const entry={x:r.x+dx*10,z:r.z+dz*10}
 // On a bridge, follow its centreline. When approaching an intersection,
 // start rounding the turn inside the clear central four metres.
 if(along<9.65||lateral>1.62){
   if((lift||along< -2.3||lateral>3&&along<4||!clear(m,p,entry))&&!approach(m,p,r,points))return points
   if(lift)skirtLift(points,r,entry)
   points.push(entry)
 }
 points.push(next)
 if(ids.length>2)points.push(m.rooms[ids[2]])
 // Chamfer the change in direction without shortening a bridge approach.
 const path=[p]
 for(let i=1;i<points.length-1;i++){
   const a=points[i-1],b=points[i],c=points[i+1]
   const l=distance(a,b),r=distance(b,c),cut=Math.min(2.7,l*.47,r*.47)
   if(cut>.3&&b.links){
     const start={x:b.x+(a.x-b.x)*cut/l,z:b.z+(a.z-b.z)*cut/l}
     const end={x:b.x+(c.x-b.x)*cut/r,z:b.z+(c.z-b.z)*cut/r}
     path.push(start,{x:(start.x+end.x+2*b.x)/4,z:(start.z+end.z+2*b.z)/4},end)
   }else path.push(b)
 }
 path.push(points.at(-1))
 return path
}

// A trail of directional chevrons shows the outgoing leg of a junction
// while its incoming leg is still visible. Stop before the capture circle.
export function routeStream(mesh,m,p,target,time){
 const points=guidePoints(m,p,target)
 const a=mesh.instanceMatrix.array
 let n=0,offset=.94+(time*2.46)%1.12,run=0
 for(let i=1;i<points.length&&n+3<=mesh.instanceMatrix.count;i++){
   const u=points[i-1],v=points[i],len=distance(u,v)
   if(len<.001)continue
   const dx=(v.x-u.x)/len,dz=(v.z-u.z)/len,angle=Math.atan2(dx,dz)
   while(offset<len&&n+3<=mesh.instanceMatrix.count){
     const x=u.x+offset*dx,z=u.z+offset*dz
     if((x-target.x)**2+(z-target.z)**2<3.85){commit(mesh,n);return}
     const k=.83+.17*Math.cos((run+offset)*.82-time*4)
     for(const sign of [-1,1]){
       const basis=orient(0,angle+sign*.68,0)
       store(a,n++,basis,x+sign*.146*dz,.318,z-sign*.146*dx,.406,.076,.103*k)
     }
     store(a,n++,identity,x-.45*dx,.289,z-.45*dz,.082*k,.08,.082*k)
     offset+=1.12
   }
   run+=len;offset-=len
 }
 commit(mesh,n)
}

// Holding the guide key supplies ordinary movement, recorded just like a stick.
// Cache an approach only until a junction or an external displacement.
const guided=new WeakMap()
export function followRoute(s,target){
 if(!s.armory||s.spar||!target||s.channel||(s.rite||s.floor===5&&s.foes.some(e=>e.ward))&&target.objective&&distance(s.p,s.m.rooms[s.m.boss])<11)return null
 const p=s.p,m=s.m,r=roomAt(m,p)
 if(m.lock&&target.flight===m.lock.stair&&distance(p,target.flight)<4.5)return null
 if(!r||!target.stair&&distance(p,target)<(target.objective?1:1.15))return null
 const lift=!!(target.stair||target.objective)&&m.gates.some(g=>g.room===r.id&&g.on)
 let nav=guided.get(s)
 const moved=nav&&Math.hypot(nav.px-p.x,nav.pz-p.z)
 if(!nav||nav.m!==m||nav.r!==r||nav.lift!==lift||nav.x!==target.x||nav.z!==target.z||
    nav.until<s.tick||nav.last<s.tick-1||moved>.82||nav.last===s.tick-1&&moved<.02){
    const path=guidePoints(m,p,target)
    nav={m,r,lift,x:target.x,z:target.z,path:path.slice(1),until:s.tick+18}
    guided.set(s,nav)
 }
 nav.last=s.tick;nav.px=p.x;nav.pz=p.z
 const path=nav.path
 while(path.length>1&&distance(p,path[0])<.30)path.shift()
 const q=path[0]
 if(!q)return null
 return Math.atan2(q.x-p.x,q.z-p.z)
}
