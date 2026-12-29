import * as T from './vendor/three.module.min.js'
import {rng} from './map.js'
import {boxShadow} from './stone.js'

const {sin,cos,atan2,hypot,PI,abs}=Math,TAU=2*PI,Q=PI/2,D=PI/4
const twin=[-1,1],clamp=x=>Math.max(0,Math.min(1,x))
const iron=0x354054,ink=0x141c30,gun=0x222b3f,slate=0x52637a,silver=0xa5b6c4
const bronze=0x925532,copper=0xcf7443,brass=0xd8954b,gold=0xffc461,honey=0xffb442
const bark=0x482933,teak=0x794334,oak=0xb86a41,ash=0xe1a65c
const wine=0x711d39,red=0xc03237,coral=0xff6742,cream=0xffe9b7,ivory=0xfff9d8
const jade=0x248276,green=0x115357,deep=0x123344,aqua=0x56ffde,mint=0xafffec
const navy=0x252853,lapis=0x424882,blue=0x6fbfff,ice=0xb4fcff,violet=0xa58aff
const angle=.646,pitch=.783,sx=sin(angle),sz=cos(angle)

// One stone and one emissive batch per moving/static layer. Static layers
// use exact-sized buffers and never touch their attributes after creation.
function painter(parent,cube,mat,name,capacity,casts){
 const pen=new T.Object3D(),inkwell=new T.Color(),list=[]
 let mesh,n=0
 function create(count){
   mesh=new T.InstancedMesh(cube,mat,count)
   mesh.name='skydeck-'+name
   if(casts){
     mesh.receiveShadow=mesh.castShadow=true
     mesh.customDepthMaterial=boxShadow
   }
   mesh.setColorAt(0,inkwell)
   if(capacity){
     mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
     mesh.instanceColor.setUsage(T.DynamicDrawUsage)
     mesh.frustumCulled=false
   }
   mesh.count=0
   parent.add(mesh)
 }
 function paint(x,y,z,w,h,d,col,a=0,roll=0,tilt=0){
   pen.position.set(x,y,z)
   pen.scale.set(w,h,d)
   pen.rotation.set(tilt,a,roll,'YXZ')
   pen.updateMatrix()
   mesh.setMatrixAt(n,pen.matrix)
   mesh.setColorAt(n++,inkwell.setHex(col))
 }
 function finish(){
   if(!capacity){
     if(!list.length)return
     create(list.length)
     for(const item of list)paint(...item)
     list.length=0
   }
   mesh.count=n
   if(capacity)for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
     attr.clearUpdateRanges()
     if(n)attr.addUpdateRange(0,n*attr.itemSize)
     attr.needsUpdate=true
   }
   n=0
 }
 if(capacity)create(capacity)
 return {box:capacity?paint:(...args)=>list.push(args),finish}
}
function beam(f,x,y,z,X,Y,Z,w,c,h=w){
 const dx=X-x,dy=Y-y,dz=Z-z,v=hypot(dx,dz)
 f((x+X)/2,(y+Y)/2,(z+Z)/2,w,h,hypot(v,dy)+.009,c,atan2(dx,dz),0,-atan2(dy,v))
}
function cable(f,x,y,z,X,Y,Z,sag,c=ink,w=.051,n=8){
 let u=x,v=y,r=z
 for(let i=1;i<=n;i++){
   const t=i/n,px=x+(X-x)*t,py=y+(Y-y)*t-4*t*(1-t)*sag,pz=z+(Z-z)*t
   beam(f,u,v,r,px,py,pz,w,c)
   u=px;v=py;r=pz
 }
}
function disc(f,x,y,z,r,h,c){
 f(x,y,z,2*r,h,1.42*r,c)
 f(x,y,z,1.42*r,h*.983,2*r,c)
}
function band(f,x,y,z,r,w,h,c,n=32,fill=1,spin=0){
 for(let i=0;i<n;i++){
   const a=spin+i*TAU/n
   f(x+r*sin(a),y,z+r*cos(a),2*r*Math.tan(PI/n)*fill,h,w,c,a)
 }
}
function wheel(f,x,y,z,r,width,d,c,yaw=angle,n=20,spin=0){
 for(let i=0;i<n;i++){
   const a=i*TAU/n+spin
   f(x+cos(yaw)*r*cos(a),y+r*sin(a),z-sin(yaw)*r*cos(a),2*r*Math.tan(PI/n)*1.04,width,d,c,yaw,a+Q)
 }
}
function lamp(ctx,x,y,z,c,r=3.3,power=2.1){
 const {b,l,lamps}=ctx
 b(x,y,z,.443,.617,.423,ink,D)
 l(x,y,z,.441,.433,.446,c)
 b(x,y-.289,z,.51,.109,.514,bronze)
 b(x,y+.284,z,.545,.131,.545,brass)
 b(x,y+.41,z,.25,.137,.25,iron,D)
 lamps.push([x,y,z,c,r,power])
}

// Camera-side fixtures retract into their footings when they cross the
// miner's line of sight. The plinth always marks the collision footprint.
function reveal(p,x,z,r,h){
 const dx=x-p.x,dz=z-p.z
 const across=abs(dx*sz-dz*sx),depth=dx*sx+dz*sz
 return 1-.91*clamp((r+.88-across)*1.95)*clamp((depth+r)*1.9)*clamp((h+.63+r-depth)*1.68)
}
function inFront(p,x,y,z){
 const dx=x-p.x,dz=z-p.z,front=dx*sx+dz*sz
 return front>-.3&&abs(dx*sz-dz*sx)<.83&&abs(y-1.14-front)<1.56
}

// Octagonal gunwale has the same cut corners as map.floorAt, including
// four uninterrupted firing lanes through the centre.
function pavement({b,l,roll,stage}){
 const hull=stage===1?bark:stage===2?deep:navy
 const border=stage===1?brass:stage===2?0x58a699:0xbf9a65
 const palette=stage===1?[0x995941,0x8b503b,0x995239,0xaa6440,0x925039,0xa65e3b]:
   stage===2?[0x486778,0x466373,0x456471,0x3f5b6b,0x4c6974,0x42596b]:
   [0x343e6b,0x363968,0x353c63,0x39436c,0x42466e,0x323861]
 b(0,-.738,0,23.99,1.141,19.96,hull)
 b(0,-.736,0,19.96,1.126,23.99,hull)
 b(0,-1.73,0,21.94,.913,20.31,ink)
 const rows=stage===1?32:stage===2?20:16
 const width=stage===1?4.04:stage===2?2.36:2.94
 const step=24/rows
 for(let j=0;j<rows;j++){
   const z=-12+step*(j+.5),edge=Math.min(12,22-abs(z))
   let x=-edge
   for(let i=0;x<edge-.012;i++){
     let len=i===0?width*(.31+.32*(j%3)):width
     if(edge-x<len+.52)len=edge-x
     const center=x+.5*len
     b(center,-.119,z,len-.022,.251,step-.016,palette[Math.floor(roll()*palette.length)])
     if(stage===1){
       if((j+i)%3!==1)b(x+.122,.014,z+.14,.077,.032,.074,gun,D)
       if(roll()<.33)b(center,.015,z-.211,len*.49,.024,.034,teak)
     }else if(stage===2){
       // Blue and silver horizontal fragments are reflections in wet slate.
       if(roll()<.24){
         const fz=z+roll()*.39-.12
         b(center,.016,fz,len*.62,.029,.146,0x325269)
         b(center+.107,.034,fz-.052,len*.326,.018,.036,0x81a9b3)
       }
     }else if((j+i)%4===0)b(x+.216,.019,z+.519,.146,.028,.145,0x8685a4,D)
     x+=len
   }
 }
 for(const k of twin){
   for(const n of [0,1]){
     const x=n?11.815*k:0,z=n?0:11.815*k,a=n?Q:0
     b(x,-.41,z,20.07,.976,.41,iron,a)
     b(x,.112,z,19.98,.091,.28,border,a)
     b(x,-.731,z,20.13,.218,.55,bronze,a)
     b(x,-1.21,z,19.93,.194,.45,ink,a)
     for(let i=-3;i<=3;i++){
       const px=x+(n?0:i*3.06),pz=z+(n?i*3.06:0)
       b(px,-.354,pz,.55,1.539,.536,hull)
       b(px,.433,pz,.578,.133,.569,border)
       b(px,.52,pz,.226,.089,.227,gun,D)
       if(i<3)b(px+(n?0:1.53),.345,pz+(n?1.53:0),2.66,.134,.15,iron,a)
       l(px+(n?k*.29:0),-.465,pz+(n?0:k*.29),.202,.16,.048,stage===1?honey:stage===2?mint:blue,a)
     }
   }
   for(const j of twin){
     const a=D*k*j
     b(k*10.94,-.576,j*10.94,3.08,1.366,.536,hull,a)
     b(k*10.94,.128,j*10.94,3.11,.139,.442,border,a)
     b(k*10.94,.286,j*10.94,2.09,.184,.139,iron,a)
   }
 }
}

