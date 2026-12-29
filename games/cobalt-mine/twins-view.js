import * as T from './vendor/three.module.min.js'
import {boxShadow} from './stone.js'
import {distance} from './map.js'

const {PI,cos,sin,atan2}=Math,tau=PI*2,sides=[-1,1]
const obsidian=0x1c1f32,iron=0x37445b,plate=0x66758a,bone=0xffe8b5,bronze=0xa76034,gold=0xefaf55
const ember=0xff7535,scarlet=0xff3447,rust=0xa33b31,magma=0x642336,azure=0x165188,teal=0x177c9d
const frost=0x50eaff,snow=0xceffff,white=0xfff8d7,mint=0x58ffb2
const mix=(a,b,u)=>a+(b-a)*u
const clamp=u=>Math.max(0,Math.min(1,u))

// Everything from the knees to the warning rails uses the mine's two
// shared block materials. Rig transforms never write back into a replay.
export function createTwinsView(scene,s,cube,solid,glow){
 const pen=new T.Object3D(),ink=new T.Color(),world=new T.Matrix4()
 const body=new T.Matrix4(),head=new T.Matrix4(),hinge=new T.Matrix4(),tip=new T.Matrix4()
 const link=new T.Matrix4()
 function layer(material,n,name){
   const mesh=new T.InstancedMesh(cube,material,n)
   mesh.name=name;mesh.count=0;mesh.frustumCulled=false
   mesh.setColorAt(0,ink)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.instanceColor.setUsage(T.DynamicDrawUsage)
   scene.add(mesh)
   return mesh
 }
 const shell=layer(solid,384,'twins-shell'),light=layer(glow,448,'twins-crystal')
 shell.castShadow=shell.receiveShadow=true;shell.customDepthMaterial=boxShadow
 function pose(m,x,y,z,w,h,d,a,r,p){
   pen.position.set(x,y,z);pen.scale.set(w,h,d)
   pen.rotation.set(p,a,r,'YXZ');pen.updateMatrix()
   return pen.matrix.premultiply(m)
 }
 function joint(j,m,x,y,z,a=0,r=0,p=0){j.copy(pose(m,x,y,z,1,1,1,a,r,p))}
 function b(m,x,y,z,w,h,d,c,a=0,r=0,p=0,lit=false){
   const batch=lit?light:shell
   batch.setMatrixAt(batch.count,pose(m,x,y,z,w,h,d,a,r,p))
   batch.setColorAt(batch.count++,ink.setHex(c))
 }
 function l(m,x,y,z,w,h,d,c,a=0,r=0,p=0){b(m,x,y,z,w,h,d,c,a,r,p,true)}
 function ring(m,x,z,r,c,n=28,turn=0,k=.78){
   for(let j=0;j<n;j++){
     const a=turn+tau*j/n
     l(m,x+r*sin(a),.146,z+r*cos(a),tau*r*k/n,.055,.086,c,a)
   }
 }
 function idol(q,t,distanceTo){
   const near=distanceTo<=q.r,sink=1.07*clamp((2.18-distanceTo)/1.68)
   // The same split crest appears on each beast's spine. Opposite colours
   // make this a visibly different interaction from a blue extraction gate.
   joint(body,world,q.x,-sink,q.z,.646)
   b(body,0,.15,0,2.08,.27,1.48,obsidian)
   b(body,0,.32,0,1.86,.17,1.31,bronze)
   b(body,0,.53,0,1.67,.28,1.16,iron)
   for(const k of sides){
     const col=k<0?ember:frost
     const dark=k<0?magma:azure
     joint(head,body,k*.444,.99,0,k*.25,0,-.46)
     b(head,0,0,0,.76,.96,.97,dark)
     b(head,0,.14,.31,.85,.54,.52,plate)
     b(head,0,-.22,.47,.67,.39,.58,obsidian)
     b(head,0,-.29,.76,.5,.16,.072,bronze)
     b(head,k*.38,.52,0,.255,.83,.44,bronze,0,-k*.39)
     b(head,k*.53,.94,0,.157,.54,.27,bone,0,-k*.16)
     for(const side of sides){
       l(head,.19*side,.045,.586,.237,.114,.08,col,0,.27*side)
       b(head,.176*side,.184,.595,.392,.122,.134,iron,0,.27*side)
       b(head,.26*side,-.386,.659,.123,.34,.154,bone,0,-side*.22)
     }
     b(body,k*.813,.57,0,.19,.51,1.2,gold)
     l(body,k*.48,.55,.62,.42,.098,.07,col)
     for(let i=0;i<14;i++){
       const a=k*PI*(i+.5)/14+t*.35
       l(body,q.r*sin(a),.145+sink,q.r*cos(a),.29,.054,near?.151:.087,i%7?col:white,a)
     }
   }
   joint(head,body,0,2+.095*sin(t*3.7),0,t*1.7,PI/4,-.54)
   b(head,0,0,0,.587,.59,.58,bronze)
   for(const k of sides)l(head,k*.15,0,0,.247,.65,.63,k<0?ember:frost)
 }
 function core(m,y,z,open,col,t){
   joint(hinge,m,0,y,z,t*1.43,0,0)
   b(hinge,0,0,0,.6,.19,.6,obsidian)
   b(hinge,0,.11,0,.51,.092,.51,gold)
   l(hinge,0,.25,0,.31,open?.64:.244,.31,col)
   if(open)l(hinge,0,.61,0,.23,.23,.23,white,.38,.77)
 }
 function bull(e,t,q,u,col,hit,open){
   const wind=q.phase==='aim'?u:0,run=q.phase==='rush'
   const shell=hit?bone:rust
   const stride=e.walk?(run?.76:.47):0
   b(body,0,.01,-.12,1.13,.87,1.87,magma)
   b(body,0,-.15,-.23,.96,.69,1.8,obsidian)
   // A rear cable with a flint striker at its tip.
   joint(hinge,body,0,0,-1,.31*sin(t*5),0,-.69)
   b(hinge,0,0,-.34,.109,.13,.71,bronze)
   l(hinge,0,0,-.71,.2,.19,.27,col,0,.7)
   for(const k of sides){
     for(const fore of sides){
       const step=e.step+(k*fore>0?PI:0)
       joint(hinge,body,k*.457,-.19,fore*.604-.148,0,-.09*k,stride*sin(step))
       b(hinge,0,-.151,0,.44,.53,.48,shell)
       b(hinge,0,-.431,0,.301,.424,.364,iron)
       b(hinge,0,-.54,0,.356,.115,.389,gold)
       joint(tip,hinge,0,-.59,0,0,0,-stride*Math.max(0,cos(step)))
       b(tip,0,-.128,.044,.389,.293,.5,obsidian)
       for(const j of sides)b(tip,j*.105,-.152,.266,.142,.208,.17,plate)
     }
     for(let j=0;j<3;j++){
       const x=k*(.437+.27*open),z=.393-j*.54
       b(body,x,.326,z,.58,.56,.611,shell,0,k*(open?.41:-.32))
       b(body,x,.574,z,.49,.162,.619,j?bronze:gold,0,-k*.29)
       l(body,x+k*.247,.553,z,.116,.084,.446,col,0,-k*.37)
     }
     b(body,k*.729,.016,.3,.217,.56,.73,bronze,0,k*.1)
     b(body,k*.858,.038,.29,.095,.346,.423,iron,0,0,PI/4)
     l(body,k*.918,.038,.29,.061,.182,.182,col,0,0,PI/4)
   }
   core(body,.588,-.296,open,col,t)
   joint(head,body,0,.24-.27*wind,.784,0,.044*sin(t*5),-.27+.59*wind+(run?.38:0)+open*.48)
   b(head,0,.079,0,1.175,.942,.92,obsidian)
   b(head,0,.294,.079,1.23,.618,.91,shell)
   b(head,0,-.216,.48,.843,.56,.735,bronze)
   b(head,0,-.234,.813,.695,.311,.173,obsidian)
   b(head,0,-.448,.479,.79,.163,.632,magma)
   l(head,0,.4,.545,.174,.47,.072,col)
   for(const k of sides){
     l(head,k*.395,.045,.5,.314,.135,.112,col,0,k*.28)
     b(head,k*.361,.203,.55,.62,.178,.21,gold,0,k*.24)
     b(head,k*.21,-.21,.903,.099,.147,.075,plate)
     // Swept chisel horns rise from two square bronze collars.
     b(head,k*.696,.33,.14,.426,.46,.56,bronze,0,k*.29)
     b(head,k*.892,.48,.192,.41,.338,.44,bone,0,k*.57)
     b(head,k*1.041,.697,.284,.221,.48,.29,bone,0,-k*.11,.29)
     l(head,k*1.049,.984,.38,.129,.22,.158,col,0,k*.107,.36)
   }
   joint(tip,head,0,.06,.811,0,t*(run?27:4+wind*13))
   for(let j=0;j<4;j++){
     const d=.43-j*.085
     b(tip,0,0,j*.143,d,d,.177,j%2?gold:plate,0,j*.41)
   }
   l(tip,0,0,.566,.11,.11,.166,col)
 }
 function crab(e,t,q,u,col,hit,open){
   const lock=q.phase==='ice'||q.phase==='chain'
   const snap=lock?u:e.strike/12
   const shell=hit?snow:teal
   b(body,0,.01,-.124,1.41,.72,1.51,azure)
   b(body,0,-.21,-.08,1.118,.612,1.46,obsidian)
   b(body,0,.23,-.114,1.42,.39,1.12,shell)
   for(const k of sides){
     for(let j=0;j<3;j++){
       const step=e.step+(k>0?PI:0)+j*PI,weight=e.walk?.36:.05
       joint(hinge,body,k*.571,-.18,.307-j*.524,k*((j-1)*.49+weight*sin(step)),k*(.54+weight*cos(step)))
       b(hinge,k*.284,0,0,.697,.235,.264,plate)
       b(hinge,k*.327,.13,0,.487,.106,.259,teal)
       joint(tip,hinge,k*.633,0,0,0,-k*1.76)
       b(tip,k*.44,0,0,1,.196,.224,iron)
       b(tip,k*.783,0,0,.395,.14,.174,snow)
       l(tip,k*.081,0,0,.204,.253,.246,col)
     }
     b(body,k*(.43+.28*open),.419,-.106,.59,.377,1.39,shell,0,k*(open?.43:-.41))
     for(let j=0;j<3;j++){
       const x=k*(.523+.29*open),z=.35-j*.415,h=.31+j*.149
       b(body,x,.536+h/2,z,.217,h,.247,snow,0,-k*.29,-.39)
       l(body,x+k*.077,.536+h*.93,z-h*.22,.153,.26,.192,col,0,-k*.29,-.39)
     }
     b(body,k*.329,.01,.602,.554,.448,.353,obsidian)
     l(body,k*.298,.082,.782,.338,.137,.095,col,0,k*.16)
     b(body,k*.128,-.143,.744,.14,.237,.319,bone,-k*.28)
     // Each forelimb owns two opposing jaws and a wrist lantern.
     joint(hinge,body,k*.546,.079,.489,k*(.63-.39*snap),0,-.36*snap+.31*open)
     b(hinge,0,0,.337,.287,.376,.79,iron)
     b(hinge,0,.013,.536,.371,.439,.24,bronze)
     joint(tip,hinge,0,.017,.802,-k*.51,0,-.45*snap)
     b(tip,0,0,.076,.63,.496,.598,shell)
     b(tip,0,.253,.08,.422,.128,.456,azure)
     l(tip,0,.346,.085,.225,.078,.227,col,PI/4)
     for(const d of sides){
       const a=d*(.46-.72*snap+.083*sin(t*6))
       b(tip,d*.224+.217*sin(a),0,.495,.224,.36,.616,shell,a)
       b(tip,d*.166+.479*sin(a),0,.802,.143,.254,.35,snow,a-d*.47)
     }
   }
   core(body,.571,-.12,open,col,t)
   // An articulated, backward curling mineral siphon.
   joint(hinge,body,0,.021,-.734,.204*sin(t*3),0,.12+snap*.5)
   for(let i=0;i<5;i++){
     joint(tip,hinge,0,0,-.228,0,0,.574)
     b(tip,0,0,0,.323,.294,.43,i%2?azure:plate)
     l(tip,0,.011,-.112,.326,.315,.062,col)
     joint(hinge,tip,0,0,-.184)
   }
   b(hinge,0,0,-.071,.441,.441,.57,shell,0,PI/4)
   l(hinge,0,0,-.47,.216,.216,.46,col,0,PI/4)
 }
 function linkWire(a,b,t,hot){
   const d=distance(a,b),n=Math.max(3,Math.ceil(d/.39))
   joint(link,world,a.x,0,a.z,atan2(b.x-a.x,b.z-a.z))
   for(let j=0;j<n;j++){
     const u=(j+.5)/n,h=hot?.34:1.27-.61*sin(u*PI)
     l(link,0,h+.052*sin(t*8+u*16),d*u,.088,.092,d*.84/n,hot?scarlet:j%2?gold:snow)
   }
   for(const k of sides){
     const u=.5+k*(t*.72%1-.5)
     l(link,0,hot?.34:1.27-.61*sin(u*PI),d*u,.152,.152,.215,white,0,PI/4)
   }
 }
 function rails(l,u,wire,flash=false){
   joint(link,world,l.x,0,l.z,l.a)
   const color=flash?white:u>.68?scarlet:ember
   const len=l.length,n=Math.ceil(len/.68)
   for(let i=0;i<n;i++){
     const d=len*(i+.5)/n
     for(const k of sides){
       lBlock(k*l.r,.155,d,.089,.067,len*.77/n,color)
       if(wire&&i%3===1)lBlock(k*l.r*.54,.156,d,.26,.055,.228,white,PI/4)
       if(!wire&&i%2===1)lBlock(k*.15,.156,d,.097,.076,.41,white,-k*.75)
     }
     if(flash)lBlock(0,.15+sin(PI*u)*.85,d,.14,.84,.347,i%2?frost:white)
   }
   for(const sign of sides)for(let i=0;i<10;i++){
     const a=(i+.5)*PI/10
     lBlock(l.r*cos(a),.15,(sign>0?len:0)+sign*l.r*sin(a),.08,.061,.229,color,-sign*a)
   }
   if(wire){
     for(const k of sides)lBlock(l.r*(1-u)*k,.18,len/2,.052,.054,Math.max(.01,len),white)
   }else lBlock(0,.179,len*u,l.r*2,.068,.085,white)
 }
 function lBlock(x,y,z,w,h,d,c,a=0){l(link,x,y,z,w,h,d,c,a)}
 function ground(q,t,u){
   if(q.line)rails(q.line,q.phase==='rush'?1:u,q.phase==='chain')
   if(q.anchor){
     const a=q.anchor
     for(let j=0;j<3;j++)for(let i=0;i<7;i++){
       const r=(j*8+i)*tau/24
       l(world,a.x+a.r*sin(r),.127,a.z+a.r*cos(r),.32,.06,a.n===3?.146:.089,j<a.n?gold:iron,r)
     }
   }
   const m=q.mark
   if(m){
     const tracking=q.phase==='track',color=tracking?frost:scarlet
     ring(world,m.x,m.z,m.r,color,32,0,.93)
     if(!tracking)ring(world,m.x,m.z,Math.max(.06,m.r*u),u>.75?white:ember,27,t*.79)
     for(const k of sides)l(world,m.x,.161,m.z,.092,.064,m.r*.89,color,PI/4*k)
   }
   const f=q.burst
   if(!f)return
   const v=f.age/16
   if(f.kind==='chain'){rails(f,v,true,true);return}
   for(let j=0;j<18;j++){
     const a=j*2.4,d=f.r*(.14+.83*(j%7)/6)
     const h=(1-v*v)*(.49+1.51*(1-d/f.r)+.18*(j%3))
     l(world,f.x+d*sin(a),h*.45,f.z+d*cos(a),.294,h,.294,j%3?frost:white,a,.091,.37)
   }
 }
 function draw(s,t,dt,alpha=1){
   const q=s.m.twins
   shell.count=light.count=0
   shell.visible=light.visible=!!q&&!s.spar&&distance(q,s.p)<30&&q.phase!=='away'
   if(!shell.visible)return
   if(q.phase==='idle')idol(q,t,distance(q,s.p))
   else{
     const u=clamp((q.duration-q.left-1+alpha)/q.duration)
     const open=q.phase==='open',rise=q.phase==='rise'?1-u:0
     const a=s.foes[q.ids[0]],b=s.foes[q.ids[1]]
     for(const e of [a,b]){
       const ram=e.twin===1
       const fall=e.hp>0?0:clamp((s.tick-e.fellAt+alpha)/19)
       if(fall>=1)continue
       const x=mix(e.prevX,e.x,alpha),z=mix(e.prevZ,e.z,alpha)
       const delta=e.angle-e.prevAngle,yaw=e.prevAngle+alpha*atan2(sin(delta),cos(delta))
       const hot=q.phase==='chain'||(ram?q.phase==='aim'||q.phase==='rush':q.phase==='ice')
       const col=e.flash>2?white:open?mint:hot?scarlet:ram?ember:frost
       const bounce=e.walk?.087*Math.abs(sin(e.step)):.036*sin(t*3)
       const h=(ram?1.065:.887)+bounce-open*.291-rise*rise*1.92-fall*fall*1.72
       joint(body,world,x,h,z,yaw,fall*1.46+e.flash*.022,open*.24+fall*.61)
       if(ram)bull(e,t,q,u,col,e.flash>2,+open)
       else crab(e,t,q,u,col,e.flash>2,+open)
       if(open||rise||fall)ring(world,x,z,1.49+fall,col,24,t*.97)
       if(!q.solo&&!open&&!fall&&!rise){
         for(let i=-5;i<=5;i++){
           const theta=yaw+i*.24
           l(world,x+1.34*sin(theta),.166,z+1.34*cos(theta),.26,.104,.106,gold,theta)
         }
       }
       if((!q.solo&&open&&u<.35)||fall){
         const v=fall||u/.35
         for(let j=0;j<12;j++){
           const a=j*2.4,d=1+1.47*v
           l(world,x+d*sin(a),1.1+sin(PI*v)*(1.2+j%4*.37)-v,z+d*cos(a),.149,.216,.143,j%2?gold:col,a,v*7)
         }
       }
     }
     if(!open&&a.hp>0&&b.hp>0&&!rise)linkWire(a,b,t,q.phase==='chain')
     ground(q,t,u)
   }
   for(const mesh of [shell,light]){
     mesh.visible=mesh.count>0
     if(!mesh.visible)continue
     for(const a of [mesh.instanceMatrix,mesh.instanceColor]){
       a.clearUpdateRanges();a.addUpdateRange(0,mesh.count*a.itemSize);a.needsUpdate=true
     }
   }
 }
 function release(){
   for(const mesh of [shell,light]){mesh.removeFromParent();mesh.dispose()}
 }
 return {draw,release}
}
