import * as T from './vendor/three.module.min.js'
import {boxShadow} from './stone.js'
import {modes,distance} from './map.js'
import {railWidth,railFlags,railSeals,railYaw,railSin,railCos,railAltitude,railCast,railBoard,skyrailHint} from './skyrail.js'

const ink=0x11233a,night=0x19243a,brass=0xd58a44,sun=0xffc849,teak=0x854131,oak=0xb86738
const milk=0xffefb9,ice=0xbaffff,foam=0x5effc5,sea=0x16bec7,deep=0x106372,ruby=0xc03242
const steel=0x536889,iron=0x334460,silver=0xb2cbe3,scarlet=0xff4946,mango=0xff8932,violet=0xb578ff
const lapis=0x392e68,amethyst=0x8a55bd,stone=0x434369,pine=0x3c9877,rose=0xeb799c
const coats=[0x1da694,0x914fa0,0xda672b],hats=[0xfebe57,0xff9080,0xb9ffec]
const sides=[-1,1],tau=2*Math.PI
const {sin,cos,atan2,min,max,abs,PI,hypot}=Math
const matrix=new T.Object3D(),tint=new T.Color()
const clamp=t=>max(0,min(1,t))
const lerp=(a,b,t)=>a+(b-a)*t

// Two draws, regardless of the passenger count. The load cable, support
// lattice and far islands are a static prefix, uploaded only on takeoff.
function group(scene,c,cube,material,glow,limit){
 const mesh=new T.InstancedMesh(cube,material,limit)
 mesh.name=glow?'skyrail-lamps':'skyrail-galleon'
 mesh.castShadow=mesh.receiveShadow=!glow
 if(!glow)mesh.customDepthMaterial=boxShadow
 mesh.position.set(c.x,0,c.z)
 mesh.rotation.y=railYaw
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,2,44),62)
 mesh.count=0;mesh.visible=false
 mesh.setColorAt(0,tint)
 const attrs=[mesh.instanceMatrix,mesh.instanceColor]
 for(const a of attrs)a.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 let n=0,prefix=0,reset=true
 function box(x,y,z,w,h,d,col,roll=0,pitch=0,yaw=0){
   matrix.position.set(x,y,z)
   matrix.rotation.set(pitch,yaw,roll,'YXZ')
   matrix.scale.set(w,h,d)
   matrix.updateMatrix()
   mesh.setMatrixAt(n,matrix.matrix)
   mesh.setColorAt(n++,tint.setHex(col))
 }
 function clear(){prefix=n=0;reset=true}
 function freeze(){prefix=n}
 function finish(){
   mesh.visible=n>0;mesh.count=n
   const start=reset?0:prefix
   if(n>limit)throw RangeError(mesh.name+' instance budget')
   for(const attr of attrs){
     attr.clearUpdateRanges()
     attr.addUpdateRange(start*attr.itemSize,(n-start)*attr.itemSize)
     attr.needsUpdate=true
   }
   n=prefix;reset=false
 }
 return {mesh,box,clear,freeze,finish,dispose(){mesh.removeFromParent();mesh.dispose()}}
}

