import * as T from './vendor/three.module.min.js'
import {boxShadow} from './stone.js'
import {groundHeight,walkable} from './map.js'

const {cos,sin,PI,atan2}=Math,tau=PI*2,sides=[-1,1]
const coal=0x191c33,steel=0x56617c,silver=0xb8d2de,brass=0xc07a31,gold=0xffc361
const ivory=0xfff4c7,fire=0xff7430,red=0xaf2638,mint=0x75ffb1,blue=0x77edff
const lilac=0xc79aff,violet=0x904cff,plasma=0xeadaff,leaf=0x469e57,fern=0x116053,lime=0xbaff73
const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,k)=>a+(b-a)*k

// A fixed point on a field must have an unobstructed ray from its centre.
// Cache only the immobile footprints, never gameplay actors or timers.
function footprint(m,o,radius,n){
 const out=[]
 for(let i=0;i<n;i++){
   const a=i*tau/n,dx=sin(a),dz=cos(a)
   const r=typeof radius==='number'?radius:radius(i)
   const steps=Math.ceil(r/.125)
   let clear=true
   for(let j=1;j<=steps;j++){
     if(!walkable(m,o.x+dx*r*j/steps,o.z+dz*r*j/steps,0)){clear=false;break}
   }
   if(!clear)continue
   const x=o.x+dx*r,z=o.z+dz*r
   out.push({x,z,y:groundHeight(m,x,z),a,i})
 }
 return out
}

