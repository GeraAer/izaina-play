import * as T from './vendor/three.module.min.js'
import {boxShadow} from './stone.js'
import {floorAt} from './map.js'

const {sin,cos,atan2,abs,min,max,hypot,PI}=Math
const tau=2*PI,diamond=PI/4,pair=[-1,1]
const mix=(a,b,u)=>a+(b-a)*u,clamp=u=>min(1,max(0,u))
function ease(x){const u=clamp(x);return u*u*(3-2*u)}
const ink=0x131333,plum=0x39204e,navy=0x24356a,sea=0x146980,fin=0x323582
const frost=0x9edbea,ivory=0xffefce,pearl=0xfffbdc,sky=0x5ee5ff,mint=0x50ffd9
const bronze=0xaf5324,brass=0xe48e38,gold=0xffc048,sun=0xffec84
const coal=0x401331,salmon=0xff7853,coral=0xdd244b,red=0xff2140,hot=0xff7837
const widths=[4.12,3.77,3.19,2.58,1.96,1.37,.92]
const heights=[3.06,2.96,2.59,2.18,1.64,1.14,.84]

// Two dynamic instance buffers share the level's positive-face cube,
// materials and paired shadow pass. No scene objects per vertebra or chip.
export function createWhaleView(scene,s,cube,solid,glow){
 let hull,light
 const palette=new Map(),turn=new T.Euler(0,0,0,'YXZ'),scale=new T.Vector3()
 const matrix=()=>new T.Matrix4()
 const world=matrix(),root=matrix(),head=matrix(),jaw=matrix(),bone=matrix(),part=matrix()
 const tower=matrix(),gong=matrix(),local=matrix(),spine=widths.map(matrix)
 function layer(material,capacity,name){
   const mesh=new T.InstancedMesh(cube,material,capacity)
   mesh.name=name;mesh.frustumCulled=false;mesh.count=0
   mesh.setColorAt(0,new T.Color())
   mesh.tintKeys=new Int32Array(capacity).fill(-1)
   mesh.firstTint=capacity
   mesh.instanceColor.setUsage(T.DynamicDrawUsage)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   scene.add(mesh)
   return mesh
 }
 function upload(mesh){
   const matrix=mesh.instanceMatrix,color=mesh.instanceColor
   if(!mesh.count){mesh.visible=false;return}
   matrix.clearUpdateRanges()
   matrix.addUpdateRange(0,16*mesh.count)
   matrix.needsUpdate=true
   if(mesh.firstTint===mesh.tintKeys.length)return
   // Merge pending edits when multiple poses precede an actual render.
   const old=color.updateRanges[0]
   let start=3*mesh.firstTint,end=3*(mesh.lastTint+1)
   if(old){start=min(start,old.start);end=max(end,old.start+old.count)}
   color.clearUpdateRanges();color.addUpdateRange(start,end-start)
   color.needsUpdate=true
   mesh.firstTint=mesh.tintKeys.length
 }
 function pose(m,parent,x,y,z,yaw=0,roll=0,pitch=0){
   m.makeRotationFromEuler(turn.set(pitch,yaw,roll,'YXZ'))
   m.setPosition(x,y,z)
   if(parent!==world)m.premultiply(parent)
 }
 function box(mesh,m,x,y,z,w,h,d,c,a,roll,pitch){
   pose(local,m,x,y,z,a,roll,pitch)
   local.scale(scale.set(w,h,d))
   const i=mesh.count++
   mesh.setMatrixAt(i,local)
   if(mesh.tintKeys[i]!==c){
     let color=palette.get(c)
     if(!color){color=new T.Color(c);palette.set(c,color)}
     mesh.setColorAt(i,color)
     mesh.tintKeys[i]=c;mesh.firstTint=min(mesh.firstTint,i);mesh.lastTint=i
   }
 }
 function b(m,x,y,z,w,h,d,c,a=0,r=0,p=0){box(hull,m,x,y,z,w,h,d,c,a,r,p)}
 function l(m,x,y,z,w,h,d,c,a=0,r=0,p=0){box(light,m,x,y,z,w,h,d,c,a,r,p)}
 function ray(draw,m,x,y,z,X,Y,Z,w,h,c){
   const dx=X-x,dy=Y-y,dz=Z-z,d=hypot(dx,dz)
   draw(m,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,w,h,max(.002,hypot(d,dy)),c,atan2(dx,dz),0,-atan2(dy,d))
 }
 function circle(x,z,r,y,c,n,spin=0,w=.083,f=1){
   for(let i=0;i<n*f;i++){
     const a=spin+i*tau/n
     l(world,x+r*sin(a),y,z+r*cos(a),5.69*r/n,.063,w,c,a)
   }
 }
 // A forked crown of branching staghorn coral. New branches grow out
 // from the two broken hoops, and each has a light at the growing tip.
 function antler(d,t,stage,tone){
   pose(bone,head,d*1.315,1.136,.18,-d*.18,-d*.25,.28)
   b(bone,0,.03,0,.635,.325,.583,bronze,0,diamond)
   b(bone,0,.411,0,.31,1.07,.329,coral)
   b(bone,d*.133,.996,-.07,.244,.57,.242,salmon,0,-d*.46,.24)
   b(bone,d*.255,1.405,-.13,.144,.441,.183,coral)
   l(bone,d*.255,1.64,-.13,.154,.158,.163,tone,0,diamond)
   b(bone,d*.35,.473,.04,.849,.215,.232,coral,0,d*.22)
   b(bone,d*.7,.804,.036,.195,.69,.198,salmon,0,-d*.073)
   b(bone,d*.883,.892,.01,.498,.147,.154,coral,0,d*.39)
   b(bone,d*1.08,1.138,.006,.143,.445,.16,salmon)
   l(bone,d*1.08,1.376,.006,.148,.149,.144,tone,0,diamond)
   for(let j=0;j<2;j++){
     const grow=clamp(stage-1-j)
     if(grow<.02)continue
     const x=d*(j?.71:0),h=j?.97:.786,X=x-d*.37*grow,Y=h+.39*grow,Z=.29*grow
     ray(b,bone,x,h,0,X,Y,Z,.156,.153,coral)
     b(bone,X,Y+.19*grow,Z,.129,.4*grow,.117,salmon)
     l(bone,X,Y+.4*grow,Z,.145,.158,.148,j?gold:tone,t,diamond)
   }
 }
 // The clapper and bell swing together under the stationary yoke. The
 // travelling hand bell on each step uses the same silhouette.
 function bell(m,x,y,z,k,swing,tone,ornate){
   pose(gong,m,x,y,z,0,swing)
   b(gong,0,-.094*k,0,.237*k,.221*k,.213*k,brass,0,diamond)
   b(gong,0,-.306*k,0,.578*k,.253*k,.53*k,gold)
   b(gong,0,-.563*k,0,.748*k,.428*k,.676*k,brass)
   b(gong,0,-.809*k,0,.929*k,.167*k,.824*k,bronze)
   l(gong,0,-.756*k,0,.945*k,.074*k,.85*k,tone)
   l(gong,0,-.99*k,0,.273*k,.271*k,.28*k,tone,0,diamond)
   if(!ornate)return
   for(const d of pair){
     b(gong,d*.374*k,-.57*k,0,.16*k,.48*k,.522*k,gold,0,d*.19)
     l(gong,d*.42*k,-.526*k,0,.053*k,.221*k,.22*k,tone,0,0,diamond)
   }
   b(gong,0,-.514*k,.348*k,.31*k,.31*k,.084*k,bronze,0,diamond)
   l(gong,0,-.52*k,.396*k,.185*k,.185*k,.048*k,tone,0,diamond)
 }
 function belfry(t,ring,open,tone){
   // Green glazed tiles with flared eaves and a little tide vane.
   pose(tower,head,0,1.292,-.429,0,0,.19)
   b(tower,0,.03,0,1.648,.247,1.203,bronze)
   for(const d of pair){
     b(tower,.632*d,.78,0,.141,1.53,.43,plum)
     b(tower,.632*d,1.34,0,.26,.25,.551,brass)
     l(tower,.633*d,.756,.238,.084,.773,.045,tone)
     b(tower,.445*d,1.869,0,1.122,.263,1.157,sea,0,-d*.441)
     b(tower,.476*d,1.766,0,1.157,.104,1.294,brass,0,-d*.441)
     l(tower,d*.974,1.68,.48,.17,.21,.187,gold,0,diamond)
   }
   b(tower,0,1.529,0,1.953,.147,1.19,bronze)
   b(tower,0,2.155,0,.45,.172,1.213,brass)
   b(tower,0,2.361,0,.214,.333,.259,bronze)
   l(tower,0,2.598,0,.242,.25,.243,tone,t,diamond)
   bell(tower,0,1.481,.011,1.11,sin(t*(ring?11.4:3.41))*(ring?.45:open?.27:.079),tone,true)
 }
 function muzzle(t,beat,open,ring,stage,tone,flash){
   const skin=flash?frost:navy
   // Wide, stepped rostrum, dark palate, and a separate ivory lower jaw.
   b(head,0,.016,-.583,3.955,2.48,1.435,ink)
   b(head,0,.55,.288,4.218,1.313,2.414,skin)
   b(head,0,.512,1.121,3.736,1.082,1.524,skin)
   b(head,0,.353,1.762,3.056,.664,.632,sea)
   b(head,0,1.051,.019,3.353,.659,2.228,skin)
   b(head,0,1.217,-.089,2.404,.427,1.88,sea)
   b(head,0,-.071,1.017,3.681,.235,1.944,coal)
   b(head,0,-.025,2.04,3.132,.141,.175,bronze)
   b(head,0,-.391,.475,3.38,.811,.903,coal)
   pose(jaw,head,0,-.486,-.675,0,0,.031+.26*beat+.32*open)
   b(jaw,0,-.427,.916,3.821,.665,2.595,frost)
   b(jaw,0,-.389,2.071,3.432,.609,1.143,ivory)
   b(jaw,0,-.304,2.547,2.94,.441,.468,ivory)
   b(jaw,0,-.036,1.478,3.405,.204,2.369,coal)
   b(jaw,0,.033,1.888,2.589,.127,1.427,coral)
   b(jaw,0,-.067,2.707,3.08,.181,.206,brass)
   for(let i=-5;i<=5;i++){
     const h=.43+.13*cos(i*.664)+.044*(i%2)
     b(head,.256*i,-.14-h*.5,1.906,.148,h,.124,i%2?ivory:frost,0,i*.016,-.087)
     l(jaw,.235*i,-.353,2.793,.073,.249,.043,sky,0,i*.046)
   }
   for(const d of pair){
     // White eye patches, swept brass brows and warm faceted pupils.
     pose(part,head,d*1.965,.615,1.328,d*.905,0,-.39)
     b(part,0,.096,-.063,1.238,.709,.428,ivory,0,d*.143)
     b(part,0,.053,.108,.807,.651,.239,ink,0,d*.143)
     b(part,.012*d,.463,.093,1.166,.135,.164,bronze,0,d*.288)
     l(part,0,.049,.263,.473,.452,.101,open?mint:gold,0,diamond)
     b(part,-.022*d,.039,.323,.191,.339,.072,ink)
     l(part,-d*.108,.169,.367,.139,.128,.041,pearl)
     b(head,d*1.892,.047,1.329,.286,.199,1.439,brass,d*-.452)
     for(let i=0;i<4;i++){
       const z=.768+i*.267,x=d*(1.872-.051*i)
       b(head,x,-.379,z,.129,.65-.035*i,.155,ivory,0,-d*.18)
       l(head,x,-.661+.016*i,z,.134,.093,.164,tone)
     }
     b(jaw,d*1.772,-.024,1.62,.145,.313,1.998,ivory,d*-.095)
     ray(l,head,d*1.911,1.159,.766,d*.499,1.33,1.214,.1,.101,tone)
     ray(l,head,d*.495,1.336,1.207,0,1.134,1.682,.117,.069,tone)
     // Tubercles on the upper lip, and two streaming jaw tendrils with
     // a travelling bend that starts at the hinge and ends in light.
     for(let i=0;i<3;i++){
       const x=d*(.54+i*.386),y=.489+.054*sin(i)
       b(head,x,y,2.086,.179,.187,.099,navy,0,diamond)
       l(head,x,y,2.149,.091,.086,.054,tone,0,diamond)
     }
     for(let i=0;i<2;i++){
       let x=d*1.556,y=-.064,z=2.619
       for(let j=1;j<=4;j++){
         const k=sin(3.59*t-.734*j+i)
         const X=d*(1.556+j*(.312+.09*i)),Y=-.064+.29*k+.076*j*i-.037*j,Z=2.619+j*(.13-.081*j)+i*.178
         ray(b,jaw,x,y,z,X,Y,Z,.092-.031*i,.094-.031*i,i?ivory:brass)
         x=X;y=Y;z=Z
       }
       l(jaw,x,y,z,.136,.188,.135,i?pearl:tone,t,diamond)
     }
     antler(d,t,stage,tone)
   }
   b(head,0,.458,2.091,.451,.434,.11,bronze,0,diamond)
   l(head,0,.458,2.156,.304,.304,.047,tone,0,diamond)
   b(head,0,.458,2.188,.148,.148,.048,ink,0,diamond)
   // The stolen clapper drops onto the tongue while exposed.
   const height=.193+.38*open+.111*beat
   l(jaw,0,height,2.182+.224*open,.669,.658,.669,open?mint:hot,t*2,diamond)
   l(jaw,0,height+.019,2.204,.311,.954,.274,pearl,t,diamond)
   belfry(t,ring,open,tone)
 }
 function flukes(m,t,power,tone){
   for(const d of pair){
     pose(part,m,d*.277,0,-1.006,d*.179,d*(.22*sin(2.94*t+.44)+power*.11),.22*cos(2.94*t+.43))
     // Flat, horizontally forked flukes. Longer tips sweep back in a V.
     for(let j=0;j<5;j++){
       const x=d*(.021+j*.534),z=-.369-j*.236,jaw=.396-.051*j
       const len=1.448+.265*sin(.89*j)-.166*j
       b(part,x,0,z,.663,jaw,len,j===4?sea:fin)
       b(part,x,-jaw*.369,z-.089,.623,jaw*.63,len+.082,frost)
       l(part,x,jaw*.522,z-.431*len,.547,.037,.09,j===4?pearl:tone)
       if(j%2===0)l(part,x,jaw*.528,z+.104,.198,.077,.199,tone,diamond)
     }
   }
 }
 function flipper(d,t,power,open,tone){
   const flap=.81*t+d*.12
   pose(part,root,d*1.689,-.113,-.518,d*.176,d*(-.106+.216*sin(flap*2.26)-.161*open+.149*power),-.11)
   for(let j=0;j<5;j++){
     const x=d*(.378+.636*j),z=-.129*j-.047*j*j
     const len=1.756-.205*j,h=.504-.067*j
     b(part,x,0,z,.834,h,len,j===4?sea:fin,d*.22)
     b(part,x,-h*.22,z+.071,.831,h*.782,len+.128,ivory,d*.22)
     l(part,x,h*.53,z-.313*len,.53,.058,.119,j%2===0?tone:pearl,d*.38)
     if(j%2===0)l(part,x,h*.542,z+.047,.179,.073,.227,sky,diamond)
   }
 }
 function tail(t,q,u,open,stage,tone,power,flash){
   // Each pitch is a derivative of the travelling wave. Accumulating
   // these differences keeps the roots joined even at the tail's apex.
   let parent=root,oldPitch=0,oldYaw=0
   for(let i=0;i<spine.length;i++){
     const m=spine[i],w=widths[i],h=heights[i]
     const beat=t*2.94-.65*i
     const pitch=sin(beat)*(.094+.046*i+.116*power)+.041*i-.104*open
     const yaw=sin(beat*.64)*(.048+.012*i)
     pose(m,parent,0,0,i?-1.047:-.859,yaw-oldYaw,0,pitch-oldPitch)
     oldPitch=pitch;oldYaw=yaw;parent=m
     b(m,0,.062*h,-.544,w,h*.621,1.334,flash&&i<3?frost:navy)
     b(m,0,.181*h,-.539,w*.781,h*.534,1.281,i<2?navy:sea)
     b(m,0,.368*h,-.54,w*.476,h*.262,1.241,fin)
     b(m,0,-.193*h,-.521,w*.924,h*.344,1.256,frost)
     b(m,0,-.349*h,-.534,w*.648,h*.235,1.19,ivory)
     for(const d of pair){
       // Hooked cyan chevrons sweep down the sides of the indigo hide.
       ray(l,m,d*w*.498,.234*h,-.075,d*w*.511,.039*h,-.505,.088,.082,tone)
       ray(l,m,d*w*.511,.039*h,-.505,d*w*.503,.085*h,-.825,.076,.096,sky)
       l(m,d*w*.34,.453*h,-.519,.136,.058,.195,tone,diamond)
       l(m,d*w*.444,.388*h,-.243,.083,.069,.105,pearl,diamond)
     }
     // Three great hoops seated in the spine. One peels off per break.
     if(i<=4&&i%2===0){
       const rank=i*.5+1
       const shattering=q.phase==='shatter'&&rank===q.form-1
       if(rank>=q.form||shattering){
         const f=shattering?ease(u):0
         for(const d of pair){
           pose(bone,m,d*(.19*w+f*1.89),f*(1.3-2.5*f),-.712,0,-d*f*1.94)
           b(bone,0,.488*h,0,w*.382,.18,.246,bronze)
           b(bone,d*.243*w,.28*h,0,.222,h*.558,.236,brass,0,d*.429)
           b(bone,d*.321*w,.075*h,0,.167,h*.297,.249,bronze)
           l(bone,d*.296*w,.209*h,.015,.173,.163,.291,gold,0,diamond)
           l(bone,0,.539*h+.018,0,w*.241,.043,.186,shattering?pearl:gold)
         }
       }
     }
     // Spouting ivory organ pipes between the hoops.
     if(i===1||i===3){
       for(const d of pair)for(let j=0;j<(i===1?2:1);j++){
         const k=j+(i===3?2:0)
         const len=1.22-.3*k+.13*(stage-1)+.18*power
         pose(bone,m,d*(.214*w+.228*j),.375*h,-.347-.368*j,d*.191,-d*(.201+j*.23),.304)
         b(bone,0,len*.5,0,.283,len,.291,ivory)
         b(bone,0,len-.04,0,.392,.201,.384,bronze)
         b(bone,0,len+.078,0,.27,.062,.282,ink)
         l(bone,0,len+.113,0,.161,.041,.163,tone)
         l(bone,0,len*.56,0,.319,.066,.32,gold)
         for(let n=0;n<3;n++){
           const v=(t*(power?1.4:.64)+n/3+k*.271)%1
           const r=.135*(1-.69*v)
           l(bone,.092*sin(8*v),len+.137+(.74+1.13*power)*v,-v*.365,r,r,r,n%2?tone:pearl,t+v,diamond)
         }
       }
     }
     if(i>=3&&i<=5){
       const r=1.221-.404*(i-3)
       b(m,0,h*.451+r*.343,-.592,.258,r,.679,navy,0,0,.492)
       l(m,0,h*.467+r*.566,-.596,.139,.637*r,.112,tone,0,0,.572)
     }
   }
   flukes(parent,t,power,tone)
   for(const d of pair)flipper(d,t,power,open,tone)
 }
 // The submerged animal is a broken trail of reflected scales rather than
 // a transparent duplicate. Its dark silhouette and lit ribs turn together.
 function shadow(x,z,a,t,strength){
   pose(root,world,x,.092,z,a)
   for(let i=0;i<9;i++){
     const w=i===0?3.21:i<3?4.24:widths[i-2]
     const f=1.079-i*1.021,jitter=sin(3.3*t-i*.79)*.128*i
     b(root,jitter,0,f,w,.024,1.039,0x112646)
     for(const d of pair){
       const X=jitter+d*(w*.42)
       l(root,X,.037,f,.089,.037,.745,i%3?0x2089a7:sky,d*.283)
       l(root,X*.84,.043,f+.245,.164,.035,.169,i%4===0?gold:sea,diamond)
     }
     if(i<6)l(root,jitter,.04,f,.209,.04,.219,0x539dc1,diamond)
   }
   for(const d of pair){
     b(root,d*2.887,0,-1.381,3.541,.022,1.022,0x112644,d*.511)
     b(root,d*1.369,.004,-7.905,3.245,.026,1.039,0x112644,d*.569)
     l(root,d*1.652,.053,.855,.184,.074,.437,gold,-d*.46)
   }
   for(let i=0;i<14;i++){
     const v=(t*.56+i*.161)%1,r=.102*(1-v*.76)
     l(root,sin(4.341*i+v)*1.742,v*(1.03+strength),1-i*.614,r,r,r,i%4?sky:pearl,v,diamond)
   }
 }
 function rubble(t,u){
   // A fractured lip of basalt and warm sand, then a spray of bubbles.
   const lift=sin(PI*u),r=2.18+u*.96
   for(let i=0;i<17;i++){
     const a=tau*i/17,x=r*sin(a),z=r*cos(a)-.498
     const y=.122+lift*(.47+.378*(i%3))-.53*u
     b(root,x,y,z,.408+.083*(i%3),.277+.1*(i%2),.389,i%2?sea:navy,a+u,u*3+i)
     l(root,x,y+.166,z,.302,.063,.181,i%3?sky:gold,a+u,u*3+i)
     ray(l,root,sin(a),.106,cos(a),x,.124,z,.067,.061,i%3?sky:pearl)
     for(let j=0;j<2;j++){
       const v=lift*(.69+j*.461),h=.47+v*(1.51+i%3*.548)
       const w=.132-.047*j
       l(root,x*(1+v*.31),h,z*(1+v*.31),w,w*(1+j*1.6),w,j?sky:pearl,t+i,diamond)
     }
   }
 }
 function arrows(p,x,z,t,c){
   // A dotted guide from the player's feet. The head of each chevron
   // actually points along the intended world-space movement.
   const dx=x-p.x,dz=z-p.z,len=hypot(dx,dz)
   if(len<1.1)return
   const a=atan2(dx,dz)
   for(let d=.57+(t*2.23)%1.17;d<len-.45;d+=1.17){
     const X=p.x+sin(a)*d,Z=p.z+cos(a)*d
     for(const k of pair)l(world,X+k*.118*cos(a),.193,Z-k*.118*sin(a),.089,.063,.386,c,a-k*.75)
   }
 }
 function wall(s,q,t,u,alpha){
   const w=q.wave,run=q.phase==='wave',d=w.dir,sgn=w.east?-1:1
   const front=run?w.front-d*24*min(1-alpha,q.duration-q.left)/w.speed:w.front
   const gap=sgn*w.gap
   pose(root,world,64,0,0,w.east?PI/2:0)
   for(const k of pair){
     const x=gap+w.half*k
     for(let j=-11;j<=11;j++){
       const z=j+.07*sin(t*6+j)
       l(root,x,.137,z,.109,.068,.85,j%3?mint:pearl)
     }
     for(let j=0;j<7;j++){
       const z=d*((j*3.3+t*3.91)%22.34-11.17)
       l(root,gap+k*.247,.158,z,.081,.046,.739,mint,-d*k*.72)
     }
     l(root,x,.667,front,.161,1.263,.191,mint)
     l(root,x,1.362,front,.304,.334,.303,pearl,t,diamond)
   }
   // Keep the tips of the crest clipped to the octagonal rim. The pair
   // of red rails straddles the exact swept thickness used by stepWhale.
   for(let i=0;i<48;i++){
     const x=-11.75+.5*i
     if(abs(x-gap)<=w.half)continue
     if(!floorAt(s.m,64+(w.east?front:x),w.east?-x:front))continue
     const h=(run?.75:.216+.534*u)+.175*sin(6*t+i*.88)
     for(const k of pair)l(root,x,.166,front+k*w.depth,.509,.096,.092,red)
     l(root,x,.138+.5*h,front,.423,h,.279,i%2?red:hot,0,0,d*.24)
     l(root,x,.132+h,front+.123*d,.441,.122,.191,i%2?hot:pearl,0,0,d*.35)
     if(!(i%4)){
       for(const k of pair)l(root,x+k*.149,.221,front+d*.98,.099,.088,.488,hot,-d*k*.81)
     }
   }
   if(!w.spent)arrows(s.p,w.east?s.p.x:64+w.gap,w.east?w.gap:s.p.z,t,mint)
 }
 function chimes(s,e,q,t,u){
   const active=q.bells[q.index]
   for(let i=0;i<q.bells.length;i++){
     const b0=q.bells[i],on=b0===active,did=i<q.index
     const {x,z,r}=b0
     if(did){
       const age=s.tick-b0.at
       if(age<17){
         ray(l,world,e.x,.168,e.z,x,.168,z,.102,.061,red)
         circle(x,z,.66,.183,red,14)
         circle(x,z,.057+.59*(1-age/17),.18,pearl,12)
       }else circle(x,z,r,.16,sea,12,t)
       continue
     }
     b(world,x,.084,z,1.121,.135,1.124,on?bronze:navy,diamond)
     b(world,x,.153,z,.884,.125,.887,on?brass:sea,diamond)
     circle(x,z,r,.138,on?gold:bronze,24,0,.149)
     if(on){
       circle(x,z,r+.203,.163,q.left<30?red:pearl,32,0,.099,1-u)
       for(let j=0;j<6;j++){
         const a=t+j*tau/6,v=(t*1.22+j/6)%1
         l(world,x+sin(a)*r,.277+v*.53,z+cos(a)*r,.107,.201,.104,pearl,a,diamond)
       }
       bell(world,x,1.618+.117*sin(t*5.9),z,1.12,.211*sin(t*5.42),sun,false)
       l(world,x,2.059+.129*sin(t*5.9),z,.298,.32,.297,gold,t,diamond)
     }else l(world,x,.357,z,.242,.185,.248,brass,diamond)
   }
   arrows(s.p,active.x,active.z,t,gold)
   if(q.left<30){
     circle(s.p.x,s.p.z,1.337,.142,red,24)
     circle(s.p.x,s.p.z,.16+1.172*q.left/30,.173,hot,22,t)
   }
 }
 function vent(q,t){
   const {x,z,r}=q.vent
   if(q.left>11){
     circle(x,z,r,.152,red,32,0,.117)
     circle(x,z,r*(q.left-11)/37,.17,q.left<20?pearl:hot,22,t)
     for(const k of pair)l(world,x,.151,z,.105,.073,1.077,red,k*diamond)
     return
   }
   for(let i=0;i<21;i++){
     const v=1-q.left/11,a=i*tau/21,f=sin(PI*v)
     const h=.074+(1.66+i%4*.522)*f,d=(.24+.62*v)*r
     l(world,x+sin(a)*d,h*.487+.131,z+cos(a)*d,.125,h,.127,i%2?sky:pearl,a,0,.143+v*.3)
   }
 }
 function shock(x,z,t,u,c){
   for(let j=0;j<26;j++){
     const a=j*tau/26+u*.33,r=2.06+u*(2.13+.47*(j%3))
     const h=.45+sin(PI*u)*(1.49+.68*(j%4))
     l(world,x+sin(a)*r,h,z+cos(a)*r,.112,.17,.331,j%2?c:pearl,a,t,u*5)
   }
 }
 let seen=false
 function draw(s,time,dt,alpha=1){
   const e=s.foes.find(v=>v.whale===1)
   if(e)seen=true
   const q=e?.whaleState,down=e&&e.hp<=0
   const elapsed=down&&q?.fellAt!=null?s.tick-q.fellAt:99
   if(s.m.tide!==1||down&&elapsed>=43||!e&&(seen||s.kills?.[2])||
      max(abs(s.p.x-64),abs(s.p.z))>24){
     if(hull)hull.visible=light.visible=false
     return
   }
   if(!hull){
     hull=layer(solid,288,'Leviathan / whale and belfry')
     hull.receiveShadow=hull.castShadow=true;hull.customDepthMaterial=boxShadow
     light=layer(glow,520,'Leviathan / song and chimes')
   }
   hull.visible=light.visible=true;hull.count=light.count=0
   const t=time
   if(!q||q.phase==='deep'){
     const a=t*.259
     shadow(64+3.32*sin(a),3.32*cos(a),a+PI/2,t,0)
   }else{
     const x=mix(q.prevX??e.x,e.x,alpha),z=mix(q.prevZ??e.z,e.z,alpha)
     const a=mix(q.prevA??e.angle,e.angle,alpha),phase=q.phase
     const u=clamp(1-(q.left+1-alpha)/q.duration)
     const up=phase==='breach',dive=phase==='dive',broken=phase==='shatter'
     const fall=down?clamp((elapsed+alpha)/43):0
     const open=phase==='open'?ease(min(7*u,(1-u)*8)):0
     const stage=q.form-(broken?1-ease(u):0),sing=phase==='bells'
     const power=broken||phase==='toll'||down?1:up?.79:phase==='wave'?.61:sing?.33:0
     const tone=open?mint:broken?pearl:q.form===3?salmon:q.form===2?sun:sky
     const beat=sing?.42+.48*u:phase==='warn'?.26+.66*u:phase==='wave'?.91*(1-u):.15+.118*cos(3.18*t)
     const rise=down?1-ease(fall*1.3):up?ease(u*1.81):dive?1-ease(u*2.48):1
     if(!down&&(up&&u<.55||dive))shadow(x,z,a,t,1)
     if(rise>0){
       const y=2.064+.082*sin(t*2.94)-.229*open-6.53*(1-rise)
       const bank=down?fall*.992:broken?.286*sin(u*tau):.053*sin(2.18*t)
       pose(root,world,x,y,z,a,bank,0)
       pose(head,root,0,0,0,0,0,-.124-.113*beat-.311*open-(up?.369*sin(PI*u):0))
       muzzle(t,beat,open,power>.25,stage,tone,e.flash>1)
       tail(t,q,u,open,stage,tone,power,e.flash>1)
     }
     if(down){
       shock(x,z,t,fall,gold)
       const radius=1.82+3.61*fall
       circle(x,z,radius,.16,pearl,42,t)
       circle(x,z,radius*.679,.189,sky,26,t)
     }else if(up){
       pose(root,world,x,0,z,a)
       rubble(t,u)
       if(q.vent)vent(q,t)
     }else if(phase==='warn'||phase==='wave')wall(s,q,t,u,alpha)
     else if(sing)chimes(s,e,q,t,u)
     else if(open){
       circle(x,z,2.542,.163,mint,36,t,.114)
       for(let i=0;i<12;i++){
         const h=(t*1.71+i/12)%1,g=t+tau*i/12
         l(world,x+sin(g)*2.54,.262+h*.84,z+cos(g)*2.54,.082,.283,.083,i%2?mint:pearl,g,diamond)
       }
     }else if(broken||phase==='toll'){
       shock(x,z,t,u,broken?gold:hot)
       circle(x,z,2.58+u*6.33,.183,broken?gold:salmon,64,t,.162)
     }
     if(!down&&s.tick-q.glint<8){
       for(let i=0;i<12;i++){
         const g=t+tau*i/12
         l(world,x+sin(g)*2.31,2.312+sin(g*2)*.54,z+cos(g)*2.31,.386,.127,.083,i%2?gold:pearl,g,.32)
       }
     }
   }
   upload(hull);upload(light)
 }
 function release(){
   if(!hull)return
   for(const mesh of [hull,light]){mesh.removeFromParent();mesh.dispose()}
   hull=light=null;palette.clear()
 }
 return {draw,release}
}
