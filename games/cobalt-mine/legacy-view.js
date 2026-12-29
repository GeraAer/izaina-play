import * as T from './vendor/three.module.min.js'
import {boxShadow} from './stone.js'
import {distance,groundHeight} from './map.js'

const {max,min,cos,sin,PI,hypot,atan2}=Math,tau=PI*2,diamond=PI*.25
const clamp=v=>min(1,max(0,v)),mix=(x,y,t)=>x+(y-x)*t
const sides=[-1,1],ink=0x17253b,steel=0xa5c1d4,ivory=0xfff5d4
const green=0x46ffb2,jade=0x08735e,mint=0xcaffed
const gold=0xffbd31,orange=0xff7826,red=0xe34325,coal=0x403141
const violet=0x943cf0,lilac=0xe49cff,blue=0x62dfff,plum=0x3e2b65

// Effects run from fixed combat timestamps, including the fuse clock. No
// renderer events, random numbers or independent timers drive gameplay.
// Shared geometry, materials and shadow pass belong to the stage.
export function createLegacyView(scene,s,cube,solid,glow){
 const pen=new T.Object3D(),color=new T.Color()
 let body,lit,now
 const floor=o=>groundHeight(s.m,o.x,o.z)
 const age=o=>max(0,now-o.born)
 function layer(name,mat,capacity){
   const m=new T.InstancedMesh(cube,mat,capacity)
   m.name=name;m.frustumCulled=false
   m.castShadow=m.receiveShadow=mat===solid
   if(m.castShadow)m.customDepthMaterial=boxShadow
   m.setColorAt(0,color)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor.setUsage(T.DynamicDrawUsage)
   scene.add(m)
   return m
 }
 function commit(m){
   m.visible=m.count>0
   if(!m.visible)return
   for(const attr of [m.instanceMatrix,m.instanceColor]){
     attr.clearUpdateRanges()
     attr.addUpdateRange(0,m.count*attr.itemSize);attr.needsUpdate=true
   }
 }
 function box(m,x,y,z,w,h,d,c,a=0,p=0,r=0){
   const i=m.count++
   pen.position.set(x,y,z);pen.rotation.set(p,a,r,'YXZ');pen.scale.set(w,h,d)
   pen.updateMatrix()
   m.setMatrixAt(i,pen.matrix);m.setColorAt(i,color.setHex(c))
 }
 function line(u,v,offset,size,c){
   const y=floor(u),dy=floor(v)-y,x=v.x-u.x,z=v.z-u.z,d=hypot(x,z)
   if(d<.02)return
   box(lit,u.x+x*.5,offset+y+dy*.5,u.z+z*.5,size,size,hypot(d,dy),c,atan2(x,z),-atan2(dy,d))
 }
 // The local forward axis follows the original rush. The illuminated
 // sleepers outline the entire interception corridor even after a turn.
 function barrier(g){
   const a=g.a,t=age(g),show=clamp((12-t)*.41)
   const x=sin(a),z=cos(a),d=distance(g.from,g.to)
   for(const k of sides){
     const side=k*1.29
     const u={x:g.from.x+z*side,z:g.from.z-x*side},v={x:u.x+x*d,z:u.z+z*d}
     line(u,v,.19,.058*show,green)
     for(let i=0;i<6;i++){
       const b=i/5,l=d*b,px=u.x+x*l,pz=u.z+z*l,y=groundHeight(s.m,px,pz)
       const h=.15+.68*clamp(1-Math.abs(t*.155-b)*2)
       box(lit,px,y+h*.5,pz,.072*show,h,.068*show,i%2?green:mint,a)
       box(body,px,y+.112,pz,.271,.093*show,.113,jade,a)
     }
   }
   // Twin articulated leaves fold forward from the leading end.
   const y=floor(g.to)+1.24,x0=g.to.x+x*.86,z0=g.to.z+z*.86
   const fold=.33+.83*(1-show)+.35*clamp(1-t*.36)
   for(const k of sides){
     const a0=a+k*fold
     for(let i=0;i<3;i++){
       const offset=(.39+.294*i)*k,h=(1.41-.298*i)*show
       const px=x0+cos(a0)*offset,pz=z0-sin(a0)*offset
       box(body,px,y+.062*i,pz,.278,h,.112,jade,a0,0,-k*.046)
       box(lit,px,y+.062*i,pz,.106,h*.844,.121,i===0?mint:green,a0)
       box(lit,px,y+h*.5+.065*i,pz,.269,.067,.138,gold,a0)
     }
   }
   box(body,x0,y,z0,.657*show,.657*show,.161,ink,a,0,diamond)
   box(lit,x0,y,z0,.176*show,.653*show,.209,mint,a)
   box(lit,x0,y,z0,.639*show,.171*show,.219,mint,a)
 }
 function lamp(q,alpha){
   if(q.guard)barrier(q.guard)
   if(q.light){
     const {p}=s,y=floor(p)+2.91+.08*sin(now*.24),t=clamp((now-q.light)/14)
     const a=now*.067
     box(body,p.x,y,p.z,.394,.394,.394,jade,a,0,diamond)
     box(lit,p.x,y,p.z,.193,.711,.201,green,a)
     box(lit,p.x,y,p.z,.688,.189,.213,mint,a)
     box(lit,p.x,y,p.z,.176,.193,.682,mint,a)
     if(t<1)for(let i=0;i<7;i++){
       const b=i*tau/7+t,size=.061*(1-t)
       const x=p.x+sin(b)*.97,z=p.z+cos(b)*.97,h=y-2.35+t*2.16+sin(i)*.31
       box(lit,x,h,z,size,size*3.1,size,mint,b)
       box(lit,x,h,z,size*3.1,size,size,green,b)
     }
   }
   const o=q.beam
   if(!o)return
   const x=mix(o.prev.x,o.x,alpha),z=mix(o.prev.z,o.z,alpha),y=floor(o)+1.16
   for(let i=-8;i<=8;i++){
     const a=o.a+i*.142,r=1.52
     const u=x+sin(a)*r-sin(o.a)*1.44,v=z+cos(a)*r-cos(o.a)*1.44
     const b=1-.094*Math.abs(i)
     box(lit,u,y+i*.046,v,.264,.161*b,.237*b,green,a,0,.203)
     box(lit,u+sin(o.a)*.085,y+i*.046,v+cos(o.a)*.085,.259,.073*b,.146*b,mint,a,0,.203)
     if(i%2===0)box(lit,u-sin(o.a)*.48,y+i*.046,v-cos(o.a)*.48,.063,.064,b*1.06,gold,o.a)
   }
 }
 function charge(m){
   const {x,z,r}=m,y=floor(m)
   const safe=distance(s.p,m)>r,fuse=!!m.at,burn=fuse?1-clamp((m.at-now)/12):0
   const c=fuse?(safe?ivory:orange):(safe?gold:orange)
   const height=1+.32*clamp(1-age(m)*.19)
   // Three red cartridges, two compression bands and a burning wick.
   for(let i=0;i<3;i++){
     const a=i*tau/3,u=x+.155*sin(a),v=z+.155*cos(a)
     box(body,u,y+.321*height,v,.225,.546*height,.225,red,a)
     box(lit,u,y+.612*height,v,.213,.083,.211,c,a)
   }
   for(const d of [.215,.423])box(body,x,y+d*height,z,.558,.083,.543,ink,.2)
   box(body,x,y+.704*height,z,.085,.27,.092,steel,.1,0,.33)
   const spark=.13+.21*burn+.052*sin(now*.44)
   box(lit,x-.046,y+.855*height,z,spark,spark,spark,fuse?ivory:gold,now*.19,0,diamond)
   // The safe side of the radius is explicit even without color. Gaps
   // between paired gold marks become single inward teeth when too close.
   const n=fuse?24:16
   for(let i=0;i<n;i++){
     const a=i*tau/n+now*.012,u=x+sin(a)*r,v=z+cos(a)*r
     const base=groundHeight(s.m,u,v)+.114
     box(lit,u,base,v,fuse?.499:.283,.041,.061,c,a)
     if(!(i%4)){
       const offset=safe?.13:-.127
       box(lit,u+sin(a)*offset,base+.011,v+cos(a)*offset,safe?.203:.079,.056,safe?.054:.221,safe?ivory:red,a)
     }
   }
   if(fuse)for(let i=0;i<9;i++){
     const a=i*tau/9+burn*2.5,u=r*(1-burn)
     box(lit,x+sin(a)*u,y+.183+burn*.394,z+cos(a)*u,.087,.094,.31,gold,a)
   }
 }
 function blast(o){
   const t=clamp(age(o)/13),r=o.r*(1-(1-t)**3),y=floor(o)
   const strength=o.strong?1:.58
   for(let i=0;i<13;i++){
     const a=i*tau/13+.31,h=(.9+.55*sin(i*7.72))*strength
     const x=sin(a),z=cos(a),arc=4*t*(1-t),d=r*(.73+.17*cos(i*4))
     const size=.144*(1-t*.58)
     box(body,o.x+d*x,y+.23+arc*h*1.94,o.z+d*z,size,size*1.38,size,i%3?coal:steel,a+t*5,t*8)
     box(lit,o.x+r*x,y+.17+arc*.38,o.z+r*z,.338,.076,.133,i%2?gold:orange,a)
     const k=d*.65,v=(.119+arc*1.66*h)*(1-t)
     box(lit,o.x+k*x,y+.18+v*.5,o.z+k*z,.257*(1-t),v,.204*(1-t),i%3?orange:ivory,a,.33)
     if(o.strong)box(lit,o.x+d*x,y+.44+arc*h*2.17,o.z+d*z,.083,.22,.073,ivory,a,t*3)
   }
 }
 function powder(q){
   for(const [i,j] of q.links){
     const u=q.mines[i],v=q.mines[j],active=u.at||v.at
     line(u,v,.185,.052,active?ivory:gold)
     if(!active)continue
     const t=now%7/7,l=u.at?t:1-t,x=mix(u.x,v.x,l),z=mix(u.z,v.z,l)
     box(lit,x,groundHeight(s.m,x,z)+.242,z,.153,.149,.173,orange,now*.3,.7)
   }
   for(const o of q.mines)charge(o)
   if(q.blasts)for(const o of q.blasts)blast(o)
 }
 // A floating hood with two cut-out eyes, split mantle and crescent.
 // Its feet mark the centre of the next echo, half a second behind.
 function ghost(o,a,scale){
   const {x,z}=o,y=floor(o)+1.385*scale+.089*sin(now*.15)
   const dx=sin(a),dz=cos(a)
   const part=(m,u,h,f,w,b,d,c,p=0,r=0)=>{
     box(m,x+(dz*u+dx*f)*scale,y+h*scale,z+(dz*f-dx*u)*scale,w*scale,b*scale,d*scale,c,a,p,r)
   }
   part(body,0,.203,0,.704,.566,.625,plum)
   part(body,0,.246,0,.55,.741,.55,ink)
   part(body,0,.107,.258,.57,.356,.268,ink)
   part(lit,0,.348,.317,.552,.098,.114,lilac)
   part(lit,0,.314,.337,.16,.16,.145,blue,0,diamond)
   part(body,0,-.339,-.062,.587,.521,.512,plum)
   for(const k of sides){
     part(lit,.139*k,.133,.403,.142,.068,.038,blue,0,.24*k)
     part(lit,.227*k,-.147,.166,.472,.097,.154,violet,0,.312*k)
     for(let i=0;i<3;i++){
       const dy=.111*sin((now-i)*.22+k)
       part(body,.249*k,-.338-i*.227,-.061-i*.138+dy,.293,.353,.283,i%2?plum:ink,.265,k*.159)
       part(lit,.39*k,-.338-i*.227,-.061-i*.138+dy,.058,.234,.188,i%2?blue:lilac,.265)
     }
   }
   part(body,.408,-.158,.317,.098,1.75,.092,plum,0,-.318)
   for(let i=0;i<7;i++){
     const u=i*.228
     part(lit,.647+.697*sin(u),.045+.664*cos(u),.317,.183,.109-i*.012,.086,i>4?blue:lilac,0,-u)
   }
 }
 function arc(o){
   const t=clamp(age(o)/11),y=floor(o)+.827
   for(let i=0;i<25;i++){
     const a=o.a+t*tau*1.24-i*.133,r=o.r*(1-i*.007)
     const u=.196*(1-i*.034)*(1-t*.85)
     box(lit,o.x+r*sin(a),y+.257*sin(a),o.z+r*cos(a),.41,u,.161,i<4?ivory:lilac,a,0,.14*cos(a))
     if(i%2===0)box(lit,o.x+(r-.24)*sin(a),y+.17+.257*sin(a),o.z+(r-.24)*cos(a),.299,u,.078,blue,a)
   }
 }
 function scythe(q){
   const path=q.path,run=q.rewind
   // Distance spacing keeps a stationary miner from drawing a pile of
   // coincident footprints. Arrowheads point back to the oldest sample.
   if(path.length>1){
     let a=path[0],index=0
     for(let i=1;i<path.length;i++){
       const b=path[i]
       if(b.u-a.u<.394)continue
       const turn=atan2(a.x-b.x,a.z-b.z),d=index%2?.114:-.114
       const x=a.x+d*cos(turn),z=a.z-d*sin(turn)
       const y=floor(a)+.131
       if(!index){
         for(const k of sides)box(lit,x+.146*k*cos(turn),y,z-.146*k*sin(turn),.111,.06,.466,blue,turn-k*.799)
       }else box(lit,x,y,z,.108,.063,.242,run?blue:index%3?lilac:violet,turn)
       index++;a=b
     }
   }
   if(q.echo)ghost(q.echo,s.p.angle,.87)
   if(q.arc)arc(q.arc)
   if(run){
     const trail=run.trail
     ghost(trail[0],s.p.angle,.75)
     for(let i=1;i<trail.length;i++){
       line(trail[i-1],trail[i],.618,.1,violet)
       line(trail[i-1],trail[i],1.414,.074,blue)
     }
     arc({...s.p,born:run.born,a:s.p.angle,r:1.52})
   }
 }
 function draw(s,time,dt,alpha=1){
   const q=s.weaponState?.legacy
   if(!q||q.id!==s.p.weapon||q.floor!==s.floor||q.wave!==s.spar?.wave||q.last<s.tick-1||
      !q.guard&&!q.beam&&!q.light&&!q.mines?.length&&!q.blasts?.length&&!q.arc&&!q.rewind&&
      !(q.path?.length&&q.path.at(-1).u-q.path[0].u>=.394)){
     if(body)body.visible=lit.visible=false
     return
   }
   body??=layer('传世 · 机件',solid,96)
   lit??=layer('传世 · 战技',glow,192)
   body.count=lit.count=0
   now=s.tick-1+alpha
   if(q.id===52)lamp(q,alpha)
   if(q.id===53)powder(q)
   if(q.id===54)scythe(q)
   commit(body);commit(lit)
 }
 function release(){
   for(const m of [body,lit])if(m){m.removeFromParent();m.dispose()}
   body=lit=null
 }
 return {draw,release}
}