function compass({b,l}){
 for(const k of twin){
   for(const x of [2.53,8.04]){
     b(x*k,.025,0,.175,.035,22.63,teak)
     b((x+.09)*k,.032,0,.046,.029,22.61,brass)
     for(let j=-5;j<=5;j++)b(x*k,.052,j*2,.189,.032,.154,iron)
   }
   for(const z of [-5.4,4.91]){
     const x=k*5.62
     b(x,.026,z,2.238,.042,1.664,bark)
     b(x,.057,z,1.94,.038,1.396,ink)
     for(let i=-3;i<=3;i++)b(x+i*.241,.072,z,.103,.044,1.454,iron)
     for(const j of twin)b(x,.079,z+j*.59,1.9,.04,.087,brass)
   }
 }
 band(b,0,.026,0,3.33,.274,.042,bark,40)
 band(b,0,.05,0,3.36,.081,.028,brass,40,.986)
 band(b,0,.036,0,2.51,.092,.036,bronze,32)
 for(let i=0;i<32;i++){
   const a=i*TAU/32,r=i%4?3.024:3.14
   b(r*sin(a),.046,r*cos(a),.078,.031,i%4?.173:.579,i%4?bronze:ash,a)
 }
 for(let j=0;j<8;j++){
   const a=j*D,size=j%2?1.91:2.76
   for(const k of twin){
     beam(b,sin(a)*size,.049,cos(a)*size,k*cos(a)*.525,.049,-k*sin(a)*.525,.104,k<0?brass:wine,.032)
   }
   if(j%2===0)l(sin(a)*3.67,.057,cos(a)*3.67,.131,.041,.13,honey,a+D)
 }
 disc(b,0,.048,0,.538,.051,bronze)
 b(0,.081,0,.47,.053,.47,gold,D)
}

function inlay({b,l}){
 for(const i of twin)for(const j of twin){
   const x=i*6.8,z=j*6.3
   for(let n=0;n<=1;n++){
     const px=x-1.863*i+n*.215*i,pz=z-1.822*j+n*.215*j
     b(px,.035,z,.085,.044,3.716,brass)
     b(x,.035,pz,3.716,.046,.085,brass)
   }
   b(x-i*1.87,.042,z-j*1.84,.543,.048,.553,deep,D)
   b(x-i*1.87,.076,z-j*1.84,.268,.033,.258,brass,D)
   for(let k=0;k<7;k++){
     b(i*9.97,.036,j*(.76+1.532*k),.91,.045,1.339,deep)
     for(let r=0;r<4;r++)b(i*9.97,.063,j*(.36+1.532*k+.246*r),.876,.04,.092,slate)
   }
 }
 for(let i=0;i<4;i++){
   const a=i*Q,x=sin(a),z=cos(a)
   for(const n of [2.95,3.28]){
     b(n*x,.028,n*z,5.92,.036,.121,deep,a)
     b(n*x,.052,n*z,3.699,.027,.058,brass,a)
   }
   for(const k of twin){
     const line=n=>n*k*.39
     b(2.125*x+line(1)*z,.048,2.125*z-line(1)*x,.627,.025,.172,jade,a)
     b(2.3*x+line(1.62)*z,.05,2.3*z-line(1.62)*x,.176,.024,.486,jade,a)
   }
   b(1.216*x,.055,1.216*z,1.277,.022,.133,brass,a)
   l(x*2.998,.062,z*2.998,.52,.033,.075,aqua,a)
 }
 b(0,.038,0,1.53,.048,1.53,deep,D)
 b(0,.056,0,.993,.043,.993,brass,D)
 b(0,.072,0,.737,.032,.743,jade,D)
}

function orbits({b,l}){
 for(const [r,w,c,n] of [[1.52,.23,iron,24],[2.77,.08,brass,40],[4.68,.3,navy,64],[4.91,.076,brass,64],[7.04,.098,lapis,64],[9.73,.18,navy,80]]){
   band(b,0,.033,0,r,w,.043,c,n)
 }
 for(let i=0;i<64;i++){
   const a=i*TAU/64,r=4.657
   b(r*sin(a),.059,r*cos(a),.052,.031,i%4===0?.478:.173,i%4===0?brass:slate,a)
   if(i%4===0){
     const x=7.02*sin(a),z=7.02*cos(a)
     b(x,.067,z,.417,.043,.418,iron,a+D)
     l(x,.092,z,.156,.017,.156,i%8===0?ice:violet,a+D)
     b(x*.862,.048,z*.862,.047,.05,1.47,i%8===0?brass:lapis,a)
   }
 }
 for(let j=0;j<8;j++){
   const a=j*D
   for(const k of twin){
     const r=j%2?2.35:3.84
     beam(b,sin(a)*r,.047,cos(a)*r,1.37*sin(a+k*.35),.047,1.37*cos(a+k*.35),.097,j%2?lapis:brass,.037)
   }
   b(9.72*sin(a),.055,9.72*cos(a),1.41,.047,.371,iron,a)
   for(const k of [-1,0,1])l(9.72*sin(a)+k*.26*cos(a),.081,9.72*cos(a)-k*.26*sin(a),.071,.028,.213,blue,a)
 }
 disc(b,0,.035,0,1.28,.054,navy)
 band(b,0,.066,0,1.02,.12,.024,brass,20)
 b(0,.068,0,.966,.049,.966,lapis,D)
 l(0,.087,0,.286,.016,.28,ice,D)
}

