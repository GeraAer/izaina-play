import * as T from './vendor/three.module.min.js'
import {boxShadow} from './stone.js'
import {distance} from './map.js'
import {kilnPad,kilnWidth,kilnRun,streamHead} from './kiln.js'

const {sin,cos,PI,min,max,abs}=Math,loop=2*PI,diamond=PI/4
const pair=[-1,1],clamp=x=>min(1,max(0,x)),ease=t=>{const u=clamp(t);return u*u*(3-2*u)}
const ink=0x130f23,iron=0x323550,lead=0x5d6a82,silver=0xaabdda,azure=0x70e4ff
const plum=0x5d1c34,rust=0x933327,clay=0xc55b31,brass=0xcc862b,gold=0xffbf47,cream=0xfff4bc
const red=0xff2838,hot=0xff6c17,honey=0xffd332,jade=0x13696c,green=0x53ffc4,ice=0xd4ffff

// Two batches using the room's terrain and shadow programs. The pressure
// pipes, footings and all three lanes remain at the front of each buffer.
// Pose updates write only the moving suffix, and reuse colour objects.
function batch(scene,center,cube,material,lit){
 const capacity=lit?192:224
 const mesh=new T.InstancedMesh(cube,material,capacity)
 mesh.name=lit?'kiln-embers':'kiln-iron'
 mesh.position.set(center.x,0,center.z)
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1.85,-1.5),11.1)
 mesh.castShadow=mesh.receiveShadow=!lit
 if(!lit)mesh.customDepthMaterial=boxShadow
 const matrix=new T.Matrix4(),rotation=new T.Euler(0,0,0,'YXZ'),scale=new T.Vector3()
 const colors=new Map(),codes=new Int32Array(capacity).fill(-1)
 mesh.setColorAt(0,new T.Color())
 const pos=mesh.instanceMatrix,tint=mesh.instanceColor
 pos.setUsage(T.DynamicDrawUsage);tint.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 let n=0,base=0,dirty=capacity,last=-1,seen=false
 function block(x,y,z,w,h,d,c,yaw=0,roll=0,pitch=0){
   matrix.makeRotationFromEuler(rotation.set(pitch,yaw,roll,'YXZ'))
   matrix.scale(scale.set(w,h,d));matrix.setPosition(x-center.x,y,z-center.z)
   mesh.setMatrixAt(n,matrix)
   if(codes[n]!==c){
     let color=colors.get(c)
     if(!color){color=new T.Color(c);colors.set(c,color)}
     mesh.setColorAt(n,color);codes[n]=c
     dirty=min(dirty,n);last=max(last,n)
   }
   n++
 }
 function upload(attr,first,end){
   if(first>=end)return
   const prev=attr.updateRanges[0]
   const a=first*attr.itemSize,b=end*attr.itemSize
   const start=prev?min(prev.start,a):a,stop=prev?max(prev.start+prev.count,b):b
   attr.clearUpdateRanges();attr.addUpdateRange(start,stop-start);attr.needsUpdate=true
 }
 return {mesh,block,freeze(){base=n},finish(){
   mesh.count=n
   upload(pos,seen?base:0,n);upload(tint,dirty,last+1)
   dirty=capacity;last=-1;n=base;seen=true
 },release(){mesh.removeFromParent();mesh.dispose();colors.clear()}}
}
function ring(l,x,y,z,r,c,spin=0,n=20,u=1){
 for(let i=0;i<n*u;i++){
   const a=spin+loop*i/n
   l(x+sin(a)*r,y,z+cos(a)*r,r*4.88/n,.052,.108,c,a)
 }
}
function chevron(l,x,y,z,c){
 for(const i of pair)l(x+i*.187,y,z,.56,.15,.18,c,0,i*.69)
}
function plinth(b,x,z){
 b(x,.21,z,1.89,.28,1.86,ink)
 b(x,.41,z,1.71,.19,1.73,brass)
 b(x,.555,z,1.61,.17,1.63,iron)
 for(const i of pair)for(const j of pair)b(x+i*.75,.29,z+j*.7,.295,.46,.31,lead)
}
function foundry(b,l,q){
 const x=q.pads[1].x,z=q.z
 for(const o of q.pads){
   b(o.x,.088,z-kilnRun*.5,1.65,.079,kilnRun+1.83,ink)
   for(const side of pair){
     b(o.x+side*.748,.159,z-kilnRun*.5,.128,.086,kilnRun+1.88,brass)
     for(let j=0;j<5;j++)b(o.x+side*.74,.21,z+.65-j*1.78,.17,.082,.18,iron)
   }
   for(let i=0;i<9;i++)b(o.x,.146,z-i*.721,1.28,.079,.56,i%2?iron:lead)
   b(o.x,.233,z,1.43,.127,1.45,ink,diamond)
   b(o.x,.31,z,1.272,.082,1.27,brass,diamond)
 }
 for(const i of pair){
   // Two feed pipes bend toward a separate mould and rescue cage, clear of
   // the 3F stair opening. No geometry or light spills onto the steps.
   b(x+i*3.27,.168,z+.916,.373,.24,2.19,rust,i*.698)
   b(x+i*3.27,.298,z+.916,.162,.071,2.21,brass,i*.698)
   const a=x+i*4.22,y=z+2.73
   b(a,.174,y-.92,.4,.24,1.52,rust)
   plinth(b,a,y)
 }
 const cage=x-4.22,anvil=x+4.22,w=z+2.73
 for(const i of pair){
   b(cage+i*.69,1.63,w-.52,.194,2.08,.22,ink)
   b(cage+i*.69,2.55,w-.52,.25,.2,.28,gold)
 }
 b(cage,2.713,w-.52,1.91,.211,.389,rust)
 b(cage,2.81,w-.52,1.49,.12,.52,brass)
 b(cage,2.985,w-.52,.84,.247,.544,iron)
 for(const i of pair)l(cage+i*.29,3.03,w-.241,.21,.149,.094,green)
 // The blacksmith's cross-peen anvil and the open crucible.
 b(anvil,.787,w,.91,.364,1.07,ink)
 b(anvil,1.03,w,1.433,.316,1.284,lead)
 b(anvil-.738,1.054,w,.43,.24,.71,silver)
 b(anvil+.792,1.119,w,.31,.153,.26,silver)
 b(anvil,1.236,w,.84,.154,.91,plum)
 for(const i of pair)for(const j of pair)b(anvil+i*.396,1.38,w+j*.43,.16,.34,.15,brass)
 for(const i of pair){
   const a=anvil+i*.63
   b(a,1.39,w-.61,.316,1.71,.31,ink)
   b(a,2.216,w-.61,.434,.19,.423,brass)
   l(a,2.36,w-.61,.326,.14,.353,hot)
 }
}
function smith(b,l,q,t,age){
 const saved=q.phase==='done'&&!q.casting,dead=q.phase==='lost'||q.phase==='done'&&q.casting
 const progress=saved?ease(age/29):0
 const x=q.pads[1].x-4.22,z=q.z+2.73
 const height=.615+(dead?-.14:.049*sin(4*t))
 const px=x+progress*.51,pz=z-progress*1.24
 const y=height-.475*progress+.37*sin(progress*PI)
 for(const side of pair){
   b(px+side*.167,y+.192,pz,.25,.336,.267,ink)
   b(px+side*.167,y+.056,pz+.05,.28,.155,.366,rust)
 }
 b(px,y+.652,pz,.61,.671,.419,jade)
 b(px,y+.528,pz,.65,.182,.456,rust)
 b(px,y+.524,pz+.241,.17,.125,.034,gold)
 b(px,y+1.205,pz,.685,.585,.63,0xe69a58)
 b(px,y+1.315,pz+.297,.754,.114,.111,ink)
 b(px,y+1.115,pz+.38,.174,.164,.152,0xffc57c)
 b(px,y+1.024,pz+.273,.626,.216,.22,silver)
 b(px,y+.882,pz+.334,.31,.267,.154,ice)
 for(const a of pair){
   l(px+a*.162,y+1.308,pz+.363,.166,.087,.07,dead?iron:azure)
   const up=dead?-.142:a>0?.36*sin(6*t)+.62:0
   b(px+a*.422,y+.782,pz,.242,.437,.305,jade,0,-a*up)
   b(px+a*(.422+.273*sin(up)),y+.764+(a>0&&!dead?1:-1)*.282*cos(up),pz+.022,.219,.25,.236,brass)
 }
 b(px,y+1.503,pz,.875,.131,.84,brass)
 b(px,y+1.628,pz,.746,.216,.742,gold)
 b(px,y+1.765,pz,.318,.093,.621,jade)
 b(px,y+1.658,pz+.426,.264,.25,.079,ink,0,diamond)
 l(px,y+1.661,pz+.47,.16,.172,.064,dead?iron:green,0,diamond)
 for(const a of pair){
   const cx=x+a*(.565+.31*progress)
   b(cx,1.499+progress*.69,z+.578,.117,1.713,.12,ink)
   b(cx,1.344+progress*.69,z+.582,.195,.33,.187,brass)
 }
 if(!saved){
   b(x,1.354,z+.581,1.42,.123,.152,iron)
   b(x,1.32,z+.649,.313,.313,.159,brass,0,diamond)
   l(x,1.32,z+.748,.172,.174,.08,dead?ink:red,0,diamond)
 }
}
function seal(b,l,q,t){
 const x=q.pads[1].x+4.22,z=q.z+2.73
 const cast=q.phase==='done'&&q.casting
 l(x,1.335,z,.71,.145,.743,cast?cream:q.casting?hot:0xe83b1d)
 for(let i=0;i<6;i++){
   const u=(i/6+t*1.74)%1,a=i*2.4+t*.65
   const r=.114*(1-u)+.036
   l(x+sin(a)*.612,2.43+u*.835,z-.62-u*.195,r,r*1.6,r,i%2?honey:hot,a,u*4)
 }
 if(!cast)return
 const y=2.01+.16*sin(t*3.7)
 b(x,y,z,.909,.926,.361,brass,t,diamond)
 l(x,y,z,.752,.771,.405,red,t,diamond)
 l(x,y,z,.406,.404,.422,cream,t,diamond)
 ring(l,x,y+.651,z,.79,honey,t,12)
}
// The molten press is an environmental hazard, never a hittable actor.
// It travels on its own rail and locks onto the actual marked lane.
function overseer(b,l,q,t,age,cuts){
 if(q.phase==='idle')return
 const done=q.phase==='done'||q.phase==='lost'
 const lift=done?1-ease(age/26):q.attempt===1&&q.phase==='prime'?ease(age/18):1
 if(lift<=0)return
 const u=q.phase==='prime'?ease(age/17):1
 const a=q.pads[q.from].x,x=a+(q.pads[q.aim].x-a)*u,z=q.z-kilnRun-.132
 const strike=q.phase==='burst'?ease((age-23)/14):0
 const jerk=q.mist?sin(q.mist*1.26)*q.mist*.006:0
 const y=.297+.08*sin(t*3.12)-.23*strike-4.36*(1-lift)+jerk
 const hue=done?iron:q.phase==='choose'?green:q.casting?red:hot
 const x0=q.pads[1].x
 b(x0,.237,z,7.411,.24,1.338,ink)
 for(const d of pair)b(x0,.411,z+d*.441,7.51,.158,.197,brass)
 for(const d of pair){
   const ax=x+d*.894
   b(ax,y+.37,z,.836,.635,.839,iron)
   b(ax,y+.579,z,.715,.332,.896,brass)
   b(ax,y+.164,z+.165,.928,.39,1.144,ink)
   l(ax,y+.164,z+.748,.59,.123,.06,hue)
   b(x+d*.608,y+.86,z,.446,.744,.448,rust,0,d*.36)
 }
 b(x,y+1.38,z,1.795,1.349,1.01,iron)
 b(x,y+1.06,z,2.098,.149,1.159,brass)
 b(x,y+1.815,z,2.066,.523,1.311,rust)
 b(x,y+1.543,z+.549,.841,.816,.194,brass,0,diamond)
 b(x,y+1.543,z+.688,.623,.635,.23,ink,0,diamond)
 l(x,y+1.543,z+.814,.422,.416,.097,hue,0,diamond)
 l(x,y+1.543,z+.888,.162,.163,.066,cream,0,diamond)
 for(const d of pair){
   const ax=x+d*1.276
   // Pauldrons, clanking pistons and moving chain links.
   b(ax,y+1.963,z,.809,.736,1.039,ink,0,-d*.134)
   b(ax,y+2.213,z,.874,.317,1.134,brass,0,-d*.134)
   l(ax,y+1.941,z+.566,.49,.152,.083,hue,0,-d*.134)
   const k=sin(t*3.14+d)*.148+(d>0?1.118*strike:0)
   b(ax,y+1.558,z+.335,.493,.7,.504,lead,0,-d*.324)
   b(ax+d*.163,y+1.209+k,z+.71,.644,.724,.813,brass,0,-d*.217)
   b(ax+d*.163,y+1.216+k,z+.987,.714,.786,.362,iron)
   for(let i=-1;i<=1;i++)b(ax+d*.163+i*.189,y+1.135+k,z+1.218,.153,.437,.181,silver)
   const broken=cuts>=(d<0?1:2)
   if(!broken)for(let i=0;i<4;i++){
     const cx=x+d*(.571+i*.125)
     b(cx,y+1.86-i*.326,z+.59,.261,.352,.181,i%2?lead:ink,0,-d*.36)
     l(cx,y+1.86-i*.326,z+.693,.134,.258,.036,honey,0,-d*.36)
   }
   // Exhaust stacks and glowing pressure vents.
   const tx=x+d*.839
   b(tx,y+2.604,z-.592,.449,1.416,.451,plum,0,-d*.188)
   b(tx+d*.105,y+3.24,z-.578,.593,.232,.58,brass,0,-d*.188)
   l(tx+d*.127,y+3.412,z-.578,.395,.188,.401,hue,0,-d*.188)
   for(let i=0;i<4;i++){
     const v=(i/4+t*1.7)%1,h=.228*(1-v)+.06
     l(tx+d*(.124+v*.437),y+3.56+1.1*v,z-.569-v*.31,h,h*1.24,h,i%2?hue:honey,i+t,t)
   }
 }
 // Split brow, horned helmet and a mechanical jaw.
 const hy=y+2.596+.084*sin(5*t),jaw=.122*sin(t*6)
 b(x,hy,z,1.658,1.068,1.529,ink)
 b(x,hy+.358,z,1.859,.269,1.657,brass)
 b(x,hy+.574,z,1.293,.245,1.221,rust)
 b(x,hy+.702,z,.369,.26,1.194,gold)
 b(x,hy+.014,z+.846,.305,.769,.396,brass)
 b(x,hy-.574+jaw,z+.719,1.132,.378,.421,iron)
 for(const d of pair){
   b(x+d*.426,hy+.241,z+.856,.853,.152,.228,rust,0,d*.224)
   l(x+d*.426,hy+.063,z+.819,.514,.191,.152,hue,0,d*.207)
   l(x+d*.363,hy+.008,z+.923,.239,.089,.071,cream,0,d*.207)
   b(x+d*.7,hy-.193,z+.662,.322,.547,.569,lead,0,-d*.22)
   b(x+d*1.034,hy+.423,z+.094,.563,.334,.337,brass,0,d*.412)
   b(x+d*1.293,hy+.769,z+.127,.24,.634,.325,gold,0,-d*.185)
   l(x+d*1.357,hy+1.08,z+.113,.159,.238,.237,cream,0,-d*.185)
 }
 for(let i=-2;i<=2;i++)l(x+i*.196,hy-.586+jaw,z+.94,.101,.239,.089,hue)
}
function stream(l,q,o,i,t,age){
 const x=o.x,z=o.z
 const live=q.phase==='wave',c=q.hot&(1<<i)?red:green
 for(const side of pair)l(x+side*kilnWidth,.279,z-.5*kilnRun,.105,.113,kilnRun+2*kilnWidth,c)
 if(c===green)return
 if(!live){
   for(let j=0;j<6;j++){
     const u=(j/6+t*.684)%1
     for(const d of pair)l(x+d*.198,.473,z-u*kilnRun,.575,.094,.146,red,d*-.627)
   }
   return
 }
 const head=streamHead(age)
 for(let j=0;j<6;j++){
   const at=head-j*.368
   if(at< -kilnWidth)break
   const h=.253+.214*sin(j*.733+age*.458)
   l(x,.393+h*.5,z-at,2*kilnWidth,.254+h,.497,j<1?honey:j>3?red:hot)
   for(const d of pair)l(x+d*.556,.55+h,z-at,.234,.097,.484,j%2?honey:cream,d*.29)
 }
 for(let j=0;j<17;j++){
   const u=(j*.27+t*2.84)%1,a=j*1.49,r=.153*(1-u)+.051
   l(x+sin(a)*u,.586+4*u*(1-u)*(1.083+.654*cos(a)),z-head+u*1.69,r,r*1.57,r,j%3?honey:cream,j+t,t+a)
 }
}
function controls(b,l,q,t,age){
 for(let i=0;i<3;i++){
   const o=q.pads[i],x=o.x,z=o.z
   const target=q.phase==='prime'&&i===q.aim
   const pressed=q.phase==='prime'&&i===q.selected
   const idle=q.phase==='idle'&&i===0,choose=q.phase==='choose'&&i!==1
   const pouring=q.phase==='wave'||q.phase==='pour'
   const warn=!!(q.hot&(1<<i))
   const c=choose?(i?red:green):pouring?(warn?red:green):target||idle?honey:pressed?red:lead
   const py=.387-(pressed?.053:0)
   b(x,py,z,1.135,.094,1.129,iron,diamond)
   l(x,py+.081,z,.716,.081,.712,c,diamond)
   b(x,py+.142,z,.406,.064,.404,ink,diamond)
   if(choose){
     const y=1.281+.13*sin(t*4)
     ring(l,x,.423,z,kilnPad,c,t*.61,15)
     if(i>0){
       l(x,y,z,.68,.677,.565,red,t,diamond)
       l(x,y,z,.386,.388,.613,cream,t,diamond)
     }else{
       l(x,y,z,.288,1.113,.195,green)
       l(x,y,z,1.113,.289,.194,green)
     }
   }else if(target||idle||pressed){
     const y=1.724+.138*sin(t*6.12)
     ring(l,x,.386,z,idle?1.72:kilnPad,c,t*.624)
     if(!idle)ring(l,x,.421,z,1.257,pressed?cream:hot,0,21,pressed?q.pressure/(target?7:18):q.left/q.duration)
     if(!pressed){chevron(l,x,y,z,c);chevron(l,x,y+.352,z,cream)}
     if(target)for(let j=0;j<7;j++){
       const v=(j/7+t*.86)%1
       l(x,.363,z-.39-kilnRun*v,.16,.128,.372,v>.5?honey:cream)
     }
   }
   if(pouring)stream(l,q,o,i,t,age)
 }
}
function impact(b,l,q,t,age){
 if(q.mark){
   const {x,z,r}=q.mark,u=clamp(age/37),h=1.31+4.4*(1-u**4)
   ring(l,x,.347,z,r,red,t*.418,32)
   ring(l,x,.48,z,.01+r*(1-u),honey,-t,24)
   b(x,h,z,2.527,1.031,1.37,ink,.514)
   b(x,h+.41,z,2.636,.363,1.49,brass,.514)
   b(x,h+.988,z,.376,.913,.366,rust,.514)
   l(x,h-.44,z,2.61,.194,1.422,red,.514)
 }
 if(q.mist){
   const o=q.pads[q.aim],u=1-q.mist/22
   for(let j=0;j<15;j++){
     const a=j*2.404,r=.143*(1-u)+.052
     l(o.x+sin(a)*u*2,.469+u*(2.44+1.41*sin(a*.513)),o.z-kilnRun+cos(a)*u*2,r,r,r,j%2?hot:cream,a,t*3)
   }
 }
}
export function createKilnView(scene,s,cube,solid,glow){
 const q=s.m.kiln,center=q.pads[1]
 let body,light
 function draw(s,t,dt,alpha=1){
   const visible=s.m.kiln===q&&distance(center,s.p)<39
   if(!visible){
     if(body)body.mesh.visible=light.mesh.visible=false
     return
   }
   if(!body){
     body=batch(scene,center,cube,solid,false)
     light=batch(scene,center,cube,glow,true)
     foundry(body.block,light.block,q)
     body.freeze();light.freeze()
   }
   body.mesh.visible=light.mesh.visible=true
   const b=body.block,l=light.block,age=max(0,q.elapsed-1+alpha)
   smith(b,l,q,t,age)
   seal(b,l,q,t)
   controls(b,l,q,t,age)
   overseer(b,l,q,t,age,s.kilnResult?.cuts||0)
   impact(b,l,q,t,age)
   body.finish();light.finish()
 }
 function release(){
   if(!body)return
   body.release();light.release();body=light=null
 }
 return {draw,release}
}
