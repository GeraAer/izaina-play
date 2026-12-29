import * as T from './vendor/three.module.min.js'
import {boxShadow} from './stone.js'
import {distance} from './map.js'
import {racers} from './racer.js'

const {sin,cos,atan2,abs,min,max,hypot,PI}=Math
const tau=2*PI,diamond=PI/4,pair=[-1,1]
const mix=(a,b,u)=>a+(b-a)*u,clamp=u=>min(1,max(0,u))
function ease(x){const u=clamp(x);return u*u*(3-2*u)}
const ink=0x17182c,gun=0x32405a,iron=0x667991,frost=0x9edbea,bone=0xffeac2,pearl=0xfffbdc
const amber=0xf2a83f,honey=0xffdf66,brass=0xb96c29,brown=0x682b24,red=0xff2e43,lava=0xff6538
const velvet=0x841d35,coral=0xe33138,plum=0x75264f,pink=0xff6490,jade=0x238465,lime=0xc6ff51
const navy=0x292c70,ocean=0x1360a7,sky=0x5aedff,teal=0x156268,mint=0x65ffb5,wood=0x875031
const suits=[0,velvet,navy,teal],plates=[0,coral,ocean,jade],faces=[0,0xc07647,0xffc596,0xcb8d6f]

// Two dynamic instance buffers share the level's positive-face cube,
// materials and paired shadow pass. No extra objects for bags or traps.
export function createRacerView(scene,s,cube,solid,glow){
 let hull,light
 const palette=new Map(),turn=new T.Euler(0,0,0,'YXZ'),scale=new T.Vector3()
 const matrix=()=>new T.Matrix4()
 const world=matrix(),root=matrix(),torso=matrix(),head=matrix(),part=matrix()
 const rig=matrix(),prize=matrix(),local=matrix()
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
   mesh.visible=mesh.count>0
   if(!mesh.visible)return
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
 function badge(m,x,y,z,r,color){
   b(m,x,y,z,r,r,.062,brass,0,diamond)
   b(m,x,y,z+.028,r*.746,r*.746,.048,ink,0,diamond)
   l(m,x,y,z+.056,r*.492,r*.492,.033,color,0,diamond)
 }
 function flask(m,x,y,z,k,color,roll=0){
   pose(part,m,x,y,z,0,roll)
   b(part,0,0,0,.31*k,.323*k,.31*k,teal)
   b(part,0,-.17*k,0,.245*k,.097*k,.241*k,brass)
   l(part,0,-.05*k,0,.322*k,.138*k,.322*k,color)
   b(part,0,.179*k,0,.16*k,.171*k,.164*k,iron)
   b(part,0,.267*k,0,.21*k,.057*k,.217*k,brown)
   l(part,-.068*k,.057*k,.168*k,.045*k,.081*k,.038*k,pearl)
 }
 function cargo(m,x,y,z,t,rich,loose){
   pose(prize,m,x,y,z,loose?t*.65:0,0,loose?.13*sin(t*2):.055)
   if(loose)prize.scale(scale.set(1.4,1.4,1.4))
   const c=rich?honey:mint
   b(prize,0,.008,0,.754,.739,.412,wood)
   b(prize,0,-.302,0,.788,.173,.461,brown)
   b(prize,0,.244,0,.771,.173,.478,brass)
   for(const d of pair){
     b(prize,d*.241,0,0,.099,.77,.488,ink)
     b(prize,d*.249,-.133,0,.118,.131,.533,amber)
     b(prize,0,.112,d*.247,.32,.256,.07,brown)
     l(prize,0,.121,d*.289,.161,.159,.025,c,0,diamond)
   }
   if(!rich)return
   // Ring and fluted drill stick out above the lid. The edge can be
   // recognized from either side of the bridge and from the rear.
   for(let j=0;j<10;j++){
     const a=j*tau/10
     b(prize,.204*sin(a)-.129,.483+.204*cos(a),0,.132,.15,.124,amber,0,-a)
   }
   l(prize,-.123,.706,.025,.173,.166,.162,honey,0,diamond)
   for(let j=0;j<4;j++){
     const w=.247-j*.047
     b(prize,.195+.026*j,.402+j*.089,.052,w,.102,w,j%2?brass:iron,j*.7,-.24)
   }
   l(prize,.301,.757,.043,.098,.117,.092,lava,0,diamond)
   for(let i=0;i<5;i++){
     const u=(1.28*t+i*.2)%1,r=.093*(1-.8*u)
     l(prize,sin(6*u+i)*.344,.55+.719*u,.07+i*.021,r,r,r,i%2?honey:pearl,t,diamond)
   }
 }
 function face(k,t,tone,flash,u){
   const skin=flash?pearl:faces[k]
   b(head,0,.054,.009,.74,.634,.677,skin)
   b(head,0,.176,-.196,.782,.514,.399,ink)
   b(head,0,.028,.319,.697,.238,.086,ink)
   b(head,0,-.152,.296,.398,.193,.151,k===3?brown:gun)
   for(const d of pair){
     b(head,d*.17,.034,.379,.251,.24,.059,k===2?iron:brass,0,d*.13)
     l(head,d*.17,.048,.418,.173,.139,.033,tone)
     l(head,d*.17-.032,.076,.438,.06,.041,.018,pearl)
     b(head,d*.376,.042,-.004,.13,.29,.241,gun)
     if(k===1)b(head,d*.25,-.179,.38,.15,.162,.144,brass,0,diamond)
     if(k===2){
       b(head,d*.318,-.084,-.056,.213,.572,.405,navy,0,d*.126)
       l(head,d*.427,-.202,.068,.049,.128,.076,sky,0,d*.126)
     }
     if(k===3){
       b(head,d*.343,-.216,-.014,.155,.578,.27,iron,0,d*.104)
       b(head,d*.317,-.505,.011,.163,.142,.169,brass,0,diamond)
     }
   }
   if(k===1){
     // Helmet with two exhaust pipes and a cut-brass brow guard.
     b(head,0,.332,-.067,1.02,.302,.897,coral)
     b(head,0,.521,-.091,.756,.162,.72,velvet)
     b(head,0,.247,.226,1.17,.117,.564,brass)
     b(head,0,.364,-.072,.153,.496,.923,gun)
     badge(head,0,.394,.375,.251,tone)
     for(const d of pair){
       b(head,d*.47,.411,-.303,.164,.43,.197,gun,0,-d*.249)
       b(head,d*.527,.622,-.303,.213,.09,.233,brass,0,-d*.249)
       l(head,d*.535,.66,-.303,.114,.06,.134,lava,0,-d*.249)
       for(let i=0;i<3;i++){
         const f=(t*1.42+i/3)%1
         l(head,d*(.544+f*.128),.708+f*.643,-.305-f*.261,.061,.086,.062,i?lava:pearl,i+f,diamond)
       }
     }
   }else if(k===2){
     // A blue jay hood, long crest, swept tail and bright leather beak.
     b(head,0,.319,-.082,.927,.317,.814,ocean)
     b(head,0,.471,-.072,.659,.196,.654,navy)
     b(head,0,.232,.331,.743,.11,.316,frost)
     b(head,0,.148,.442,.148,.179,.209,brass,0,0,-.31)
     for(let i=0;i<3;i++){
       const h=.472+.23*i
       b(head,.045*i,.511,-.261-.138*i,.187,.174,h,i===1?frost:ocean,0,-.212,.433+.188*i)
       l(head,.045*i,.509+h*.41,-.26-.207*i,.107,.137,.098,sky,0,diamond)
     }
     for(let i=0;i<5;i++){
       const f=t*7.14-.68*i
       b(head,.061*i,-.183+.077*sin(f)-.051*i,-.47-.201*i,.334-.031*i,.104,.286,i===4?frost:ocean,.12,.133*sin(f),.188)
     }
   }else{
     // Wide spotted cap, two bent stalks and a luminous under-rim.
     b(head,0,.34,-.043,1.38,.182,1.22,plum)
     b(head,0,.354,-.043,1.19,.21,1.396,plum)
     l(head,0,.246,-.043,1.355,.048,1.188,lime)
     b(head,0,.461,-.063,1.011,.236,1.024,jade)
     b(head,0,.592,-.049,.685,.159,.736,teal)
     for(let i=0;i<8;i++){
       const a=i*PI/4+.12
       l(head,.556*sin(a),.473,.556*cos(a)-.04,.125,.07,.139,i%2?mint:lime,a)
     }
     for(const d of pair){
       ray(b,head,d*.14,.617,.03,d*.28,.873+.13*d,-.145,.061,.076,jade)
       l(head,d*.28,.873+.13*d,-.145,.123,.126,.124,mint,0,diamond)
     }
   }
 }
 function arms(k,t,tone,wind,hit,work,stagger,gait){
   const arm=(d,x,y,z)=>{
     const Y=.019+.21*wind+.113*sin(gait)*d
     const X=.618*d
     ray(b,torso,d*.426,.194,0,X,Y,.215,.229,.218,suits[k])
     ray(b,torso,X,Y,.215,x,y,z,.186,.179,plates[k])
     b(torso,x,y,z,.233,.195,.196,brown,0,d*.26)
     b(torso,d*.489,.202,.014,.311,.289,.398,k===1?coral:plates[k])
     b(torso,d*.494,.236,.01,.348,.092,.451,brass)
     l(torso,d*.506,.209,.228,.084,.113,.032,tone,0,diamond)
   }
   if(work){
     for(const d of pair){
       const z=.43+.11*sin(t*12)*d,y=-.166+.09*cos(12*t)*d
       arm(d,d*.253,y,z)
       b(torso,d*.245,y-.014,z+.103,.074,.345,.078,iron,0,.33*d,.64)
       l(torso,d*.242,y-.106,z+.248,.068,.087,.073,honey,t,diamond)
     }
     return
   }
   if(k===1){
     const x=.642-.38*wind,y=-.168+.481*wind-.167*hit,z=.513+.255*hit
     arm(1,x,y,z);arm(-1,x-.416,y+.182,z+.06)
     pose(rig,torso,x-.114,y-.079,z,.05,-.645+.421*wind+.371*stagger,-.524*wind+1.446*hit)
     b(rig,0,.281,0,.133,1.738,.144,brown)
     for(let j=0;j<3;j++)b(rig,0,-.472+.395*j,0,.171,.118,.172,brass)
     b(rig,0,.955,0,.971,.597,.555,gun)
     b(rig,0,.946,0,.424,.638,.643,velvet)
     badge(rig,0,.956,.338,.285,tone)
     for(const d of pair){
       b(rig,d*.479,.945,0,.22,.676,.658,brass)
       l(rig,d*.569,.944,0,.07,.589,.58,hit?pearl:tone)
       b(rig,d*.633,.945,0,.116,.537,.534,ink)
       for(let i=-1;i<=1;i++)l(rig,d*.695,.943+.133*i,0,.031,.071,.354,lava)
     }
   }else if(k===2){
     const y=-.115+.319*wind,z=.568-.166*hit
     arm(1,.252,y,z-.133);arm(-1,-.243,y,z+.168)
     pose(rig,torso,0,y+.083,z,0,.241*(1-wind)+.262*stagger,.502*(1-wind)-.293*hit)
     b(rig,0,0,.116,.211,.177,1.145,wood)
     b(rig,0,.075,.115,.156,.117,.888,iron)
     b(rig,0,0,.454,.551,.169,.171,brass)
     for(const d of pair){
       ray(b,rig,.17*d,0,.451,.694*d,0,.296,.132,.152,ocean)
       ray(b,rig,d*.693,0,.296,d*.943,0,.033,.128,.169,frost)
       ray(l,rig,d*.946,0,.025,0,0,-.286*wind,.026,.031,tone)
       l(rig,d*.958,0,.027,.112,.135,.097,tone,0,diamond)
     }
     l(rig,0,.139,.248,.059,.062,.993,sky)
     l(rig,0,.14,.739,.142,.145,.192,pearl,diamond)
   }else{
     const x=.579,y=-.157+.563*wind,z=.543-.466*wind+.302*hit
     arm(1,x,y,z);arm(-1,-.574,-.124-.19*wind,.391)
     flask(torso,x,y+.189,z,1.21,tone,-.081-.71*wind)
     b(torso,-.632,-.189,.441,.1,1.311,.088,wood,0,.194)
     b(torso,-.758,.425,.439,.317,.317,.18,brass,0,diamond)
     l(torso,-.758,.425,.538,.197,.201,.096,lime,0,diamond)
     for(let j=0;j<4;j++){
       const r=(t*1.42+j/4)%1
       l(torso,x+.116*sin(t*2+j),y+.469+r*.649,z,.064,.064,.065,j%2?lime:mint,r,diamond)
     }
   }
 }
 function miner(e,q,t,u,x,z,a,ascend,alpha){
   const k=q.kind,tone=racers[k].color
   const wind=q.phase==='aim'?ease(u):0,hit=(e.strike||0)/12
   const stagger=q.phase==='stagger'?1-ease(u):0,work=q.phase==='unlock'||q.phase==='hoist'
   const run=e.walk?1:0,gait=(e.step||0)-.326*run*(1-alpha),flash=e.flash>1
   const dy=.088*abs(sin(gait))*run+.024*sin(4*t)-.221*stagger-.203*work
   const wide=k===1?1.097:k===2?.935:1
   pose(root,world,x,ascend*7.3,z,a)
   root.scale(scale.set(wide,wide,wide))
   const hips=.814+dy
   b(root,0,hips,0,.662,.319,.376,suits[k])
   for(const d of pair){
     const f=gait+d*PI/2
     const x=d*.193,z=run*cos(f)*.353
     const y=.128+run*.211*max(0,sin(f))
     const knee=.452+.47*dy+.11*run*sin(f)
     const bend=.091+z*.46+.091*run*max(0,sin(f))+.133*work
     ray(b,root,x,hips,0,x,knee,bend,.251,.226,suits[k])
     ray(b,root,x,knee,bend,x,y,z,.211,.214,gun)
     b(root,x,knee,bend+.094,.218,.198,.101,brass)
     b(root,x,y,z+.044,.279,.238,.403,brown)
     b(root,x,y-.103,z+.062,.302,.097,.434,ink)
     b(root,x,y+.013,z+.214,.275,.151,.132,iron)
     l(root,x,y+.097,z-.116,.153,.042,.046,tone)
   }
   pose(torso,root,0,hips+.404,.058,.092*run*cos(gait),.071*run*sin(gait)+.31*stagger,
     .072+.142*run+.42*work-.221*wind+.259*hit-.36*stagger)
   b(torso,0,.031,0,.819,.724,.527,flash?pearl:suits[k])
   b(torso,0,.154,.215,.739,.422,.189,flash?pearl:plates[k])
   b(torso,0,-.247,.013,.878,.143,.601,brown)
   b(torso,0,-.232,.32,.258,.154,.061,brass)
   for(const d of pair){
     b(torso,.266*d,.081,.294,.102,.61,.074,wood,0,d*.155)
     b(torso,d*.353,-.201,.307,.159,.243,.123,brass)
     if(k===3)flask(torso,d*.419,-.243,.211,.73,d>0?mint:pink,d*.174)
   }
   badge(torso,0,.109,.31,.209,tone)
   b(torso,0,.404,.012,.793,.171,.602,k===1?brown:k===2?ocean:plum)
   pose(head,torso,0,.761,.006,.078*sin(2*t)+.09*run*sin(gait),0,-.066-.091*run+.197*work-.22*stagger)
   face(k,t,tone,flash,u)
   cargo(torso,0,q.cargo?.571:.147,q.cargo?-.609:-.487,t,q.cargo,false)
   if(q.cargo){
     l(torso,0,.826,-.636,.792,.069,.12,honey)
     for(const d of pair)b(torso,d*.312,.251,-.413,.077,1.064,.093,brass,0,d*.091)
   }
   arms(k,t,tone,wind,hit,work,stagger,gait*run)
   if(q.sprint&&e.walk)for(let j=0;j<7;j++){
     const v=(t*1.88+j/7)%1
     l(root,sin(j*3.81)*.392,.39+.1*j,-.35-v*1.63,.047,.044,.54,j%2?sky:pearl)
   }
   if(stagger)for(let j=0;j<5;j++){
     const a=t*6+j*tau/5
     l(root,.586*sin(a),2.592+.154*cos(6*t+j),.541*cos(a),.135,.141,.128,pearl,a,diamond)
   }
 }
 function beacon(o,t,c,h=1.86){
   pose(part,world,o.x,h+.101*sin(5*t),o.z,t*1.96)
   b(part,0,0,0,.417,.418,.415,brass,0,diamond)
   l(part,0,0,0,.352,.352,.461,c,0,diamond)
   l(part,0,.101,0,.174,.163,.496,pearl)
   for(const d of pair)l(part,d*.155,-.434,0,.467,.087,.107,c,0,d*diamond)
 }
 function rope(q,t,u){
   const o=q.rope,rising=q.phase==='hoist',k=rising?ease(u):0
   pose(rig,world,o.x,.082,o.z,t*.346)
   circle(o.x,o.z,1.273,.142,amber,20,t,.112)
   for(let j=0;j<4;j++){
     const a=j*PI/2
     b(rig,1.173*sin(a),.073,1.173*cos(a),.413,.172,.326,wood,a)
     l(rig,1.173*sin(a),.157,1.173*cos(a),.189,.066,.183,honey,a)
   }
   const y=.47+(1-k)*1.99+.088*sin(t*3)
   b(rig,0,y+2.79,0,.091,5.55,.094,wood)
   b(rig,0,y+.042,0,.196,.286,.191,brass)
   for(let j=0;j<5;j++){
     const a=.88*j
     b(rig,.24*sin(a),y-.244+.231*cos(a),0,.124,.219,.122,iron,0,-a)
   }
   l(rig,0,y+.081,0,.214,.113,.214,honey)
   if(rising){
     circle(o.x,o.z,1.521,.173,pearl,32,0,.129,u)
     for(let j=0;j<7;j++){
       const f=(t*1.28+j/7)%1
       l(rig,1.03*sin(j),f*3.77,1.03*cos(j),.063,.311,.066,j%2?honey:pearl)
     }
   }
 }
 function warnings(s,q,t,u){
   if(q.phase==='aim'){
     if(q.kind===1){
       const o=q.slam
       circle(o.x,o.z,o.r,.144,red,32,0,.113)
       circle(o.x,o.z,.21+(o.r-.21)*(1-u),.157,q.left<8?pearl:lava,20,t)
       for(let j=0;j<8;j++){
         const a=j*tau/8
         l(world,o.x+1.916*sin(a),.139,o.z+1.916*cos(a),.1,.074,.487,red,a)
       }
     }else if(q.kind===2){
       for(const v of q.lanes){
         if(!v.length)continue
         pose(part,world,v.x,0,v.z,v.a)
         l(part,0,.184,v.length*.5,.071,.051,v.length,q.left<8?pearl:red)
         for(const d of pair)l(part,d*v.r,.142,v.length*.5,.041,.036,v.length,red)
         l(part,0,.214,v.length*u,.19,.094,.292,sky)
       }
     }else for(const o of q.bombs){
       circle(o.x,o.z,o.r,.144,red,28,0,.097)
       circle(o.x,o.z,o.r*(1-u)+.062,.173,lime,18,t)
     }
   }
   for(const dart of q.darts){
     pose(part,world,dart.x,1.11,dart.z,dart.a)
     l(part,0,0,dart.d-.255,.088,.088,.751,sky)
     l(part,0,0,dart.d,.205,.215,.224,pearl,0,diamond)
     l(part,0,-.932,dart.d,.187,.061,.453,red)
   }
   for(const o of q.fields){
     const f=min(1,o.age/18),k=o.age<=18?f:(o.age-18)/24
     circle(o.x,o.z,o.r,.147,red,28,0,.112)
     circle(o.x,o.z,.051+o.r*(1-k),.185,lime,16,t)
     if(f<1){
       const start=s.foes[q.id]
       flask(world,mix(start.x,o.x,f),1.653*(1-f)+.166+2.2*sin(f*PI),mix(start.z,o.z,f),1.12,lime,6*f)
     }else for(let j=0;j<10;j++){
       const v=(t*1.28+j/10)%1,a=j*tau/10+t
       l(world,o.x+sin(a)*1.183,.131+.623*v,o.z+cos(a)*1.183,.132,.189,.131,j%2?lime:mint,a,diamond)
     }
   }
 }
 function draw(s,time,dt,alpha=1){
   const q=s.m.racer,p=s.p,t=time
   const ascend=q?.phase==='escaped'?ease((s.tick-(q.fledAt??-100)+alpha)/24):0
   if(!q||q.phase==='done'||ascend>=1||s.floor!==1){
     if(hull)hull.visible=light.visible=false
     return
   }
   const e=s.foes[q.id],chest=s.m.chests[q.box]
   const drop=q.phase==='drop'
   const here=drop?distance(p,q.drop)<31:e&&distance(p,e)<33
   const box=!drop&&!q.cargo&&!q.outbid&&distance(p,chest)<30
   const anchor=!drop&&distance(p,q.rope)<30
   if(!here&&!box&&!anchor){
     if(hull)hull.visible=light.visible=false
     return
   }
   if(!hull){
     hull=layer(solid,160,'Rival / miner and parcel')
     hull.castShadow=hull.receiveShadow=true;hull.customDepthMaterial=boxShadow
     light=layer(glow,256,'Rival / warnings and rope')
   }
   hull.count=light.count=0
   const u=q.duration?clamp(1-(q.left+1-alpha)/q.duration):1
   const tone=racers[q.kind].color
   if(drop){
     const o=q.drop,c=q.cargo?honey:mint
     circle(o.x,o.z,o.radius,.151,c,24,t,.092)
     cargo(world,o.x,.825+.103*sin(4*t)+.739*sin(PI*u),o.z,t,q.cargo,true)
     for(let j=0;j<12;j++){
       const a=t+j*tau/12,v=(t*.91+j/12)%1
       l(world,o.x+.893*sin(a),.33+v*2.08,o.z+.893*cos(a),.066,.22,.063,j%3?c:pearl,a)
     }
     beacon(o,t,c,2.67)
   }else{
     if(box){
       circle(chest.x,chest.z,1.738,.158,tone,24,t,.108)
       if(q.phase==='unlock')circle(chest.x,chest.z,1.95,.166,honey,28,0,.146,u)
       beacon(chest,t,tone,2.112)
     }
     if(anchor)rope(q,t,u)
     if(here){
       const x=mix(e.prevX,e.x,alpha),z=mix(e.prevZ,e.z,alpha)
       const a=e.prevAngle+atan2(sin(e.angle-e.prevAngle),cos(e.angle-e.prevAngle))*alpha
       if(!ascend)circle(x,z,.949,.139,q.cargo?honey:tone,15,0,.08)
       miner(e,q,t,u,x,z,a,ascend,alpha)
       warnings(s,q,t,u)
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