// Cargo corners, winches and fallen star fragments use the exact same
// half-extents as the simulator. Low vents let arrows fly overhead.
function crate(b,x,y,z,w,h,d,face=oak){
 b(x,y,z,w*.94,h*.965,d*.945,face)
 for(const k of twin){
   b(x+k*.416*w,y,z,.112,h*1.007,d,teak)
   b(x,y+k*.416*h,z,w,.107,d,bronze)
   b(x,y,z+k*d*.485,w*.935,h*.836,.061,teak)
   b(x,y,z+k*d*.507,w*.763,h*.722,.056,face)
   for(const j of twin)b(x+j*w*.421,y,z+k*d*.518,.117,h,.089,ash)
   beam(b,x-w*.325,y-h*.279*k,z+k*d*.542,x+w*.325,y+h*.279*k,z+k*d*.542,.091,copper)
 }
 b(x,y+h*.511,z,.128,.061,d*.967,iron)
 b(x,y+h*.526,z,.341,.076,.267,brass)
}
function fittings(ctx,room){
 const {b,l}=ctx
 for(const o of room.solids){
   const {x,z,w,d,prop}=o
   b(x,.096,z,2*w,.18,2*d,ink)
   if(prop==='freight'||prop==='pallet'){
     const low=prop==='pallet'
     for(const k of twin)crate(b,x+w*k*.472,low?.353:.571,z,w*.859,low?.359:.793,d*1.62,k<0?bronze:oak)
     if(!low)for(const k of twin)b(x+k*w*.776,1.019,z,.101,.112,d*1.79,brass)
   }else if(prop==='capstan'){
     disc(b,x,.242,z,.835,.257,iron)
     disc(b,x,.385,z,.677,.134,brass)
     for(let j=0;j<4;j++)disc(b,x,.48+j*.097,z,.491,.09,j%2?oak:ash)
     disc(b,x,.89,z,.677,.139,iron)
     b(x,.986,z,.553,.083,.55,bronze,D)
     for(let i=0;i<4;i++)b(x,.802,z,1.713,.13,.11,brass,D*i)
     l(x,1.052,z,.219,.059,.216,honey,D)
   }else if(prop==='vent'){
     b(x,.291,z,w*1.934,.292,d*1.918,iron)
     for(let i=-4;i<=4;i++)b(x+i*.213,.45,z,.116,.147,d*1.869,slate,.018,0,.092)
     for(const k of twin)b(x+.991*k,.391,z,.099,.15,d*1.97,brass)
   }else if(prop==='jade'){
     disc(b,x,.322,z,.749,.37,green)
     b(x,.56,z,1.179,.146,1.179,brass)
     b(x,.741,z,.911,.301,.916,deep)
     for(const k of twin)for(const j of twin)b(x+k*.504,.691,z+j*.504,.119,.371,.119,jade)
     l(x,.772,z,.935,.098,.933,mint)
   }else{
     disc(b,x,.281,z,d,.339,lapis)
     disc(b,x,.498,z,d*.827,.163,iron)
     if(prop==='lens')disc(b,x,.554,z,d*.858,.091,brass)
     else for(const k of twin)b(x+k*.461,.556,z+.064,.471,.286,.43,slate,k*.431,.21)
   }
 }
}
function crowns({b,l},p,solids,t){
 for(const o of solids){
   const {x,z,prop}=o
   if(prop==='vent'||prop==='capstan'||prop==='pallet')continue
   const f=reveal(p,x,z,Math.max(o.w,o.d),1.634)
   if(prop==='freight'){
     b(x,.995+.25*f,z,1.43,.518*f,.92,green)
     for(const j of twin)b(x+j*.499,1.005+.26*f,z,.1,.577*f,1.011,brass)
     b(x,1.005+.26*f,z+.48,.268,.245*f,.089,silver)
   }else if(prop==='jade'){
     l(x,.871+.252*f,z,.678,.483*f,.681,0xffb65c)
     for(const k of twin)for(const j of twin)b(x+k*.37,.882+.272*f,z+j*.367,.092,.614*f,.095,bronze)
     b(x,.901+.526*f,z,1.32,.171*f,1.326,jade)
     b(x,.911+.679*f,z,.938,.165*f,.941,green)
     b(x,.911+.86*f,z,.299,.271*f,.301,gold,D)
   }else if(prop==='lens'){
     const y=.599+.64*f
     wheel(b,x,y,z,.49,.12,.21,brass,angle,12,t*.41)
     b(x,y,z,.521,.527,.52,lapis,t*.71,D)
     l(x,y,z,.406,.406,.406,ice,t*.71+.55,D)
   }else{
     for(let j=-1;j<=1;j++){
       const h=(j===0?1.193:.704)*f
       b(x+j*.341,.546+h*.44,z+j*.13,.362,.888*h,.357,lapis,.65,-j*.217)
       l(x+j*.404,.556+h*.887,z+j*.13,.321,.337*f,.309,j===0?ice:blue,.65,-j*.217)
     }
   }
 }
}

// Narrow daylight between the pressure vessel and its external bands
// keeps the boiler legible even at the low-quality projection scale.
function engine(ctx,x,z,stack){
 const {b,l}=ctx
 b(x,-.445,z,3.48,.963,2.46,gun)
 b(x,-.079,z,3.532,.279,2.367,bronze)
 for(const k of twin){
   b(x+k*1.21,.339,z,.755,.909,2.131,bronze)
   b(x+k*1.21,.797,z,.61,.147,2.061,copper)
   for(let j=0;j<4;j++)b(x+k*1.21,.712,z+j*.429-.716,.697,.327,.127,iron)
   l(x+k*1.21,.886,z,.168,.048,1.827,coral)
 }
 for(const k of twin){
   b(x,.348,z+k*.729,1.448,1.362,.228,brass)
   b(x,.426,z+k*.731,1.71,.858,.231,brass)
 }
 b(x,.348,z,1.271,1.311,1.99,gun)
 b(x,.348,z,1.633,.867,1.916,iron)
 for(let j=-3;j<=3;j++)l(x+j*.144,.738,z+1.011,.067,.387,.072,j%2?fireColor:honey)
 b(x,1.003,z,1.044,.207,1.221,bronze)
 if(stack){
   for(const k of twin){
     const h=k<0?2.45:1.634
     const px=x+k*.388
     disc(b,px,1.003+h*.5,z,.31,h,iron)
     for(const f of [.19,.6,.94])disc(b,px,1.004+h*f,z,.352,.143,brass)
     disc(b,px,h+1.077,z,.417,.25,gun)
     l(px,h+1.214,z,.549,.05,.516,coral)
   }
 }else{
   disc(b,x,1.116,z,.595,.126,iron)
   l(x,1.183,z,.695,.055,.69,fireColor,D)
   for(const k of twin)b(x+k*.48,.326,z+1.161,.142,1.08,.181,brass)
   for(const k of twin)b(x,.316,z+1.363,.173,1.123,.18,iron,0,k*D)
 }
 ctx.lamps.push([x,.876,z,0xff773a,4.31,3.64])
}
const fireColor=0xff782f

function ship(ctx){
 const {b,l}=ctx
 // Bow splits the gold cloud sea ahead of the foremost capstan.
 for(let i=0;i<6;i++){
   const w=12.21-i*1.897,z=-12.34-i*.715
   b(0,-.756-i*.208,z,w,1.08,.783,i%2?teak:bark)
   b(0,-.211-i*.208,z,w*.999,.145,.738,i%3?bronze:brass)
 }
 beam(b,0,-.387,-11.86,0,.748,-17.46,.377,brass)
 for(const k of twin){
   beam(b,k*.29,.759,-17.01,k*3.166,1.074,-14.306,.344,brass,.211)
   for(let i=0;i<4;i++)beam(b,k*(.58+i*.453),.684,-16.08+i*.444,k*(1.286+i*.629),.74,-14.23+i*.395,.264,i%2?copper:brass,.17)
   engine(ctx,k*5.84,12.763,false)
   for(const z of [-6.47,.18,6.28]){
     b(k*11.812,.119,z,2.21,.377,1.676,bark)
     for(const j of twin){
       b(k*11.824,.346,z+j*.713,2.014,.377,.21,bronze)
       b(k*11.824,.543,z+j*.716,1.142,.097,.202,brass)
     }
   }
   for(let j=-4;j<=4;j++){
     const z=j*2.214
     b(k*11.44,-1.474,z,1.197,1.686,1.954,j%2?teak:wine)
     b(k*12.097,-1.463,z,.217,2.21,.239,bronze,0,k*.22)
     b(k*12.102,-1.588,z+.487,.21,.643,.616,gun)
     l(k*12.221,-1.558,z+.488,.055,.449,.448,honey)
   }
   for(const z of [-9.09,9.13])lamp(ctx,k*10.955,.832,z,honey)
   for(const z of [-3.02,3.08])lamp(ctx,k*11.736,.828,z,coral)
 }
 engine(ctx,5.67,-12.559,true)
 engine(ctx,-5.114,-12.574,true)
 // Backstay, cross-tree, two taut ratlines and a stepped red pennant.
 const mx=-13.11,mz=5.064
 b(mx,-.466,mz,2.991,.914,3.984,bark)
 for(let i=0;i<4;i++)disc(b,mx,.068+i*.237,mz,1.27-.18*i,.242,i%2?bronze:iron)
 b(mx,4.614,mz,.448,9.404,.441,teak)
 for(const y of [.91,1.24,2.17,6.79,7.35,8.407,9.034])b(mx,y,mz,.564,.166,.568,brass)
 b(mx,8.188,mz,.223,.266,9.957,bronze)
 b(mx,2.039,mz,.189,.231,7.514,iron)
 for(const k of twin){
   b(mx,8.18,mz+k*4.93,.301,.387,.369,gold)
   cable(b,mx,8.257,mz+k*4.714,-11.889,.53,mz+k*5.872,.291,bark,.067)
   cable(b,mx,9.057,mz,mx,8.263,mz+k*4.673,.198,ink,.057)
   cable(b,mx,7.533,mz,-11.85,.336,k*11.81,.706,teak,.066)
   for(const j of twin)beam(b,mx+.28*j,7.916,mz+k*4.61,mx+.18*j,2.02,mz+k*3.46,.047,ink)
   for(let r=0;r<9;r++)b(mx,2.351+r*.612,mz+k*(3.535+r*.115),.605,.058,.084,teak)
 }
 b(mx,9.333,mz,.253,.346,.243,gold,D)
 // Compact forward rig above the second engine.
 b(-.052,2.664,-12.796,.326,5.914,.334,oak)
 for(const k of twin){
   beam(b,-.063,5.078,-12.78,k*2.673,4.647,-12.786,.17,brass)
   cable(b,0,5.468,-12.787,k*9.215,.55,-11.931,.751,ink,.072)
   for(let i=0;i<6;i++){
     const d=.226+i*.429
     b(k*d,3.361+i*.071,-12.641+.282*cos(i*.448),.454,2.697-i*.292,.157,i%3===2?red:cream,0,-k*.062)
   }
 }
 lamp(ctx,0,5.713,-12.79,honey)
 // Swooping gold feather marks cut into the stern fascia.
 for(const k of twin)for(let i=0;i<5;i++){
   b(k*(1+i*.569),-.548,12.176,.468,1.132-i*.139,.231,i%2?brass:copper,0,-k*.331)
 }
}

