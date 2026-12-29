import * as T from './vendor/three.module.min.js'
import {boxShadow} from './stone.js'
import {groundHeight} from './map.js'

const {sin,cos,PI,atan2}=Math
const sides=[-1,1],tau=PI*2
const soot=0x16172a,iron=0x3c4465,plate=0x687b99,ruby=0x93233d,claret=0x551f39
const brass=0xdf843e,gold=0xffc66d,silver=0xcfe7ee,white=0xfff7dc
const flame=0xff5432,scarlet=0xff2747,mint=0x5dffdb,lemon=0xffee64
const mix=(a,b,k)=>a+(b-a)*k
const clamp=k=>Math.max(0,Math.min(1,k))
const ease=k=>k*k*(3-2*k)

// Rigid pivots are multiplied into the instance matrices. Even the eye
// shutters, wing hinges and telegraphs share the two mine draw batches.
export function createCollectorView(scene,s,cube,solid,glow){
 const pen=new T.Object3D(),ink=new T.Color()
 const body=new T.Matrix4(),head=new T.Matrix4(),arm=new T.Matrix4(),tip=new T.Matrix4()
 const tail=new T.Matrix4(),coin=new T.Matrix4(),world=new T.Matrix4()
 let shell,light
 function layer(material,n,name){
   const mesh=new T.InstancedMesh(cube,material,n)
   mesh.count=0;mesh.frustumCulled=false
   mesh.name=name
   mesh.setColorAt(0,ink)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.instanceColor.setUsage(T.DynamicDrawUsage)
   scene.add(mesh)
   return mesh
 }
 function pose(x,y,z,w,h,d,yaw,roll,pitch){
   pen.position.set(x,y,z)
   pen.rotation.set(pitch,yaw,roll,'YXZ')
   pen.scale.set(w,h,d)
   pen.updateMatrix()
 }
 function joint(m,parent,x,y,z,yaw=0,roll=0,pitch=0){
   pose(x,y,z,1,1,1,yaw,roll,pitch)
   m.multiplyMatrices(parent,pen.matrix)
 }
 function block(mesh,parent,x,y,z,w,h,d,col,yaw,roll,pitch){
   pose(x,y,z,w,h,d,yaw,roll,pitch)
   mesh.setMatrixAt(mesh.count,pen.matrix.premultiply(parent))
   mesh.setColorAt(mesh.count++,ink.setHex(col))
 }
 function b(m,x,y,z,w,h,d,col,yaw=0,roll=0,pitch=0){block(shell,m,x,y,z,w,h,d,col,yaw,roll,pitch)}
 function l(m,x,y,z,w,h,d,col,yaw=0,roll=0,pitch=0){block(light,m,x,y,z,w,h,d,col,yaw,roll,pitch)}
 function ring(x,y,z,r,col,t=0,n=24){
   for(let i=0;i<n;i++){
     const a=i*tau/n+t
     l(world,x+r*sin(a),y,z+r*cos(a),4.8*r/n,.046,.078,i%6?col:white,a)
   }
 }
 function mask(t,eye,open,aim,flinch){
   // The face pitches toward the overhead camera. Four nested crossed
   // plates form each stepped circular lens, with a sliding black pupil.
   joint(head,body,0,.47,.115,open?.24*sin(t*4):0,flinch,-.34+(open?.27:0))
   b(head,0,0,0,1.65,.86,.9,soot)
   b(head,0,.12,-.085,1.49,.87,.92,ruby)
   b(head,0,.49,-.12,1.13,.25,.68,iron)
   b(head,0,.604,-.165,.19,.078,.7,brass)
   for(const k of sides){
     b(head,k*.69,.49,-.07,.31,.74,.52,soot,0,-k*.38)
     b(head,k*.78,.674,-.07,.17,.52,.39,brass,0,-k*.38)
     b(head,k*.69,.45,.172,.195,.39,.15,ruby,0,-k*.38)
     b(head,k*.819,.04,-.04,.185,.445,.57,brass)
     b(head,k*.904,.05,-.051,.066,.226,.25,iron)
     for(let j=0;j<3;j++)b(head,k*(.73-j*.116),-.24-j*.105,.18,.19,.35,.53,j===1?plate:iron,0,-k*.32)
     const x=k*.405
     b(head,x,0,.408,.73,.5,.267,brass)
     b(head,x,0,.408,.51,.714,.264,gold)
     b(head,x,0,.476,.61,.396,.207,soot)
     b(head,x,0,.476,.39,.58,.211,soot)
     const h=open?.094:.36
     l(head,x,0,.594,.415,h*.67,.08,eye)
     l(head,x,0,.593,.269,h,.088,eye)
     b(head,x,0,.641,.107,h*.84,.061,soot)
     if(!open)l(head,x-.073,.087,.68,.089,.088,.061,white)
     b(head,x,.285,.548,.849,.123,.225,soot,0,k*(aim?.39:.22))
     b(head,x,.364,.54,.847,.083,.216,gold,0,k*(aim?.39:.22))
     b(head,k*.54,.42,-.458,.233,.277,.29,plate)
     l(head,k*.53,.507,-.599,.133,.078,.094,eye)
   }
   b(head,0,-.264,.571,.22,.34,.275,gold,0,0,-.19)
   b(head,0,-.43,.637,.134,.209,.145,brass,0,0,.25)
 }
 function wing(k,t,beat,fold,eye,fall){
   // Each secondary vane swings around the elbow, independently of the
   // humerus. Fold the fan behind the body when the talons dip to strike.
   joint(arm,body,k*(.53+fall*1.9),.09+fall*.46,-.16,k*(.18+.58*fold),k*(.19+beat*.55+fall*2.1))
   b(arm,k*.55,0,0,1.19,.27,.56,soot)
   b(arm,k*.56,.183,0,1.08,.125,.57,claret)
   b(arm,k*.58,.199,.268,1.06,.166,.084,brass)
   b(arm,k*.54,.185,-.35,1.01,.109,.15,plate)
   for(let j=0;j<3;j++){
     const x=k*(.246+j*.31)
     b(arm,x,.26,-.02,.11,.091,.125,gold)
     b(arm,x,-.081,-.493,.265,.199,.88,iron,0,0,-.21)
     b(arm,x,-.141,-.878,.24,.193,.234,brass,0,0,-.21)
   }
   joint(tip,arm,k*1.075,0,0,k*(.1+fold*.52),k*(-.32+beat*.22-.91*fold+.155*sin(t*7-.4)))
   b(tip,0,0,0,.418,.536,.65,iron)
   b(tip,0,.288,.027,.252,.117,.322,brass)
   l(tip,0,.363,.027,.141,.066,.17,eye)
   for(let j=0;j<5;j++){
     const a=.12+j*.24,w=1.45-j*.089
     const x=k*(.12+cos(a)*w*.52),z=.236-sin(a)*w*.52-j*.139,y=.067-j*.069
     b(tip,x,y,z,w,.177,.291,j%2?plate:iron,k*a)
     b(tip,x+k*.416*w*cos(a),y,z-.416*w*sin(a),w*.24,.203,.288,j%2?brass:silver,k*a)
     b(tip,x-k*.26*w*cos(a),y+.089,z+.26*w*sin(a),w*.57,.115,.267,j<2?ruby:claret,k*a)
     l(tip,x+k*.223*w*cos(a),y+.101,z-.223*w*sin(a),.083,.047,.285,eye,k*a)
   }
 }
 function talons(t,show,open,fall,flash){
   const reach=show?.74:.1
   for(const k of sides){
     b(body,k*.319,-.557,.183,.256,.54,.292,iron,0,-k*.21,-.33)
     b(body,k*.391,-.746,.396+reach*.48,.217,.226,.576+reach,brass)
     for(const d of sides){
       b(body,k*.378+d*.081,-.815,.61+reach,.108,.226,.296,soot,0,0,.22)
       b(body,k*.378+d*.081,-.92,.702+reach,.087,.11,.154,silver)
     }
   }
   joint(coin,body,0,-.893+fall,.735+reach+fall,show?.24*sin(t*6):0,fall*6,-.69)
   // Silver debt token with a punched square centre and serrated edge.
   for(let j=0;j<2;j++){
     b(coin,0,0,0,.927,.683,.174,plate,0,j*PI/2)
     b(coin,0,0,.045,.875,.576,.147,silver,0,j*PI/2)
   }
   const hue=open?lemon:show?mint:flash?white:iron
   b(coin,0,0,.135,.343,.343,.07,soot)
   l(coin,0,0,.184,.18,.18,.036,hue)
   for(let j=0;j<12;j++){
     const a=j*tau/12
     l(coin,.365*cos(a),.365*sin(a),.132,.068,.112,.048,hue,0,a)
   }
 }
 function chassis(c,t,eye,open,fall,flash){
   b(body,0,-.075,-.033,1.18,1.094,.945,flash?silver:claret)
   b(body,0,-.247,-.033,.945,1.09,.853,iron)
   b(body,0,-.261,-.508,.68,.825,.207,soot)
   // Three locks run along the spine. Their lit teeth disappear one by
   // one so the armour is also readable when the bird faces away.
   for(let j=0;j<3;j++){
     const x=(j-1)*.326,on=j<c.armor
     b(body,x,.037,-.488,.291,.655,.397,on?brass:soot,0,0,-.24)
     l(body,x,.184,-.694,.164,.347,.088,on?lemon:open?mint:iron,0,0,-.24)
   }
   for(const k of sides){
     for(let j=0;j<3;j++){
       const x=k*(.347-j*.044+(open?.25:0))
       b(body,x,-.153-j*.184,.421,.486,.18,.207,j===0?ruby:plate,0,k*.29)
       b(body,x,-.135-j*.184,.528,.092,.097,.077,gold)
     }
     b(body,k*.523,-.24,-.32,.268,.477,.526,soot)
     l(body,k*.501,-.207,-.592,.18,.323,.11,eye)
   }
   b(body,0,-.288,.512,.426,.426,.118,soot,0,PI/4)
   l(body,0,-.288,.579,open?.434:.217,open?.434:.217,.079,open?lemon:eye,0,PI/4+t*(open?3:0))
   joint(tail,body,0,-.346,-.356,0,0,-.37+.111*sin(t*6))
   for(let j=-2;j<=2;j++){
     const length=1.44-.156*Math.abs(j),a=-.191*j
     const x=j*.155,z=-.47*length
     b(tail,x-sin(a)*length*.48,0,z,.266,.18,length,j%2?iron:ruby,a)
     b(tail,x-sin(a)*length*.851,.01,z-.38*length*cos(a),.267,.206,.198,brass,a)
   }
 }
 function warning(m,c,t,u){
   const lock=c.phase==='aim',dive=c.attack==='dive'
   const color=lock&&u<.66?flame:scarlet
   for(const q of c.lanes){
     const {x,z,dx,dz,r,length}=q,a=atan2(dx,dz)
     const head=lock?0:(dive?length:12)*u
     if(head>length)continue
     const n=Math.ceil((length-head)/.74)
     for(let j=0;j<n;j++){
       const d=head+(j+.5)*(length-head)/n
       const px=x+dx*d,pz=z+dz*d,h=groundHeight(m,px,pz)
       for(const k of sides)l(world,px+k*dz*r,h+.119,pz-k*dx*r,.069,.055,.502,color,a)
       if(j%3===1)for(const k of sides)l(world,px+k*dz*.13,h+.136,pz-k*dx*.13,.079,.073,.379,lock?gold:white,a-k*.76)
     }
     const px=x+dx*length,pz=z+dz*length
     if(dive)ring(px,groundHeight(m,px,pz)+.159,pz,r,color,t*.55,20)
     if(lock){
       const bx=x+dx*length*u,bz=z+dz*length*u
       l(world,bx,groundHeight(m,bx,bz)+.184,bz,2*r,.059,.118,white,a)
     }else if(!dive){
       const bx=x+dx*head,bz=z+dz*head,y=groundHeight(m,bx,bz)
       l(world,bx,y+.139,bz,r*2,.065,.368,scarlet,a)
       l(world,bx,y+.893,bz,.28,.303,1.09,flame,a)
       l(world,bx,y+.895,bz,.177,.32,1.2,white,a)
       for(const k of sides)l(world,bx+k*.319*dz,y+.896,bz-k*.319*dx,.14,.223,.824,scarlet,a-k*.48)
     }
   }
 }
 function draw(s,t,dt,alpha=1){
   const c=s.collector
   if(!c||c.floor!==s.floor||!c.active&&!(c.dead&&s.tick-c.deadAt<c.duration)){
     if(shell)shell.visible=light.visible=false
     return
   }
   if(!shell){
     shell=layer(solid,224,'collector-iron')
     shell.castShadow=shell.receiveShadow=true;shell.customDepthMaterial=boxShadow
     light=layer(glow,304,'collector-glow')
   }
   shell.visible=light.visible=true
   shell.count=light.count=0
   const x=mix(c.prevX,c.x,alpha),z=mix(c.prevZ,c.z,alpha),ground=groundHeight(s.m,x,z)
   const delta=c.angle-c.prevAngle,a=c.prevAngle+atan2(sin(delta),cos(delta))*alpha
   const u=clamp(((c.dead?s.tick-c.deadAt:c.duration-c.left)-1+alpha)/c.duration),lock=c.phase==='aim'
   const dive=c.phase==='dive',sweep=c.phase==='sweep',open=c.phase==='exposed'
   const counter=c.phase==='counter',show=counter&&!c.failed&&!c.paid
   const entering=c.phase==='arrival',fall=c.dead?u:0
   const flash=c.flash>1,eye=flash?white:open?lemon:show?mint:lock||dive||sweep?scarlet:flame
   const beat=lock?.32+u*.52:dive?-.36:open?-.67:sweep?.52:sin(t*7.33)*.71
   const fold=dive?.96:counter||open?.74:lock&&c.attack==='dive'?u*.51:.03
   const lift=entering?3*(1-ease(u)):lock?.76*ease(u):dive?.76-1.207*u:sweep?.76*(1-u):counter?-.46:open?-.812:0
   const y=ground+1.94+lift+(dive||open?0:.098*sin(t*7.33-.6))-fall*fall*2.09
   joint(body,world,x,y,z,a,(c.phase==='stalk'?.105*sin(t*4):0)+fall*2.2,dive?.46:open?.084:0)
   chassis(c,t,eye,open,fall,flash)
   for(const k of sides)wing(k,t,beat,fold,eye,fall)
   mask(t,eye,open,lock,flash?.08:0)
   talons(t,show,open,fall,flash)
   if(lock||dive||sweep)warning(s.m,c,t,u)
   if(show||open||entering||c.dead){
     const r=c.dead?.5+3.1*u:entering?2.28-u:open?1.75:1.41
     ring(x,ground+.145,z,r,c.dead?gold:entering?flame:eye,t*1.16)
     if(show||open)for(let k=0;k<4;k++){
       const p=t*1.16+PI*k/2,d=r+.18+.138*sin(t*10)
       l(world,x+sin(p)*d,ground+.173,z+cos(p)*d,.23,.082,.23,white,p+PI/4)
     }
   }
   if(c.crack||c.dead){
     const f=c.dead?u:1-c.crack/18
     for(let j=0;j<18;j++){
       const b=j*2.4,d=.39+(c.dead?3.26:1.37)*f*(1+j%3*.35)
       const h=1.25+sin(PI*f)*(1.5+j%4*.31)-f
       l(world,x+d*sin(b),ground+h,z+d*cos(b),.118,.217,.143,j%3?silver:gold,b,f*6,j+f*7)
     }
   }
   for(const mesh of [shell,light])for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
     attr.clearUpdateRanges()
     attr.addUpdateRange(0,mesh.count*attr.itemSize)
     attr.needsUpdate=true
   }
 }
 function release(){
   if(!shell)return
   for(const mesh of [shell,light]){mesh.removeFromParent();mesh.dispose()}
   shell=light=null
 }
 return {draw,release}
}
