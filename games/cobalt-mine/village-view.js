import {villageCounter} from './market-view.js'

// The mill runs from an underground spring. The upper street is the old
// copperworkers' row, the lower one was rebuilt around the mine railway.
export function buildSquare(scene,stands,api){
 const {batch,group,halo}=api
 const stone=0x555671,tile=0x918488,brass=0xecaa48,gold=0xffdc75,iron=0x29334d
 const wood=0x713d2c,oak=0xa75730,beam=0x432739,light=0xffbd4d,white=0xffebaa
 const blocks=[],lamps=[],ripples=[]
 const b=(x,y,z,w,h,d,c,lit=0,roll=0,pitch=0,yaw=0)=>blocks.push([x,y,z,w,h,d,c,lit,roll,pitch,yaw])
 let seed=2995
 const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(roll()*a.length)]
 function lantern(x,y,z,r=2){
   for(let j of [-1,1])b(x,y+.26*j,z,.43,.105,.43,brass)
   b(x,y,z,.32,.43,.32,light,1)
   b(x,y,z+.167,.16,.34,.03,white,1)
   halo(scene,x,y,z+.21,light,2.1,.6)
   lamps.push([x,y,z,light,r+1,4.2])
 }
 function pine(x,z,u){
   b(x,1.45*u,z,.52*u,3.4*u,.65*u,wood)
   const shade=pick([[0x123855,0x1f6072,0x328088,0x71b088],[0x263b58,0x226359,0x4c864d,0x91aa50],[0x803247,0xbe4336,0xf17829,0xffbf44]])
   for(let j=0;j<4;j++){
     const h=(1.6+j*.92)*u,w=(3.1-j*.71)*u
     b(x,h,z,w,u,w,shade[j],0,0,0,j%2*.22)
     if(j<3)for(const d of [-1,1])b(x+d*.19*w,h+u*.47,z+.36*w,.4*w,.19*u,.24*w,shade[j+1])
   }
 }
 function cottage(x,z,y,roof){
   b(x,y+2,z,5.68,4.4,4.55,0xc18254)
   for(const j of [-1,1]){
     b(x+j*2.63,y+2,z+2.2,.39,4.6,.35,beam)
     b(x+j*1.4,y+2.21,z+2.27,1.58,1.81,.21,wood)
     for(const k of [-1,1])for(const m of [-1,1])b(x+j*1.4+k*.31,y+2.24+m*.38,z+2.39,.48,.61,.1,m<0?0xff9444:0xffcb69,1)
     b(x+j*1.4,y+1.3,z+2.49,1.98,.18,.56,beam)
     b(x+j*1.4,y+3.14,z+2.5,1.97,.22,.62,beam)
   }
   for(let j=0;j<6;j++){
     const w=6.84-j*1.09
     b(x,y+4.32+j*.44,z,w,.48,5.47,roof[j%2])
     b(x,y+4.52+j*.44,z+2.77,w+.11,.224,.19,j===5?brass:roof[1])
     for(let k of [-1,1])b(x+k*(w/2-.09),y+4.26+j*.44,z+.02,.25,.19,5.48,beam)
   }
   b(x+1.87,y+5.4,z-.74,.93,2.8,1,stone)
   b(x+1.87,y+6.83,z-.74,1.19,.32,1.28,iron)
 }
 for(let j=0;j<19;j++)pine(j*2.63-23,-15+roll()*2,1.5+roll()*1.5)
 for(let j=-3;j<=3;j++)cottage(j*6.47,-9.39+roll(),.45+roll()*1.36,pick([[0x236078,0x34959f],[0xb54938,0xef753d],[0x605078,0x96628c]]))
 for(const d of [-1,1]){
   for(let j=0;j<10;j++)pine(d*(14.7+roll()*3),-10+j*2.22,.76+roll()*.89)
   for(let j=0;j<4;j++)pine(d*(2.3+j*3.6),-5.63+roll(),.77+roll()*.34)
 }
 // Quay walls, staggered paving, flower boxes and a moving water surface.
 b(0,-1.09,0,23.4,2.07,15.94,0x49445b)
 b(0,-.995,5.8,55,.24,31,0x12667e)
 for(let j=0;j<58;j++){
   let x=roll()*40-20,z=roll()*11+6.95
   if(Math.abs(x)<11.8&&z<8)continue
   ripples.push({x,z})
 }
 // Single batch for the small ripples, drifting in phase on the canal.
 const stream=group(scene)
 batch(stream,ripples.map(o=>[o.x,-.852,o.z,.52+roll()*1.25,.026,.082,pick([0x47bdcb,0x388bab,0x74ccc5]),0]),[],false)
 for(let j=-7;j<8;j++)for(let i=-11;i<=11;i++){
   const x=i+(j%2?.21:0)
   const walk=Math.abs(i)<3||j>0&&j<5||Math.abs(i)>6&&Math.abs(i)<10
   const color=j< -1?pick([0x735553,0x6f5355,0x705f5f]):walk?pick([0x998582,0xa39084,0xb29a87,0x9c8c82,0xb29c8b]):pick([0x6f666c,0x696472,0x766973])
   b(x,-.124+roll()*.018,j,.984,.28,.983,color)
   if(roll()>.79)b(x+.17,.031,j-.08,.31,.015,.101,walk?0xd3b599:tile)
 }
 for(let i=-11;i<=11;i++){
   b(i,-.1,7.73,.967,.36,.54,stone)
   b(i,-.36,7.95,.97,.24,.16,iron)
   b(i,-.118,7.98,.94,.13,.14,tile)
 }
 for(const d of [-1,1]){
   for(const j of [.39,6.99]){
     b(0,.052,j,21.83,.054,.193,beam)
     b(0,.086,j,21.83,.04,.075,brass)
   }
   for(let i=1;i<=5;i++){
     const x=d*i*2.13
     b(x,.051,7.25,1.995,.19,.41,wood)
     b(x,.274,7.23,.28,.76,.3,beam)
     b(x,.687,7.23,.39,.13,.41,brass)
     b(x-d*1.05,.436,7.23,2.1,.18,.18,oak)
   }
   for(let i=0;i<3;i++){
     const x=d*(5.5+i*2.12)
     b(x,.26,6.675,2.01,.397,.76,oak)
     for(let j=0;j<9;j++){
       const px=x+roll()*1.76-.88,pz=6.66+roll()*.5-.25
       b(px,.46,pz,.31,.25+roll()*.41,.329,pick([0x1d615b,0x66a550,0x4c843a]))
       b(px,.76+roll()*.115,pz,.181,.19,.17,pick([0xff8445,0xf44c64,0xf8b943,0xffe1ad,0x9d6eff]))
     }
   }
   for(const z of [1,5.86]){
     b(11*d,1.42,z,.28,3.18,.28,wood)
     b(10.7*d,2.91,z,1.17,.17,.23,beam)
     b(11*d,3.1,z,.369,.213,.365,gold)
     lantern(10.31*d,2.52,z,3.41)
   }
   for(let i=0;i<3;i++){
     b(d*(12.5+i*1.54),-.32,3,1.56,1,7.42,wood)
     for(let j=-3;j<=3;j++)b(d*(12.5+i*1.54),.2,3+j,1.5,.14,.958,pick([oak,wood,0xb0713c]))
   }
 }
 // Gilded compass set into the stone of the square.
 for(let j=0;j<4;j++){
   const a=j*Math.PI*.5
   b(Math.cos(a+.7854)*1.782,.071,3+Math.sin(a+.7854)*1.782,3.57,.042,.19,brass,0,0,0,-a+.7854)
   b(Math.cos(a)*1.31,.109,3+Math.sin(a)*1.31,1.28,.05,.28,0x8a4c35,0,0,0,-a)
   b(Math.cos(a)*1.55,.133,3+Math.sin(a)*1.55,.49,.041,.22,gold,0,0,0,-a)
 }
 for(let j=0;j<3;j++)b(0,.078+j*.022,3,1.35-.406*j,.044,1.35-.406*j,[0x473849,brass,0x269fad][j],0,0,0,.7854)
 // Waterwheel, horizontal axle and brass hubs.
 const wheel=group(scene,-12.71,1.33,-.59)
 const parts=[[0,0,0,.59,.59,2.7,brass,0]]
 for(let i=0;i<16;i++){
   const a=i*Math.PI/8,c=Math.cos(a),s=Math.sin(a)
   for(const k of [-1,1])parts.push([1.891*c,1.891*s,k*.544,.21,.77,.22,wood,0,a])
   parts.push([2*c,2*s,0,.38,.128,1.32,oak,0,a])
   if(i%2===0)parts.push([c,s,0,2,.165,.34,beam,0,a])
 }
 batch(wheel,parts)
 // The bell arch frames the ascent to the railway.
 for(const d of [-1,1]){
   b(d*1.56,2.08,-5.44,.357,5.79,.367,wood)
   for(let i=0;i<7;i++){
     const x=d*(1.89+i*1.52)
     const y=5.37-Math.sin(i/6*Math.PI)*.85
     b(x,y,-4.98,1.68,.068,.09,beam,0,-d*.421*Math.cos(i/6*Math.PI))
     b(x,y-.28,-4.98,.512,.608,.063,i%2?0xf38a36:0x32989a)
     b(x,y-.599,-4.98,.378,.178,.068,gold)
   }
 }
 b(0,5.4,-5.44,4.01,.37,.59,wood)
 b(0,5.61,-5.44,4.46,.18,.73,brass)
 lantern(0,4.8,-5.48)
 const counters=stands.map(({key,x,z})=>{
   const root=group(scene,x,0,z-2.63)
   lamps.push([x,1.54,z-1.22,key==='smith'?0xff7129:key==='enchant'?0xce75ff:key==='jobs'?0x98f7ae:0x56dbfa,4.15,6.19])
   return villageCounter(root,key,api)
 })
 // Each of the five recovered seals lights its own cut stone on the
 // riverside balustrade. The station progresses independently of the mine.
 const emblems=[]
 for(let i=0;i<5;i++){
   const x=(i-2)*1.03
   const tint=[0x49f7fa,0xa8f977,0xff9244,0xcf96ff,0xffdf45][i]
   b(x,.524,7.18,.52,.52,.213,brass,0,.7854)
   b(x,.524,7.31,.416,.416,.124,iron,0,.7854)
   b(x,.524,7.381,.26,.26,.094,0x50546a,0,.7854)
   const gem=group(scene,x,.524,7.392)
   batch(gem,[[0,0,0,.31,.31,.124,tint,1,.7854],[.038,.064,.082,.073,.073,.071,white,1,.7854]])
   halo(gem,0,0,.097,tint,1.53,.68)
   emblems.push(gem)
 }
 const coach=group(scene,-14.26,.32,3.74)
 const cabin=[[0,.41,0,2.92,.5,1.49,0x4c3135,0],[-.73,1.04,0,1.16,1.13,1.33,0xab4430,0],
    [-.73,1.9,0,1.47,.18,1.59,0x30465e,0],[.58,1,0,1.47,.79,1.17,0x227373,0],
    [.92,1.64,0,.33,.59,.33,iron,0],[.92,1.99,0,.543,.18,.54,brass,0],[1.42,1.04,0,.17,.42,.43,gold,1]]
 for(const side of [-1,1]){
    cabin.push([-.74,1.433,.673*side,.73,.51,.11,light,1],[-.74,1.433,.712*side,.093,.54,.12,wood,0])
    for(let i=-1;i<=1;i++){
      cabin.push([i*.93,.31,side*.74,.557,.557,.144,iron,0,.785],[i*.93,.31,side*.83,.268,.268,.052,brass,0,.785])
    }
    b(-13.01,.295,3.74+.69*side,3.91,.13,.094,iron)
 }
 batch(coach,cabin)
 batch(scene,blocks,lamps)
 return {lamps,record(crowns,lines){
   for(let i=0;i<5;i++)emblems[i].visible=!!(crowns&(1<<i))
   coach.visible=!!(lines&1)
 },draw(time,selected){
   coach.position.x=-13.24+Math.sin(time*.51)*.36
   for(let i=0;i<counters.length;i++)counters[i](time,i===selected)
   wheel.rotation.z=time*.31
   stream.position.x=Math.sin(time*.76)*.43
 }}
}