function gunPort({b,l},p,k,z){
 const x=k*11.896,v=reveal(p,x,z,.981,1.635)
 const y=.547+.392*v
 b(x,y,z,1.843,.661*v,.743,gun)
 b(x,y,z,1.864,.494*v,.873,gun)
 for(const j of [-.713,.421,.879]){
   b(x+k*j,y,z,.172,.769*v,.825,brass)
   b(x+k*j,y,z,.184,.587*v,.949,brass)
 }
 b(x+k*1.162,y,z,.874,.49*v,.51,iron)
 b(x+k*1.546,y,z,.231,.603*v,.631,bronze)
 b(x+k*1.689,y,z,.143,.402*v,.405,ink)
 l(x+k*1.775,y,z,.063,.238*v,.239,coral)
 for(const j of twin){
   b(x,y-.114*v,z+j*.47,.42,.382*v,.137,bronze,0,D)
   b(x,y-.107*v,z+j*.573,.206,.215*v,.102,gold)
 }
}

// Each panel shares its neighbours' endpoints. The foot of the sail lags
// the head under a gust, leaving the yardarm and the corner ropes fixed.
function sailing(ctx,p,t){
 const {b,l}=ctx
 const mx=-13.11,mz=5.064
 const crest=[
   '....+....','...+++...','..++#++..','+++###+++','..++#++..','...+++...','....+....'
 ]
 for(let j=0;j<9;j++){
   const h=(j+.5)/9,y=8.096-h*5.964
   const w=4.487-1.016*h
   const wind=sin(h*PI)*(.893+.214*sin(2.81*t-3.6*h))
   for(let i=-5;i<=5;i++){
     const u=i/5.5,x=mx+.155+wind*(1-u*u),z=mz+u*w
     const emblem=crest[j-1]?.[i+4]
     const c=abs(i)===5||j===8||j===0?wine:emblem==='#'?brass:emblem==='+'?cream:(i+j)%3?red:0xda4a39
     b(x,y,z,.161,.714,2*w/11+.066,c,-atan2(2*wind*u,w),0,u*.17)
   }
 }
 for(let i=0;i<7;i++){
   const r=i/7
   b(mx+.121+sin(t*4.95-r*5)*r*.426,8.792+.065*cos(t*4.91-r*5),mz-.235-i*.386,.095,.663-.437*r,.449,i===1?gold:red,.231*cos(t*4.95-r*5))
 }
 for(const k of twin){
   for(const z of [-6.47,.18,6.28])gunPort(ctx,p,k,z)
   const x=k*5.84,z=12.763
   for(let j=0;j<4;j++){
     const a=j*Q+t*3.1*k
     b(x+.694*sin(a),1.303,z+.694*cos(a),.262,.13,1.037,slate,a,.285)
     l(x+1.133*sin(a),1.309,z+1.133*cos(a),.271,.146,.17,gold,a)
   }
   b(x,1.381,z,.428,.192,.419,brass,D)
   for(let j=0;j<9;j++){
     const u=(t*.493+j*.873)%1,r=.23+u*.566
     const px=(k>0?5.67:-5.114)+u*1.27+(j%2?.388:-.388)+sin(t+6*u)*.151
     b(px,(j%2?2.824:3.64)+u*3.75,-12.57+cos(u*9)*.23,r,r*.681,r*.858,j%2?0xcb9e94:0xada0a0,u*4.95,.062)
   }
 }
}

