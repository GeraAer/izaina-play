import * as T from './vendor/three.module.min.js'
import {rng,distance} from './map.js'
import {prologueTarget,stations,rail,scar,supply,route} from './prologue.js'
import {weaponModel} from './weapon-view.js'

const {sin,cos,PI}=Math,tau=PI*2
const brass=0xbd7441,gun=0x364365,ink=0x192043,clay=0xa7372d,edge=0xffbd68,
  white=0xffedbd,amber=0xffa234,hot=0xff4929,ice=0x6cf4ff,steel=0x7086ad
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>(t=clamp(t),t*t*(3-2*t))
function blocks(){
 const b=[]
 b.box=(x,y,z,w,h,d,c,l=0,r=0,p=0,a=0)=>b.push([x,y,z,w,h,d,c,l,r,p,a])
 return b
}
// Art is authored in world metres. The three platforms have the exact same
// cut line as floorAt, including the four metre suspended rail bridges.
function platform(id,rand){
 const v=blocks(),b=v.box
 const stone=[[0x677799,0x63708a,0x575d78],[0x81637a,0x936f69,0x976456],[0x435071,0x4b6486,0x52668e]][id]
 const seam=[ice,amber,0x6dadff][id]
 b(0,-1.76,0,23.96,2.87,23.96,ink)
 for(let x=-11;x<12;x+=2)for(let z=-11;z<12;z+=2){
   const c=stone[Math.floor(rand()*3)]
   if((x+z)%6===0||Math.abs(x)>8||Math.abs(z)>8){
     b(x,-.18,z-.5,1.977,.36,.971,c)
     b(x,-.18,z+.5,1.977,.36,.971,stone[(x*x+z*z+2)%3])
   }else b(x,-.18,z,1.975,.36,1.975,c)
   if(rand()<.4)b(x+.69,.013,z+.68,.11,.03,.11,gun)
 }
 for(let k=0;k<4;k++){
   const a=k*PI/2,X=sin(a),Z=cos(a)
   const wall=(x,y,z,w,h,d,c,l)=>b(z*X+x*Z,y,z*Z-x*X,w,h,d,c,l,0,0,a)
   wall(0,-.59,12,24,.41,.3,brass)
   wall(0,-1.1,12,24,.14,.31,seam,1)
   for(let x=-11;x<=11;x+=2){
     if(Math.abs(x)>2){
       wall(x,.035,11.71,1.91,.125,.42,gun)
       wall(x,.111,11.68,1.2,.039,.106,seam,1)
     }
     wall(x,-3.4,11.85,1.12,6+rand()*5,.64,gun)
     wall(x,-2.1,12.21,.38,.64,.09,amber,1)
   }
   for(let x=-9;x<=9;x+=3){
     wall(x,.025,8,.207,.042,.24,brass)
     wall(x,-.006,7.83,2.97,.04,.056,edge)
   }
 }
 // Turbine inlay and two concentric bands of brass rivets.
 for(let j=0;j<32;j++){
   const a=tau*j/32
   for(const r of [5.5,5.8])b(r*sin(a),.019,r*cos(a),r*.2,.026,.072,j%4?brass:edge,0,0,0,a)
   b(5*sin(a),.023,5*cos(a),.16,.028,j%4?.22:.64,j%4?gun:seam,j%4?0:1,0,0,a)
 }
 // Diagonal guide strips at the bridge mouths.
 for(const side of [-1,1])for(let i=0;i<4;i++){
   b(8.5+i*.76,.045,.42*side,.232,.04,.95,i%2?0xeac787:brass,0,0,0,.65*side)
 }
 if(id<2){
   for(let i=0;i<16;i++)b(12.25+.5*i,-.134,0,.467,.27,4.05,i%4===0?brass:0x645267)
   for(const side of [-1,1]){
     b(16,-.56,side*1.6,8,.87,.42,ink)
     b(16,.038,side*1.08,8,.076,.163,steel)
     b(16,.092,side*1.08,8,.042,.051,amber,1)
     for(let i=0;i<=4;i++){
       const y=.16+.77*((i-2)*.5)**2
       b(12+2*i,y*.5,side*1.95,.212,y,.212,brass)
       b(12+2*i,y+.094,side*1.95,.208,.17,.208,amber,1)
       if(i!==4)b(13+2*i,(y+.16+.77*((i-1)*.5)**2)*.5,side*1.95,2.08,.1,.1,gun,0,Math.atan(.19*(2*i-3)))
     }
   }
 }
 if(id===1)for(let i=1;i<route.length;i++){
   const [x,z]=route[i-1],[x1,z1]=route[i],a=Math.atan2(x1-x,z1-z),d=Math.hypot(x1-x,z1-z)
   for(const side of [-1,1])b((x+x1)/2-32+cos(a)*.54*side,.048,(z+z1)/2-sin(a)*.54*side,.087,.056,d+.5,edge,0,0,0,a)
 }
 if(id===2){
   for(let i=-15;i<36;i++)b(i,-.1,-10.7,.62,.27,2.6,0x503853)
   for(const z of [-11.49,-9.91])b(10,.08,z,51,.18,.16,steel)
   for(let i=-11;i<12;i++)b(i,.037,-8.82,.65,.047,.36,amber,1,0,0,.45)
 }
 return v
}
// Terraces below the bridge, lit from within. No facade crosses the walkable deck.
function district(x,rand){
 const v=blocks(),b=v.box
 for(const side of [-1,1])for(let j=-3;j<=3;j++){
   const k=j*5.25,z=(16+rand()*3)*side,h=(side<0?8:-2)-rand()*7
   const roof=side<0?0x573547:0x313d67
   b(k,h-8,z,4.9,16,5.1,gun)
   for(let i=0;i<4;i++){
     b(k,h-i*2.6,z,5.14,.33,5.4,brass)
     for(let n=-1;n<2;n++){
       b(k+1.36*n,h-i*2.6-1.28,z+2.58,.88,1.16,.17,ink)
       b(k+1.36*n,h-i*2.6-1.28,z+2.69,.59,.91,.085,rand()<.4?[0xf89236,0xffb260,0xf87028][n+1]:0x263657,1)
     }
   }
   for(let i=0;i<5;i++)b(k,h+.24+.38*i,z,5.45,.41,5.75-i,roof)
   b(k+.8,h+2,z,.86,3,.76,ink)
   b(k+.8,h+3.56,z,1,.19,.95,0xb95333)
   if(j%2===0&&side<0){
     b(k-.71,h+.63,z+2.48,1.76,1.65,.25,ink)
     b(k-.71,h+.61,z+2.66,1.32,.928,.17,amber,1)
     b(k-.71,h+.62,z+2.8,.108,1.09,.108,brass)
     b(k-.71,h+1.55,z+2.6,2.13,.23,1.48,gun)
   }
 }
 if(x!==64){
   for(let i=0;i<3;i++){
     b(16,-11.7+i*3.5,0,5,.33,33,gun)
     b(16,-11.35+i*3.5,0,.32,.24,33,0xae4324,1)
   }
 }
 return v
}
// The kiosk and greenhouse are on the outer ledge. The playable floor only
// gets flush details. The small pools of light are baked with the room once.
function streets(id,lamps){
 const v=blocks(),b=v.box,rand=rng(2743+id)
 const wood=0x87513a,oak=0xc27b45,dark=0x382736,blue=0x204664,
   jade=0x2a8e83,linen=0xe8cb8e,leaf=0x4a8753,teal=0x57fff4
 function lamp(x,y,z,c=amber){
   b(x,y,z,.29,.52,.3,c,1)
   for(const m of [-1,1])b(x,y+m*.29,z,.46,.087,.45,wood)
   b(x,y+.41,z,.22,.16,.22,brass)
   for(const m of [-1,1])b(x+.177*m,y,z+.157,.04,.49,.049,brass)
   lamps.push([x,y,z,c,5.4,2.8])
 }
 function crate(x,z,H,n=1){
   b(x,H+.51*n,z,1.21*n,n,1.18*n,wood)
   for(const k of [-1,1]){
     b(x,H+(.5+k*.43)*n,z,1.32*n,.136*n,1.28*n,oak)
     for(const j of [-1,1])b(x+.544*j*n,H+.51*n,z+.56*k*n,.143*n,.91*n,.139*n,oak)
   }
   b(x,H+.5*n,z+.61*n,1.12*n,.122*n,.071*n,oak,0,.67)
   b(x,H+.5*n,z+.653*n,.146*n,.146*n,.064*n,brass,0,.78)
 }
 function herbs(x,z,y){
   b(x,y+.237,z,.69,.49,.66,0x923f2f)
   b(x,y+.504,z,.784,.132,.73,0xba653b)
   for(let j=-1;j<=1;j++){
     b(x+.21*j,y+.73,z,.249,.56,.2,j?leaf:0x82c66a,0,-.7*j)
     b(x+.33*j,y+.99-.11*Math.abs(j),z,.16,.193,.18,j?0xfdb544:0xe25253)
   }
 }
 if(id!==2){
   const x=id?2.8:-5,z=-12.94
   const paint=id?0x9a3029:jade
   b(x,1.54,z,7.5,3.46,1.56,dark)
   b(x,1.78,z+.82,6.88,1.43,.15,0xff9b42,1)
   b(x,.67,z+.91,7.3,1.22,.3,paint)
   for(let k=-3;k<=3;k++){
     b(x+k,1.84,z+.93,.113,1.51,.13,wood)
     b(x+k,.59,z+1.08,.82,.64,.098,blue)
   }
   b(x,1.22,z+1.08,7.56,.18,.74,oak)
   for(let i=0;i<13;i++){
     const h=.18+.27*rand(),a=x-3.05+i*.512
     b(a,1.3+h/2,z+1.18,.28,h,.31,[leaf,blue,clay,jade][i%4])
     b(a,1.34+h,z+1.18,.18,.105,.188,linen)
   }
   for(let k=-4;k<=4;k++){
     const c=k%2?paint:linen
     b(x+k*.81,3.34,z+.9,.798,.179,2.28,c,0,0,.32)
     b(x+k*.81,2.878,z+1.982,.798,.36,.17,c)
     b(x+k*.81,2.675,z+1.982,.49,.12,.158,c)
   }
   for(const k of [-1,1]){
     b(x+3.57*k,1.74,z+1.16,.19,3.4,.19,wood)
     b(x+3.57*k,3.51,z+1.16,.31,.18,.31,brass)
     lamp(x+2.77*k,2.27,z+1.815)
     if(!id)herbs(x+4.36*k,z+.51,.1)
   }
   b(x,3.78,z,7.83,.23,.37,wood)
   b(x,3.71,z+1.3,1.68,1.64,.33,brass,0,PI/4)
   b(x,3.71,z+1.49,1.46,1.43,.16,paint,0,PI/4)
   for(const k of [0,1])b(x,3.71+k*(id?.26:0),z+1.58,k?.33:1.26,k?1.24:.33,.09,white,1,id?(k?.72:-.72):0)
   crate(-10.3,-12.69,0,1.28);crate(-10.47,-12.7,1.341,.89)
   if(!id){
     for(let j=0;j<5;j++)herbs(-12.26,-8.83+j*1.09,0)
     lamp(-12.4,1.43,-3.15,teal)
     b(-12.4,.56,-3.15,.335,1.08,.34,brass)
   }
 }else{
   // A freestanding brass platform clock, set just before the departure.
   const x=-6.1,z=-12.55
   for(const k of [-1,1]){
     b(x+k*.72,2.52,z,.36,5.7,.38,blue)
     b(x+k*.72,1.8,z,.47,.29,.55,brass)
     b(x+k*2.02,4.32,z,.11,1.28,.105,brass)
     lamp(x+k*2.02,3.59,z,amber)
   }
   b(x,4.95,z,5.04,.238,.59,wood)
   for(let i=0;i<16;i++){
     const a=i*PI/8
     b(x+1.45*sin(a),5.14+1.45*cos(a),z,.68,.295,.46,brass,0,-a)
     b(x+.99*sin(a),5.14+.99*cos(a),z+.291,.09,i%4?.147:.315,.092,ink,0,-a)
   }
   for(const a of [0,PI/4])b(x,5.14,z,2.13,2.13,.38,0xffd595,1,a)
   b(x-.073,5.71,z+.32,.146,1.27,.08,ink,0,.14)
   b(x-.349,5.26,z+.32,.162,.84,.081,ink,0,1.225)
   b(x,5.14,z+.413,.19,.19,.102,clay)
 }
 for(let k of [-1,1])for(let j of [-1,1]){
   const x=k*12.41,z=j*6.49
   if(id===0&&k===-1&&j===-1)continue
   b(x,.672,z,.65,1.48,.74,blue)
   for(let y of [.2,1.32])b(x,y,z,.81,.154,.87,brass)
   lamp(x,1.78,z,k*j>0?teal:amber)
   b(x,-.41,z,1.49,.82,3.75,gun)
   if(k<0||j<0)crate(x,z+1.22,.014,.94)
   else herbs(x,z+1.24,.03)
 }
 for(let j=0;j<82;j++){
   const x=rand()*21.67-10.835,z=rand()*20.96-10.48
   const d=Math.hypot(x,z)
   if(d<3.36||Math.abs(z)<1.48||Math.abs(d-5.71)<.67)continue
   const n=rand(),t=n*.133+.09
   b(x,.011,z,t*1.59,.017,t*.8,n>.64?0x485069:0x38425d,0,0,0,rand()*.86)
   if(j%3===2)b(x+.18,.012,z+.109,.089,.015,.074,0x968078)
 }
 // The paving in front of the shop catches light spilling through the blinds.
 if(id!==2)lamps.push([id?2.8:-5,1.23,-10.32,0xff9943,8.6,4.6])
 return v
}

