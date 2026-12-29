import * as T from './vendor/three.module.min.js'
import {weapons} from './weapons.js'
import {groundHeight} from './map.js'

const {sin,cos,PI}=Math,TWO=2*PI
const white=0xffffcf,aqua=0x6bf9ff,ice=0xa2edff,blue=0x328dee,ink=0x292046
const gold=0xffb23d,ember=0xff5420,rose=0xff316a,lilac=0x9e7fff,green=0x63ff9a
const twin=[-1,1]
// Instances live only for the duration of an art. The stage owns the shared
// terrain cube and luminous shader. No texture, clock or RNG in simulation.
export function createDisciplineView(scene,cube,luminous){
 let mesh
 const pen=new T.Object3D(),inkwell=new T.Color(),cap=400
 function box(x,y,z,w,h,d,col,a=0,roll=0,pitch=0){
   if(mesh.count>=cap)return
   pen.position.set(x,y,z);pen.scale.set(w,h,d)
   pen.rotation.set(pitch,a,roll,'YXZ');pen.updateMatrix()
   mesh.setMatrixAt(mesh.count,pen.matrix)
   mesh.setColorAt(mesh.count++,inkwell.setHex(col))
 }
 function orbit(x,y,z,r,spin,col,n=16){
   for(let i=0;i<n;i++){
     const a=spin+TWO*i/n
     box(x+sin(a)*r,y,z+cos(a)*r,4.2*r/n,.054,.1,i%4?col:white,a)
   }
 }
 function bolt(x,y,z,a,n,base,tip){
   box(x,y,z,.084,.084,n,base,a)
   for(const sign of twin)box(x+.38*n*sin(a)+sign*.085*cos(a),y,z+.38*n*cos(a)-sign*.085*sin(a),.1,.1,.34,tip,a-sign*.59)
 }
 function draw(s,time,dt,alpha=0){
   const arts=s.weaponState?.arts
   if(!arts?.length&&!s.shots.some(b=>b.machine&&weapons[b.weapon]?.kind==='axe')){
     if(mesh)mesh.visible=false
     return
   }
   if(!mesh){
     mesh=new T.InstancedMesh(cube,luminous,cap);mesh.name='discipline'
     mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.setColorAt(0,inkwell)
     mesh.instanceColor.setUsage(T.DynamicDrawUsage)
     mesh.frustumCulled=false;scene.add(mesh)
   }
   mesh.count=0
   const p=s.p
   for(const q of arts||[]){
     if(q.floor!==s.floor||q.wave!==s.spar?.wave)continue
     const t=Math.max(0,s.tick-q.born-1+alpha),a=q.a,dx=sin(a),dz=cos(a)
     const x=q.x,z=q.z,base=groundHeight(s.m,x,z),tone=weapons[q.id].color
     switch(q.kind){
       case 'sword':{
         const h=groundHeight(s.m,p.x,p.z)
         for(let j=0;j<3;j++){
           const v=j*TWO/3+t*.235,r=2.66
           const X=p.x+sin(v)*r,Z=p.z+cos(v)*r,y=h+1.25+.32*cos(v*2)
           box(X,y,Z,.18,.21,1.66,white,v,.1,.15)
           box(X-dx*.03,y+.014,Z-dz*.03,.28,.09,1.28,aqua,v)
           box(X-.4*sin(v),y+.08,Z-.4*cos(v),.76,.14,.15,gold,v)
           for(let i=1;i<=4;i++)box(p.x+r*sin(v-i*.15),y-.025*i,p.z+r*cos(v-i*.15),.34,.078,.13-.019*i,i<3?aqua:blue,v-i*.15)
         }
         break
       }
       case 'greatsword':{
         for(let j=-8;j<=8;j++){
           const h=(.7+Math.abs(j)*.046+.34*cos(2.65*j))*Math.max(.075,Math.min(1,t/6,(90-t)/8))
           const X=x+dz*j*.46,Z=z-dx*j*.46
           box(X,base+h*.5,Z,.38,h,.31,j%2?blue:ice,a,.06*j)
           box(X,base+h+.09,Z,.32,.32,.31,white,a,PI/4)
         }
         break
       }
       case 'dagger':{
         const b=(t%6)/6
         for(const j of twin){
           const v=a+j*(1.25-b)
           for(let i=0;i<5;i++)box(x+sin(v+i*.13)*1.21,base+.52+i*.31,z+cos(v+i*.13)*1.21,.23,.34,.09,i<2?lilac:white,v,j*.52)
         }
         break
       }
       case 'spear':{
         for(const j of twin)box(x+dx*4+j*dz,base+.14,z+dz*4-j*dx,.055,.046,8,aqua,a)
         for(let j=1;j<5;j++)bolt(x+dx*j*2,base+.33+.08*j,z+dz*j*2,a,1.45,blue,white)
         break
       }
       case 'hammer':{
         const r=Math.min(7.5,2.5+t*.28)
         orbit(x,base+.2,z,r,t*.026,ember,28)
         for(let j=0;j<15;j++){
           const v=2*PI*j/15
           box(x+sin(v)*r,base+.27+.24*sin(v*4+t),z+cos(v)*r,.26,.24,.2,j%2?ember:gold,v,t*.21)
         }
         break
       }
       case 'scythe':{
         for(const e of s.foes)if(e.hp>0&&q.marked.includes(e.id)){
           const h=groundHeight(s.m,e.x,e.z)+2.22+.12*cos(t*.22)
           for(const j of twin)box(e.x,h,e.z,.18,.86,.13,j<0?rose:white,.64,j*.68)
           orbit(e.x,h-.11,e.z,.68+.08*cos(t*.31),t*.09,rose,8)
         }
         break
       }
       case 'gauntlet':{
         const v=p.angle,r=1.18+3.52*(t%9)/9,l=sin(v),k=cos(v)
         for(let j=-1;j<3;j++)box(p.x+r*l+j*.23*k,1.05,p.z+r*k-j*.23*l,.21,.47,.64,j===2?white:gold,v)
         for(let j=1;j<=4;j++)box(p.x+(r-j*.33)*l,.96,p.z+(r-j*.33)*k,.85-j*.14,.15,.23,ember,v)
         break
       }
       case 'staff':{
         box(x,base+.84,z,.23,1.68,.23,ink,a)
         for(let i=0;i<3;i++)box(x,base+1.16+i*.33,z,.55,.11,.55,i?lilac:white,t*.09+i)
         box(x,base+2.23,z,.46,.46,.46,aqua,t*.08,PI/4)
         for(let i=1;i<17;i++){
           const f=i/17
           box(x+(p.x-x)*f,base+1.52-f*.55+.2*sin(i*.8+t*.4),z+(p.z-z)*f,.15,.17,.15,i%3?lilac:white,t*.23,.54)
         }
         break
       }
       case 'bow':{
         orbit(x,base+.13,z,2.6,t*.02,aqua)
         for(let i=0;i<7;i++){
           const v=i*2.399,r=.37+i*.32,Y=base+.15+((12-t%12+i*.52)%12)*.36
           const X=x+r*sin(v),Z=z+r*cos(v)
           box(X,Y+.39,Z,.07,.88,.07,white,v,-.2)
           box(X-.1,Y,Z,.18,.23,.18,blue,v,PI/4)
         }
         break
       }
       case 'crossbow':{
         let aim=q.a,d=Infinity
         for(const e of s.foes)if(e.hp>0){
           const r=(e.x-x)**2+(e.z-z)**2
           if(r<d){d=r;aim=Math.atan2(e.x-x,e.z-z)}
         }
         for(let i=0;i<3;i++){
           const v=i*TWO/3
           box(x+sin(v)*.35,base+.42,z+cos(v)*.35,.19,.99,.17,ink,v,0,-.6)
           box(x+sin(v)*.55,base+.12,z+cos(v)*.55,.24,.19,.28,gold,v)
         }
         box(x,base+.96,z,.53,.34,1.23,ink,aim)
         box(x,base+1,z,1.7,.13,.18,gold,aim)
         for(const j of twin)box(x+.73*j*cos(aim),base+1,z-.73*j*sin(aim),.17,.2,.6,tone,aim,j*.19)
         bolt(x,base+1.23,z,aim,1.3,green,white)
         orbit(x,base+.1,z,.92,t*.035,gold,12)
         break
       }
       case 'rapier':
         for(const u of q.trail){
           const h=groundHeight(s.m,u.x,u.z)
           box(u.x,h+.35,u.z,.076,.77,.15,u.at-s.tick<5?white:green,a,.48)
         }
     }
   }
   for(const b of s.shots)if(b.machine&&weapons[b.weapon]?.kind==='axe'){
     const a=time*18
     for(const j of twin){
       box(b.x+j*.57*sin(a),1.23,b.z+j*.57*cos(a),.84,.2,.38,rose,a)
       box(b.x+j*.72*sin(a),1.23,b.z+j*.72*cos(a),.98,.14,.12,white,a)
     }
     box(b.x,1.23,b.z,.14,.14,1.32,gold,a)
   }
   mesh.visible=!!mesh.count
   if(mesh.count)for(const a of [mesh.instanceColor,mesh.instanceMatrix]){
     a.clearUpdateRanges();a.addUpdateRange(0,mesh.count*a.itemSize);a.needsUpdate=true
   }
 }
 return {draw,release(){if(mesh){mesh.removeFromParent();mesh.dispose()}}}
}