function rotated(ctx,x,z,a){
 const dx=cos(a),dz=sin(a)
 const turn=f=>(u,y,v,w,h,d,c,yaw=0,r=0,t=0)=>f(x+u*dx+v*dz,y,z-u*dz+v*dx,w,h,d,c,a+yaw,r,t)
 return {b:turn(ctx.b),l:turn(ctx.l)}
}
function tiles({b,l},y,w,d,cap){
 const rise=cap?1.458:.828,run=hypot(d,rise),slope=atan2(rise,d)
 for(const k of twin){
   b(0,y+.5*rise,k*d*.5,2*w,.213,run,deep,0,0,k*slope)
   b(0,y-.093,k*d,2*w,.239,.303,green)
   b(0,y-.227,k*d,2*w,.103,.229,brass)
   const count=Math.ceil(2*w/.452)
   for(let j=0;j<count;j++){
     const x=w*((2*j+1)/count-1),lip=.355*(x/w)**8
     b(x,y+.127+lip*.51,k*.517*d,2*w/count-.035,.169,run+.22,j%3===0?0x269984:jade,0,0,k*(slope-lip/d))
     b(x,y+.159+lip,k*(d+.13),.216,.181,.281,j%4?green:bronze)
   }
   for(const j of twin){
     b(j*(w-.057),y+.687*rise,k*d*.506,.321,.31,run+.481,green,0,0,k*(slope-.134))
     b(j*w,y+.379,k*(d+.161),.343,.381,.387,brass,D)
     b(j*(w+.135),y+.616,k*(d+.197),.211,.301,.213,gold,D,j*-.37)
   }
 }
 b(0,y+rise+.149,0,2*w+.396,.389,.386,green)
 b(0,y+rise+.331,0,2*w+.42,.102,.112,brass)
 if(cap)for(const k of twin){
   b(k*w,y+rise+.468,0,.286,.482,.387,bronze,0,-k*.355)
   l(k*(w+.056),y+rise+.727,0,.219,.176,.201,honey,D)
 }
}
function warehouse(ctx,x,z,yaw){
 const f=rotated(ctx,x,z,yaw),{b,l}=f
 b(0,-1.532,0,8.23,2.911,5.81,ink)
 b(0,-.198,0,8.66,.421,5.98,slate)
 for(let j=0;j<2;j++){
   const y=j*3.034,w=3.481-j*.594,d=1.861-j*.186
   b(0,y+1.31,0,w*2,2.693,d*2,deep)
   b(0,y+.112,0,w*2+.76,.239,d*2+.732,bronze)
   for(let i=-2;i<=2;i++){
     const u=i*w*.39
     b(u,y+1.288,d+.05,w*.35,1.71,.132,green)
     l(u,y+1.494,d+.13,w*.297,1.134,.049,(i+j)%2?0xffac56:0xffdc95)
     for(const k of twin)b(u+w*.058*k,y+1.494,d+.166,.058,1.163,.061,bark)
     b(u,y+1.713,d+.187,w*.32,.098,.092,bark)
     b(u,y+.845,d+.187,w*.326,.128,.269,bronze)
   }
   for(const k of twin){
     for(const i of [-1,0,1]){
       const v=i*d*.611
       l(k*(w+.036),y+1.499,v,.081,1.16,d*.43,0xffad52)
       b(k*(w+.099),y+1.484,v,.099,1.316,.096,teak)
       b(k*(w+.132),y+1.733,v,.091,.097,d*.473,bronze)
     }
     for(const i of twin){
       b(k*(w+.053),y+1.318,i*(d+.092),.308,2.649,.287,wine)
       b(k*(w+.053),y+2.396,i*(d+.092),.478,.191,.52,brass)
     }
     b(k*w*.527,y+1.42,d+.203,.143,2.27,.177,wine)
   }
   b(0,y+2.314,d+.181,w*2+.537,.223,.302,teak)
   if(!j){
     for(let i=-3;i<=3;i++)b(i*.844,y+.421,d+.504,.112,.861,.111,wine)
     b(0,y+.791,d+.493,5.38,.155,.141,bronze)
   }
   tiles(f,y+2.685,w+.613,d+.775,j===1)
 }
 for(const k of twin){
   const px=x+cos(yaw)*k*3.47+sin(yaw)*2.673
   const pz=z-sin(yaw)*k*3.47+cos(yaw)*2.673
   lamp(ctx,px,1.919,pz,honey,3.88,2.59)
 }
}
function gantry(ctx){
 const {b,l}=ctx
 const x=8.157,z=-12.871
 b(x,-.613,z,4.258,1.032,3.11,deep)
 b(x,-.09,z,4.177,.328,2.348,brass)
 for(const k of twin){
   for(const j of twin)b(x+k*.852,2.637,z+j*.695,.261,5.35,.277,iron,0,k*.051)
   b(x,1.214,z+k*.713,2.236,.216,.159,bronze)
   for(let i=0;i<3;i++)beam(b,x-.869,1.364*i+.161,z+k*.695,x+.869,1.364*i+1.41,z+k*.695,.134,brass)
   b(x,4.769,z+k*.754,2.146,.332,.299,brass)
 }
 b(x,5.196,z,2.334,.748,1.917,bronze)
 b(x,5.569,z,2.551,.118,2.107,gun)
 for(const k of twin){
   const px=x-2.15,pz=z+k*.453
   b(px,5.792,pz,9.552,.213,.186,brass)
   b(px,6.603,pz,9.543,.243,.19,brass)
   for(let i=0;i<10;i++){
     const a=px-4.612+i*.918
     beam(b,a,5.819,pz,a+.92,6.606,pz,.112,teak)
   }
   beam(b,x+1.016,6.271,pz,x+.403,7.89,pz,.167,gun)
   cable(b,x+.403,7.89,pz,x-6.64,6.701,pz,.082,ink,.071)
 }
 b(x+1.96,5.331,z,1.445,1.608,1.279,gun)
 for(let j=0;j<3;j++)b(x+1.512+j*.454,5.297,z+.691,.176,1.366,.196,brass,0,.182)
 wheel(b,x+.08,3.821,z+.936,.609,.209,.184,bronze,0,12)
 lamp(ctx,x-6.823,6.446,z,honey)
 lamp(ctx,x,1.039,z+1.215,coral)
}
function harbor(ctx){
 const {b,l}=ctx
 warehouse(ctx,-15.141,-1.65,Q)
 warehouse(ctx,-4.953,-15.464,0)
 gantry(ctx)
 // Overhanging mill house on a timber trestle.
 const x=-14.886,z=7.208
 b(x+.675,-.391,z,4.888,.734,3.893,bark)
 for(const k of twin)for(const j of twin){
   b(x+k*1.31,-1.531,z+j*1.272,.478,6.24,.462,teak)
   beam(b,x+k*1.31,-3.14,z+j*1.363,x-k*1.311,-.316,z+j*1.363,.237,bronze)
 }
 disc(b,x,1.648,z,1.317,3.467,deep)
 for(const h of [.33,2.816,3.329])disc(b,x,h,z,1.39,.243,bronze)
 for(let j=0;j<5;j++)disc(b,x,3.51+j*.292,z,1.71-j*.293,.31,j%2?green:jade)
 lamp(ctx,x,5.286,z,coral)
 for(const k of twin){
   for(const j of [-2,-1,1,2]){
     const px=k*12.284,pz=j*4.81
     b(k*12.017,.061,pz,.991,.232,.56,green)
     b(px,.448,pz,.304,.899,.296,green)
     b(px,.653,pz,.417,.129,.412,bronze)
     lamp(ctx,px,1.025,pz,honey,3.714)
   }
   for(let j=-4;j<=4;j++){
     b(k*11.163,-2.42,j*2.37,1.041,3.711,1.152,slate)
     b(k*11.171,-1.516,j*2.37,1.273,.267,1.38,bronze)
     b(j*2.38,-2.31,k*11.282,1.182,3.346,1.11,deep)
     b(j*2.38,-1.893,k*11.282,1.333,.227,1.217,brass)
     l(j*2.38,-1.911,k*11.943,.618,.186,.055,honey)
   }
   for(const j of twin){
     const x=k*8.336,z=j*12.031
     for(let i=0;i<4;i++)b(x+i*.33*k,-.723,z,.263,2.424,.393,teak)
     b(x+.511*k,.466,z,1.351,.154,.438,bronze)
   }
 }
 // Cable of warm paper lamps opposite the cold wet apron.
 cable(b,-11.76,4.215,-10.752,6.319,4.646,-12.653,1.584,bark,.073,18)
 for(let i=0;i<9;i++){
   const u=(i+.5)/9,x=-11.76+u*18.079,y=4.215+.431*u-6.336*u*(1-u),z=-10.752-u*1.901
   b(x,y-.344,z,.419,.646,.425,wine)
   l(x,y-.351,z,.464,.476,.444,i%2?coral:honey)
   b(x,y-.756,z,.112,.26,.119,brass)
 }
}
function harborMotion({b,l},p,t){
 const yaw=1.268,dx=cos(yaw),dz=-sin(yaw),x=-13.424,z=7.443,y=3.36
 for(let j=0;j<5;j++){
   const a=j*TAU/5+t*.964
   const px=cos(a)*dx,py=sin(a),pz=cos(a)*dz
   b(x+px*1.446,y+py*1.446,z+pz*1.446,2.929,.127,.149,bronze,yaw,a)
   for(let i=0;i<5;i++){
     const r=1.17+i*.356
     b(x+px*r,y+py*r,z+pz*r,.346,.532+.068*i,.146,i===3?red:i===0?brass:cream,yaw,a,.152)
   }
   l(x+px*2.949,y+py*2.949,z+pz*2.949,.136,.879,.164,honey,yaw,a)
 }
 b(x,y,z,.766,.765,.421,gun,yaw,t*.964)
 b(x+.192,y,z+.19,.496,.497,.332,brass,yaw,-t*.964)
 l(x+.422,y,z+.218,.236,.221,.148,honey,yaw,t)
 const cx=2.969+sin(t*.427)*.872,cz=-12.75,cy=2.414+1.106*cos(t*.862)
 b(cx,5.896,cz,1.119,.418,1.175,gun)
 for(const k of twin){
   beam(b,cx+.166*k,5.858,cz,cx+.166*k,cy+1.527,cz,.072,ink)
   beam(b,cx,cy+1.527,cz,cx+k*.778,cy+.589,cz,.079,brass)
   b(cx+k*.669,cy,cz,.094,1.443,1.549,iron)
 }
 crate(b,cx,cy,cz,1.89,1.338,1.346,oak)
 b(cx,cy+1.581,cz,.487,.433,.398,bronze,0,D)
 for(const k of twin){
   const dx=8.244,dz=-11.771
   b(dx,3.827,dz,1.181,.15,.112,brass,0,k*D+t*.845)
 }
 // Slanted rain streaks have independent fall rates and a short bright
 // splash at the deck. Avoid bright moving pixels over the hero.
 for(let i=0;i<116;i++){
   const u=(i*.7548776+t*(1.123+.333*sin(i)))%1
   const x=31*((i*.56984029)%1-.5)+2.19*u,z=29*((i*.414213562)%1-.5)+.641*u
   if(inFront(p,x,8.7-9.29*u,z))continue
   if(u<.906)l(x,8.7-9.29*u,z,.022,.407+.161*sin(i),.021,i%5?0x84b7cb:ice,0,.249,-.071)
   else if(abs(x)<11.8&&abs(z)<11.8)l(x,.118,z,.203,.046,.073,blue,angle)
 }
}