function tower(medic){
 const v=blocks(),b=v.box
 b(0,4,0,.88,11,.88,gun)
 for(let i=0;i<5;i++){
   b(0,1.5*i,0,1.69,.28,1.72,brass)
   b(0,1.5*i+.38,0,1.06,.16,1.06,amber,1)
 }
 b(0,5,0,3.5,3.46,1.59,ink)
 b(0,5,.85,3.07,3,.29,medic?0x127572:clay)
 b(0,5,1.07,2.1,.57,.125,white,1)
 b(0,5,1.07,.57,2.1,.13,white,1)
 b(0,7,0,3.88,.34,2.41,brass)
 b(0,9.52,0,.98,.55,.96,hot,1)
 return v
}
function passenger(i){
 const v=blocks(),b=v.box,c=[0x24a594,0xcc6430,0xeb335e][i]
 b(0,.99,0,.68,.78,.48,c)
 b(0,.73,0,.76,.14,.51,ink)
 b(0,.99,-.35,.61,.63,.31,brass)
 b(0,1.46,0,.68,.56,.63,0xd58b68)
 b(0,1.26,.31,.68,.157,.12,i===2?white:gun)
 for(let k of [-1,1]){
   b(k*.162,1.505,.322,.078,.12,.058,ink)
   b(k*.42,1,.05,.21,.53,.26,c,0,.1*k,-.25)
   b(k*.42,.72,.138,.22,.17,.27,brass)
 }
 b(0,1.84,0,.81,.27,.74,c)
 b(0,1.72,0,.98,.11,.9,edge)
 b(0,1.86,.446,.276,.219,.122,white,1)
 if(i===0){
   b(0,1,.26,.09,.32,.06,white,1)
   b(0,1,.26,.32,.09,.05,white,1)
 }
 if(i===2){
   b(-.32,1.44,-.32,.22,.71,.22,ink,0,-.16)
   b(.46,.623,.42,.37,.49,.37,amber,1)
   for(let k of [-1,1])b(.46,.623+k*.27,.42,.46,.1,.46,brass)
 }
 return v
}
function train(){
 const v=blocks(),b=v.box
 for(let i=0;i<=3;i++){
   const x=9-6*i
   b(x,.62,0,6.11,.34,1.7,ink)
   b(x,.98,0,5.74,.46,2.21,clay)
   b(x,.85,0,5.78,.068,2.29,amber,1)
   if(!i){
     for(let j=0;j<8;j++){
       const a=j*PI/4
       b(x+.89,1.88+sin(a)*.81,.81*cos(a),3.5,.7,.2,j%2?ink:gun,0,0,-a)
     }
     for(let j=0;j<3;j++)b(x+1.96-j*1.27,2.11,0,.16,1.47,1.84,brass)
     b(x+1.56,2.8,0,.77,1.78,.77,ink)
     b(x+1.56,3.72,0,1.09,.16,1.09,brass)
     b(x+2.75,1.95,0,.34,1.19,1.28,amber,1)
   }
   const y=x-(i?0:1.75),w=i?5.71:2.06
   b(y,2.02,0,w,1.92,2.13,0x296572)
   b(y,3.16,0,w+.24,.28,2.54,ink)
   b(y,3.38,0,w-.32,.19,2.07,gun)
   for(let k of [-1,1]){
     b(y+k*(w*.5-.259),2.05,1.093,.105,1.87,.089,brass)
     b(y+k*(w*.5-.349),3.397,0,.097,.25,2.13,steel)
   }
   if(i)for(let j=-1;j<=1;j++){
     b(y+j*1.76,1.28,1.148,1.262,.109,.113,brass)
     b(y+j*1.76,1.279,1.223,.125,.126,.084,white,1,.785)
     b(y+j*1.76,2.828,1.195,1.31,.094,.38,clay)
   }
   b(y,2.96,0,w+.24,.086,2.35,brass)
   b(y,1.45,0,w+.08,.1,2.22,edge)
   for(let j=i?-1:0;j<=(i?1:0);j++){
     b(y+j*1.76,2.2,1.08,1.37,1.17,.125,ink)
     b(y+j*1.76,2.2,1.18,1.14,1,.116,amber,1)
     b(y+j*1.76,2.53,1.28,1.31,.085,.156,brass)
   }
   for(let j of [-1,1])for(let k of [-1,1]){
     b(x+j*1.74,.49,k,.83,.78,.29,ink)
     b(x+j*1.74,.49,k*1.13,.44,.44,.21,brass,0,.78)
   }
 }
 return v
}