// The shared CombatFX layer draws instant hits, explosions, ice rays and
// lightning. This layer follows the committed field lifetime between hits.
// No render delta, frame history or random stream is needed for playback.
export function createCatalystView(scene,s,cube,solid,glow){
 const pen=new T.Object3D(),color=new T.Color()
 let metal,light,cache=new WeakMap(),map
 function layer(mat,n,lit){
   const mesh=new T.InstancedMesh(cube,mat,n)
   mesh.name=lit?'catalyst-light':'catalyst-stone'
   mesh.count=0;mesh.frustumCulled=false
   mesh.setColorAt(0,color)
   if(!lit){
     mesh.castShadow=mesh.receiveShadow=true
     mesh.customDepthMaterial=boxShadow
   }
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.instanceColor.setUsage(T.DynamicDrawUsage)
   scene.add(mesh)
   return mesh
 }
 function box(mesh,x,y,z,w,h,d,c,a,roll,pitch){
   pen.position.set(x,y,z)
   pen.scale.set(w,h,d)
   pen.rotation.set(pitch,a,roll,'YXZ')
   pen.updateMatrix()
   mesh.setMatrixAt(mesh.count,pen.matrix)
   mesh.setColorAt(mesh.count++,color.setHex(c))
 }
 function b(x,y,z,w,h,d,c,a=0,roll=0,pitch=0){
   metal??=layer(solid,144,false)
   box(metal,x,y,z,w,h,d,c,a,roll,pitch)
 }
 function l(x,y,z,w,h,d,c,a=0,roll=0,pitch=0){
   light??=layer(glow,176,true)
   box(light,x,y,z,w,h,d,c,a,roll,pitch)
 }
 function reset(mesh){
   if(!mesh)return
   mesh.visible=false;mesh.count=0
 }
 function upload(mesh){
   if(!mesh?.count)return
   mesh.visible=true
   for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
     attr.clearUpdateRanges()
     attr.addUpdateRange(0,mesh.count*attr.itemSize)
     attr.needsUpdate=true
   }
 }
 function marks(o,r,n){
   let fields=cache.get(o)
   if(!fields){fields=new Map();cache.set(o,fields)}
   if(!fields.has(r))fields.set(r,footprint(map,o,r,n))
   return fields.get(r)
 }
 function cross(x,y,z,a,w,c){
   l(x,y,z,w,w*.33,w*.21,c,a)
   l(x,y,z,w*.33,w,w*.21,c,a)
 }

 // Brass pressure plate, four retaining screws, spring and a recessed
 // status lamp. The teeth show the trigger radius, not the blast radius.
 function mine(o,age){
   const {x,z}=o,y=groundHeight(map,x,z)
   const armed=age>=10,press=clamp(1-age/10)
   const bright=age%24<5||(age>300&&age%6<3)
   const tone=armed?(bright?ivory:gold):brass
   b(x,y+.113,z,.82,.149,.606,coal)
   b(x,y+.122,z,.596,.16,.832,coal)
   b(x,y+.202,z,.712,.129,.61,brass)
   b(x,y+.213,z,.55,.155,.742,brass)
   b(x,y+.298,z,.51,.151,.49,steel)
   b(x,y+.364+press*.16,z,.589,.084,.566,coal)
   for(const i of sides)for(const j of sides){
     b(x+i*.31,y+.288,z+j*.25,.083,.085,.088,silver,PI/4)
     l(x+i*.209,y+.42+press*.16,z+j*.167,.074,.039,.171,tone,-.49)
   }
   b(x,y+.41+press*.16,z,.26,.067,.247,red,PI/4)
   l(x,y+.474+press*.16,z,.149,.091,.145,armed?fire:ivory,PI/4)
   for(const p of marks(o,1.75,18)){
     if(!armed&&p.i%3)continue
     const hot=(p.i+Math.floor(age/4))%6===0
     l(p.x,p.y+.123,p.z,hot?.29:.172,.043,hot?.137:.068,hot?tone:armed?gold:steel,p.a)
   }
 }

 // The simulator removes a bundle immediately on detonation. The ember
 // advances to the next living bundle along the actual sampled roll path.
 function fuse(v,age){
   const path=v.path,first=age<12?0:age<17?1:2
   const progress=clamp(first?(age-7-first*5)/5:age/12)
   for(let i=0;i<path.length;i++){
     const q=path[i],next=path[i+1],prev=path[i-1]
     const other=next||prev,x=q.x,z=q.z,y=groundHeight(map,x,z)
     const a=other?atan2(other.x-x,other.z-z):.64
     const dx=sin(a),dz=cos(a)
     if(next){
       const length=Math.hypot(next.x-x,next.z-z)
       const n=Math.min(16,Math.ceil(length/.24))
       for(let j=0;j<n;j++){
         const k=(j+.5)/n,px=mix(x,next.x,k),pz=mix(z,next.z,k)
         const h=groundHeight(map,px,pz)
         b(px,h+.147,pz,.076,.079,length/n+.066,brass,a)
         if(!i&&k<=progress)l(px,h+.192,pz,.059,.056,length/n+.044,k>progress-.21?ivory:fire,a)
       }
     }
     for(let j=-1;j<=1;j++){
       const px=x+j*.139*dx,pz=z+j*.139*dz
       b(px,y+.194,pz,.64,.166,.122,j===0?red:0xe2442b,a)
       for(const k of sides)b(px+k*.306*dz,y+.203,pz-k*.306*dx,.063,.155,.121,gold,a)
     }
     for(const k of sides)b(x+k*.148*dz,y+.221,z-k*.148*dx,.091,.196,.443,coal,a)
     l(x,y+.322,z,.141,.078,.141,i?gold:ivory,a)
   }
   const q=path[0],next=path[1]||q
   const x=mix(q.x,next.x,progress)+.058*sin(age*1.9),z=mix(q.z,next.z,progress)+.059*cos(age*1.9)
   const h=groundHeight(map,x,z)
   for(let j=0;j<6;j++){
     const a=j*2.4,k=(age*.164+j*.23)%1
     l(x+.214*k*sin(a),h+.355+k*.429,z+.214*k*cos(a),.057,.083,.066,j%2?ivory:fire,a,k*3)
   }
   for(const p of marks(q,2.5,24)){
     l(p.x,p.y+.118,p.z,.221,.041,.069,p.i<24*progress?ivory:fire,p.a)
   }
 }

 // Grow a patch of stepped leaves with firefly spores. A little empty
 // ground at its centre keeps the miner's boots and enemy tells readable.
 const mossRadius=i=>i%2?2.33+.249*sin(i*18):1.09+.469*cos(i*8)
 function moss(o,age){
   const bloom=Math.min(1,(age+1)/7,(121-age)/11)
   const beat=age%15/15
   for(const q of marks(o,mossRadius,24)){
     const {x,y,z,a,i}=q,h=.136+.078*(i%3),s=.43+.57*bloom
     b(x,y+.093,z,.54*s,.112,.411*s,fern,a)
     b(x,y+.141,z,.414*s,.102,.342*s,i%3?leaf:0x85c755,a)
     for(const k of sides){
       b(x+k*.11*cos(a),y+.17+.5*h*s,z-k*.11*sin(a),.098,h*s,.132,i%2?leaf:lime,a,-k*.51)
     }
     if(i%3===1){
       b(x,y+.218,z,.092,.31*s,.087,silver,a)
       l(x,y+.169+.222*s,z,.225*s,.107,.196*s,mint,a)
       l(x,y+.209+.222*s,z,.152*s,.11,.139*s,lime,a)
     }else{
       const u=(age/37+i*.433)%1
       l(x+.111*sin(i+u*4),y+.234+u*.566,z+.096*cos(i+u*4),.064,.083,.063,i%3?mint:ivory,a,u*4)
     }
   }
   for(const q of marks(o,3,40)){
     const c=(q.i+Math.floor(age*.4))%10<2?ivory:mint
     l(q.x,q.y+.112,q.z,.347,.048,.068,c,q.a)
     if(q.i%10===0)cross(q.x,q.y+.288+beat*.416,q.z,.646,(.42-.154*beat)*bloom,lime)
   }
 }

 function cloud(p,age){
   const phase=age%12/12,bolt=phase<.19
   // Shift the cloud away from the near edge of the camera. Lightning is
   // already drawn at the selected foe by CombatFX on the strike tick.
   const x=p.x-.348,z=p.z-.458,y=groundHeight(map,p.x,p.z)+2.72+.07*sin(age*.18)
   const scale=.68+.32*Math.min(1,(age+1)/5,(121-age)/9)
   for(let i=0;i<7;i++){
     const a=i*tau/7+age*.024
     const px=x+.633*scale*sin(a),pz=z+.391*scale*cos(a)
     const h=y+.122*sin(a*3+age*.11),w=.549+cos(i)*.137
     b(px,h,pz,w*scale,.357,w*scale,i%2?steel:0x534b79,a)
     b(px,h+.143,pz,.46*scale,.323,.46*scale,i%2?0xa998cc:0x777ba8,a)
     l(px,h-.181,pz,.29*scale,.062,.284*scale,bolt?ivory:lilac,a)
     const rain=(phase+i*.361)%1
     l(px,h-.254-rain*.544,pz,.035,.14,.035,i%2?blue:lilac,a,-.19)
   }
   b(x,y+.095,z,1.113*scale,.579,.93*scale,0x6a608b)
   b(x,y+.376,z,.618*scale,.293,.534*scale,0xbeb1df)
   for(let j=0;j<3;j++)l(x+.116*(j-1),y+.359-j*.214,z+.52,.073,.322,.085,bolt?ivory:plasma,0,j===1?1.59:-.51)
   for(let i=0;i<12;i++){
     const a=i*tau/12,px=p.x+7*sin(a),pz=p.z+7*cos(a)
     if(walkable(map,px,pz,0))l(px,groundHeight(map,px,pz)+.11,pz,.198,.045,.058,bolt?plasma:lilac,a)
   }
 }

 function well(o,age){
   const phase=age%6/6,spin=age*.212
   const {x,z}=o,y=groundHeight(map,x,z)
   // Two winding streams of luminous dust alternate with fragments of
   // displaced rock. Each six-tick contraction coincides with a pull.
   for(const k of sides){
     const turn=k>0?0:PI
     for(let i=0;i<19;i++){
       const u=(i+.99-phase)/19,r=.451+3.94*u,a=turn+spin-u*4.14
       const px=x+r*sin(a),pz=z+r*cos(a)
       if(!walkable(map,px,pz,0))continue
       const h=groundHeight(map,px,pz)+.154+.392*(1-u)
       l(px,h,pz,.245+.153*u,.078,.111,i%4?lilac:ivory,a+.46)
       if(i%3===0)b(px,h+.152,pz,.163,.192,.189,i%2?steel:coal,a,-age*.27,age*.193)
     }
   }
   for(const q of marks(o,4.7,32)){
     l(q.x,q.y+.128,q.z,.247,.047,.089,phase<.28?plasma:violet,q.a)
     if(q.i%4===0)for(const k of sides){
       l(q.x-.184*sin(q.a)+k*.103*cos(q.a),q.y+.141,q.z-.184*cos(q.a)-k*.103*sin(q.a),.073,.067,.344,plasma,q.a+k*.652)
     }
   }
   const pulse=.574+.144*cos(phase*tau)
   b(x,y+.45,z,pulse,pulse,pulse,coal,spin,PI/4,PI/4)
   for(let i=0;i<14;i++){
     const a=i*tau/14-spin,r=pulse*.945
     l(x+r*sin(a),y+.472+.236*sin(2*a+spin),z+r*cos(a),.192,.122,.141,i%2?plasma:violet,a)
   }
 }

 function mirror(p,left){
   const y=groundHeight(map,p.x,p.z),u=1-left/5
   for(let i=0;i<14;i++){
     const a=i*tau/14+.41*u,r=1.194+.548*u
     const x=p.x+r*sin(a),z=p.z+r*cos(a)
     b(x,y+.436,z,.237,.554-.349*u,.046,steel,a,0,-.314)
     l(x,y+.463,z,.142,.391-.286*u,.059,i%2?blue:ivory,a,0,-.314)
   }
 }
 function amber(p,age){
   const u=age/14
   for(let i=0;i<8;i++){
     const a=i*tau/8+u*1.27,r=3.58-3.19*u
     const x=p.x+sin(a)*r,z=p.z+cos(a)*r
     const y=groundHeight(map,x,z)+.212+.74*sin(u*2.2)
     l(x,y,z,.118,.214,.139,0xff7392,a,PI/4,u)
     l(x,y-.114,z,.061,.073,.077,ivory,a)
   }
 }
 function ratchet(p,n){
   const y=groundHeight(map,p.x,p.z)
   for(let i=0;i<n;i++){
     const a=p.angle+PI+(i-(n-1)/2)*.321
     const dx=sin(a),dz=cos(a)
     b(p.x+dx,y+.758,p.z+dz,.086,.086,.383,brass,a)
     l(p.x+dx*.806,y+.758,p.z+dz*.806,.13,.134,.126,gold,a,PI/4)
   }
 }
 function blade(p,cut,t){
   const y=groundHeight(map,p.x,p.z)
   for(const k of sides){
     const a=cut?t*.58+(k>0?0:PI):p.angle+k*2.46
     const dx=sin(a),dz=cos(a)
     b(p.x+dx*.839,y+.437,p.z+dz*.839,.271,.088,.115,brass,a)
     l(p.x+dx*1.295,y+.441,p.z+dz*1.295,.11,.121,.819,mint,a)
     l(p.x+dx*1.739,y+.442,p.z+dz*1.739,.081,.088,.132,ivory,a)
     if(cut)for(let j=1;j<8;j++){
       const r=1.796-j*.054
       l(p.x+r*sin(a-j*.18),y+.43,p.z+r*cos(a-j*.18),.261,.061,.072,mint,a-j*.18)
     }
   }
 }
 function rails(p,v){
   const a=v.course,dx=sin(a),dz=cos(a)
   for(let j=1;j<=v.n;j++){
     const d=5*j/24,x=p.x+dx*d,z=p.z+dz*d
     if(!walkable(map,x,z,0))break
     if(j<4)continue
     for(const k of sides){
       const px=x+dz*.458*k,pz=z-dx*.458*k
       if(!walkable(map,px,pz,0))continue
       l(px,groundHeight(map,px,pz)+.13,pz,.074,.044,.147,j%4?blue:ivory,a)
     }
   }
 }

 function draw(s,time,dt,alpha=0){
   reset(metal);reset(light)
   const v=s.catalystState
   if(!v||v.floor!==s.floor||v.wave!==s.spar?.wave||v.tick!==s.tick||s.p.hp<=0||
      s.expedition?.crystal!==1||v.id!==s.expedition.catalyst)return
   if(map!==s.m){cache=new WeakMap();map=s.m}
   // Fractional motion never crosses a discrete change in the fuse queue
   // or the arming tick, even at the last interpolated sample.
   const t=s.tick+Math.min(.9999,clamp(alpha)),p=s.p
   switch(v.id){
    case 0:if(s.tick<v.until)mirror(p,v.until-t);break
    case 1:if(v.path?.length&&t-v.start<22)fuse(v,t-v.start);break
    case 2:if(t<v.until-76)amber(p,90+t-v.until);break
    case 3:if(s.tick<v.until)cloud(p,120+t-v.until);break
    case 4:if(v.left)ratchet(p,v.left);break
    case 5:if(v.cut||v.n===3)blade(p,v.cut,t);break
    case 6:if(v.n>=8)rails(p,v);break
    case 7:if(v.mines?.length&&t-v.start<360)for(const o of v.mines)mine(o,t-v.start);break
    case 8:if(v.well&&t-v.start<18)well(v.well,t-v.start);break
    case 10:if(v.bed&&s.tick<v.until)moss(v.bed,120+t-v.until);break
   }
   upload(metal);upload(light)
 }
 function release(){
   for(const mesh of [metal,light])if(mesh){mesh.removeFromParent();mesh.dispose()}
   metal=light=map=null;cache=new WeakMap()
 }
 return {draw,release}
}
