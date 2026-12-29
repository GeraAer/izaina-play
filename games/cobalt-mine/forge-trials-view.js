import * as T from './vendor/three.module.min.js'
import {boxShadow,boxFaces,stoneMaterial,luminousMaterial} from './stone.js'
import {distance} from './map.js'
import {stationRadius,waveWidth,flameWidth,lockAt,fireAt,shuttleTicks,tide,seedPod,shuttle,nextTarget} from './forge-trials.js'

const {sin,cos,PI}=Math,quarter=PI/4,turn=2*PI,both=[-1,1]
const coal=0x15152a,iron=0x36405c,nickel=0x8da7bc,brass=0xf3ae4b,copper=0xa5542f,wood=0x6a302a
const white=0xfff5c9,amber=0xffce48,red=0xff4930,green=0x72ffd3,cyan=0x68fdff,rose=0xff88ff
const palettes=[
 [0x17435f,0x188fb4,0x62edff],
 [0x134438,0x35a477,0xa1ff81],
 [0x6b2943,0xcf4429,0xffb643],
 [0x432468,0x9244d7,0xf2a7ff]
]
let fallback
// One shared pair of batches per floor, including every workbench, moving
// projectile and warning. All gameplay shapes use the simulation's clock.
export function createTrialView(scene,s,terrainCube,solid,luminousBlock){
 if(!terrainCube){
   fallback??=[boxFaces(new T.BoxGeometry()),stoneMaterial(),luminousMaterial()]
   ;[terrainCube,solid,luminousBlock]=fallback
 }
 const pen=new T.Object3D(),ink=new T.Color()
 function pool(mat,lit){
   const m=new T.InstancedMesh(terrainCube,mat,576)
   m.name=lit?'forge-trials-glow':'forge-trials-iron'
   m.boundingSphere=new T.Sphere(new T.Vector3(),40)
   m.castShadow=m.receiveShadow=!lit
   if(!lit)m.customDepthMaterial=boxShadow
   m.setColorAt(0,ink)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.instanceColor.setUsage(T.DynamicDrawUsage)
   m.count=0
   scene.add(m)
   return m
 }
 const metal=pool(solid,false),light=pool(luminousBlock,true)
 function block(m){
   return (x,y,z,w,h,d,col,roll=0,yaw=0,pitch=0)=>{
     pen.position.set(x,y,z)
     pen.rotation.set(pitch,yaw,roll,'YXZ')
     pen.scale.set(w,h,d)
     pen.updateMatrix()
     m.setMatrixAt(m.count,pen.matrix)
     m.setColorAt(m.count++,ink.setHex(col))
   }
 }
 const b=block(metal),l=block(light)
 // Idle benches fit inside ±2m and reach 4m. Include their shadow cast
 // along [11,-22,-7], even for receivers down to y=-10. No action, flash
 // or moving target is culled by this static bound.
 const boxes=new Map()
 for(const c of s.m.trials||[])boxes.set(c,new T.Box3(
    new T.Vector3(c.x-2.4,-10,c.z-7),new T.Vector3(c.x+9.4,4.5,c.z+2.4)))
 // Static parts stay in the same slots until a bench swaps, folds, changes
 // stage or scores. The hammer, flag, corona and sparks always animate.
 const slots=[];let index=0
 function ring(x,z,r,col,y=.2,n=18,start=0,part=1){
   for(let i=0;i<n*part;i++){
     const a=i*turn/n+start
     l(x+r*sin(a),y,z+r*cos(a),r*4.8/n,.052,.11,col,0,a)
   }
 }
 function flag(x,y,z,col,t){
   for(const sign of both)l(x+sign*.19,y+.1*sin(t*5),z-sign*.14,.59,.145,.17,col,sign*.64,.64)
 }
 function sparkles(x,y,z,t,col){
   for(let i=0;i<7;i++){
     const a=i*2.4+t*1.2,f=(i/7+t*.63)%1,r=.46+f*.32
     l(x+cos(a)*r,y+1.32*f,z+sin(a)*r,.085,.15,.085,i%3?col:white,f*5,a)
   }
 }
 // Portable smithy. An offset hammer pivots over the stepped anvil. A
 // split enamel shield behind it carries the quarry's own silhouette.
 function bench(c,t,p){
   const done=c.phase==='done',busy=c.phase==='active'
   const {x,z,kind:k}=c,[dark,paint,glow]=palettes[k],lit=done?green:glow
   const yaw=.64,cs=cos(yaw),sn=sin(yaw)
   // Fold away the upper rack when the miner stands behind it. Preserve
   // the lit trim and count even when fighting directly on the bench.
   const across=(p.x-x)*cs-(p.z-z)*sn,depth=(p.x-x)*sn+(p.z-z)*cs
   const folded=Math.abs(across)<1.05&&depth<.64&&depth>-2.15
   let keep=slots[index],reuse=keep&&keep.c===c&&keep.folded===folded&&keep.phase===c.phase&&keep.count===c.count&&keep.m===metal.count&&keep.l===light.count
   if(!reuse)slots[index]={c,folded,phase:c.phase,count:c.count,m:metal.count,l:light.count}
   index++
   let moving=false
   function cube(u,y,v,w,h,d,col,roll=0,shine=false){
     if(folded&&y>1.1)return
     if(reuse&&!moving){(shine?light:metal).count++;return}
     ;(shine?l:b)(x+cs*u+sn*v,y,z-sn*u+cs*v,w,h,d,col,roll,yaw)
   }
   function gem(u,y,v,w,h,d,col,roll=0){cube(u,y,v,w,h,d,col,roll,true)}
   cube(0,.17,0,1.92,.3,1.26,coal)
   cube(0,.37,0,1.69,.12,1.13,copper)
   cube(0,.62,0,1.57,.5,1.02,dark)
   cube(0,.91,0,1.96,.19,1.29,wood)
   cube(0,1.05,0,1.88,.095,1.22,brass)
   for(const sign of both){
     cube(sign*.72,.65,.49,.17,.53,.16,copper)
     cube(sign*.72,.64,.58,.093,.13,.052,brass,quarter)
     cube(sign*.74,1.49,-.46,.16,1.01,.23,iron)
     cube(sign*.74,2.01,-.46,.22,.15,.29,brass)
     gem(sign*.74,1.8,-.46,.18,.17,.27,lit)
   }
   cube(-.15,1.19,.13,.93,.17,.63,coal)
   cube(-.15,1.36,.13,.52,.27,.48,iron)
   cube(-.21,1.56,.13,1.04,.23,.6,nickel)
   cube(-.83,1.6,.13,.21,.136,.37,iron)
   gem(-.19,1.691,.13,.43,.044,.46,busy?white:lit)
   moving=true
   const strike=c.flash/18,a=done?.27:.68+.13*sin(t*3)-strike*.52
   cube(.63-.47*cos(a),1.75+.47*sin(a),.22,1.14,.114,.13,copper,-a)
   cube(.63-.86*cos(a),1.75+.86*sin(a),.22,.41,.65,.41,iron,-a)
   cube(.63-.86*cos(a),1.75+.86*sin(a),.22,.43,.22,.43,brass,-a)
   moving=false
   cube(0,2.3,-.42,1.13,1.13,.18,coal,quarter)
   cube(0,2.3,-.3,.94,.94,.13,paint,quarter)
   // Fin, split frond, furnace horns, four-point star.
   for(const sign of both){
     if(k===0){
       gem(sign*.223,2.38,-.2,.49,.19,.087,lit,sign*.48)
       gem(sign*.11,2.2,-.2,.18,.21,.09,white)
     }else if(k===1){
       for(let j=0;j<2;j++)gem(sign*.128,2.22+j*.208,-.2,.28,.11,.092,lit,sign*.56)
     }else if(k===2){
       gem(sign*.236,2.37,-.2,.13,.39,.09,lit,-sign*.44)
       gem(sign*.11,2.16,-.2,.24,.14,.09,white,-sign*.45)
     }else gem(0,2.33,-.2,.125,.78,.1,lit,sign*quarter)
   }
   gem(0,2.31,-.144,.18,k===1?.55:.18,.07,white,k===1?0:quarter)
   for(let i=0;i<c.goal;i++)gem((i-(c.goal-1)/2)*.232,.63,.53,.13,.24,.074,i<c.count?white:busy?iron:lit)
   if(done)return
   if(!busy){
     ring(x,z,stationRadius,distance(p,c)<stationRadius?white:lit,.18,20,t*.28)
     flag(x,3.47,z,white,t)
   }
   if(!folded&&(!busy||strike))sparkles(x,1.13,z,t,lit)
 }
 function wave(c,r,t,f){
   const {z,dir}=tide(r,c,f),moving=f>=18
   for(const sign of both)l(r.x,.21,z+sign*waveWidth,21,.073,.09,moving?cyan:amber)
   // Dark ledge, turquoise undertow and white crests separated into
   // offset sheets. The foam curls down in the direction of travel.
   for(let j=0;j<35;j++){
     const x=r.x+(j-17)*.6,n=sin(j*.84-t*9),h=.46+.11*n+.095*cos(j*2.1+t*6)
     b(x,h*.5+.15,z,.592,h,.81,0x165781,0,0,-dir*.31)
     l(x,.3,z+dir*.46,.58,.16,.24,0x1ecae5)
     l(x,h+.17,z+dir*.15,.59,.145,.36,j%3?cyan:white,0,0,-dir*.32)
     if(j%2)l(x+.074*n,h+.42,z+dir*(.24+n*.24),.115,.158,.14,white,t+n)
   }
   for(let j=-3;j<=3;j++)for(const side of both){
     l(r.x+3*j+side*.21,.235,z+dir*1.17,.14,.09,.67,moving?white:amber,0,-dir*side*.72)
   }
 }
 function fern(c,r,t,f){
   const {x,z}=seedPod(r,c,f),y=1.14+.14*sin(t*7)
   ring(x,z,.94,0x90ff75,.23,12,t)
   for(let i=1;i<=9;i++){
     const p=seedPod(r,c,Math.max(0,f-i*1.38)),size=.31-i*.025
     l(p.x,y-.035*i,p.z,size,size,size,i%2?green:white,t*3+i)
   }
   b(x,y,z,.89,.89,.89,0x125e50,quarter,t*3)
   l(x,y,z,.76,.76,.76,0xb4ff46,0,-t*3)
   for(let j=0;j<5;j++){
     const a=t*4+j*turn/5
     b(x+.64*sin(a),y+.19,z+.64*cos(a),.29,.21,.78,0x32a85e,.4,a,-.47)
     l(x+.94*sin(a),y+.42,z+.94*cos(a),.15,.19,.31,0x92ff8a,.4,a,-.61)
   }
   l(x,y+.58,z,.37,.43,.37,white,quarter,t*3)
   flag(x,2.36,z,white,t)
 }
 function furnace(c,r,t,f){
   const {source:a,end:e,target:o}=c,locked=c.frame>=lockAt,hot=f>=fireAt
   const color=locked?red:c.aligned?green:amber
   const angle=Math.atan2(e.x-a.x,e.z-a.z),d=distance(e,a)
   const x=(e.x+a.x)*.5,z=(e.z+a.z)*.5
   // The strip borders and molten core share the exact locked ray.
   for(const side of both){
     l(x+side*flameWidth*cos(angle),.24,z-side*flameWidth*sin(angle),.11,.075,d,color,0,angle)
     b(a.x+side*.59,2.3,a.z,.27,1.19,.46,brass,-side*.52)
     l(a.x+side*.91,2.88,a.z,.22,.42,.39,white,-side*.31)
   }
   b(a.x,1.96,a.z,1.41,.82,.9,iron)
   l(a.x,2.16,a.z+.53,.69,.69,.56,color,quarter)
   l(x,.26,z,hot?1.65:.135,hot?.55:.074,Math.max(.1,d),hot?amber:color,0,angle)
   for(let j=0;j<22;j++){
     const u=(j/22+t*.61)%1,h=hot?1.46+.44*sin(58*u):.1
     l(a.x+(e.x-a.x)*u,.35+h*.5,a.z+(e.z-a.z)*u,hot?.67:.29,h,.28,hot?white:color,quarter,angle)
   }
   ring(o.x,o.z,flameWidth,white,.27)
   ring(o.x,o.z,1.42,color,.24,32,0,1-f/fireAt)
   b(o.x,.21,o.z,1.27,.24,.93,coal)
   b(o.x,.48,o.z,.71,.49,.61,copper)
   b(o.x,.78,o.z,1.57,.31,.74,brass)
   l(o.x,.94,o.z,1.32,.099,.62,c.aligned?green:white)
   for(const side of both)l(o.x+side*.58,1.24,o.z,.14,.63,.37,amber,-side*.43)
   if(!locked)flag(o.x,2.09,o.z,c.aligned?green:white,t)
   if(c.aligned)sparkles(o.x,.82,o.z,t,amber)
 }
 function loom(c,r,t,f){
   const a=c.first,e=c.last,launched=c.launch!=null
   const angle=Math.atan2(e.x-a.x,e.z-a.z),d=distance(a,e)
   for(let j=0;j<24;j++){
     const u=j/24+.021
     for(const sign of both){
       const v=sign*.176*sin(26*u-t*7)
       l(a.x+u*(e.x-a.x)+v*cos(angle),.53+.15*sign*cos(26*u-t*7),a.z+u*(e.z-a.z)-v*sin(angle),
         .084,.093,d/22,sign===1?rose:0x8052e4,0,angle)
     }
   }
   for(const o of [a,e]){
     const live=o===c.target,{x,z}=o,y=1.23+.14*sin(t*4),col=live?white:0x9e5bdb
     b(x,.22,z,1.03,.29,1.03,coal,0,quarter)
     b(x,.41,z,.85,.115,.85,brass,0,quarter)
     if(launched&&o===a)continue
     b(x,y,z,.82,.82,.66,0x592886,quarter,.64)
     for(let j=0;j<4;j++){
       const u=j*PI/2+t*1.75
       l(x+.57*cos(u)*.8,y+.57*sin(u),z-.57*cos(u)*.6,.59,.176,.195,col,u,.64)
     }
     l(x,y,z,.63,.63,.84,live?rose:0x9e5bdb,quarter,.64)
     if(live){
       flag(x,2.67,z,white,t)
       ring(x,z,.94,rose,.22,18,-t)
       ring(x,z,1.24,white,.21,28,0,1-(f-(c.launch||0))/shuttleTicks)
     }
   }
   if(!launched)return
   const o=shuttle(c,f)
   ring(o.x,o.z,.94,red,.21,12,t)
   b(o.x,.86,o.z,.63,.63,1.51,copper,t*8,angle)
   l(o.x,.86,o.z,.72,.72,.8,red,t*8,angle)
   l(o.x+.89*sin(angle),.86,o.z+.89*cos(angle),.29,.26,.57,white,t*8,angle)
 }
 const actions=[wave,fern,furnace,loom]
 function draw(s,time,dt,alpha=1,view){
   index=0
   metal.count=light.count=0
   for(const c of s.m.trials||[]){
     if(c.phase!=='active'&&distance(s.p,c)>26)continue
     if(view&&!c.flash&&c.phase!=='active'&&boxes.has(c)&&!view.intersectsBox(boxes.get(c)))continue
     bench(c,time,s.p)
     if(c.phase==='active'){
       const r=s.m.rooms[c.room],f=Math.max(0,c.frame+alpha-1)
       if(!c.resolved||c.kind===2)actions[c.kind](c,r,time,f)
       else{
         const target=nextTarget(c,r)
         if(target){
           const {x,z}=target,col=palettes[c.kind][2],remaining=(c.period-f)/c.period
           ring(x,z,.92,col,.28,24,-time,remaining)
           for(let i=0;i<6;i++){
             const a=i*turn/6+time,r=.75*remaining+.13
             l(x+r*cos(a),.68+.24*sin(time*3+i),z+r*sin(a),.13,.24,.13,col,quarter,a)
           }
         }
       }
     }
     if(c.flash){
       const progress=1-c.flash/18,o=c.contact
       ring(o.x,o.z,.4+progress*1.82,c.won?white:red,.22+progress*.58,20,time)
       sparkles(o.x,.51,o.z,time,c.won?green:red)
     }
   }
   slots.length=index
   for(const m of [metal,light]){
     m.visible=m.count>0
     if(!m.visible)continue
     m.boundingSphere.center.set(s.p.x,0,s.p.z)
     for(const attr of [m.instanceMatrix,m.instanceColor]){
       attr.clearUpdateRanges()
       attr.addUpdateRange(0,m.count*attr.itemSize)
       attr.needsUpdate=true
     }
   }
 }
 return {draw,release(){for(const m of [metal,light]){m.removeFromParent();m.dispose()}}}
}