const globeX=-14.146,globeZ=5.456,globeY=3.694
function observatory(ctx){
 const {b,l}=ctx,x=globeX,z=globeZ
 disc(b,x,-1.04,z,3.314,1.928,navy)
 for(let j=0;j<5;j++){
   disc(b,x,.101+j*.275,z,2.642-.344*j,.277,j%2?lapis:iron)
   band(j===1?l:b,x,.166+j*.275,z,2.601-.344*j,.091,.092,j===1?blue:brass,24)
 }
 b(x,1.848,z,.831,1.174,.832,bronze,D)
 for(const k of twin){
   const px=x+k*2.796*sz,pz=z-k*2.796*sx
   b(px,1.695,pz,.513,3.488,.698,lapis,angle)
   b(px,1.743,pz,.53,2.911,.719,bronze,angle)
   for(const h of [.322,1.026,2.739,3.41])b(px,h,pz,.633,.155,.881,brass,angle)
   b(px,globeY,pz,.612,.617,.81,bronze,angle,D)
   l(px+sx*.428,globeY,pz+sz*.428,.314,.311,.097,ice,angle,D)
 }
 wheel(b,x,globeY,z,2.874,.178,.191,brass,angle,48)
 wheel(l,x,globeY,z,2.686,.049,.121,0xffd079,angle,48)
 for(let j=0;j<32;j++){
   const a=j*TAU/32,r=2.888,px=x+r*sz*cos(a),py=globeY+r*sin(a),pz=z-r*sx*cos(a)
   b(px,py,pz,j%4===0?.624:.276,.084,.24,j%4===0?gold:bronze,angle,a)
   if(j%4===0)l(px+sx*.133,py,pz+sz*.133,.122,.129,.062,ice,angle,a+D)
 }
 ctx.lamps.push([x,globeY,z,0xffc559,6.92,3.4])
 // Split observatory dome and three tiers of blue glass.
 const tx=-3.031,tz=-15.818
 disc(b,tx,-1.306,tz,4.192,2.58,iron)
 disc(b,tx,1.12,tz,3.507,2.249,navy)
 for(let i=0;i<20;i++){
   const a=i*TAU/20
   b(tx+3.793*sin(a),1.156,tz+3.793*cos(a),.386,2.341,.491,lapis,a)
   l(tx+3.766*sin(a+.154),1.096,tz+3.766*cos(a+.154),.369,1.361,.248,blue,a)
 }
 for(let j=0;j<7;j++){
   const r=3.785*Math.sqrt(1-(j/7)**2)
   for(const k of twin){
     const width=r-.423
     b(tx+k*(.421+width*.5),2.572+j*.475,tz,width,.481,1.821*r,j%2?0x295380:0x32618f)
     b(tx+k*(.421+width*.35),2.579+j*.475,tz,width*.69,.489,r*2.041,j%2?0x295380:0x32618f)
     b(tx+k*.482,2.617+j*.475,tz,.151,.523,2.163*r,brass)
   }
 }
 // Meridional brass telescope on a stone swivel.
 const cx=5.665,cz=-13.765
 disc(b,cx,-.663,cz,3.286,1.221,iron)
 for(let j=0;j<3;j++)disc(b,cx,.177+j*.339,cz,2.413-.384*j,.35,j===1?brass:lapis)
 for(const k of twin){
   beam(b,cx+k*1.282,.856,cz,cx,3.512,cz,.375,bronze)
   b(cx,2.943,cz+k*.761,.382,2.017,.366,brass)
 }
 wheel(b,cx,3.691,cz+.961,.721,.167,.216,bronze,0,16)
 const a=1.132,tilt=-.446
 const tube=(f,d,w,h,c,r=0)=>f(cx+d*cos(tilt)*sin(a),3.64-d*sin(tilt),cz+d*cos(tilt)*cos(a),w,w,h,c,a,r,tilt)
 tube(b,0,1.122,5.477,navy)
 tube(b,0,1.059,5.469,lapis,D)
 for(const d of [-2.612,-2.178,-.717,.648,1.842,2.638])tube(b,d,1.332,.198,brass)
 tube(b,2.883,1.558,.513,bronze)
 tube(b,3.154,1.369,.135,gun)
 tube(l,3.239,1.118,.053,ice)
 tube(l,3.292,.588,.055,blue,D)
 tube(b,-2.861,.745,.531,bronze)
 for(const k of twin){
   for(let j=-3;j<=3;j++){
     const z=j*3.139
     b(k*11.627,-1.294,z,.856,2.796,1.129,navy)
     b(k*11.667,-.383,z,1.034,.182,1.348,brass)
     l(k*12.117,-1.202,z,.088,.831,.413,blue)
     b(z,-1.427,k*11.734,1.221,3.156,.817,lapis)
     b(z,-.594,k*11.848,1.311,.201,1.038,bronze)
     l(z,-1.224,k*12.171,.417,.694,.096,violet)
   }
   for(const j of twin){
     const x=k*11.56,z=j*11.56
     b(k*11.19,-.519,j*11.19,1.77,1.169,2.261,navy,D*k*j)
     disc(b,x,.311,z,.878,.611,iron)
     disc(b,x,.651,z,.782,.131,brass)
     lamp(ctx,x,1.019,z,j===k?blue:violet,4.58,3.013)
   }
 }
 for(const [x,z,h] of [[-12.91,-4.226,3.24],[-13.195,-6.349,5.639],[-13.341,-8.569,2.662],[11.72,-11.871,2.491]]){
   b(x,h*.437,z,1.241,h,1.271,lapis,D)
   b(x,h*.923,z,1.498,.311,1.516,bronze,D)
   b(x,h*.976,z,1.272,.233,1.293,slate,D,.112)
   l(x+.251,h*.531,z+.679,.133,h*.59,.096,blue,.312)
 }
}

