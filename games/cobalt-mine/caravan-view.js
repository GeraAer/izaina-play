import * as T from './vendor/three.module.min.js'
import {boxFaces,boxShadow,luminousMaterial,stoneMaterial} from './stone.js'
import {distance} from './map.js'
import {ventRange,shockRadius,escortRange} from './caravan.js'

const black=0x111b2c,steel=0x627993,silver=0xc6e3ed,wood=0x71372e,copper=0xc05a2c
const gold=0xffb039,amber=0xff9327,ivory=0xfff1b3,mint=0x62ffae,teal=0x106969
const red=0xff4937,blue=0x68faff,sides=[-1,1]
const {sin,cos,PI,atan2}=Math
const pen=new T.Object3D(),ink=new T.Color()
let defaults

// Static track occupies the beginning of each buffer. Every frame we replace
// only the suffix containing the two signal boards, steam, engine and rider.
function layer(scene,cube,mat,lit,center){
 const mesh=new T.InstancedMesh(cube,mat,lit?240:480)
 mesh.name=lit?'dispatch-light':'dispatch-steel'
 mesh.position.set(center.x,0,center.z)
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,2,0),26)
 mesh.castShadow=mesh.receiveShadow=!lit
 if(!lit)mesh.customDepthMaterial=boxShadow
 mesh.setColorAt(0,ink)
 scene.add(mesh)
 const attrs=[mesh.instanceMatrix,mesh.instanceColor]
 for(const attr of attrs)attr.setUsage(T.DynamicDrawUsage)
 let n=0,base=0,uploaded=false
 function box(x,y,z,w,h,d,color,yaw=0,roll=0,pitch=0){
   pen.position.set(x-center.x,y,z-center.z)
   pen.rotation.set(pitch,yaw,roll,'YXZ')
   pen.scale.set(w,h,d)
   pen.updateMatrix()
   mesh.setMatrixAt(n,pen.matrix)
   mesh.setColorAt(n++,ink.setHex(color))
 }
 return {mesh,box,freeze(){base=n;mesh.count=n},finish(){
   mesh.count=n
   const start=uploaded?base:0
   for(const attr of attrs){
     attr.clearUpdateRanges()
     attr.addUpdateRange(start*attr.itemSize,(n-start)*attr.itemSize)
     attr.needsUpdate=true
   }
   n=base;uploaded=true
 },release(){mesh.removeFromParent();mesh.dispose()}}
}
function tracks(b,l,path,color){
 for(let i=1;i<path.length;i++){
   const a=path[i-1],q=path[i],d=distance(a,q),n=Math.ceil(d/1.17)
   const dx=(q.x-a.x)/d,dz=(q.z-a.z)/d,yaw=atan2(dx,dz)
   for(const sign of sides){
     const x=(q.x+a.x)*.5+dz*sign*.61,z=(q.z+a.z)*.5-dx*sign*.61
     b(x,.139,z,.158,.11,d+.29,black,yaw)
     b(x,.21,z,.132,.067,d+.27,silver,yaw)
     l(x,.251,z,.038,.018,d+.26,color,yaw)
   }
   for(let j=0;j<n;j++){
     const u=(j+.5)/n,x=a.x+(q.x-a.x)*u,z=a.z+(q.z-a.z)*u
     b(x,.081,z,1.87,.1,.26,wood,yaw)
     for(const sign of sides)b(x+dz*sign*.79,.157,z-dx*sign*.79,.135,.079,.165,gold,yaw)
     if(j%2===0)l(x,.151,z,.34,.06,.13,color,yaw)
   }
 }
}
function ring(l,x,y,z,r,color,n=20,phase=0){
 for(let i=0;i<n;i++){
   const a=i*PI*2/n+phase
   l(x+r*sin(a),y,z+r*cos(a),4.7*r/n,.044,.082,color,a)
 }
}
function beacon(l,x,y,z,shade){
 for(const s of sides)l(x+s*.19,y+.17,z,.56,.15,.19,shade,0,s*.72)
}
function lever(b,l,p,ore,active,t){
 const {x,z}=p,hue=active?(ore?gold:mint):steel
 b(x,.16,z,1.17,.2,1.41,black)
 b(x,.28,z,1,.09,1.26,active?copper:steel)
 b(x,.34,z,.83,.065,1.05,black)
 for(const s of sides)l(x+s*.52,.338,z,.094,.066,1.32,hue)
 const y=active?1.12+.09*sin(t*4):.42
 if(ore){
   l(x,y,z,.53,.53,.33,hue,0,.785)
   l(x,y+.08,z+.05,.23,.24,.35,active?ivory:black,0,.785)
 }else{
   l(x,y,z,.81,.234,.25,hue)
   l(x,y,z,.234,.83,.26,hue)
 }
}
function miner(b,l,x,y,z,t,waiting){
 const bob=.047*sin(t*5)
 for(const s of sides){
   b(x+s*.162,y+.19,z,.233,.39,.27,black)
   b(x+s*.162,y+.075,z+.056,.264,.145,.36,wood)
 }
 y+=bob
 b(x,y+.652,z,.56,.618,.37,teal)
 b(x,y+.48,z,.61,.128,.404,wood)
 b(x,y+.48,z+.208,.158,.121,.036,gold)
 b(x,y+.784,z-.21,.49,.49,.25,wood)
 for(const s of sides){
   b(x+s*.19,y+.791,z+.195,.08,.33,.061,gold)
   const wave=waiting&&s===1
   const r=wave?1.03+.25*sin(t*7):.1
   b(x+s*.388,y+.76,z+.055,.204,.432,.262,teal,0,-r*s)
   b(x+s*(.39+sin(r)*.27),y+.75+(wave?1:-1)*cos(r)*.278,z+.07,.19,.219,.211,copper)
 }
 b(x,y+1.218,z,.698,.57,.619,0xdb894c)
 b(x,y+1.091,z+.257,.678,.29,.24,wood)
 b(x,y+1.27,z+.32,.74,.185,.086,black)
 for(const s of sides)l(x+s*.17,y+1.27,z+.373,.19,.114,.038,blue)
 b(x,y+1.146,z+.391,.147,.127,.116,0xffbe82)
 b(x,y+1.452,z,.873,.117,.819,copper)
 b(x,y+1.6,z,.728,.216,.696,gold)
 b(x,y+1.734,z,.184,.083,.649,ivory)
 b(x,y+1.628,z+.383,.275,.282,.154,black,0,.785)
 l(x,y+1.63,z+.47,.217,.215,.074,ivory)
}
function gems(b,l,x,y,z){
 b(x,y+.148,z,1.22,.31,1.12,black)
 for(let i=-1;i<=1;i++){
   const k=i?1:1.38
   b(x+i*.364,y+.46*k,z+.09*i,.37,.72*k,.38,copper,0,-.29*i)
   l(x+i*.418,y+.754*k,z+.09*i,.308,.47*k,.33,amber,0,-.29*i)
   l(x+i*.49,y+1.004*k,z+.09*i,.211,.19,.22,ivory,0,-.29*i)
 }
}
// The front and rear bogies enter a bend at different times. Interpolate
// the chassis direction from both contact points, even at a segment seam.
function steering(path,i,x,z){
 const a=path[i-1],q=path[i],len=distance(a,q)
 const dx=(q.x-a.x)/len,dz=(q.z-a.z)/len
 let u=dx*1.244,v=dz*1.244
 for(const sign of sides){
   const joint=sign<0?a:q,beyond=sign<0?path[i-2]:path[i+1]
   if(!beyond)continue
   const over=.622-Math.hypot(x-joint.x,z-joint.z)
   if(over<=0)continue
   const scale=sign/distance(joint,beyond)
   u+=over*((beyond.x-joint.x)*scale-dx)
   v+=over*((beyond.z-joint.z)*scale-dz)
 }
 return atan2(u,v)
}
function engine(b,l,x,z,yaw,c,t){
 const dx=sin(yaw),dz=cos(yaw),wreck=c.phase==='lost'
 const jolt=c.flash?.051*sin(t*48):0
 function part(u,y,v,w,h,d,col,lit=false,rx=0,rz=0){
   const a=wreck?.52:0,k=u*cos(a)-y*sin(a)
   ;(lit?l:b)(x+k*dz+v*dx+jolt,.25+jolt+u*sin(a)+y*cos(a),z+v*dz-k*dx,w,h,d,col,yaw,rz+a,rx)
 }
 // Four dark flanged wheels, brass hubs, rotating counterweights and a tie rod.
 const spin=c.travel/.33
 for(const s of sides){
   for(const q of sides){
     for(let i=0;i<2;i++)part(.625*s,.32,.622*q,.208,.612,.612,black,false,spin+i*.785)
     part(.744*s,.32,.622*q,.073,.459,.459,steel,false,spin)
     part(.81*s,.32,.622*q,.13,.181,.181,gold,false,spin)
   }
   part(.872*s,.32+.127*cos(spin),.127*sin(spin),.087,.083,1.423,copper)
   part(0,.565,s*1.13,1.552,.226,.19,black)
   for(let i=-2;i<=2;i++)part(i*.25,.565,s*1.232,.116,.179,.021,gold,false,0,-.32)
 }
 part(0,.67,0,1.65,.237,2.14,steel)
 part(0,.883,0,1.43,.285,1.94,teal)
 for(const s of sides){
   part(0,1.143,.948*s,1.62,.455,.136,copper)
   part(.727*s,1.112,0,.145,.412,2.01,copper)
   part(.761*s,1.36,0,.177,.096,2.14,gold)
   for(const q of sides)part(.751*s,1.122,.868*q,.187,.591,.144,black)
   for(let i=0;i<3;i++)part(.81*s,1.113,(i-1)*.331,.052,.172,.223,c.hull>i?mint:black,true)
   part(.58*s,1.46,1,.267,.316,.198,black)
   part(.58*s,1.46,1.12,.196,.214,.108,wreck?red:ivory,true)
 }
 // Riveted pressure vessel, chimney and a forward-facing headlamp.
 part(0,1.365,.467,.865,.722,.886,black)
 for(const q of sides)part(0,1.365,.47+.329*q,.924,.795,.101,gold)
 part(0,1.429,1,.417,.42,.208,black,false,0,.785)
 part(0,1.429,1.113,.287,.287,.064,wreck?red:ivory,true,0,.785)
 part(0,1.986,.523,.312,.62,.32,steel)
 part(0,2.245,.523,.486,.15,.486,copper)
 part(0,2.331,.523,.354,.056,.352,c.warning?red:black,true)
 if(!wreck){
   for(let i=0;i<4;i++){
     const k=(t*(c.warning?2.5:1.3)+i*.25)%1,a=.216-k*.149
     part(.092*sin(i+t*5),2.36+k*1.25,.523-k*.67,a,a,a,c.warning?red:silver,true,t+i)
   }
   if(c.phase==='done'){
     if(c.branch==='rescue')miner(b,l,x-dx*.47,1.235,z-dz*.47,t,false)
     else gems(b,l,x-dx*.46,1.245,z-dz*.46)
   }else{
     part(0,1.168,-.48,1.07,.207,.685,wood)
     part(-.51,1.724,-.63,.073,1.14,.089,black)
     part(-.51,2.24,-.63,.344,.447,.322,c.warning?red:gold,true)
     part(-.51,2.5,-.63,.47,.132,.422,copper)
   }
 }
}
export function createCaravanView(scene,s,cube,metal,lit){
 const c=s.m.caravan
 if(!cube){
   defaults??=[boxFaces(new T.BoxGeometry()),stoneMaterial(),luminousMaterial()]
   ;[cube,metal,lit]=defaults
 }
 const center=c.line.at(-1)
 const body=layer(scene,cube,metal,false,center),lights=layer(scene,cube,lit,true,center)
 const b=body.box,l=lights.box
 tracks(b,l,c.line,gold)
 tracks(b,l,c.rescue,mint)
 // Both rails share the short head of the turnout.
 tracks(b,l,c.ore.slice(1),amber)
 body.freeze();lights.freeze()
 function draw(s,t,dt,alpha=1){
   const visible=distance(center,s.p)<43
   body.mesh.visible=lights.mesh.visible=visible
   if(!visible)return
   const x=c.prevX+(c.x-c.prevX)*alpha,z=c.prevZ+(c.z-c.prevZ)*alpha
   const path=c.branch?c[c.branch]:c.line,i=Math.min(c.segment,path.length-1)
   const yaw=steering(path,i,x,z)
   engine(b,l,x,z,yaw,c,t)
   const green=c.rescue.at(-1),ore=c.ore.at(-1)
   if(c.phase!=='idle'&&(c.phase!=='done'||c.branch!=='rescue')){
     miner(b,l,green.x,.26,green.z,t,true)
     if(c.branch!=='ore')beacon(l,green.x,2.4+.134*sin(t*4),green.z,mint)
   }
   if(c.phase!=='idle'&&(c.phase!=='done'||c.branch!=='ore'))gems(b,l,ore.x,.24,ore.z)
   for(let j=0;j<2;j++)lever(b,l,c.pads[j],!!j,c.phase==='fork',t)
   if(c.phase==='idle'){
     ring(l,x,.309,z,2.35,gold,24,t*.45)
     beacon(l,x,3.34+.17*sin(t*5),z,ivory)
     beacon(l,x,3.69+.17*sin(t*5),z,gold)
   }else if(c.phase==='run'){
     if(c.warning){
       const f=1-c.warning/(c.branch==='ore'?42:60)
       ring(l,x,.316,z,ventRange,red,32)
       ring(l,x,.34,z,ventRange*(1-f)+.04,amber,24,t)
       for(let j=0;j<7;j++){
         const a=j*2.4,r=.5+j*.21,h=1+(1-f*f)*(3.2+j*.28),u=x+r*sin(a),v=z+r*cos(a)
         b(u,h,v,.544,.621,.57,steel,a,t+j,t)
         l(u,h-.29,v,.341,.204,.382,red,a,t+j,t)
       }
     }else{
       ring(l,x,.298,z,escortRange,c.branch==='rescue'?mint:gold,24,t*.15)
       if(c.blast)ring(l,x,.55,z,shockRadius*(17-c.blast)/16,blue,28,t)
     }
   }
   body.finish();lights.finish()
 }
 return {draw,release(){body.release();lights.release()}}
}
