import * as T from './vendor/three.module.min.js'
import {boxShadow} from './stone.js'
import {distance} from './map.js'
import {weaponModel} from './weapon-view.js'

const {PI,sin,cos,min,max,atan2,hypot}=Math
const pair=[-1,1],tau=2*PI,tilt=PI/4
const ink=0x191432,iris=0x433072,violet=0x824bb6,orchid=0xcd72fe,blush=0xff9cdc
const pearl=0xfff2d8,flame=0xff6750,scarlet=0xff3248,honey=0xffcb5a,gold=0xb26b3f
const jade=0x54ffd4,ice=0xb7ffff,slate=0x39324a
const clamp=x=>min(1,max(0,x))

// One material pair for the whole encounter. Every wing, feeler, cheek
// plate, warning strip and shard is part of the same two instance streams.
export function createRevenantView(scene,s,cube,solid,glow){
 const q=s.m.revenant,borrowed=weaponModel(q.weapon),prize=weaponModel(q.id)
 const mat=()=>new T.Matrix4()
 const world=mat(),root=mat(),wing=mat(),head=mat(),pivot=mat(),hand=mat(),piece=mat()
 const turn=new T.Euler(),scale=new T.Vector3(),colors=new Map()
 function layer(material,n,name){
   const m=new T.InstancedMesh(cube,material,n)
   m.setColorAt(0,new T.Color())
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.instanceColor.setUsage(T.DynamicDrawUsage)
   m.count=0;m.visible=false;m.frustumCulled=false
   m.name='Revenant / '+name
   scene.add(m)
   return m
 }
 const shell=layer(solid,352,'silk and enamel'),fire=layer(glow,448,'lamp and warnings')
 shell.castShadow=shell.receiveShadow=true;shell.customDepthMaterial=boxShadow
 function pose(out,parent,x,y,z,yaw=0,roll=0,pitch=0){
   out.makeRotationFromEuler(turn.set(pitch,yaw,roll,'YXZ')).setPosition(x,y,z)
   if(parent!==world)out.premultiply(parent)
   return out
 }
 function block(mesh,m,x,y,z,w,h,d,c,a,r,p){
   if(!colors.has(c))colors.set(c,new T.Color(c))
   pose(piece,m,x,y,z,a,r,p).scale(scale.set(w,h,d))
   mesh.setColorAt(mesh.count,colors.get(c))
   mesh.setMatrixAt(mesh.count++,piece)
 }
 function b(m,x,y,z,w,h,d,c,a,r,p){block(shell,m,x,y,z,w,h,d,c,a,r,p)}
 function l(m,x,y,z,w,h,d,c,a,r,p){block(fire,m,x,y,z,w,h,d,c,a,r,p)}
 function ray(m,x,y,z,X,Y,Z,w,c){
   const dx=X-x,dy=Y-y,dz=Z-z
   l(m,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,w,w,hypot(dx,dy,dz),c,atan2(dx,dz),0,-atan2(dy,hypot(dx,dz)))
 }
 function rim(o,r,n,c,spin=0,w=.076,k=.89,y=.138){
   for(let i=0;i<n;i++){
     const a=spin+tau*i/n
     l(world,o.x+r*sin(a),y,o.z+r*cos(a),tau*r*k/n,.045,w,c,a)
   }
 }
 function arm(model,x,y,z,yaw,roll,pitch,size){
   pose(hand,world,x,y,z,yaw,roll,pitch).scale(scale.setScalar(size))
   for(const [u,v,g,w,h,d,c,lit,r,p,a] of model.preview){
     block(lit?fire:shell,hand,u,v,g,w,h,d,c,a,r,p)
   }
 }
 function flamelet(m,x,y,z,t,c){
   const h=.055*sin(6*t)
   l(m,x,y+h,z,.3,.42,.3,c,t,tilt)
   l(m,x,y+.18+h,z,.16,.42,.16,pearl,t+.6,-.22)
   l(m,x+.075*sin(t*3),y+.476+2*h,z,.11,.22,.11,c,t,.33)
 }
 // The breakaway lamp has an eight-sided foot, an open lattice, a split
 // roof and two pendulums. The ingame weapon itself replaces the flame.
 function lamp(t,drop,dormant,u){
   const c=drop?honey:orchid
   pose(root,world,q.x,0,q.z,.646)
   for(const a of [0,tilt]){
     b(root,0,.18,0,1.07,.24,1.07,ink,a)
     b(root,0,.34,0,.92,.09,.92,gold,a)
     l(root,0,.394,0,.84,.047,.84,c,a)
   }
   if(!dormant&&!drop)return
   rim(q,q.r,28,c,t*.6,.095)
   for(const j of pair){
     const a=t*1.07+j*PI/2
     l(root,1.52*sin(a),.22,1.52*cos(a),.18,.18,.18,pearl,a,tilt)
   }
   if(drop){
     const a=1.09+t*1.36,d=.29*prize.focus
     arm(prize,q.x-d*sin(a),1.46+.5*sin(u*PI)+.12*sin(t*3.8),q.z-d*cos(a),a,.33,-.47,.85)
     for(let i=0;i<17;i++){
       const v=(t*.91+i/17)%1,a=i*2.39+.62*t,r=1.09-.64*v
       l(root,r*sin(a),.48+2.26*v,r*cos(a),.047,.18,.048,i%3?honey:pearl,a,.23)
     }
     // Three circles unravel into sparks over the severed spindle.
     if(u<1)for(let i=0;i<28;i++){
       const a=i*2.4,r=(1+i%5*.27)*u
       l(world,q.core.x+r*sin(a),.22+1.63*(1-u)+sin(PI*u)*1.25,q.core.z+r*cos(a),.1,.18,.11,i%2?orchid:pearl,a,u*5)
     }
     return
   }
   for(const j of pair){
     b(root,.39*j,.81,0,.115,.96,.17,iris,0,.17*j)
     b(root,.51*j,1.58,0,.118,.74,.14,gold,0,-.12*j)
     b(root,.55*j,1.98,0,.32,.14,.64,iris,0,j*.23)
     l(root,.415*j,1.5,.072,.044,.63,.045,blush,0,-.12*j)
     pose(pivot,root,.659*j,1.95,0,0,.13*j*sin(t*2.78+j))
     b(pivot,0,-.27,0,.045,.54,.046,gold)
     l(pivot,0,-.57,0,.155,.155,.155,honey,t,tilt)
   }
   b(root,0,1.188,0,.86,.14,.65,slate)
   b(root,0,1.94,0,.952,.184,.837,ink)
   b(root,0,2.11,0,.632,.165,.543,violet,tilt)
   l(root,0,2.31,0,.226,.226,.225,pearl,t,tilt)
   flamelet(root,0,.77,.24,t,blush)
   // A miniature pair of resting wings flanks the stolen weapon's gem.
   for(const j of pair)for(let i=0;i<3;i++)
     b(root,j*(.22+i*.055),1.54-i*.06,.12,.31,.14,.12,i===1?blush:violet,0,.65*j)
   l(root,0,1.56,.28,.243,.243,.21,prize.color,0,tilt)
   for(let i=0;i<9;i++){
     const a=t+i*2.4,f=(i/9+.51*t)%1
     l(root,(.67+.24*f)*sin(a),.28+2.6*f,(.67+.24*f)*cos(a),.063,.123,.065,i%3?orchid:ice,a,.44)
   }
 }
 // Sweeping upper wings carry inset eye spots. Two smaller pairs trail
 // below, folding around the glass thorax when the lamp is exposed.
 function wings(j,t,aim,open,flash,c){
   const beat=sin(t*6.8+j*.12)*.15+.05*sin(t*11)
   pose(wing,root,.316*j,.16,-.16,j*(.13+beat+.17*aim+.8*open),j*(.46+.28*aim-.67*open+beat*.55),.1)
   const enamel=flash?pearl:iris
   b(wing,.76*j,0,0,1.64,.54,.19,ink)
   b(wing,1.13*j,.237,0,1.12,.327,.16,enamel,0,.1*j)
   b(wing,1.573*j,.38,0,.599,.243,.18,gold,0,.28*j)
   b(wing,1.844*j,.507,0,.341,.171,.16,pearl,0,.36*j)
   b(wing,.66*j,.216,.1,1.28,.104,.102,violet,0,.12*j)
   l(wing,.672*j,.254,.16,1.36,.056,.06,orchid,0,.119*j)
   for(let i=0;i<5;i++){
     const x=j*(.3+i*.293),h=.51+.16*sin(i*.89)
     b(wing,x,-.127,0,.278,h,.152,i%2?enamel:violet,0,-.19*j)
     l(wing,x,-.139-h*.46,.066,.182,.094,.084,i===4?honey:blush,0,-.24*j)
     b(wing,x,-.055,.104,.042,h*.62,.052,ink,0,-.21*j)
   }
   for(const [r,z,tint,lit] of [[.624,.148,gold],[.539,.173,ink],[.366,.201,c,true],[.243,.227,ink],[.104,.264,pearl,true]]){
     block(lit?fire:shell,wing,j*1.2,.01,z,r,r,.064,tint,0,tilt)
   }
   pose(wing,root,.303*j,-.134,-.184,j*(.31-beat+.35*open),j*(-.48+beat-.32*open),-.15)
   b(wing,.642*j,0,0,1.18,.375,.151,ink)
   for(let i=0;i<3;i++){
     b(wing,(.42+.289*i)*j,-.04,.05,.318,.578-.094*i,.148,i===1?violet:enamel,0,-.38*j)
     l(wing,(.44+.277*i)*j,-.21+.04*i,.131,.123,.125,.062,i===1?honey:orchid,0,tilt)
   }
   b(wing,1.287*j,-.15,.014,.617,.136,.131,gold,0,-.31*j)
   l(wing,1.62*j,-.24,.09,.231,.12,.1,blush,0,-.4*j)
   for(let i=0;i<6;i++){
     const x=j*(.452+.091*i+.098*sin(i*.74+t*3))
     b(root,x,-.38-i*.176,-.24+.103*cos(t*3.5+i*.45),.29-i*.029,.224,.117,i>3?gold:violet,0,.39*j)
   }
 }
 function moth(s,e,t,u){
   const rise=q.phase==='rise'?1-u:0,open=q.phase==='open'?min(1,u*6,(1-u)*8):0
   const aim=q.phase==='aim'?u:0,call=q.phase==='ring'?u:0,strike=e.strike/12
   const y=1.79+.118*sin(t*4)-open*.48-rise*.8+aim*.25+call*.43
   const a=e.angle,flash=e.flash>=3
   const c=flash?pearl:open?jade:aim||call?scarlet:borrowed.color
   // The mask stays on the tilted suspension rack. The copied weapon
   // swivels freely beneath it so the wings never vanish edge-on.
   const yaw=.646+.43*sin(a-.646)
   pose(root,world,e.x,y,e.z,yaw,.063*sin(t*3.1),-.53+.28*open-.21*aim+.29*strike)
   root.scale(scale.setScalar(1-rise*.68))
   for(const j of pair)wings(j,t,aim+call,open,flash,c)
   // A glass abdomen held in gold ribs, with the heart peeking through.
   b(root,0,0,-.081,.733,1.21,.585,flash?pearl:ink)
   b(root,0,-.52,0,.624,.255,.51,iris)
   b(root,0,-.708,0,.44,.212,.38,gold)
   l(root,0,-.882,0,.233,.278,.224,c,t,tilt)
   for(const j of pair){
     for(let i=0;i<3;i++)b(root,(.34+.15*open)*j,.16-.24*i,.18,.151,.193,.375,i===1?iris:gold,0,.18*j)
     b(root,.504*j,.147,.259,.201,.484,.251,gold,0,.8*j)
     b(root,.678*j,.056,.454,.144,.227,.533,ink,0,.17*j,.19)
     l(root,.623*j,.12,.766,.127,.219,.314,c,0,.41*j,-.38)
   }
   l(root,0,-.144,.345,.378+.19*open,.378+.19*open,.31,c,0,tilt)
   l(root,0,-.143,.513,.184,.184,.081,pearl,0,tilt)
   // Forked feelers, an ivory death mask and a downward brass mandible.
   pose(head,root,0,.61,.226,0,.083*sin(t*3),-.203-.26*aim+.4*open)
   b(head,0,0,0,.816,.584,.643,ink)
   b(head,0,.2,.146,.775,.217,.526,pearl)
   b(head,0,.051,.366,.197,.367,.204,pearl)
   b(head,0,-.184,.34,.166,.197,.28,gold,0,0,.42)
   l(head,0,.26,.42,.162,.166,.082,c,0,tilt)
   for(const j of pair){
     b(head,.302*j,-.103,.298,.217,.453,.209,pearl,0,-.231*j)
     b(head,.246*j,.018,.418,.311,.192,.113,ink,0,.223*j)
     l(head,.271*j,.015,.483,.207,.092,.049,flash?flame:blush,0,.223*j)
     pose(pivot,head,.27*j,.25,.028,0,j*(-.44+.099*sin(4*t+j)),-.29)
     b(pivot,0,.302,0,.099,.657,.111,gold)
     b(pivot,.1*j,.688,.012,.352,.082,.082,pearl,0,.41*j)
     l(pivot,.256*j,.758,0,.117,.118,.124,orchid,t,tilt)
   }
   const size=.74-.22*open
   const x=e.x+.78*cos(yaw)+.43*sin(yaw),z=e.z-.78*sin(yaw)+.43*cos(yaw)
   arm(borrowed,x,y-.48,z,a-.34*(1-aim),1.12-.9*aim,-.14-.33*aim+.43*strike,size)
 }
 function signals(e,u,t){
   const ring=q.phase==='ring',aim=q.phase==='aim',impact=e.strike/12
   const c=u>.78?flame:scarlet
   if(aim||impact&&q.last==='lanes'){
     for(const line of q.lanes){
       const {a,d,r}=line
       pose(pivot,world,line.x,.171,line.z,a)
       if(aim){
         for(const j of pair)l(pivot,r*j,0,d*.5,.078,.054,d,c)
         for(let k=1;k<=6;k++){
           const z=k*d/6
           l(pivot,0,.03,z,r*1.93,.048,k===6?.122:.05,k<=u*6?flame:c)
         }
         l(pivot,0,.067,d*u,r*2,.068,.12,pearl)
       }else{
         const width=.058+impact*.185
         l(pivot,0,.56,d*.5,width,width,d,borrowed.color)
         l(pivot,0,.58,d*.5,width*.42,width*1.15,d,pearl)
         for(const j of pair)l(pivot,r*j,.18*impact,d*.5,.085,.23*impact,d,flame)
       }
     }
   }else if(ring||impact&&q.last==='ring'){
     const safe=q.safe
     rim(e,safe,32,jade,t,.116,.953)
     if(ring){
       rim(e,8.15,69,c,-t*.26,.081,.74)
       const r=safe+(8.15-safe)*(1-u)
       rim(e,r,45,c,-t,.138,1.02,.19)
       for(let i=0;i<16;i++){
         const a=t*.32+tau*i/16
         pose(pivot,world,e.x+r*sin(a),.243,e.z+r*cos(a),a)
         for(const j of pair)l(pivot,.12*j,0,.14,.073,.082,.344,flame,.72*j)
       }
     }else{
       rim(e,safe+(1-impact)*5.45,51,blush,t,.186,.88,.263)
       rim(e,safe+.14,28,pearl,-t,.097,.868,.75*impact)
     }
   }else if(q.phase==='open'){
     rim(e,1.36,21,jade,-t*2,.12,.78)
     for(let i=0;i<9;i++){
       const a=i*2.4+t,f=(t+i/9)%1
       l(world,e.x+1.22*sin(a),.29+f*1.63,e.z+1.22*cos(a),.075,.175,.077,jade,a,tilt)
     }
   }
 }
 function draw(s,t,dt,alpha=1){
   const drop=q.phase==='drop',dormant=q.phase==='idle'||q.phase==='away'
   if(q.phase==='claimed'||q.phase==='found'||distance(q,s.p)>25){
     shell.visible=fire.visible=false
     return
   }
   shell.count=fire.count=0
   const u=q.duration?clamp(1-(q.left+1-alpha)/q.duration):1
   lamp(t,drop,dormant,u)
   const e=s.foes[q.foe]
   if(e?.hp>0){
     for(let i=0;i<12;i++){
       const f=i/12,g=(i+1)/12
       ray(world,q.x-3.2*f,.48+.22*sin(PI*f+t*2),q.z,q.x-3.2*g,.48+.22*sin(PI*g+t*2),q.z,.047,i%3?iris:blush)
     }
     signals(e,u,t)
     moth(s,e,t,u)
   }
   for(const m of [shell,fire]){
     m.visible=!!m.count
     m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
   }
 }
 function release(){
   for(const m of [shell,fire]){m.removeFromParent();m.dispose()}
   colors.clear()
 }
 return {draw,release}
}