// An inclined orbit in a rotating frame. The rings, nodes, and planets
// describe actual tilted circles around a common moving solar axis.
function orbit({b,l},r,yaw,inclination,phase,col,n){
 const ax=cos(yaw),az=-sin(yaw),bx=sin(yaw)*cos(inclination),by=sin(inclination),bz=cos(yaw)*cos(inclination)
 let x,y,z
 for(let j=0;j<=n;j++){
   const a=phase+j*TAU/n,u=r*cos(a),v=r*sin(a)
   const px=globeX+ax*u+bx*v,py=globeY+by*v,pz=globeZ+az*u+bz*v
   if(j)beam(b,x,y,z,px,py,pz,.116,brass,.077)
   if(!j){
     b(px,py,pz,.512,.517,.511,bronze,phase,D)
     l(px,py,pz,.468,.468,.469,col,yaw,D,phase)
     l(px,py,pz,.463,.466,.467,col,phase,D)
   }else if(j%6===0)l(px,py,pz,.145,.14,.146,gold,a,D)
   x=px;y=py;z=pz
 }
}
function astronomy(ctx,p,t){
 const {b,l}=ctx
 orbit(ctx,2.334,t*.374,1.062,t*.821,blue,36)
 orbit(ctx,1.931,-t*.358+.439,-.85,1.2-t*.64,violet,30)
 orbit(ctx,1.406,t*.177+1.32,.415,t*1.227,mint,24)
 const r=.829+.043*sin(t*3.94)
 for(let j=0;j<3;j++)l(globeX,globeY,globeZ,r*1.476,r*1.464,r*1.478,j===0?ivory:honey,t*.536+j*D,j*D,-t*.113)
 for(let j=0;j<8;j++){
   const a=j*D+t*.318
   l(globeX+cos(a)*sz*r,globeY+sin(a)*r,globeZ-cos(a)*sx*r,.714,.093,.11,ivory,angle,a)
 }
 // A chart etched into the deck moves in the same direction as the orrery.
 for(let j=0;j<3;j++){
   const r=[2.771,4.921,9.687][j]
   for(let i=0;i<9;i++){
     const a=j*2.136+t*(j===1?-.178:.269)-.053*i
     const x=r*sin(a),z=r*cos(a)
     l(x,.093,z,i===0?.185:.105,.046,i===0?.192:.162-i*.013,i===0?ice:j===1?gold:blue,a+D)
   }
 }
 for(let j=0;j<19;j++){
   const a=j*2.412+t*.066,r=15.8+1.524*cos(j*6.58)
   const x=r*sin(a),z=r*cos(a),y=-1.821+sin(t*.52+j*1.286)*1.342
   const side=1.038+.567*sin(j*3.417)
   b(x,y,z,1.667*side,.747*side,1.222*side,j%3?lapis:iron,a,t*.169+j,.34*sin(j))
   l(x,y,z,1.691*side,.109*side,1.261*side,j%2?violet:blue,a,t*.169+j,.34*sin(j))
 }
}

// A distant orthographic layer uses its own local basis. Volumes, broken
// rings and ships have real depth; the gradient lies behind all of them.
function firmament(group,stage){
 const rows=[
   [0x9c547d,0xf48465,0xffbd77,0xffd48b,0xfa987e,0x915793,0x593c77],
   [0x223454,0x346083,0x6694ae,0x587899,0x335578,0x2a3a63,0x141e3e],
   [0x090b2c,0x151449,0x252060,0x101a46,0x172d5a,0x16193c,0x0e0c23]
 ][stage-1]
 const geo=new T.PlaneGeometry(144,64,1,32),v=geo.attributes.position
 const colors=new Float32Array(3*v.count),ca=new T.Color(),cb=new T.Color()
 for(let i=0;i<v.count;i++){
   const k=clamp((v.getY(i)+15)/30)*(rows.length-1),j=Math.floor(k)
   ca.setHex(rows[j]).lerp(cb.setHex(rows[Math.min(rows.length-1,j+1)]),k-j).toArray(colors,3*i)
 }
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 const mat=new T.MeshBasicMaterial({vertexColors:true,fog:false})
 const gradient=new T.Mesh(geo,mat)
 gradient.name='skydeck-dusk'
 gradient.position.z=-16
 group.add(gradient)
 return ()=>{geo.dispose();mat.dispose()}
}
function vapor(l,x,y,z,r,shade,rim,top,roll){
 l(x,y,z,r*2.41,r*.335,r*.53,shade)
 for(let j=-2;j<=2;j++){
   const h=(.434+roll()*.297)*(1-.21*abs(j)),w=.309+roll()*.373
   const px=x+r*(.408*j-.043),py=y+r*.71*h
   l(px,py,z+r*.02,w*r,h*r,r*.421,shade)
   l(px+r*.009,py+h*.456*r,z+r*.061,w*r,r*.096,r*.383,rim)
   if(j%2===0)l(px+r*.015,py+h*.612*r,z+r*.091,w*r*.614,r*.137,r*.33,top)
 }
 l(x+r*.148,y-r*.195,z+.092,r*1.886,.162*r,r*.392,shade)
 l(x+r*.086,y-r*.313,z+.109,r*1.076,.076*r,r*.266,shade)
}
function convoy(l,x,y,z,s){
 const roof=0x8a415e,base=0x613551
 l(x,y,z,s*2.51,.391*s,.481*s,roof)
 l(x,y-.204*s,z,1.736*s,.241*s,.435*s,base)
 l(x,y+.639*s,z,.087*s,2.667*s,.153*s,base)
 for(const i of twin){
   l(x+i*.523*s,y+.929*s,z,.851*s,1.096*s,.131*s,i<0?0xb85d57:0xd57e63,0,-i*.11)
   l(x+i*.434*s,y+1.546*s,z,.733*s,.186*s,.117*s,roof)
   l(x+i*1.144*s,y+.144*s,z,.336*s,.226*s,.177*s,base)
 }
 for(let i=-2;i<=2;i++)l(x+i*.343*s,y-.041*s,z+.251*s,.13*s,.091*s,.044*s,0xffd08d)
 beam(l,x-1.152*s,y+.221*s,z,x,y+1.796*s,z,.046*s,roof)
 beam(l,x+1.152*s,y+.221*s,z,x,y+1.796*s,z,.046*s,roof)
}
function dusk(l,roll){
 const x=-14.832,y=5.973
 for(let j=-15;j<=15;j++){
   const width=5.658*Math.sqrt(1-(j/15.56)**2)
   l(x,y+j*.184,-6,width,.19,.16,j<0?0xffcd6d:0xffeca2)
 }
 for(let j=0;j<18;j++){
   const d=j%2?-1:1
   l(x+d*(3.529+roll()*3.04),y-3+roll()*4.513,-5.41,.91+roll()*3.1,.055+roll()*.116,.076,0xffcc7d)
 }
 for(let i=0;i<12;i++){
   vapor(l,(i%2?1:-1)*(10.731+roll()*12),-11.147+i*1.758,-4.43+i*.128,1.512+roll()*1.906,
     0xd97b70,0xffae69,0xffda8b,roll)
 }
 convoy(l,14.33,6.29,-1.06,.912)
 convoy(l,17.717,5.345,-1.085,.508)
 convoy(l,-16.074,-3.264,-1.16,.663)
 for(let i=0;i<6;i++){
   const x=(i%2?1:-1)*(12.68+roll()*7.7)
   vapor(l,x,-9.899+i*.716,.523+i*.478,1.816+roll()*2.394,0xf3916c,0xffc982,0xffedba,roll)
 }
}
function storm(l,roll){
 for(let i=0;i<10;i++)vapor(l,(i%2?1:-1)*(12+roll()*11.6),-5.742+i*1.973,-4.5+i*.18,1.996+roll()*2.381,0x40557b,0x69819e,0x7b9db4,roll)
 for(let i=0;i<12;i++){
   const x=(i%2?1:-1)*(11.512+roll()*10.16)
   const y=-9.7+roll()*15.82,z=-2.244+i*.321,r=.746+roll()*.919
   l(x,y,z,2.186*r,.729*r,.629*r,0x283e59)
   for(let j=-2;j<=2;j++){
     const h=r*(.889+(2-abs(j))*.887+roll()*.943)
     l(x+j*.38*r,y-h*.5,z,.39*r,h,.571*r,0x293f64)
   }
   for(let j=0;j<3;j++){
     const w=(1.66-.38*j)*r,py=y+.452*r+j*.641*r
     l(x,py,z,w,.681*r,.516*r,0x26354f)
     l(x,py+.362*r,z,w+.731*r,.21*r,.644*r,0x1c4c64)
     l(x,py+.527*r,z,w+.445*r,.136*r,.537*r,0x35617b)
     for(const k of twin)l(x+.381*k*w,py,z+.269*r,.081*r,.182*r,.05,0xffbe69)
   }
   l(x,y+2.637*r,z,.091*r,1.06*r,.16,0x233954)
 }
 for(let i=0;i<4;i++)vapor(l,(i%2?1:-1)*(14.751+roll()*6.254),-9.166+i*.74,2.363+i*.426,2.716+roll()*1.726,0x3b5d79,0x72a1b1,0x9abcc3,roll)
}
function eclipse(l,roll){
 for(let i=0;i<334;i++){
   const x=51*roll()-25.5,river=i<205
   const y=river?-.373*x+1.543*sin(x*.261)+3.206*(roll()+roll()-1):roll()*30-15
   const r=.034+roll()**3*.098
   const c=i%7===0?ivory:river?0xb3faff:i%2?blue:violet
   l(x,y,-9+roll()*2,r,r,r,c,0,i%2?D:0)
   if(i%21===0){
     l(x,y,-6.81,.515,.041,.046,c)
     l(x,y,-6.814,.033,.612,.034,c)
   }
 }
 // The visible hemisphere is built in courses. A displaced shadow cuts a
 // crescent into the illuminated upper limb, behind a fragmented ice ring.
 const x=-14.46,y=-5.492,r=3.658
 for(let i=-19;i<=19;i++){
   const v=i/19.57,w=Math.sqrt(1-v*v)*r,dy=y+v*r
   l(x,dy,-2.611,w*2,.196,.247,i>8?0xa3eaff:i>0?0x509af7:0x434abd)
   const shadow=w*(1.716-.66*Math.max(0,v))
   l(x-w+.5*shadow,dy,-2.364,shadow,.193,.245,i>2?0x171641:0x191744)
   if(i>1&&i<15)l(x+w-.131,dy,-2.129,.231,.187,.213,i%2?0xdafaff:0x84dafe)
 }
 for(let i=0;i<92;i++){
   if(i%13===0||i>51&&i<58||i>17&&i<26)continue
   const a=i*TAU/92,rad=5.595+.142*sin(i*4)
   const px=x+cos(a)*rad,py=y+sin(a)*rad*.287+cos(a)*rad*.442
   const pz=-2.26+sin(a)*4.136
   const c=i%5===0?ivory:i%3?0x8c88ff:0x58bafd
   l(px,py,pz,.421,.171,.504,c,a,.382,0)
   if(i%3===0)l(px+.274,py-.43,pz,.184,.116,.223,ice,a,a)
 }
 for(let i=0;i<24;i++){
   const px=13.68+roll()*5.622,py=4.2+roll()*5.589
   const r=roll()*.524+.053
   l(px,py,-1.066,r,r*.713,r*.881,i%2?0x4a53a4:0x323274,i*.69,i)
 }
}