// A vertical hoop, in front of a basket or an unbroken gold seal.
function hoop(l,x,y,z,r,n,col,offset=0){
 for(let i=0;i<n;i++){
   const a=tau*i/n+offset
   l(x+sin(a)*r,y+cos(a)*r,z,4.85*r/n,.073,.105,col,-a)
 }
}
function beam(b,x,y,z,X,Y,Z,w,col){
 const h=hypot(X-x,Z-z)
 b((x+X)/2,(y+Y)/2,(z+Z)/2,w,w,hypot(h,Y-y),col,0,atan2(y-Y,h),atan2(X-x,Z-z))
}
function crystal(b,l,u,y,d,s,k){
 b(u,y,d,.74*s,1.86*s,.68*s,lapis,k,0,.37)
 b(u-.23*s*sin(k),y+.23*s*cos(k),d,.65*s,1.5*s,.72*s,amethyst,k,0,.37)
 l(u-.9*s*sin(k),y+.9*s*cos(k),d,.47*s,.44*s,.47*s,violet,k,0,.37)
 l(u-1.18*s*sin(k),y+1.18*s*cos(k),d,.25*s,.2*s,.27*s,ice,k,0,.37)
}
function crag(b,l,x,y,z,r,n){
 for(let i=0;i<4;i++){
   const theta=i*2.31+n,j=r*(1-i*.21)
   b(x+.53*cos(theta),y-(i+.34)*r*.63,z+.37*sin(theta),
    j*1.72,r*.83,j*1.58,i%2?iron:stone,.07*i,0,theta)
 }
 b(x,y+.14,z,r*1.94,.35,r*1.55,lapis,0,0,n)
 b(x,y+.39,z,r*1.68,.2,r*1.31,pine,0,0,n)
 crystal(b,l,x,y+r*.83,z,r*.54,.1*cos(n))
 crystal(b,l,x+r*.49,y+r*.43,z+.1,r*.35,-.53)
 crystal(b,l,x-r*.32,y+r*.54,z+r*.38,r*.34,.45)
 for(let j=0;j<4;j++){
   const g=j*.725+n,rho=r*(.89+j*.057)
   b(x+sin(g)*rho,y-.3-j*.68,z+cos(g)*rho,.31,.44,.51,amethyst,.7,g,g)
 }
}
function cableway(b,l){
 for(const s of sides){
   const x=5.2*s
   for(let j=14;j<96;j+=2){
     const h=railAltitude(j)+1.39,next=railAltitude(j+2)+1.39
     beam(b,x,h,j,x,next,j+2,.124,iron)
     beam(l,x,h+.069,j,x,next+.069,j+2,.036,j%4?sea:milk)
     if(j%4===0){
       b(x,h-.24,j,.23,.61,.16,brass)
       l(x,h-.66,j,.245,.41,.235,j%8?foam:violet)
       b(x,h-.887,j,.28,.083,.265,ink)
     }
   }
   for(let j=0;j<4;j++){
     const d=21+j*26,y=railAltitude(d)+1.39,ux=x+s*.56
     b(ux,y-4.8,d,.71,10.3,.72,ink)
     for(const t of sides)b(ux+.3*t,y-4.63,d+.362,.13,10.6,.13,brass)
     b(ux,y-.58,d,2.3,.39,.97,steel)
     for(let k=0;k<4;k++){
       b(ux,y-k*2.5-.87,d,.99,.23,.97,steel)
       b(ux,y-k*2.5-.87,d+.51,.63,.108,.079,k?deep:sun)
     }
     beam(b,ux,y-4,d,ux,y-1.03,d-2.47,.27,night)
     beam(b,ux,y-4,d,ux,y-1.03,d+2.47,.27,night)
     b(ux,y+.48,d,.52,.93,.53,brass)
     l(ux,y+.55,d+.11,.36,.59,.47,j%2?sun:foam)
     b(ux,y+.999,d,1.4,.23,1.33,ink)
     b(ux,y+1.221,d,.91,.253,.9,brass)
     b(ux,y+1.64,d,.19,.71,.21,sun)
     for(let k=0;k<3;k++)b(ux+s*(k*.44+.32),y+1.78+.1*k,d,.455,.55-.11*k,.073,s===1?rose:sea,s*.13)
     crag(b,l,ux+.75*s,y-10.13,d,2.62,j*.47+s)
   }
   for(let j=0;j<4;j++)crag(b,l,s*(9.9+(j%2)*2.7),-3+3.72*sin(j+s),33+j*19+s*3.17,2.1+.93*cos(j+s),j*2+s)
 }
 for(const a of [21,47,73]){
   const h=railAltitude(a)-3.3
   b(0,h,a,11.83,.41,.48,iron)
   l(0,h+.24,a,10.33,.067,.073,sea)
   for(let j=-5;j<=5;j++){
     b(j,h-.78,a,.138,1.68,.17,steel,(j&1)?.72:-.72)
     if(!(j%2))l(j,h-1.42,a,.28,.29,.31,violet,PI/4)
   }
   b(0,h-1.54,a,11.83,.23,.25,ink)
 }
}
function dock(b,l,c,t){
 const used=c.phase==='done'
 b(0,.084,0,2.42,.12,2.11,ink)
 b(0,.159,0,1.88,.091,2.03,deep)
 for(const s of sides){
   b(s*.87,.225,0,.19,.18,2.35,brass)
   b(s*.95,.48,-.79,.48,.776,.5,teak)
   b(s*.95,.96,-.79,.52,.25,.51,ink)
   b(s*.95,1.21,-.79,.35,.43,.33,used?iron:sea)
   b(s*.95,1.55,-.79,.54,.26,.49,brass)
   for(let i=-1;i<2;i++)l(s*.86,.35,i*.74,.1,.065,.44,used?steel:ice)
   if(!used){
     l(s*.95,1.22,-.76,.383,.266,.34,foam)
     // Two furled wings with brass ribs leave the crossway open.
     for(let i=0;i<4;i++){
       const u=s*(1.31+i*.165)
       b(u,1.29+.19*i,-.45,.182,1+i*.214,.31,i===2?sea:milk,-s*.31)
       b(u+.087*s,1.88+.292*i,-.45,.19,.2,.315,brass,-s*.31)
     }
   }
 }
 if(used)return
 for(let i=0;i<27;i++){
   const a=tau*i/27+t*.57
   l(railBoard*sin(a),.26,railBoard*cos(a),.19,.064,.085,i%3?foam:ice,0,0,a)
 }
 const h=1.99+.16*sin(t*3)
 for(const s of sides){
   l(s*.32,h+.29,0,.85,.145,.17,foam,s*.63)
   l(s*.18,h+.51,0,.57,.134,.18,ice,s*.68)
 }
 l(0,h+.79,0,.34,.35,.35,sun,PI/4,0,t*.78)
}
function miner(b,l,x,y,z,i,t,waving){
 const coat=coats[i],hat=hats[i],dark=i===1?0x401d35:0x643830
 const step=.04*sin(t*6+i*1.2)
 for(const s of sides)b(x+s*.127,y+.14,z,.188,.25,.29,dark)
 y+=step
 b(x,y+.4,z,.485,.476,.36,coat)
 b(x,y+.34,z,.525,.078,.376,brass)
 b(x,y+.529,z+.038,.355,.062,.324,milk)
 for(const s of sides){
   const up=waving&&s===1,a=s*(up?2.36+.47*sin(i+t*8):.23)
   b(x+s*.29+.127*sin(a),y+.54-.127*cos(a),z,.16,.319,.195,coat,a)
   b(x+s*.29+.293*sin(a),y+.54-.293*cos(a),z,.156,.153,.18,0xf9bd86,a)
 }
 b(x,y+.811,z,.591,.492,.537,0xf5b782)
 b(x,y+.748,z+.242,.606,.245,.117,dark)
 b(x,y+.89,z+.269,.625,.15,.069,night)
 for(const s of sides)l(x+s*.128,y+.89,z+.308,.146,.073,.031,ice)
 b(x,y+.831,z+.34,.131,.113,.119,0xffd19c)
 b(x,y+1.058,z,.746,.074,.677,hat)
 b(x,y+1.176,z,.607,.177,.573,hat)
 b(x,y+1.207,z,.174,.182,.592,brass)
 l(x,y+1.177,z+.307,.168,.169,.063,milk,PI/4)
}
function windmill(b,l,x,y,d,t,s,red=false){
 b(x,y-.68,d,.21,1.7,.33,night)
 for(let i=0;i<4;i++){
   const a=i*PI*.5+s*t*(red?3.61:1.62),u=sin(a),v=cos(a)
   b(x+u*.74,y+v*.74,d+.16,.158,1.5,.147,brass,-a)
   b(x+u*.991+v*.139,y+v*.991-u*.139,d+.16,.301,.963,.21,red?ruby:steel,-a)
   l(x+u*1.48+v*.114,y+v*1.48-u*.114,d+.166,.39,.104,.22,red?scarlet:ice,-a)
   l(x+u*1.19+v*.22,y+v*1.19-u*.22,d+.29,.041,.63,.075,red?mango:foam,-a)
 }
 b(x,y,d+.28,.46,.47,.365,ink,t*s)
 l(x,y,d+.48,.288,.28,.14,red?scarlet:sun,t*s)
}
function passenger(b,l,c,i,t,d){
 const side=c.signals[i],x=side*railWidth,z=railFlags[i]
 if(abs(z-d)>17)return
 const lifted=c.crew&1<<i,bright=c.phase==='rescue'&&abs(z-d)<=railCast
 const h=railAltitude(z),y=h-.256+.105*sin(2.1*t+i)
 if(!lifted){
   miner(b,l,x,y,z,i,t,true)
   hoop(l,x,y+.84,z,1.39,26,bright?sun:foam,t*.43)
   for(const s of sides)l(x+s*.227,y+2.56+.13*sin(t*4),z,.62,.175,.15,ice,s*.7)
   l(x,y+.126,z,.689,.081,.537,foam)
 }
 b(x,y-.17,z,1.36,.29,1.24,teak)
 b(x,y-.34,z,1.09,.139,.97,brass)
 for(const s of sides){
   b(x+s*.564,y+.041,z,.14,.48,1.3,steel)
   beam(b,x+s*.55,y+.18,z-.48,side*5.18,h+1.38,z+s*1.73,.057,brass)
 }
}
function hazard(b,l,c,i,t,d){
 const side=c.gaps[i],x=side*railWidth,z=railSeals[i]
 if(abs(z-d)>16)return
 const h=railAltitude(z)
 windmill(b,l,-x,h+.861,z,t,-side,true)
 hoop(l,-x,h+.861,z,1.761,21,scarlet,-t*.313)
 if(i>=c.index){
   hoop(l,x,h+.88,z,1.527,19,sun,t*.531)
   b(x,h+.88,z,.938,.938,.351,brass,PI/4,0,t*1.62)
   l(x,h+.88,z,.776,.777,.484,sun,PI/4,0,t*1.62)
   for(const s of sides)l(x,h+.88,z+s*.27,.35,.35,.163,milk,PI/4)
 }
}
// The wings tilt under lateral load while the floor stays level. A counter-
// rotating pair of hubs and cable rollers shares the yaw of the flight deck.
function skiff(b,l,c,x,y,z,t,roll){
 const fold=c.fold,damaged=c.hit>0
 const tone=damaged?scarlet:c.path==='storm'?sun:foam
 const width=.71+.48*fold
 b(x,y-.27,z,width*2,.33,2.67,ink)
 b(x,y-.112,z,width*1.93,.18,2.57,teak)
 b(x,y-.48,z,width*1.83,.22,2.33,deep)
 for(let j=-3;j<=3;j++){
   b(x,y-.04,z+j*.348,width*1.9,.073,.313,j%2?oak:0xc97641)
 }
 b(x,y-.15,z-1.3,width*1.68,.22,.48,brass)
 b(x,y-.24,z-1.55,width*1.1,.25,.26,steel)
 b(x,y-.16,z-1.72,.74,.23,.209,ink)
 l(x,y-.04,z-1.76,.52,.088,.16,tone)
 for(const s of sides){
   const edge=x+s*width,d=2.46+.152*sin(t*5)
   b(edge,y+.073,z,.195,.288,2.74,brass)
   b(edge,y+.156,z,.151,.216,2.67,ink)
   l(edge,y+.26,z,.115,.068,1.837,tone)
   for(const q of sides){
     b(edge,y+.273,z+q*1.2,.242,.55,.206,teak)
     l(edge,y+.553,z+q*1.2,.213,.141,.18,milk)
   }
   const rear=x+s*width*.82
   b(rear,y-.059,z+1.43,.369,.489,.384,brass)
   l(rear,y-.07,z+1.685,.27,.31,.14,tone)
   l(rear,y-.18,z+1.82+.34*d,.091,.115,d*.581,tone,0,.168)
   for(let j=0;j<5;j++){
     const u=(t*2.1+j*.2)%1,size=(1-u)*.102+.024
     l(rear+s*.096*sin(t*6+j),y-.254-u*.71,z+2.3+2.47*u,size,size,size*2.9,j%2?tone:milk,t*3)
   }
   const lift=roll*s+.04*sin(t*4+s)
   for(let j=0;j<5;j++){
     const u=.19+j*.312
     const w=edge+s*u*fold,h=y+.238+.172*j*(1-fold)+lift*u+.095*sin(j*.61+t*4)
     b(w,h,z+.103*j,.12+.213*fold,.139,2.13-j*.236,j===2?deep:j===1?sea:milk,roll,0,s*.2)
     b(w,h+.043,z-1.1+.215*j,.131+.237*fold,.193,.156,brass,roll)
     if(j===1||j===3)l(w,h+.077,z+.109*j,.171,.03,1.29-j*.15,tone,roll,0,s*.2)
   }
   const hub=edge+s*(.36+.92*fold),top=y+.45+lift*1.37
   b(hub,top,z+.36,.583,.413,.631,iron)
   b(hub,top+.232,z+.36,.381,.215,.36,brass)
   for(let j=0;j<4;j++){
     const a=t*11*s+j*PI/2
     b(hub+sin(a)*.408,top+.43,z+.36+cos(a)*.408,.178,.076,.729,ink,0,0,a)
     l(hub+sin(a)*.714,top+.478,z+.36+cos(a)*.714,.172,.054,.162,tone,0,0,a)
   }
   l(hub,top+.554,z+.36,.215,.189,.215,milk,0,0,t*s)
   if(z>13){
     const pulley=s*5.2
     const h=railAltitude(z)+1.39
     for(const q of sides)beam(b,edge,y+.196,z+.87*q,pulley,h,z+.425*q,.065,brass)
     b(pulley,h+.07,z,.394,.443,1.21,ink)
     b(pulley,h+.26,z,.361,.317,.634,brass)
     l(pulley,h+.399,z,.365,.101,.418,tone)
     for(const q of sides)b(pulley,h,z+q*.435,.489,.39,.389,steel,0,z/.184)
   }
 }
 // Deckhands gather at the stern in the order actually recovered.
 for(let i=0,j=0;i<3;i++)if(c.crew&1<<i){
   const u=x+(j++-(c.saved-1)*.5)*.783
   miner(b,l,u,y+.032,z+1.038,i,t,false)
 }
 if(c.phase==='rescue'&&c.index<3){
   const i=c.index,dx=railWidth*c.signals[i]-x,dz=z-railFlags[i]
   if(dz<6.4&&dz>-.65){
     const snapped=c.used===i,tipX=snapped?x:x+dx,tipZ=snapped?z+1:railFlags[i]
     beam(l,x,y+.224,z-1.47,tipX,y+.757,tipZ,.066,snapped?milk:foam)
   }
 }
 if(c.flash){
   const f=1-min(1,c.flash/18)
   for(let j=0;j<20;j++){
     const a=j*2.398,r=1.8+f*1.93,h=y+1.3+sin(f*2.98)*1.43+.47*cos(a*2)
     l(x+r*sin(a),h,z+r*cos(a),.086,.283,.126,c.success?j%2?milk:tone:scarlet,-a,t,a)
   }
 }
}
function lights(l,c,t,d){
 // Parallax wakes, low prisms and star motes against the deep shaft.
 for(let i=0;i<68;i++){
   const x=sin(i*7.43)*14.8,h=cos(i*3.29)*3.4-.41
   const z=(i*11.439+t*2.38)%46+Math.floor((d+23-(i*11.439+t*2.38)%46)/46)*46
   if(z<14)continue
   const s=.051+.058*(.51+.49*sin(t*4.42+i*1.65))
   l(x,h,z,s,s,c.phase==='storm'?s*6:s,i%3?sea:violet,.81,t+i)
 }
}
function junction(b,l,c,t){
 for(const s of sides){
   const x=s*railWidth,h=railAltitude(42),col=s<0?foam:sun
   hoop(l,x,h+1.01,42,1.43,28,c.choice===s?milk:col,-s*t*.57)
   if(s<0){
     l(x,h+.953,42,1.481,.421,.26,col)
     l(x,h+.953,42,.421,1.476,.26,col)
   }else{
     b(x,h+.91,42,1.181,.977,.88,teak)
     for(const j of sides)b(x+j*.414,h+.923,42,.17,1.024,.924,brass)
     l(x,h+.94,42.46,1.22,.184,.126,sun)
     l(x,h+.94,42.56,.31,.31,.134,milk,PI/4)
   }
   for(const v of sides)l(x+s*.301,h+2.94+v*.267+.12*sin(t*4),42,.791,.153,.177,col,-s*v*.76)
 }
}
export function createSkyrailView(scene,s,cube,metal,lit){
 const c=s.m.skyrail
 let body,lamp,air=false
 function draw(s,t,dt,alpha=1){
   if(!c.riding&&distance(s.p,c)>34){
     if(body)body.mesh.visible=lamp.mesh.visible=false
     return
   }
   if(!body){
     body=group(scene,c,cube,metal,false,1160)
     lamp=group(scene,c,cube,lit,true,780)
   }
   const b=body.box,l=lamp.box
   if(c.riding!==air){
     body.clear();lamp.clear()
     air=c.riding
     if(air)cableway(b,l)
     body.freeze();lamp.freeze()
   }
   if(!air)dock(b,l,c,t)
   else{
     const d=lerp(c.pd,c.d,alpha),x=lerp(c.pu,c.u,alpha),y=lerp(c.py,c.y,alpha)
     if(c.phase==='rescue'||c.phase==='launch'&&d>55)for(let i=0;i<3;i++)passenger(b,l,c,i,t,d)
     if(c.phase==='storm')for(let i=0;i<3;i++)hazard(b,l,c,i,t,d)
     if(c.phase==='fork')junction(b,l,c,t)
     lights(l,c,t,d)
     skiff(b,l,c,x,y,d,t,lerp(c.prevLean,c.lean,alpha))
     // Air brakes on the outer turnaround tower.
     if(d>69)for(const side of sides)windmill(b,l,side*5.8,8.53,88,t,side)
   }
   body.finish();lamp.finish()
 }
 return {draw,release(){body?.dispose();lamp?.dispose();body=lamp=null}}
}