function cog(n,r,colour){
 const v=blocks(),b=v.box
 for(let i=0;i<n;i++){
   const a=tau*i/n,x=cos(a),y=sin(a)
   const put=(d,z,w,h,l,c,s=0)=>b(d*x,d*y,z,w,h,l,c,s,a)
   put(r*.87,0,.36*r,5.6*r/n,.54,colour)
   put(r*.98,.29,.093*r,4.65*r/n,.106,amber,1)
   if(i%2===0){
     put(r*1.085,0,.27*r,3.15*r/n,.58,edge)
     put(r*.544,0,.646*r,2.13*r/n,.31,gun)
     put(r*.59,.194,.337*r,1.32*r/n,.18,hot,1)
   }
 }
 return v
}
function claw(side){
 const v=blocks(),b=v.box
 b(0,1.58,0,1.51,2.15,1.47,ink)
 for(let i=0;i<3;i++)b(0,1.17+.41*i,0,1.55,.177,1.52,hot,1)
 for(const k of [-1,1]){
   b(k*.93,1.75,0,.49,2.24,2.1,brass)
   for(let i=-1;i<=1;i++){
     b(k,1.08,i*.714,.52,1.4,.59,clay,0,.42*k)
     b(k*.693,.492,i*.714,.49,.77,.56,edge,0,-.58*k)
   }
   b(0,2.72,k*.72,2.56,.6,.65,gun)
   b(0,3.02,k*.72,1.84,.08,.52,amber,1)
 }
 b(-side*.64,3.27,0,.83,1.12,1.26,ink,0,side*.64)
 return v
}
function turbine(){
 const v=blocks(),b=v.box
 for(let i=0;i<8;i++){
   const a=tau*i/8
   b(cos(a)*1.04,sin(a)*1.04,0,.75,1.13,1.47,clay,0,a)
   b(cos(a)*1.14,sin(a)*1.14,.74,.34,.7,.17,brass,0,a)
 }
 b(0,0,0,1.91,1.93,1.08,hot,1,.785)
 b(0,0,.59,1.24,1.24,.28,white,1,.785)
 b(0,0,.738,.61,.61,.11,amber,1,.785)
 return v
}
function wire(o,x,y,z,X,Y,Z){
 const a=new T.Vector3(X-x,Y-y,Z-z)
 o.position.set((x+X)/2,(y+Y)/2,(z+Z)/2)
 o.scale.z=a.length()
 o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),a.normalize())
}