// Soft haloes for the sun, rain gap and star river. These are all stamped
// once into a single transparent batch, behind the depth-tested deck.
function haze(group,stage){
 const size=48,pixels=new Uint8Array(size*size*4)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const r=hypot((i+.5)/size-.5,(j+.5)/size-.5)*2
   const off=4*(j*size+i)
   pixels[off]=pixels[off+1]=pixels[off+2]=255
   pixels[off+3]=Math.round(255*Math.max(0,1-r*r)**3)
 }
 const map=new T.DataTexture(pixels,size,size)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 const geo=new T.PlaneGeometry(1,1)
 const mat=new T.MeshBasicMaterial({map,transparent:true,fog:false,opacity:.46,blending:T.AdditiveBlending,depthWrite:false})
 const mesh=new T.InstancedMesh(geo,mat,32)
 mesh.name='skydeck-haze';mesh.count=0;mesh.renderOrder=-3
 const stamp=new T.Object3D(),color=new T.Color()
 function fog(x,y,w,h,c,a=0){
   stamp.position.set(x,y,4.963)
   stamp.scale.set(w,h,1);stamp.rotation.z=a;stamp.updateMatrix()
   mesh.setMatrixAt(mesh.count,stamp.matrix)
   mesh.setColorAt(mesh.count++,color.setHex(c))
 }
 if(stage===1){
   fog(-14.83,5.97,16,16,0xffae56)
   fog(-14.83,5.97,23,2.163,0xffce74)
   fog(14.659,4.612,20.639,7.44,0xf48954)
 }else if(stage===2){
   fog(-14.321,4.967,13.292,11.096,0x447be3)
   fog(15.227,-3.089,8.32,28.629,0x43aecf,-.532)
 }else{
   for(let i=-12;i<=12;i++){
     const x=i*1.976
     fog(x,-.373*x+1.543*sin(x*.261),9.762,i%2?5.121:1.622,i%2?0x205ab9:0x55bbff,-.419)
   }
   fog(-12.456,-3.514,8.98,8.92,0x6547cb)
 }
 group.add(mesh)
 return ()=>{geo.dispose();mat.dispose();map.dispose()}
}

function dust({l,stage},seeds,t,p){
 for(const [x,y,z,u] of seeds){
   const px=x+.633*sin(t*.49+u*22),pz=z+.832*cos(t*.26+u*18)
   const f=(y+t*(.044+u*.056))%1,r=.026+.038*sin(f*PI)
   if(inFront(p,px,-.643+f*6.476,pz))continue
   l(px,-.643+f*6.476,pz,r,stage===1?r*1.831:r,r,stage===1?u>.54?ivory:honey:u>.64?ice:blue,0,t+u)
 }
}

export function createDeckView(scene,s,cube,solid,glow){
 const m=s.m,stage=m.sky,room=m.rooms[0],lamps=[]
 const roll=rng(m.seed^Math.imul(stage,0x52f1bd))
 const root=new T.Group(),sky=new T.Group()
 root.name='skydeck-'+stage;sky.name='skydeck-distance'
 root.add(sky)
 sky.rotation.set(-pitch,angle,0,'YXZ')
 const cleanGradient=firmament(sky,stage),cleanHaze=haze(sky,stage)
 const stone=painter(root,cube,solid,'structure',0,true)
 const lamp=painter(root,cube,glow,'inlays',0,false)
 const far=painter(sky,cube,glow,'sky',0,false)
 const moving=painter(root,cube,solid,'motion',384,true)
 const sparks=painter(root,cube,glow,'weather',224,false)
 const fixed={b:stone.box,l:lamp.box,roll,lamps,stage},dynamic={b:moving.box,l:sparks.box,stage}
 pavement(fixed)
 if(stage===1){
   compass(fixed);ship(fixed);dusk(far.box,roll)
 }else if(stage===2){
   inlay(fixed);harbor(fixed);storm(far.box,roll)
 }else{
   orbits(fixed);observatory(fixed);eclipse(far.box,roll)
 }
 fittings(fixed,room)
 const motes=Array.from({length:stage===2?0:64},()=>[roll()*30-15,roll(),roll()*30-15,roll()])
 stone.finish();lamp.finish();far.finish()
 scene.add(root)
 let released=false
 function draw(s,time,dt,alpha=1){
   if(released)return
   root.visible=s.m===m
   if(!root.visible)return
   const p=s.p
   const back=31*cos(pitch)
   sky.position.set(-sx*back+p.x*.49,-31*sin(pitch)+.829,-sz*back+p.z*.49)
   crowns(dynamic,p,room.solids,time)
   if(stage===1)sailing(dynamic,p,time)
   else if(stage===2)harborMotion(dynamic,p,time)
   else astronomy(dynamic,p,time)
   dust(dynamic,motes,time,p)
   moving.finish();sparks.finish()
 }
 function release(){
   if(released)return
   released=true
   root.removeFromParent()
   root.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
   cleanGradient();cleanHaze()
 }
 draw(s,0,0,1)
 return {lamps,draw,release}
}