// Keep the two lanes in frame even in portrait. In ordinary play the camera
// trails the height of the deck, not the shafts that pass beneath the keel.
export function skyrailShot(c,alpha,aspect){
 const d=lerp(c.pd,c.d,alpha)
 const flying=c.phase==='launch'?min(1,d/18):c.phase==='return'?min(1,d/15):1
 const look=d-flying*3.8
 return {x:c.x+railSin*look,z:c.z+railCos*look,y:1.09,span:max(17.8,12.22/aspect),height:.756,angle:railYaw}
}
// During the short flight the radar, compass and weapon keys give way to
// an altimeter, two-lane signal board and the current rescue line.
export function drawSkyrailHud(ctx,s,w,h,pad=false,touch=false){
 const c=s.m.skyrail
 const compact=w<650||h<500,mid=w/2,edge=compact?9:19
 const storm=c.phase==='storm',fork=c.phase==='fork',flight=c.phase==='rescue'
 const green='#71ffd0',gold='#ffd267',cream='#fff3d4',pink='#ff8475',dust='#aec6d9'
 const color=storm?gold:green,red=c.hit>0
 const size=min(572,w-2*edge),half=size/2,top=compact?11:18
 const secs=max(0,modes[s.mode].seconds-Math.floor(s.tick/30))
 const clock=String(Math.floor(secs/60)).padStart(2,'0')+' : '+String(secs%60).padStart(2,'0')
 ctx.save()
 ctx.textBaseline='middle'
 function label(text,x,y,col,n,align='center'){
   ctx.textAlign=align;ctx.fillStyle=col
   ctx.font='700 '+n+'px "Mine Type","Mine Pixel","Mine Sans","Microsoft YaHei UI",sans-serif'
   ctx.fillText(text,x,y)
 }
 function plate(x,y,w,h,border,fill='#061526ed'){
   ctx.fillStyle=fill;ctx.strokeStyle=border;ctx.lineWidth=1.25
   ctx.beginPath()
   ctx.moveTo(x+6,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y+h-6);ctx.lineTo(x+w-6,y+h)
   ctx.lineTo(x,y+h);ctx.lineTo(x,y+6);ctx.closePath();ctx.fill();ctx.stroke()
 }
 function gem(x,y,r,col){
   ctx.fillStyle=col
   ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();ctx.fill()
 }
 const left=mid-half,right=mid+half
 plate(left,top,size,47,red?pink:'#799ab5')
 label(clock,left+14,top+15,secs<45?pink:cream,compact?14:16,'left')
 label('生命  '+s.p.hp+' / '+s.p.max,left+14,top+33,red?pink:dust,compact?11:12,'left')
 label('紫晶悬桥    /    云雀号',mid,top+14,color,compact?12:14)
 const dx=compact?14:18
 for(let i=0;i<3;i++){
   gem(mid+dx*(i-1),top+33,6,i<c.saved?green:'#3c4e67')
   if(i<c.saved)gem(mid+dx*(i-1),top+33,2.5,cream)
 }
 label('获救  '+c.saved+' / 3',right-13,top+14,green,compact?12:14,'right')
 label('晶印  '+c.seals+' / 3',right-13,top+33,gold,compact?12:14,'right')
 const idx=c.index,live=(flight||storm)&&idx<3,side=live?(flight?c.signals[idx]:c.gaps[idx]):0
 const delta=live?(flight?railFlags[idx]:railSeals[idx])-c.d:0
 const ready=flight&&live&&abs(delta)<=railCast
 const caught=flight&&c.used===idx&&idx<3
 const heading=fork?'风向突变':c.phase==='return'?'归港':storm?'风车刃':c.phase==='launch'?'放帆':'救生索'
 const lane=side<0?'左侧':'右侧'
 const status=caught?'已接住！':ready?lane+' · 按 '+(touch?'搜箱':pad?'A':'F'):live?(storm?'金印 · ':'救生环 · ')+lane:c.phase==='launch'?'正在升空':fork?'返程航线':c.phase==='return'?'靠岸前请站稳':'准备转向'
 const y=top+65
 const tag=min(size-20,compact?231:278)
 const tone=ready?gold:c.flash&&!c.success?pink:color
 const line=c.flash&&!c.success?(storm?'风车刃命中':'错过一人'):heading+'　'+status
 plate(mid-tag/2,y-12,tag,31,tone)
 label(line,mid,y+2,tone,compact?14:16)
 if(live){
   const x=mid+side*(tag/2-20)
   label(side<0?'◀':'▶',x,y+2,tone,13)
   const q=clamp(1+delta/(storm?9:12.5))
   ctx.fillStyle=ready?cream:tone;ctx.fillRect(mid-tag/2+5,y+15,(tag-10)*q,3)
 }
 const foot=h-edge-(touch?min(108,h*.17):0)
 if(fork){
   const bw=compact?min(192,half-8):230
   for(const sign of sides){
     const active=sign===c.choice,tone=sign<0?green:gold,x=mid+(bw/2+6)*sign
     plate(x-bw/2,foot-98,bw,58,active?tone:'#4b6880',active?'#19354dfa':'#061526ed')
     label(sign<0?'←  送回港口':'穿越暴风  →',x,foot-80,active?tone:cream,compact?15:17)
     label(sign<0?'救人回血 · 送药剂':'躲刃夺印 · 满印得指环',x,foot-56,active?tone:dust,compact?12:14)
   }
 }
 const bottom=skyrailHint(s,pad,touch)+(fork?' · '+Math.ceil((132-c.age)/30)+' 秒后回港':'')
 const bw=min(size,max(278,bottom.length*(compact?15:18)+34))
 plate(mid-bw/2,foot-33,bw,33,red?pink:'#7592aa')
 label(bottom,mid,foot-16,cream,compact?14:17)
 if(red){
   ctx.strokeStyle='rgba(255,88,63,'+(c.hit*.046)+')';ctx.lineWidth=12
   ctx.strokeRect(0,0,w,h)
 }
 ctx.restore()
}

