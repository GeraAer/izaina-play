import * as T from './vendor/three.module.min.js'
import {boxShadow} from './stone.js'
import {floorAt} from './map.js'
import {captainLight} from './starboss.js'

const {sin,cos,atan2,PI,hypot}=Math,tau=PI*2,quarter=PI/2,facet=PI/4
const pair=[-1,1],radii=[4.12,6.33,8.66],mix=(a,b,k)=>a+(b-a)*k
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x)
const shade=0x121325,gun=0x32405a,silver=0xc9e2eb
const brass=0xb0602b,honey=0xffbc50,gold=0xffd576,cream=0xfff5cd
const rust=0x771c35,red=0xff1f43,lacquer=0xe34c2b,flame=0xff7335
const pine=0x123948,teal=0x086959,jade=0x27bd84,lime=0xa4ff85,mint=0x54ffe1
const night=0x241a51,indigo=0x493d91,iris=0xa4aaff,rose=0xff5094,sky=0x69deff

// Rigid articulated assemblies share two instance streams with the same
// forward material, paired-face depth pass and light probes as the deck.
export function createStarbossView(scene,s,cube,solid,glow){
 let iron,light
 const palette=new Map(),turn=new T.Euler(0,0,0,'YXZ')
 const world=new T.Matrix4(),unit=new T.Matrix4(),part=new T.Matrix4(),sub=new T.Matrix4()
 const local=new T.Matrix4(),scale=new T.Vector3()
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
   matrix.clearUpdateRanges()
   matrix.addUpdateRange(0,16*mesh.count)
   matrix.needsUpdate=true
   if(mesh.firstTint===mesh.tintKeys.length)return
   // A second pose may be prepared before Three has uploaded the first
   // one. Keep its pending colours, including temporarily hidden slots.
   const old=color.updateRanges[0]
   let start=3*mesh.firstTint,end=3*(mesh.lastTint+1)
   if(old){start=Math.min(start,old.start);end=Math.max(end,old.start+old.count)}
   color.clearUpdateRanges()
   color.addUpdateRange(start,end-start)
   color.needsUpdate=true
   mesh.firstTint=mesh.tintKeys.length
 }
 function pose(m,parent,x,y,z,yaw=0,roll=0,pitch=0){
   m.makeRotationFromEuler(turn.set(pitch,yaw,roll,'YXZ'))
   m.setPosition(x,y,z)
   if(parent!==world)m.premultiply(parent)
 }
 function box(layer,m,x,y,z,w,h,d,color,a,roll,pitch){
   pose(local,m,x,y,z,a,roll,pitch)
   local.scale(scale.set(w,h,d))
   const i=layer.count++
   layer.setMatrixAt(i,local)
   if(layer.tintKeys[i]!==color){
     let c=palette.get(color)
     if(!c){c=new T.Color(color);palette.set(color,c)}
     layer.setColorAt(i,c)
     layer.tintKeys[i]=color
     layer.firstTint=Math.min(layer.firstTint,i)
     layer.lastTint=i
   }
 }
 function b(m,x,y,z,w,h,d,c,a=0,roll=0,pitch=0){box(iron,m,x,y,z,w,h,d,c,a,roll,pitch)}
 function l(m,x,y,z,w,h,d,c,a=0,roll=0,pitch=0){box(light,m,x,y,z,w,h,d,c,a,roll,pitch)}
 // Connect both endpoints rather than rotating a detached foot or tether.
 function link(draw,m,x,y,z,X,Y,Z,w,h,c){
   const u=X-x,v=Y-y,k=Z-z,r=hypot(u,k)
   draw(m,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,w,h,hypot(r,v)+.004,c,atan2(u,k),0,-atan2(v,r))
 }
 function gem(m,x,y,z,r,c){
   b(m,x,y,z,r,r,.15,brass,0,facet)
   b(m,x,y,z+.065,r*.78,r*.78,.105,shade,0,facet)
   l(m,x,y,z+.121,r*.51,r*.51,.066,c,0,facet)
   l(m,x-.034,y+.039,z+.16,r*.18,r*.18,.028,cream,0,facet)
 }

 // Copper privateer. Six scuttling legs and two independently trained guns.
 // The hinged shell opens over a pressure vessel after a missed ram.
 function captain(e,q,t,u,open,flash){
   const rush=q.phase==='rush',braced=q.phase==='brace',fire=q.phase==='salvo'
   const cocked=fire||q.phase==='aim',recoil=(e.strike||0)/7
   const gait=e.walk?1:.08,heat=open?mint:cocked&&u>.65?cream:flame
   for(const d of pair)for(let i=0;i<3;i++){
     const beat=(e.step||0)*1.39+t*.55+PI*(i+(d<0?1:0))
     const z=(i-1)*.63-.31,h=.13+.17*clamp(sin(beat))*gait
     const x=d*(1.69+.32*(i%2)),f=z*1.48+.36*cos(beat)*gait
     const y=-.94+h+(open?.23:0)
     link(b,unit,d*.56,-.21,z,x*.84,-.14,f,.265,.263,gun)
     b(unit,x*.84,-.124,f,.349,.343,.325,brass,0,facet)
     link(b,unit,x*.84,-.14,f,x,y+.13,f-.18,.22,.258,rust)
     link(b,unit,x,y+.23,f-.13,x+d*.15,y-.09,f-.071,.126,.169,silver)
     l(unit,x*.84,-.091,f+.169,.153,.137,.043,heat,0,facet)
   }
   b(unit,0,-.038,-.21,1.63,.952,1.94,gun)
   b(unit,0,.153,-.175,1.92,.795,1.75,flash?silver:rust)
   b(unit,0,.291,-.208,1.48,.762,1.64,shade)
   b(unit,0,.46,-.591,.763,.355,.84,brass)
   l(unit,0,.625,-.638,.403,.121,.56,heat,0,facet)
   for(const d of pair){
     pose(part,unit,d*(.478+.27*open),.33,-.41,0,d*(.16+.74*open))
     b(part,0,.142,0,.811,.54,1.53,flash?silver:lacquer)
     b(part,d*.37,.079,0,.176,.46,1.398,brass)
     for(let j=0;j<3;j++){
       b(part,0,.351,j*.388-.508,.759,.164,.268,j===1?rust:brass)
       l(part,0,.444,j*.388-.508,.48,.057,.102,open?mint:honey)
     }
     b(part,0,.325,-.603,.41,.657,.39,gun)
     b(part,0,.653,-.603,.508,.17,.468,brass)
     l(part,0,.748,-.603,.312,.048,.291,heat)
     for(let j=0;j<3;j++){
       const puff=(t*1.48+j/3)%1
       l(part,d*puff*.196,.77+.75*puff,-.6-puff*.37,.108,.114,.105,j===0?cream:heat,puff*PI,puff*5)
     }
   }
   // A split crimson sail torn into different lengths on the aft mast.
   b(unit,0,.92,-1.035,.097,2.234,.108,brass)
   b(unit,0,1.905,-1.035,1.59,.089,.1,gold)
   b(unit,0,2.058,-1.039,.173,.173,.174,honey,0,facet)
   for(let i=-3;i<=3;i++){
     const h=.552+.11*(i%3)+.211*Math.abs(i)/3
     const wave=.12*sin(5.4*t+i*.55)
     b(unit,i*.191,1.87-h*.5,-1.054+wave,.201,h,.055,i%2?rust:lacquer,0,0,.22*wave)
     if(Math.abs(i)<3)l(unit,i*.191,1.55+.097*Math.abs(i),-1.054+wave,.199,.071,.076,gold)
   }
   // Broad bicorne, crossed brass spars, one black patch and a lit monocle.
   pose(part,unit,0,.478,.566,0,.065*sin(t*3.6),open?.24:-.11)
   b(part,0,.018,0,1.24,.783,.752,gun)
   b(part,0,-.196,.312,1.138,.388,.23,brass)
   b(part,0,-.206,.447,.817,.212,.08,shade)
   for(let i=-2;i<=2;i++)b(part,i*.149,-.183,.509,.082,.141,.063,cream)
   b(part,0,.414,0,1.74,.158,.833,brass)
   b(part,0,.645,0,.735,.408,.632,shade)
   for(const d of pair){
     b(part,d*.545,.588,.053,.853,.282,.644,shade,0,d*.32)
     b(part,d*.555,.723,.057,.865,.084,.664,gold,0,d*.32)
     b(part,d*.303,.09,.402,.527,.385,.139,shade)
   }
   b(part,-.312,.081,.483,.319,.315,.116,shade,0,facet)
   b(part,-.425,.191,.546,.619,.06,.051,gun,0,-.74)
   gem(part,.298,.084,.482,.34,heat)
   gem(part,0,.656,.405,.239,cream)
   b(part,-.684,.954,-.127,.146,.65,.164,lacquer,0,.529)
   b(part,-.844,1.228,-.13,.158,.316,.164,honey,0,.629)

   for(const k of pair){
     const lane=cocked&&q.lanes.find(v=>v.side===k)
     const yaw=lane?lane.a-e.angle:k*(braced?.31*(1-u):open?.54:.25)
     const y=.239+.13*cos(t*4)*gait-.082*open
     link(b,unit,k*.754,-.07,.098,k*1.52,y,.837,.417,.451,gun)
     pose(part,unit,k*1.52,y,.87,yaw,0,open?-.074:rush?-.06:0)
     b(part,0,0,0,.833,.77,.702,flash?silver:rust,0,facet)
     b(part,0,0,.263,.686,.696,.51,lacquer)
     b(part,0,0,.539-recoil*.18,.471,.484,.791,gun)
     for(let i=0;i<2;i++){
       const z=.845-.35*i-recoil*.18
       b(part,0,0,z,.662,.473,.162,brass)
       b(part,0,0,z,.478,.671,.157,brass)
     }
     b(part,0,0,.94-recoil*.18,.405,.417,.062,shade)
     l(part,0,0,.981-recoil*.18,.258,.258,.068,recoil>.52?cream:heat,0,facet)
     l(part,0,.322,.475,.125,.082,.641,heat)
     for(const side of pair){
       const gap=open?.384:braced?.396-.23*u:rush?.127:.255
       pose(sub,part,k*.25,side*.303,.194,0,0,-side*gap)
       b(sub,0,0,.44,.365,.241,1.041,lacquer)
       b(sub,0,0,.786,.398,.26,.163,brass)
       b(sub,0,-side*.07,1.024,.269,.196,.463,silver,0,0,side*.684)
       l(sub,k*.182,0,.373,.029,.103,.576,heat)
     }
   }
 }

 // Jade tailor. Two alternating four-leg gaits preserve the knee-to-claw
 // connection as the abdomen lifts. The bobbins wind back on a web break.
 function tailor(e,q,t,u,open,flash,jump){
   const weaving=q.phase==='weave',sewing=q.phase==='sew',leap=q.phase==='leap'
   const pulse=weaving?.5+.5*sin(t*12):.3
   const accent=open?mint:weaving&&u>.8?red:gold
   const stride=e.walk?.37:.055,crouch=open*.41+(leap?.21*(1-jump):0)
   for(const d of pair)for(let i=0;i<4;i++){
     const w=(i-1.5),a=(e.step||0)*1.25+t*1.53+PI*(i+(d<0?1:0))
     const lift=Math.max(0,sin(a))*stride
     const hip=.74*d,z=w*.438
     const knee=d*(1.99-.34*Math.abs(w)-.43*jump),kz=w*1.218+.155*cos(a)
     const ky=.655+.24*cos(w*2)+lift+.24*jump+weaving*.26
     const x=d*(2.715-.333*Math.abs(w)-.77*jump+.084*sin(a)),f=w*1.44+stride*cos(a)
     const y=-1.035+lift+.513*jump+crouch
     link(b,unit,hip,-.076,z,knee,ky,kz,.24,.275,pine)
     link(b,unit,hip,.049,z,knee,ky+.08,kz,.142,.132,flash?silver:jade)
     b(unit,knee,ky,kz,.35,.342,.362,brass,0,facet)
     l(unit,knee,ky+.142,kz,.229,.222,.218,accent,0,facet)
     link(b,unit,knee,ky,kz,x,y+.399,f,.172,.211,teal)
     link(l,unit,knee+d*.084,ky,kz,x+d*.084,y+.399,f,.058,.045,open?mint:honey)
     b(unit,x,y+.387,f,.191,.2,.198,brass,0,facet)
     link(b,unit,x,y+.394,f,x-d*.16,y-.076,f+.085,.108,.108,silver)
     if(weaving)link(l,unit,knee,ky,kz,d*.37,1.086,-1.1,.029,.029,gold)
   }
   pose(part,unit,0,.29,-.77,0,.047*sin(t*2.4),-.26+.085*sin(t*4.7))
   b(part,0,.036,-.076,1.36,1.26,1.74,pine)
   b(part,0,.066,-.135,1.83,.837,1.46,flash?silver:teal)
   b(part,0,.495,-.082,1.153,.529,1.441,jade)
   for(const d of pair){
     for(let i=0;i<3;i++){
       const x=d*(.55+.08*cos(i*2)),z=-.721+i*.56
       b(part,x,.426,z,.439,.594,.496,i===1?pine:teal,0,-d*.61)
       link(l,part,0,.774,z-.19,d*.75,.647,z+.111,.055,.064,accent)
       l(part,d*.73,.602,z+.127,.115,.106,.128,cream,0,facet)
     }
     // Horizontal brass reels, gold winding and silver axle caps.
     pose(sub,part,d*.46,.703,-.533,0,d*.277,t*(open?-3.2:weaving?5.74:1.36))
     b(sub,0,0,0,.722,.347,.344,honey)
     for(let j=-1;j<=1;j++){
       l(sub,j*.147,0,0,.082,.374,.378,accent)
       if(j)b(sub,j*.323,0,0,.099,.488,.477,brass,0,0,.75)
     }
     b(sub,d*.382,0,0,.084,.182,.186,silver)
   }
   b(unit,0,.048,.482,1.37,.98,1.273,pine)
   b(unit,0,.401,.445,1.21,.481,1.14,flash?silver:jade)
   pose(part,unit,0,.194,.962,0,0,-.285-.211*open)
   b(part,0,0,0,1.178,.695,.771,shade)
   b(part,0,.275,-.07,1.23,.307,.642,teal)
   for(const d of pair){
     b(part,d*.495,.185,.222,.273,.667,.39,jade,0,d*.241)
     gem(part,d*.225,.041,.407,.324,accent)
     for(let j=0;j<2;j++)l(part,d*(.43+.102*j),.242-.18*j,.465,.12,.128,.095,mint,0,facet)
     b(part,d*.371,.356,.355,.742,.093,.194,brass,0,d*.316)
     b(part,d*.216,-.344,.323,.17,.387,.248,brass,0,d*.28,-.3)
     b(part,d*.178,-.548,.454,.093,.318,.184,cream,0,-d*.47,-.37)
     link(b,part,d*.362,.414,.046,d*.582,.984,-.325,.067,.072,brass)
     l(part,d*.582,.984,-.325,.096,.179,.097,accent,0,d*.295)
     // Needle arms meet over the centre of the loom on the last beat.
     const sew=sewing?.34*sin(t*13+d*1.9):0
     const x=d*(1.052-(weaving?.378*u:0)+.295*open),y=.118+.195*pulse+sew
     link(b,unit,d*.67,-.089,.755,x,y,1.466,.22,.218,teal)
     b(unit,x,y,1.466,.319,.332,.343,brass,0,facet)
     const tipX=x-d*.419,tipY=y-.474-.21*pulse
     link(b,unit,x,y,1.466,tipX,tipY,2.261,.103,.104,silver)
     link(l,unit,x,y+.052,1.466,tipX,tipY+.055,2.261,.044,.047,accent)
     link(l,unit,d*.46,1.13,-1.21,x,y,1.466,.025,.024,gold)
   }
   gem(part,0,.481,.191,.279,lime)
   if(weaving)l(unit,0,.243+.17*pulse,1.453,1.529-.73*u,.033,.046,cream)
 }

 // An eclipsed sun in a brass orrery. The paths of the satellites and the
 // pivots of the outer vanes change as the second and final crowns unfurl.
 function crown(q,t,u,open,flash){
   const morph=q.phase==='morph',sweeping=q.phase==='sweep',feeding=q.phase==='eclipse'
   const form=q.form-(morph?1-ease(u):0),second=clamp(form-1),last=clamp(form-2)
   const tone=open?mint:q.form===3?rose:q.form===2?sky:gold
   const radiance=feeding?.25+.75*u:open||sweeping?1:.2
   // Floating skirt with a deliberately open hem and a constellation chain.
   for(let i=0;i<8;i++){
     const a=i*tau/8-.2*t,r=.558+.088*sin(t*3.1+i)
     const len=.72+.128*(i%3)+.16*last
     pose(part,unit,r*sin(a),-.64,r*cos(a),a,0,.39+.25*open)
     b(part,0,-.26,0,.381,len,.18,i%2?night:indigo)
     b(part,0,-.21-len*.5,0,.232,.222,.168,brass,0,facet)
     l(part,0,-.216-len*.5,.094,.119,.117,.05,tone,0,facet)
   }
   b(unit,0,-.16,0,1.114,1.057,.942,night,0,facet)
   b(unit,0,.229,0,1.45,1.332,1.191,flash?silver:indigo,0,facet)
   // Wing-like segments peel away from the body; the inner gold edges
   // trace a split disc when the core is vulnerable.
   for(const d of pair){
     const spread=.39*second+.41*last+.398*open
     pose(part,unit,d*(.742+spread*.52),.359,-.103,0,-d*(.187+spread*.42))
     for(let j=0;j<4;j++){
       const h=.964-.138*j,x=d*(.13+.277*j),y=.373-.243*j+.153*cos(t*2.5+j)
       b(part,x,y,0,.389,h,.334,j%2?indigo:night,0,-d*.41)
       b(part,x,y+h*.41,.052,.416,.146,.299,j%2?brass:silver,0,-d*.41)
       l(part,x,y+.068,.176,.104,h*.59,.041,j%2?tone:iris,0,-d*.41)
       b(part,x+d*.118,y+h*.61,.012,.163,.273,.228,gold,0,-d*.41)
     }
     // Two loose gauntlets cradle a moving star.
     const h=-.16+.324*sin(t*2.1+d)+.746*radiance
     pose(part,unit,d*(1.425+.21*last),h,.821,0,d*.47,-.17)
     b(part,0,0,0,.55,.46,.513,night,0,facet)
     b(part,0,-.209,0,.653,.134,.583,brass)
     for(let i=-1;i<=1;i++)b(part,i*.186,.272,.215,.14,.374,.159,silver,0,-i*.21,-.408)
     l(part,0,.599,0,.289,.282,.282,tone,t*2.3,facet)
     l(part,0,.591,0,.09,.563,.071,cream,t*1.86,-.38)
   }
   pose(part,unit,0,.483,.513,0,.087*sin(t*.91),-.453)
   // Faceted circular mask, crescent terminator and a vertical pupil.
   for(let j=0;j<3;j++){
     b(part,0,0,.013,1.765,1.038,.337,brass,0,j*PI/3)
     b(part,0,0,.081,1.632,.958,.309,shade,0,j*PI/3)
   }
   for(let j=0;j<16;j++){
     const a=j*PI/8+t*.184,r=.753+.115*open
     l(part,r*cos(a),r*sin(a),.262,.095,.263,.099,j%4?tone:cream,0,a)
   }
   for(let j=0;j<2;j++){
     l(part,0,0,.262,.996,.994,.16,tone,0,j*facet)
     if(!open)b(part,.144*cos(t*.573),.081,.359,.896,.886,.054,shade,0,j*facet)
   }
   b(part,0,.013,.396,.176,.711,.092,night,0,facet*.21)
   l(part,0,.019,.454,.069,.476,.072,cream,0,facet*.21)
   for(let j=-2;j<=2;j++){
     const h=.476-.104*Math.abs(j)+.259*last
     b(part,j*.302,.898+h*.45-.08*Math.abs(j),-.04,.164,h,.237,honey,0,-j*.127)
     l(part,j*.332,.863+h-.08*Math.abs(j),-.024,.144,.151,.146,tone,0,facet)
   }
   // Physically tilted orbit planes leave open space around the silhouette.
   for(let ring=0;ring<3;ring++){
     const deployment=ring===0?1:ring===1?second:last
     if(deployment<.04)continue
     const outer=1.92+.233*ring+.11*sin(t*2+ring)
     const radius=outer*(.31+.69*deployment)
     const yaw=(ring-1)*1.125+t*(ring===1?-.31:.26)
     const tilt=(ring===0?.23+.24*second:ring===1?.977:1.37)+.09*sin(t*1.56+ring)
     // Elliptic orbits keep the lower satellites above the boards even
     // when the entire orrery sinks into the counterattack pose.
     const minor=Math.min(radius,(1.64-.35*open)/sin(tilt))
     pose(part,unit,0,.163,0,yaw,0,tilt)
     for(let i=0;i<32;i++){
       const a=i*tau/32+(ring===1?-1:1)*t*(.38+.39*last)
       const x=sin(a)*radius,z=cos(a)*minor
       const dx=cos(a)*radius,dz=sin(a)*minor,bearing=atan2(dz,dx)
       if(i%8===0){
         b(part,x,0,z,.312,.286,.302,i%16?brass:indigo,a,facet,t)
         l(part,x,.02,z,.341,.088,.342,ring===2?rose:tone,a,t*.81)
       }else if(i%4===0)l(part,x,0,z,.283,.062,.12,cream,bearing)
       else l(part,x,0,z,.185*hypot(dx,dz),.039,.052,ring===2?iris:tone,bearing)
     }
   }
 }

 // Telegraph positions come from the simulation. The red outline stays
 // fixed at the collision extent while shorter moving ticks show time.
 function circle(m,x,z,r,c,n,spin=0,h=.148,width=.084){
   for(let i=0;i<n;i++){
     const a=spin+tau*i/n,X=x+sin(a)*r,Z=z+cos(a)*r
     if(floorAt(m,X,Z))l(world,X,h,Z,5.56*r/n,.051,width,c,a)
   }
 }
 function rail(v,offset,color,w,y){
   const d=v.length*.5
   if(d<=0)return
   l(world,v.x+v.dx*d+v.dz*offset,y,v.z+v.dz*d-v.dx*offset,w,.057,v.length,color,v.a)
 }
 function marker(v,d,r,c){
   for(const k of pair){
     const x=v.x+d*v.dx+k*v.dz*r,z=v.z+d*v.dz-k*v.dx*r
     l(world,x,.183,z,.087,.073,r*2.8,c,v.a-k*.73)
   }
 }
 // Two shears hang beside the nearest live thread, clear of the miner's
 // body. For cut silk, each half recoils toward its own clipped bollard.
 function shears(x,z,t,gap,scale,heading){
   const a=.646,offset=sin(heading-a)<0?-1.68:1.68
   pose(part,world,x+offset*cos(a)+sin(a),2.78+.095*sin(6*t),z-offset*sin(a)+cos(a),a,0,-.78)
   // A backed brass pin sits on the side away from the
   // tailor. It stays legible when the player is underneath her legs.
   for(const roll of [0,facet]){
     b(part,0,0,-.183,1.12*scale,1.12*scale,.09,brass,0,roll)
     b(part,0,0,-.119,1.01*scale,1.01*scale,.086,shade,0,roll)
   }
   for(const side of pair){
     pose(sub,part,0,0,.036*side,0,side*gap)
     b(sub,0,.153*scale,0,.176*scale,.954*scale,.076,shade)
     l(sub,0,.256*scale,.046,.097*scale,.683*scale,.049,cream)
     l(sub,0,-.181*scale,.046,.081*scale,.256*scale,.051,gold)
     for(let i=0;i<8;i++){
       const h=i*facet,X=.134*scale*sin(h),Y=(-.43+.134*cos(h))*scale
       b(sub,X,Y,0,.164*scale,.139*scale,.079,shade,0,-h)
       l(sub,X,Y,.055,.121*scale,.073*scale,.052,gold,0,-h)
     }
   }
   gem(part,0,0,.088,.19*scale,mint)
 }
 function loom(s,q,t,u){
   const {p}=s,closing=q.left<=10
   let nearest=Infinity,scissors
   for(const v of q.lanes){
     if(v.length<=0)continue
     // A dark core behind the light braid keeps it legible on a bright
     // deck. Timed beads meet at the actual knot, even beside a wall.
     const along=o=>Math.min(v.length,Math.max(0,(o.x-v.x)*v.dx+(o.z-v.z)*v.dz))
     const centre=along(q.knot),d=along(p),cx=v.x+d*v.dx,cz=v.z+d*v.dz
     const delta=hypot(p.x-cx,p.z-cz)
     if(delta<nearest){nearest=delta;scissors={x:cx,z:cz}}
     b(world,v.x+v.dx*v.length*.5,.162,v.z+v.dz*v.length*.5,.382,.093,v.length,shade,v.a)
     rail(v,0,gold,.196,.252)
     for(const k of pair){
       rail(v,v.r*k,closing?red:honey,.055,.139)
       const edge=k>0?v.length:0,X=v.x+v.dx*edge,Z=v.z+v.dz*edge
       b(world,X,.524,Z,.166,.959,.166,brass,v.a)
       for(const y of [.33,.75])b(world,X,y,Z,.37,.139,.37,brass,v.a+facet)
       l(world,X,.515,Z,.285,.312,.285,honey,v.a+facet)
       l(world,X,1.072,Z,.231,.237,.225,cream,v.a,facet)
       const f=mix(edge,centre,u)
       l(world,v.x+v.dx*f,.382,v.z+v.dz*f,.322,.327,.339,cream,v.a,facet)
     }
     for(let d=.69;d<v.length;d+=1.09){
       const x=v.x+d*v.dx,z=v.z+d*v.dz
       l(world,x,.315,z,.252,.111,.234,closing?red:cream,v.a+facet)
     }
   }
   if(!scissors)return
   const {x,z}=scissors
   shears(x,z,t,.48+.142*sin(10*t),1.27,s.foes[0].angle)
   circle(s.m,x,z,.95+.095*sin(9*t),p.dash>1?honey:mint,17,t,.28,.109)
   if(nearest>1.21){
     const a=atan2(x-p.x,z-p.z)
     for(const k of pair)l(world,x-.7*sin(a)+k*.22*cos(a),.34,z-.7*cos(a)-k*.22*sin(a),.13,.11,.63,mint,a-k*.78)
   }
 }
 function unravel(s,q,t,age){
   const {x,z}=q.rupture,v=clamp(age/21),lift=sin(v*PI),fade=1-v
   if(v>=1)return
   if(v<.51)shears(x,z,t,Math.max(.07,.53-2.9*v),1.31-1.69*v,s.foes[0].angle)
   for(const line of q.lanes){
     const {dx,dz,length}=line
     const split=clamp(((x-line.x)*dx+(z-line.z)*dz)/Math.max(.001,length))
     for(const k of pair){
       const edge=k>0?1:0,cut=mix(split,edge,ease(v))
       let X=line.x+edge*dx*length,Z=line.z+edge*dz*length,Y=.29
       for(let j=1;j<=6;j++){
         const f=j/6,d=length*mix(edge,cut,f)
         const arch=lift*f,whip=arch*k*sin(8*f-9*v)
         const px=line.x+dx*d+dz*whip,pz=line.z+dz*d-dx*whip
         const py=.29+arch*(1.67+.63*cos(7*f-9*v))
         link(l,world,X,Y,Z,px,py,pz,.165*fade,.119*fade,j%2?honey:cream)
         X=px;Z=pz;Y=py
       }
       l(world,X,Y,Z,.297*fade,.301*fade,.294*fade,mint,t*5,facet)
     }
   }
   for(let i=0;i<12;i++){
     const a=i*tau/12+.31,r=.39+(i%2?2.53:3.78)*(1-fade*fade)
     const h=.238+lift*(i%2?1.14:2.06)
     l(world,x+r*sin(a),h,z+r*cos(a),.142*fade,.132*fade,.807*fade,i%3?gold:cream,a,0,-.69+1.4*v)
   }
 }
 function warning(s,e,q,t,u,alpha){
   const m=s.m
   const {x,z}=e,flash=q.left<8?cream:flame
   switch(q.phase){
   case 'aim':case 'salvo':
     for(const v of q.lanes){
       if(v.length<=0)continue
       for(const k of pair)rail(v,v.r*k,red,.061,.14)
       rail(v,0,flash,.035,.16)
       if(v.length>2)marker(v,.33+u*(v.length-.66),.168,cream)
     }
     break
   case 'brace':case 'rush':{
     const v=q.lane
     if(v.length<.01)break
     for(const d of pair)rail(v,d*v.r,red,.102,.146)
     for(let d=.7;d<v.length-.25;d+=1.52)marker(v,d,.26,flash)
     circle(m,v.x+v.length*v.dx,v.z+v.length*v.dz,v.r,red,18)
     if(q.phase==='brace')l(world,v.x+v.length*u*v.dx,.181,v.z+v.length*u*v.dz,v.r*2,.04,.11,cream,v.a)
     if(s.seaArts){
       const ready=captainLight(q),lamp=q.armed?cream:ready?mint:flame
       for(const k of pair){
         const X=x+k*1.55*v.dz+1.58*v.dx,Z=z-k*1.55*v.dx+1.58*v.dz
         b(world,X,1.96,Z,.127,1.21,.131,brass,v.a)
         pose(part,world,X,2.59,Z,.646,0,-.78)
         b(part,0,0,0,.685,.685,.171,shade,0,facet)
         l(part,0,0,.108,.519,.519,.117,lamp,0,facet)
         if(ready)l(part,0,0,.174,.185,.185,.041,cream,0,facet)
       }
       if(ready){
         circle(m,s.p.x,s.p.z,1.26,lamp,18,t,.21,.148)
         for(const k of pair)rail(v,.15*k,lamp,.084,.264)
       }
     }
     break
   }
   case 'weave':
     if(q.knot){loom(s,q,t,u);break}
     for(const v of q.lanes){
       if(v.length<=0)continue
       for(const k of pair){
         rail(v,v.r*k,u>.76?red:brass,.054,.143)
         const d=k>0?v.length:0,X=v.x+v.dx*d,Z=v.z+v.dz*d
         b(world,X,.483,Z,.12,.853,.12,brass,v.a)
         l(world,X,.943,Z,.201,.224,.202,gold,v.a,facet)
         const f=v.length*(.5+k*.5*(1-u))
         l(world,v.x+v.dx*f,.26,v.z+v.dz*f,.248,.249,.24,cream,v.a,facet)
       }
       rail(v,0,gold,.121,.217)
       for(let d=.7;d<v.length;d+=1.15){
         l(world,v.x+d*v.dx,.27,v.z+d*v.dz,.228,.175,.198,u>.76?red:cream,v.a+facet)
       }
     }
     break
   case 'leap':{
     const o=q.land,r=q.leap.r
     circle(m,o.x,o.z,r,red,32)
     circle(m,o.x,o.z,r*(1-.89*u),flash,16,t,.171)
     break
   }
   case 'rain':case 'sew':{
     const rain=q.phase==='rain'
     if(rain&&s.seaArts){
       const locked=q.spots.find(o=>o.linked&&o.left>0)
       if(!locked)circle(m,x,z,2.38,mint,30,t,.189,.13)
       else{
         const clear=hypot(s.p.x-locked.x,s.p.z-locked.z)>locked.r
         pose(part,world,x+sin(.646),6.71,z+cos(.646),.646,0,-.78)
         gem(part,0,0,0,.82,clear?mint:honey)
         for(let i=0;i<4;i++){
           const a=i*quarter,r=.61+.61*locked.left/locked.duration
           l(part,r*sin(a),r*cos(a),.124,.115,.419,.126,clear?mint:gold,0,-a)
         }
       }
     }
     for(const o of q.spots)if(o.left>0){
       const d=o.left/o.duration,h=.32+4.9*d
       circle(m,o.x,o.z,o.r,red,24)
       circle(m,o.x,o.z,.12+o.r*.88*d,cream,14,t,.181)
       l(world,o.x,.166,o.z,.72,.035,.079,red,facet)
       l(world,o.x,.168,o.z,.079,.035,.72,red,facet)
       if(rain){
         if(o.linked){
           link(l,world,o.x,h,o.z,x,1.53,z,.134,.12,gold)
           circle(m,x,z,1.26,gold,17,-t,.27,.126)
         }
         b(world,o.x,h,o.z,.627,.692,.627,indigo,t*4,facet,t)
         l(world,o.x,h,o.z,.653,.672,.663,rose,t*4,-facet)
         for(let i=0;i<5;i++){
           const a=i*tau/5+t*2
           l(world,o.x+.34*sin(a),h+.289,o.z+.34*cos(a),.094,.962,.108,i%2?iris:cream,a,0,.21)
         }
       }else{
         b(world,o.x,h+.61,o.z,.143,1.26,.143,silver,t,facet*.08)
         l(world,o.x,h+1.12,o.z,.293,.333,.287,gold,t,facet)
         l(world,o.x,h*.5,o.z,.036,h,.037,honey)
       }
     }
     break
   }
   case 'eclipse':
     circle(m,x,z,q.inner,mint,44,0,.159,.137)
     circle(m,x,z,q.outer,red,88,0,.159,.146)
     circle(m,x,z,mix(q.outer,q.inner,u),flash,48,0,.154,.082)
     for(let i=0;i<24;i++){
       const a=i*tau/24
       for(const r of radii){
         const X=x+r*sin(a),Z=z+r*cos(a)
         if(floorAt(m,X,Z))l(world,X,.152,Z,.136,.045,.49,red,a)
       }
     }
     break
   case 'align':case 'sweep':{
     const live=q.phase==='sweep'
     circle(m,x,z,1.52,mint,20)
     for(const v of q.lanes){
       if(!v.length)continue
       rail(v,0,live?cream:rose,live?.195:.064,live?.71:.172)
       for(const k of pair)rail(v,k*v.r,red,.078,.138)
       if(live)rail(v,0,rose,.385,.539)
       for(let j=1.22;j<v.length-.41;j+=2.65){
         const X=v.x+v.dx*j,Z=v.z+v.dz*j
         for(const d of pair)l(world,X+v.dx*.131*d,.193,Z+v.dz*.131*d,.081,.075,.399,cream,v.a+q.side*quarter+d*.77)
       }
     }
     break
   }
   case 'open':
     if(e.star===2&&q.rupture)unravel(s,q,t,s.tick-q.rupture.at+alpha)
     circle(m,x,z,1.615,mint,20,t,.166,.103)
     for(let i=0;i<6;i++){
       const a=i*tau/6+t
       l(world,x+sin(a)*1.616,.319+.13*sin(6*t+i),z+cos(a)*1.616,.104,.22,.114,cream,a,facet)
     }
     break
   }
 }
 // Short armour glints are separate from the red ground danger cues.
 function plateFx(e,t){
   const f=e.starPlate?.flash
   if(!(f>0))return
   for(let j=0;j<10;j++){
     const a=t*1.4+j*tau/10,r=1.53+.019*(10-f)
     l(world,e.x+r*sin(a),1.21+.48*cos(2*a),e.z+r*cos(a),.449,.092,.08,f>7?cream:honey,a,.31)
   }
 }
 function draw(s,time,dt,alpha=1){
   const e=s.foes.find(e=>e.star===s.m.sky&&e.hp>0&&e.star)
   if(!e){
     if(iron)iron.visible=light.visible=false
     return
   }
   if(!iron){
     iron=layer(solid,288,'Starship / armour')
     iron.receiveShadow=iron.castShadow=true;iron.customDepthMaterial=boxShadow
     light=layer(glow,520,'Starship / warnings')
   }
   iron.visible=light.visible=true
   iron.count=light.count=0
   const q=e.astral||{phase:'advance',left:1,duration:1,form:1}
   const x=mix(q.prevX??e.x,e.x,alpha),z=mix(q.prevZ??e.z,e.z,alpha)
   const prev=q.prevA??e.angle,d=e.angle-prev
   const a=prev+atan2(sin(d),cos(d))*alpha
   const u=clamp(1-(q.left+1-alpha)/q.duration)
   const open=q.phase==='open'?ease(clamp(Math.min(8*u,7*(1-u)))):0
   const flash=e.flash>1,t=time
   if(e.star===1){
     const r=q.phase==='rush'?.057*sin(t*42):.027*sin(t*4.72)
     pose(unit,world,x,1.054+r-.164*open,z,a,0,q.phase==='brace'?.11*u:0)
     captain(e,q,t,u,open,flash)
   }else if(e.star===2){
     const jump=q.phase==='leap'?sin(PI*clamp(1-(q.left+1-alpha)/16)):0
     const height=1.21+.052*sin(t*3.7)+jump*2.44-.414*open-(q.phase==='leap'?.194*(1-jump):0)
     const recoil=q.phase==='open'&&q.rupture?clamp(1-(s.tick-q.rupture.at+alpha)/16):0
     pose(unit,world,x,height+.413*recoil,z,a,.159*recoil*sin(11*recoil),-jump*.173-.32*recoil)
     tailor(e,q,t,u,open,flash,jump)
   }else{
     pose(unit,world,x,2.057+.129*sin(2.68*t)-.384*open,z,a,0,-.09)
     crown(q,t,u,open,flash)
   }
   warning(s,e,q,t,u,alpha)
   plateFx(e,t)
   upload(iron)
   upload(light)
 }
 function release(){
   if(!iron)return
   for(const mesh of [iron,light]){mesh.removeFromParent();mesh.dispose()}
   iron=light=null
 }
 return {draw,release}
}
