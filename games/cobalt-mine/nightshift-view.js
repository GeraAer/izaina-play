import * as T from './vendor/three.module.min.js'
import {boxFaces,boxShadow,luminousMaterial,stoneMaterial} from './stone.js'
import {distance} from './map.js'
import {benchRadius,padRadius,reflection,signal,study,opening} from './nightshift.js'

const {sin,cos,PI}=Math,sides=[-1,1],q=PI/4
const coal=0x171629,steel=0x566484,brass=0xe79937,oak=0x883f2e,cream=0xffefab
const amber=0xffb840,red=0xff4127,ice=0x62eaff,green=0x70ffc4,lilac=0xe698ff,purple=0x722fa1
let defaults
// Two shared draw calls. Coordinates are local to the bench in metres.
export function createNightView(scene,s,cube,solid,glow){
 const c=s.m.night
 if(!cube){
   defaults??=[boxFaces(new T.BoxGeometry()),stoneMaterial(),luminousMaterial()]
   ;[cube,solid,glow]=defaults
 }
 const pen=new T.Object3D(),ink=new T.Color()
 function layer(mat,lit){
   const m=new T.InstancedMesh(cube,mat,320)
   m.name=lit?'night-light':'night-copper'
   m.position.set(c.x,0,c.z)
   m.boundingSphere=new T.Sphere(new T.Vector3(),10)
   m.castShadow=m.receiveShadow=!lit
   if(!lit)m.customDepthMaterial=boxShadow
   m.setColorAt(0,ink)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.instanceColor.setUsage(T.DynamicDrawUsage)
   scene.add(m)
   return m
 }
 const body=layer(solid,false),shine=layer(glow,true)
 const box=m=>(x,y,z,w,h,d,col,roll=0,yaw=0,pitch=0)=>{
   pen.position.set(x,y,z)
   pen.rotation.set(pitch,yaw,roll,'YXZ')
   pen.scale.set(w,h,d)
   pen.updateMatrix()
   m.setMatrixAt(m.count,pen.matrix)
   m.setColorAt(m.count++,ink.setHex(col))
 }
 const b=box(body),l=box(shine)
 function ring(x,z,r,col,spin=0,y=.18,n=24){
   for(let i=0;i<n;i++){
     const a=i*2*PI/n+spin
     l(x+sin(a)*r,y,z+cos(a)*r,4.9*r/n,.057,.108,col,0,a)
   }
 }
 function wheel(x,y,z,r,col,spin,draw=l,n=16){
   for(let i=0;i<n;i++){
     const a=i*2*PI/n+spin
     draw(x+r*cos(a),y+r*sin(a),z,.14,r*6/n,.16,col,a)
   }
 }
 function base(x,z,w,col){
   b(x,.1,z,w,.14,w,coal,q)
   b(x,.2,z,w*.85,.095,w*.85,col,q)
   b(x,.265,z,w*.64,.05,w*.64,coal,q)
 }
 // Amber counting machine. Each tooth on the rack fills one knock at
 // a time. Fixed white bars on the lids distinguish the three lanterns.
 function lamps(t,done){
   base(0,0,1.86,brass)
   for(const side of sides){
     b(side*.74,1,0,.19,1.86,.42,oak)
     b(side*.74,1.95,0,.28,.21,.53,brass)
     b(side*.69,.75,.02,.21,1.31,.29,steel,side*.47)
   }
   b(0,1.95,0,1.54,.19,.38,coal)
   wheel(0,1.43,.22,.65,brass,t*.27,b,12)
   for(let i=0;i<4;i++)b(0,1.43,.22,.088,1.25,.132,oak,i*q+t*.27)
   l(0,1.43,.37,.52,.52,.18,done?green:cream,q)
   b(0,2.33,0,2.16,.52,.36,coal)
   for(let j=-2;j<=2;j++)l(.39*j,2.34,.21,.21,.29,.1,c.count>j+2?green:steel)
   for(let i=0;i<3;i++){
     const x=c.pads[i].x-c.x,z=c.pads[i].z-c.z
     const hot=signal(c)===i||c.last===i&&c.flash
     const col=done?green:hot?cream:[amber,ice,lilac][i]
     base(x,z,1.11,brass)
     const h=hot?1.55:.8
     b(x,.49,z,.37,.56,.36,oak)
     l(x,h,z,.71,.74,.71,col)
     for(const a of sides){
       b(x,h+a*.42,z,.95,.13,.95,coal)
       b(x,h+a*.52,z,.71,.11,.71,brass)
       for(const v of sides)b(x+a*.36,h,z+v*.36,.083,.85,.083,oak)
     }
     for(let j=0;j<=i;j++)l(x+.26*(j-i/2),h+.91,z,.14,.48,.18,cream,0,.58)
     if(hot||c.phase==='repeat')ring(x,z,padRadius,col,t*.4,.19,16)
     if(hot)for(let j=0;j<8;j++){
       const a=j*q+t
       l(x+cos(a)*.73,h,z+sin(a)*.73,.095,1.93,.095,col)
     }
   }
 }
 function miner(x,z,warm,t){
   for(const a of sides){
     b(x+a*.17,.27,z,.25,.49,.3,steel)
     b(x+a*.17,.11,z+.04,.29,.19,.41,coal)
   }
   const h=.81+.039*sin(t*5+x)
   b(x,h,z,.63,.74,.45,0x167b89)
   b(x,h+.29,z,.72,.17,.56,0xe34139)
   b(x-.24,h+.14,z+.26,.13,.38,.07,0xfb4538,-.28)
   b(x,h+.66,z,.67,.58,.63,0xfba268)
   b(x,h+.74,z-.19,.7,.47,.44,oak)
   for(const a of sides){
     b(x+a*.155,h+.65,z+.315,.08,.12,.06,coal)
     b(x+a*.39,h+.06,z+.12,.19,.42,.29,0x247983,-a*.27)
     b(x+a*.39,h,z+.38,.18,.19,.21,0xffb279)
   }
   b(x,h+.93,z,.89,.13,.8,oak)
   b(x,h+1.04,z,.74,.18,.67,brass)
   l(x,h+1.01,z+.36,.21,.2,.09,cream,q)
   b(x,h,z+.46,.63,.37,.36,oak)
   b(x,h+.17,z+.46,.69,.09,.42,warm?amber:steel)
   b(x,h,z+.47,.093,.41,.39,cream)
   if(warm){
     ring(x,z,.86,amber,t)
     for(let j=0;j<9;j++){
       const u=(j/9+t*.77)%1
       l(x+.22*sin(13*u),h+.27+u*2,z+.65,.18,.22,.18,0xfffdea,u*4)
     }
   }
 }
 function mirror(t,alpha,done){
   base(0,0,1.86,purple)
   wheel(0,1.57,0,1.18,purple,t*.18,b,12)
   wheel(0,1.57,.09,1.06,lilac,-t*.51)
   for(let j=0;j<6;j++){
     const a=j*PI/3+t*.18
     l(1.34*cos(a),1.57+1.34*sin(a),0,.35,.35,.27,ice,a+q)
   }
   b(0,1.57,0,1.32,1.32,.2,coal,q)
   l(0,1.57,.17,.54,.54,.53,done?green:lilac,q,t)
   for(let j=0;j<3;j++){
     if(!done){
       const pad=c.pads[j]
       for(let k=0;k<=j;k++)l(pad.x-c.x+.27*(k-j/2),.21,pad.z-c.z+.84,.13,.09,.46,cream,0,.58)
     }
     if(done&&j!==c.warm)continue
     const p=c.slots?reflection(c,j,alpha):c.pads[j]
     const x=p.x-c.x,z=p.z-c.z
     if(c.phase==='choose')ring(x,z,padRadius,lilac,t*.2,.2,16)
     if(c.phase==='idle'){
       b(x,.72,z,.76,1.16,.77,purple,q,t)
       l(x,1.19,z,.44,.44,.44,lilac,q,t)
     }else miner(x,z,done||c.phase==='mirror'&&c.age<study&&j===c.warm,t)
   }
 }
 function bell(t,done){
   const open=c.phase==='open',shade=open||done?green:c.mark?red:amber
   // Split uprights, sliding clapper and three bronze links that break
   // away as the three tolls release the foreman's helmet.
   for(const a of sides){
     base(a*1.12,0,.84,brass)
     b(a*1.04,1.55,0,.27,2.9,.39,oak,a*.063)
     for(let j=0;j<3;j++)b(a*1.06,j+.73,0,.37,.16,.48,brass)
   }
   b(0,3,0,2.94,.25,.44,coal)
   for(let i=-1;i<=1;i++)l(.48*i,3.02,.25,.27,.26,.14,c.count>i+1?green:shade,q)
   const u=c.flash/23,swing=.28*u*sin(u*10)
   for(const [height,w,h,col] of [[.21,.37,.48,steel],[.52,.94,.29,brass],[.95,1.32,.62,oak],[1.27,1.48,.14,shade],[1.44,1.77,.22,brass],[1.59,1.86,.09,coal],[1.81,.46,.43,shade]]){
     const x=height*sin(swing),y=2.92-height*cos(swing)
     for(let j=0;j<2;j++)(col===shade?l:b)(x,y,0,w,h,w*.45,col,swing,j*PI/2)
   }
   for(let j=c.count;j<3;j++)for(let k=0;k<6;k++){
     const f=k/5
     b((j-1)*(.28+.56*f),1.82-f*1.44,.63,.19,.33,.13,k%2?steel:coal,(j-1)*.35,k%2?q:0)
   }
   if(done)miner(-1.96,.75,true,t)
   if(open)ring(0,0,benchRadius*(1-c.age/opening),green,t,.34)
   if(c.flash)ring(0,0,1+4*(1-u),cream,t,.35+u*.6)
   if(!c.mark)return
   const {x,z,r,inner,delay}=c.mark,dx=x-c.x,dz=z-c.z,f=c.age/delay
   ring(dx,dz,r,red,t*.22,.18,36)
   if(inner)ring(dx,dz,inner,green,-t*.46)
   ring(dx,dz,inner+.01+(r-inner)*(1-f),amber,-t,.23,32)
   for(let j=0;j<18;j++){
     const a=j*PI/9,h=.14+f*f*.92,d=inner+(r-inner)*(.23+.29*(j%3))
     l(dx+sin(a)*d,h*.5+.12,dz+cos(a)*d,.14,h,.14,red,0,a)
   }
 }
 function draw(s,t,dt,alpha=1){
   body.visible=shine.visible=distance(s.p,c)<32
   if(!body.visible)return
   body.count=shine.count=0
   const done=c.phase==='done'
   if(s.floor===3)lamps(t,done)
   else if(s.floor===4)mirror(t,alpha,done)
   else bell(t,done)
   if(!done&&!c.mark){
     const color=c.phase==='open'?green:cream
     ring(0,0,benchRadius,color,t*.25)
     if(c.phase==='idle'||c.phase==='rest')for(const a of sides)
       l(a*.22,3.62+.16*sin(t*4),0,.62,.16,.21,color,a*.72)
   }
   for(const m of [body,shine])for(const attr of [m.instanceMatrix,m.instanceColor]){
     attr.clearUpdateRanges()
     attr.addUpdateRange(0,m.count*attr.itemSize)
     attr.needsUpdate=true
   }
 }
 return {draw,release(){for(const m of [body,shine]){m.removeFromParent();m.dispose()}}}
}