export function createPrologueView(sc,s,{group,batch,prefab,halo,disk,shadow,amb,sun,rim,mineLight}){
 const rand=rng(17013)
 const add=(root,name,v,x=0,y=0,z=0)=>{
   const mesh=prefab('elegy-'+name,v)
   root.add(mesh);mesh.position.set(x,y,z);return mesh
 }
 const block=(root,key,w,h,d,c,lit=0)=>add(root,key,[[0,0,0,w,h,d,c,lit,0,0,0]])
 sc.background=new T.Color(0x372034);sc.fog=new T.Fog(0x572c47,41,72)
 const night=new T.Color(0x101c3e),firelight=new T.Color(0x813747),winter=new T.Color(0x264987)
 const warm=new T.Color(0xffc289),cold=new T.Color(0x8db9ff)
 const platforms=s.m.rooms.map(room=>{
   const g=group(sc,room.x,0,0),v=group(g)
   const ground=platform(room.id,rand)
   batch(v,district(room.x,rand),[],false)
   // Lamps are local to their light-map cell. They also light the underside
   // of the walkways when looking across a gap.
   const lamps=[]
   const trim=streets(room.id,lamps)
   for(const [x,y,z,color] of lamps)if(y>1.3)halo(g,x,y,z,color,2.58,.6)
   for(let x of [-10.8,10.8])for(let z of [-9.5,9.5]){
     const c=room.id===1||x*z<0?amber:ice
     lamps.push([x,.8,z,c,6.4,1.4])
     halo(g,x,.41,z,c,4.51,.51)
   }
   lamps.push([0,1,-1.2,room.id===1?hot:ice,8,1.1])
   lamps.push([-7.88,.71,-3.83,room.id===1?0xff8525:0x5cdfff,6.1,2.65],[6.84,.83,6.18,0xff9738,5.9,2.45])
   batch(g,ground.concat(trim),lamps)
   mineLight.bake(room,lamps)
   return {g,v}
 })
 const hospital=group(sc,-13.3,0,1.3)
 hospital.rotation.y=PI/2
 batch(hospital,tower(true));halo(hospital,0,5,1.4,ice,6,.75)
 const crane=group(sc,14,0,-5.8)
 const girder=blocks(),g=girder.box
 for(const k of [-1,1]){
   g(k,6.8,0,.47,14,.7,gun)
   for(let i=0;i<7;i++)g(k,2*i,0,.61,.22,.82,brass)
 }
 for(let i=0;i<7;i++)g(0,i*2+1,0,.24,2.7,.28,brass,0,i%2?.78:-.78)
 g(2.28,13.64,0,8.7,.51,.81,clay)
 g(5.47,11.55,0,.105,3.9,.105,ink)
 g(5.47,9.52,0,.636,.77,.61,hot,1)
 batch(crane,girder)
 const shutter=group(sc,11.74,0,0)
 const gate=blocks()
 for(let i=-2;i<=2;i++)gate.box(0,1.47,i*.81,.38,2.91,.72,gun)
 for(const y of [.51,1.53,2.52])gate.box(0,y,0,.55,.18,4.15,hot,1)
 batch(shutter,gate)
 const inferno=group(sc)
 const flame=blocks()
 for(let i=0;i<60;i++){
   const z=24*rand()-12,y=rand()**2*2+.5
   flame.box(-rand()*2,y*.19,z,.6,y,.55,rand()>.5?hot:amber,1,rand()-.5)
 }
 batch(inferno,flame,[],false)
 for(let i=-2;i<=2;i++)halo(inferno,0,.98,i*4.2,hot,8,.74)
 const people=stations.map((o,i)=>{
   const root=group(sc,o.x,0,o.z),top=add(root,'passenger'+i,passenger(i))
   const legs=[-1,1].map(a=>{
     const leg=group(root,.182*a,.681,0)
     const boot=block(leg,'boot',.29,.615,.365,ink);boot.position.y=-.31
     return leg
   })
   shadow(root,0,0,1.98)
   halo(root,0,1.86,.51,amber,1.36,.74)
   root.scale.setScalar(i===2?.94:.89)
   return {root,top,legs}
 })
 const cart=group(sc),basket=blocks(),b=basket.box
 b(0,.53,0,1.53,.671,2.13,gun)
 for(const y of [.47,.83])b(0,y,0,1.66,.138,2.25,brass)
 b(0,1.47,0,.753,1.12,.752,amber,1)
 for(let k of [-1,1])for(let l of [-1,1]){
   b(k*.414,1.47,l*.415,.15,1.39,.15,ink)
   b(k*.757,.34,l*.72,.225,.58,.55,ink,0,0,.74)
 }
 b(0,2.17,0,1.32,.21,1.32,brass);b(0,2.34,0,.74,.22,.74,ink)
 batch(cart,basket)
 const lamp=halo(cart,0,1.51,.48,amber,5,.81)
 const ring=disk(cart,0,0,5,edge,.36)
 const alarm=disk(cart,0,0,5,hot,.4)
 const locomotive=group(sc,64,0,-10.68)
 batch(locomotive,train())
 halo(locomotive,11.9,1.96,0,white,6,.85)
 const windows=Array.from({length:9},(_,i)=>{
   const x=3-Math.floor(i/3)*6+(i%3-1)*1.76,o=group(locomotive,x,0,1.32)
   const v=blocks()
   const coat=[0x385383,0xa44827,0x367665,0x7b394a,0x327880,0x737cb5,0x38ab99,0xde6f26,0xd73969][i]
   v.box(0,1.873,0,.619,.521,.22,coat)
   v.box(0,2.195,0,.508,.442,.212,ink)
   v.box(0,2.178,.12,.427,.291,.092,i%3===0?0xc67e59:0xebaa6a)
   v.box(0,2.044,.174,.494,.087,.082,i===6?white:clay)
   v.box(0,2.397,.057,.574,.219,.245,coat)
   v.box(0,2.351,.1,.629,.089,.321,edge)
   v.box(0,2.429,.234,.125,.126,.092,white,1)
   v.box(0,1.701,.16,1.29,.096,.268,brass)
   for(let k of [-1,1]){
     v.box(.114*k,2.195,.173,.059,.078,.047,ink)
     v.box(.24*k,1.888,.13,.124,.141,.128,0xf6be82)
   }
   batch(o,v,[],false)
   halo(o,0,2.43,.333,amber,1.031,.69)
   return o
 })
 const motor=group(sc),wheel=group(motor),diskA=add(wheel,'sun',cog(32,3.19,clay)),diskB=add(wheel,'corona',cog(16,1.76,gun))
 const hub=add(wheel,'sunheart',turbine(),0,0,.5)
 const heart=halo(wheel,0,0,1.56,hot,7,.83)
 const pincers=s.foes.slice(-3,-1).map((o,i)=>{
   const m=group(sc,o.x,0,o.z),a=add(m,'tooth'+i,claw(i*2-1))
   const rotor=add(m,'thumb',cog(12,.771,gun),0,1.76,1.05)
   const beam=blocks()
   beam.box(0,0,0,.641,.753,1,gun)
   beam.box(0,.38,0,.21,.11,.91,hot,1)
   for(let j of [-1,1])beam.box(0,0,.35*j,.866,.914,.123,brass)
   const link=add(sc,'piston',beam),glow=halo(m,0,1.7,1.04,hot,3.31,.73)
   return {o,m,a,link,rotor,glow}
 })
 const line=block(sc,'warning',23,.052,2.92,hot,1)
 const rubble=group(sc)
 const shards=blocks()
 for(let i=0;i<9;i++)shards.box(rand()-.5,rand()-.5,rand()-.5,.75,.88,.8,i%3?gun:hot,i%3?0:1,rand(),rand())
 batch(rubble,shards)
 const indicator=group(sc)
 const outer=disk(indicator,0,0,2.45,amber,.82),spark=halo(indicator,0,.42,0,edge,4,.47)
 const lever=group(sc,supply.x,0,supply.z),coil=blocks()
 for(let k=0;k<5;k++)coil.box(0,.143+k*.17,0,1.7-.26*k,.17,1.7-.26*k,k%2?brass:gun,0,0,0,.78)
 batch(lever,coil)
 const fuse=group(sc),wireTrack=blocks()
 for(let i=0;i<33;i++){
   const x=supply.x,z=supply.z-.43*i
   wireTrack.box(x,.086,z,.21,.066,.36,amber,1)
 }
 batch(fuse,wireTrack)
 const frost=group(sc,rail.x,0,rail.z),spikes=blocks()
 for(let j=0;j<30;j++){
   const x=rand()*7-1,z=rand()*4-4,h=.3+rand()*.86,a=rand()-.57
   const crystal=(d,w,t,c,l=0)=>spikes.box(x-sin(a)*h*d,h*d,z,w,t*h,w*.93,c,l,a)
   crystal(.17,.385,.586,0x194984)
   crystal(.49,.316,.31,j%3?0x139dd2:0x337dbe)
   crystal(.71,.19,.19,j%3?0x28c4ec:0x70dffa,1)
   crystal(.846,.107,.107,0xd3fafa,1)
 }
 batch(frost,spikes)
 const blades=[['arc',26,supply,amber],['viola',24,rail,ice]].map(([name,id,place,color])=>{
   const root=group(sc)
   root.add(prefab('weapon'+id,weaponModel(id).blocks))
   halo(root,0,0,1.56,color,3.5,.67)
   return {name,root,place}
 })
 // Rust and ice preserve the shape of the fallen wheel. Its missing hub
 // frames the two blades in the ruins without covering the miner.
 const remains=group(sc,scar.x,.093,scar.z)
 const ruin=add(remains,'buriedwheel',cog(32,3.19,0x314968))
 ruin.rotation.x=-PI/2;ruin.scale.z=.19
 const glass=blocks()
 for(let i=0;i<84;i++){
   const a=rand()*tau,r=3+rand()*8,h=rand()**3*1.19
   glass.box(r*sin(a),h*.21,r*cos(a),.27+rand()*.29,.13+h,.43,
     i%7===0?ice:i%3?steel:0xccedff,i%7===0?1:0,rand()-.5,rand()-.5,a)
 }
 batch(remains,glass)
 const cracked=group(sc,rail.x,.057,-10.71),ties=blocks()
 for(let k=-2;k<=2;k++){
   ties.box(k,0,0,.88,.22,2.75,0x4b2c39)
   ties.box(k,0,.5,.25,.28,2.09,hot,1,.13,0,(k%2?.48:-.36))
 }
 batch(cracked,ties)
 // Nine pinlights carry the passengers' rhythm into the present.
 const memorial=Array.from({length:9},(_,i)=>{
   const root=group(sc)
   const spark=block(root,'lampSoul',.12,.23,.12,white,1)
   const glint=halo(root,0,0,0,i%2?ice:amber,1.57,.85)
   return {root,spark,glint}
 })
 const fragments=Array.from({length:18},(_,i)=>{
   const m=block(sc,'ice-fragment',.21,.78,.21,ice,1)
   return {m,a:i*2.39996,k:.6+.4*rand()}
 })
 const fx=new T.PointLight(amber,16,9,1.54);sc.add(fx)
 // A single moving instance buffer handles sparks in the firestorm and
 // the snowfall that reverses direction when the miner returns.
 const sparks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),184)
 sparks.frustumCulled=false;sc.add(sparks)
 const d=new T.Object3D(),seed=Array.from({length:184},()=>[rand()*33-16.5,rand()*29-14.5,rand(),.43+rand()])
 sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
 let lastWinter

 function shot(px,pz,aspect,zoom){
   const q=s.prologue,t=s.tick,age=t-q.since
   const span=Math.max(17.6,10.8/aspect)*zoom
   const out={x:px,z:pz,angle:.646,height:.783,span,y:1.1}
   if(q.phase==='street'){
     const start=1-smooth(t/113)
     out.span+=6.16*start
     out.height-=.252*start
     out.x-=1.19*start;out.z-=5.96*start
   }
   if(q.phase==='fight'){
     const k=smooth(age/43)*(1-smooth((age-64)/43))
     out.x+=(64-px)*(.24+.18*k);out.z+=(-2-pz)*(.2+.26*k)
     out.span=Math.max(21.8,span)+k*3.36
     out.y+=k*1.48
   }
   if(q.phase==='farewell'){
     const k=smooth(age/75)
     out.x+=(65+8*smooth((age-80)/104)-px)*k
     out.z+=(-9-pz)*k
     out.y+=.537*k
     out.span+=(Math.max(14,23/aspect)-span)*k
     out.height-=.396*k;out.angle-=.53*k
   }
   if(q.phase==='now')out.span+=5*(1-smooth(age/78))
   if(q.phase==='echo'){
     const k=smooth(age/133)
     out.x+=(scar.x-px)*k;out.z+=(scar.z-pz)*k
     out.height-=.302*k;out.angle+=k*.542
     out.span+=(Math.max(8.15,6/aspect)-span)*k
   }
   return out
 }
 function draw(time,alpha){
   const q=s.prologue,p=s.p,t=s.tick+alpha,age=t-q.since
   const nightfall=q.phase==='now'||q.phase==='echo'
   const leaving=q.phase==='farewell',inFight=q.phase==='fight'
   const burning=smooth((t-80)/420)*(1-smooth((p.x-29)/34))*.87
   const moonlight=nightfall?1:0
   const f=q.hazards.find(h=>!h.fired)
   const rush=f?smooth(1-(f.at-t)/f.delay):0
   sc.background.copy(night).lerp(firelight,burning).lerp(winter,moonlight)
   sc.fog.color.copy(sc.background)
   amb.color.setHex(nightfall?0x709bff:0xa6bffe)
   amb.groundColor.setHex(nightfall?0x393662:0xba5046)
   amb.intensity=nightfall?.74:.87
   sun.color.copy(warm).lerp(cold,moonlight)
   sun.intensity=nightfall?1.32:1.87
   rim.color.setHex(nightfall?0x89feff:burning>.54?0xff5626:0x69b8ff)
   rim.intensity=1.68+burning*.76
   for(const [i,o] of platforms.entries()){
     o.g.visible=Math.abs(p.x-32*i)<53
     o.v.position.y=nightfall?-10:i===0&&q.front!=null?-smooth((q.front-2)/15)*20:0
   }
   hospital.visible=p.x<18
   crane.visible=p.x<29
   const tipping=smooth(((q.front??-10)+10)/14)
   crane.rotation.z=-.036-.018*sin(t*.05)-tipping*1.85
   crane.position.y=-smooth((tipping-.74)/.26)*14
   shutter.position.y=-3.57*smooth(((q.front??-10)+10)/2.76)
   inferno.visible=q.phase==='run'||q.phase==='escort'&&p.x<35
   if(inferno.visible){
     inferno.position.x=q.front
     inferno.scale.z=.147+.85*(1-smooth((q.front-10)/3))
     inferno.scale.y=1.21+.13*sin(t*.76)
   }
   for(const [i,o] of q.passengers.entries()){
     const {root,top,legs}=people[i]
     root.visible=!(q.boarded&&o.z<-9.4)
     if(!root.visible)continue
     root.position.set(o.x,0,o.z);root.rotation.y=o.angle
     const walk=o.free&&q.phase!=='farewell'?sin(o.step):0
     top.position.y=o.free?Math.abs(walk)*.063:-.198+.021*cos(t*.143)
     top.rotation.z=o.free?.051*walk:.23
     legs[0].rotation.x=o.free?walk*.56:-1.057
     legs[1].rotation.x=o.free?-walk*.56:-1.13
   }
   const c=q.cart
   cart.visible=!q.boarded
   cart.position.set(c.x,.026*sin(t*.326),c.z);cart.rotation.y=c.a
   lamp.scale.setScalar(5+.5*sin(time*7))
   ring.visible=q.phase==='escort'&&!q.waiting
   alarm.visible=q.phase==='escort'&&q.waiting
   locomotive.visible=!nightfall
   locomotive.position.x=64+(leaving?Math.max(0,age-58)**2*.00162:0)
   locomotive.position.y=.043*sin(t*.41)
   windows.forEach((e,i)=>{e.visible=i<6||q.boarded&&t>q.boarded+(i-5)*19})
   const drop=smooth((age-9)/52)
   const fall=q.fell?smooth((t-q.fell)/50):0
   motor.visible=inFight||!!q.fell&&fall<1
   if(motor.visible){
     const split=q.split?smooth((t-q.split)/57):0
     const core=s.foes.at(-1)
     motor.position.set(63.22,-1.38+5.92+(1-drop)*12-1.96*split+sin(time*3)*.15-10*fall,-5.12)
     motor.rotation.set(-.31,.646,fall*-1.33,'YXZ')
     wheel.scale.setScalar(1-.24*split+.04*rush)
     diskA.rotation.z=t*.021+q.pattern*.48
     diskB.rotation.z=t*-.047
     hub.rotation.z=.09*sin(time*2)
     heart.scale.setScalar(core.flash?10:5.76+2.83*rush+sin(t*.24))
     if(p.z<-4&&p.x<65)motor.position.z-=Math.min(4,-4-p.z)
   }
   for(const {o,m,link,rotor,glow,a} of pincers){
     m.visible=link.visible=inFight&&!q.side&&(age<64||o.hp>0)
     if(!m.visible)continue
     m.position.y=(1-drop)*14+Math.max(0,1-Math.abs(age-66)/6)*.36
     rotor.rotation.z=t*(o.x>64?.071:-.071)
     glow.scale.setScalar(o.flash?6.2:3+.38*cos(t*.31))
     a.rotation.z=.056*sin(time*7)
     const side=o.x>64?1:-1
     wire(link,motor.position.x+side*1.96,motor.position.y+.73,motor.position.z,o.x-side*.76,m.position.y+3.43,o.z)
     if(p.z<o.z&&Math.abs(p.x-o.x)<2.4&&distance(p,o)<3.3)m.scale.y=.58
     else m.scale.y=1
   }
   const warning=q.hazards.at(-1)
   line.visible=warning?.type==='横扫'&&warning.fired
   rubble.visible=!!warning&&warning.type!=='横扫'
   if(warning){
     const a=clamp(1-(warning.at-t)/warning.delay)
     line.position.set(64,.13,warning.z)
     rubble.position.set(warning.x+.91*(1-a),.58+9.43*(1-a*a)-Math.max(0,t-warning.at)*.18,warning.z)
     rubble.rotation.set(a*2.8,a*5,a*1.08)
     rubble.scale.setScalar(a*.81+.41)
   }
   const goal=prologueTarget(s)
   indicator.visible=!!goal&&!goal.enemy&&q.phase!=='escort'&&q.phase!=='fight'
   if(goal&&indicator.visible){
     indicator.position.set(goal.x,.038,goal.z)
     outer.rotation.z=time
     spark.scale.setScalar(3.6+.82*sin(time*4))
   }
   remains.visible=nightfall
   cracked.visible=q.phase==='power'||q.phase==='ice'
   for(const {m,a,k} of fragments){
     m.visible=leaving&&age>=176&&age<237
     if(!m.visible)continue
     const u=(age-176)/61
     m.position.set(rail.x+sin(a)*7*u*k,6*k*u*(1.36-u*2.2),rail.z-3+cos(a)*u*k*4)
     m.rotation.set(a*3+8*u,5*u,a+3*u)
     m.scale.setScalar(1.1-.85*u)
   }
   lever.visible=q.phase==='power'||q.phase==='ice'||leaving
   fuse.visible=!!q.live&&!nightfall
   frost.visible=leaving&&age<221
   frost.scale.setScalar(.037+.96*smooth(age/37)*(1-smooth((age-176)/39)))
   for(const {name,root,place} of blades){
     const v=q[name]
     root.visible=!!v
     if(!v)continue
     const side=name==='arc'?-1:1
     if(nightfall){
       const call=q.phase==='echo'?smooth(age/41):0
       const az=.646+call*.53,spread=1.26+.59*call-.69*smooth((age-98)/64)*call
       const fall=call*smooth((age-155)/37)
       root.position.set(scar.x+side*spread*cos(az),.42+call*(1.84+.17*sin(time*3+side))-2.31*fall,scar.z-side*spread*sin(az))
       root.rotation.set(.05+1.46*call,az+side*.94,side*(.45+.24*call),'YXZ')
       root.scale.setScalar((.74+.45*call)*(1-.86*fall))
     }else{
       const k=smooth((t-v.at)/18),lost=leaving?smooth((age-187-side*6)/42):0
       root.position.set(v.x+(place.x-v.x)*k,1.44+1.2*sin(PI*k)+k*.45-6*lost,v.z+(place.z-v.z)*k)
       root.rotation.set(1.47*k+3*lost,.91+.34*side+lost,side*.38,'YXZ')
       root.scale.setScalar(1)
     }
   }
   for(const [i,{root,spark,glint}] of memorial.entries()){
     root.visible=q.phase==='echo'&&age>=23+i*7
     if(!root.visible)continue
     const k=smooth((age-23-i*7)/44)
     const a=i*tau/9+age*.021
     root.position.set(scar.x+sin(a)*2.75*k,.2+(2.13+.68*cos(i+age*.067))*k+5*smooth((age-129)/64),scar.z+cos(a)*2.75*k)
     spark.rotation.set(.4,a,.7)
     glint.scale.setScalar(1.6+.42*sin(i+age*.14))
   }
   const ref=nightfall?scar:q.phase==='escort'?c:q.phase==='run'?{x:q.front,z:p.z}:inFight?s.foes.at(-1):goal||p
   fx.position.set(ref.x,1.9,ref.z)
   fx.color.setHex(nightfall||q.iced>t?ice:inFight||q.phase==='run'?hot:amber)
   fx.intensity=(nightfall?25:inFight?31:19)+rush*23+sin(time*4.3)*3
   const change=nightfall!==lastWinter
   lastWinter=nightfall
   for(let i=0;i<seed.length;i++){
     const [x,z,h,k]=seed[i],u=(h+time*k*.106)%1
     d.position.set(p.x+x+sin(u*4+i)*1.37,u*9,p.z+z+.42*sin(i+time))
     d.rotation.set(i,time,-.47+sin(i)*.417)
     d.scale.set(.063,.061+(nightfall?0:.163)*k,.05).multiplyScalar(Math.sin(u*PI))
     d.updateMatrix();sparks.setMatrixAt(i,d.matrix)
     if(change)sparks.setColorAt(i,new T.Color(nightfall?i%2?white:ice:i%3?amber:hot))
   }
   sparks.instanceMatrix.needsUpdate=true
   if(change)sparks.instanceColor.needsUpdate=true
 }
 return {draw,shot,release(){sparks.geometry.dispose();sparks.material.dispose();sparks.dispose();sparks.removeFromParent()}}
}
