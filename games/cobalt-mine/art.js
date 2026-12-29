import {rng,floorAt,cartX,cacheX,cacheZ} from './map.js'
import {dress} from './geology.js'
import {strata,dressLevel} from './floor-view.js'
import {dressLandmark,landmarkName} from './landmarks.js'
// [x,y,z, width,height,depth, sRGB, self-lit, roll, pitch, yaw] shared with Blender.
function builder(){
  const blocks=[]
  const b=(x,y,z,w,h,d,c,l=0,r=0,p=0,a=0)=>blocks.push([x,y,z,w,h,d,c,l,r,p,a])
  return {blocks,b}
}
const iron=0x374056,black=0x172132,gold=0xefac4c,bronze=0x945830,light=0xffeb9a,ice=0x56f6ff,oak=0x804735
export function roomArt(m,t){
 const {blocks,b}=builder(),rnd=rng(m.seed+t.id*8191),pick=A=>A[Math.floor(rnd()*A.length)],lights=[]
 const fire=t.theme==='magma',moss=t.theme==='moss',amber=t.theme==='amber'
 const landmark=m.armoryEra&&landmarkName(m,t)
 const palette=strata[m.floor-1]
 const stones=palette?.rocks??(fire?[0x674550,0x493449,0x583e4b,0x81564d]:moss?[0x426268,0x466264,0x546e6b,0x385157]:[0x445471,0x536682,0x4d617d,0x435774,0x566582])
 const edge=palette?.edge??[0x26314a,0x283859,0x303d5a,0x19283e]
 const crystal=palette?.gem??(fire?[0xb7362f,0xff7025,0xffdc63]:amber?[0xb95326,0xff9c29,0xffef84]:moss?[0x087368,0x2cd98e,0xacff99]:[0x14549d,0x0cbdeb,0x92ffff])
 const aura=(x,y,z,color,size,strength)=>lights.push([x,y,z,color,size,strength])
 function shard(x,y,z,s,tilt){
   b(x,y+s*.32,z,s*.26,s*.68,s*.29,crystal[0],0,tilt)
   b(x-Math.sin(tilt)*s*.3,y+s*.67,z,s*.24,s*.54,s*.245,crystal[1],1,tilt)
   b(x-Math.sin(tilt)*s*.45,y+s*.94,z,s*.16,s*.16,s*.17,crystal[2],1,tilt)
   b(x-Math.sin(tilt)*s*.47,y+s*1.035,z,s*.085,s*.075,s*.09,crystal[2],1,tilt)
 }
 function cluster(x,y,z,k){
   shard(x,y,z,k,.12);shard(x+.32*k,y,z+.12*k,k*.72,-.4);shard(x-.23*k,y,z+.28*k,k*.48,.55)
   aura(x,y+k*.7,z,crystal[1],k*3.6,3.8)
 }
 function bush(x,y,z,size){
    for(let i=0;i<6;i++){
      let h=(.2+rnd()*.55)*size
      b(x+(rnd()-.5)*size,y+h/2,z+(rnd()-.5)*size,.13*size,h,.14*size,pick([0x2a6963,0x408276,0x6b9e6b,0x7aba70]),0,rnd()-.5)
    }
 }
 function crate(x,y,z,k){
   b(x,y+k*.5,z,k,k,k,pick([0x995638,0x754132,0x995940]))
   for(let side of [-1,1]){
    b(x+side*k*.41,y+k*.52,z,.115*k,k*1.05,k*1.04,bronze)
    b(x,y+k*(.5+.4*side),z,1.05*k,.1*k,1.05*k,0xc58449)
    b(x+k*.52,y+k*.5,z+side*k*.4,.08*k,k,.12*k,oak)
   }
   b(x,y+.5*k,z+.52*k,.14*k,k*1.17,.05*k,0xd28d51,0,.73)
 }
 function lantern(x,y,z,k=1){
   b(x,y,z,k*.42,k*.62,k*.42,0xffad32,1)
   b(x,y,z+.22*k,k*.22,k*.42,.02,0xfff8b2,1)
   for(const d of [-1,1]){
     b(x,y+d*k*.35,z,k*.58,.1*k,k*.58,iron)
     b(x+d*.21*k,y,z+.21*k,.06*k,.67*k,.06*k,bronze)
   }
   b(x,y+k*.45,z,k*.34,.12*k,k*.34,gold)
   aura(x,y,z,0xff9232,6*k,5)
 }
 function pier(x,z,h){
   b(x,h/2,z,1.02,h,1.02,oak)
   for(const a of [-1,1])b(x+a*.38,h*.5,z+.515,.11,h,.05,0xaa6339)
   for(let y of [.32,h-.28]){
     b(x,y,z,1.34,.4,1.34,iron)
     b(x,y+.24,z,1.38,.07,1.38,bronze)
     b(x,y,z+.71,.18,.18,.06,gold)
   }
 }
 // Broken perimeter and vertical basalt columns. The camera can see under the bridges.
 for(let i=-16;i<16;i++)for(let j=-16;j<16;j++){
   let x=i+.5,z=j+.5,ax=Math.abs(x),az=Math.abs(z)
   if(!floorAt(m,x+t.x,z+t.z)){
     if(Math.max(ax,az)<15&&rnd()<.128){
       const start=blocks.length
       let deep=1.8+rnd()*4
       b(x,-deep-2,z,.78+rnd(),4,1.2,pick(edge))
       if(rnd()<.17)shard(x,-deep,z,1.2+rnd(),.25)
       // Clear the hanging bay without advancing the terrain RNG differently.
       if(landmark&&x>-10&&x<-1&&z>12)blocks.length=start
     }
     continue
   }
   if(Math.max(ax,az)>=12){
     let vertical=az>ax
     if((vertical?i:j)===-2){
       b(vertical?0:x,-.15,vertical?z:0,vertical?4.25:.94,.3,vertical?.94:4.25,pick([0x8c573d,0x775143,0xa86947]))
       for(let d of [-1,1]){
        b(vertical?d*1.46:x,-.41,vertical?z:d*1.46,vertical?.3:1,.44,vertical?1:.3,iron)
        b(vertical?d*1.64:x,.04,vertical?z:d*1.64,.14,.08,.15,gold)
       }
     }
     continue
   }
   let rim=ax>=11||az>=11||ax+az>(t.rim??21)-2,flank=(ax<2||az<2)
   let h=rim&&!flank?.16+rnd()*.25:rnd()*.044
   let c=pick(stones)
   if(rim&&!flank)c=pick(edge)
   if(!rim&&rnd()<.09)c=moss?0x508066:fire?0x9a4b37:0x386066
   b(x,h-.245,z,.986,.49,.986,c)
   if(rim){
     const depth=2+rnd()*4
     b(x,-.4-depth*.5,z,.98,depth,.98,pick(edge))
     if(rnd()<.38)b(x,-1.15,z,1.07,.16,1.07,crystal[0])
   }
   if(rnd()<.21&&!flank)b(x+rnd()*.5-.25,h+.012,z,.12+rnd()*.45,.026,.12,pick(stones))
   if(!flank&&rnd()<.045)b(x,h+.09,z,.3,.2,.27,pick(edge),0,0,0,rnd())
   if((rim||ax+az>11)&&!fire&&rnd()<(moss?.19:.065))bush(x,h,z,.5+rnd()*.75)
 }
 // Embedded copper tramway.
 for(let n=-10;n<11;n++){
   const x=n+.5
   if(n%2===0)b(x,.066,-3,.32,.11,2.33,oak)
   for(const z of [-3.79,-2.21]){
     b(x,.16,z,1,.12,.14,0x9e8d75)
     if(n%2===0)b(x,.24,z,.19,.065,.22,0x5a4a45)
   }
 }
 for(let o of m.rocks.filter(o=>o.room===t.id)){
   let x=o.x-t.x,z=o.z-t.z
   const h=z<0?2.7+rnd()*1.95:1.05+rnd()
   for(let j=0;j<11;j++){
     const s=.6+rnd()*1.1,y=h*rnd()
     b(x+(rnd()-.5)*o.r*1.18,y*.48,z+(rnd()-.5)*o.r*1.18,s,y+.3,s*.9,pick(edge))
   }
   b(x,h*.47,z,o.r,h,o.r,pick(stones))
   cluster(x,h*.90,z,h*.57+.7)
   if(!fire)bush(x+1,0,z,1.44)
 }
 // Gatehouse, stepped lintel and hanging lamps.
 for(const sign of [-1,1]){
   pier(sign*2.83,-10.9,4.64)
   b(sign*2.83,4.08,-10.9,.48,2.5,.5,bronze,0,-sign*.75)
   lantern(sign*2.8,2.73,-10.09,1.24)
   b(sign*2.82,3.55,-10.35,.18,.14,1.6,iron)
   b(sign*2.8,3.34,-10.09,.09,.46,.09,iron)
   for(let n=0;n<6;n++){
     let k=.46+n*.12
     b(sign*(4+n*.76),k,-11.54,.78,2*k,1.2,pick(stones))
   }
   for(let z of [-5,5]){
     let x=sign*10.53
     pier(x,z,z<0?2.92:1.7)
     lantern(x,z<0?3.45:2.25,z,1.21)
   }
   b(sign*2.4,.38,10.94,.69,.76,.75,iron)
   b(sign*2.4,.86,10.94,.77,.22,.82,bronze)
   for(let j=0;j<3;j++)crate(sign*(7.7+j*.97),0,sign===1?-5.57:4.5,.94)
 }
 b(0,4.65,-10.9,8.12,.64,1.25,oak)
 b(0,5.07,-10.9,7.11,.22,1.1,bronze)
 b(0,4.65,-10.15,1.34,1.34,.26,iron,0,.785)
 b(0,4.65,-9.98,.78,.78,.16,gold,0,.785)
 b(0,4.65,-9.86,.44,.44,.16,crystal[2],1,.785)
 for(let side of [-1,1]){
   for(let n=0;n<10;n++){
     let a=n%2===0
     b(side*4.75,4.21-n*.34,-10,a?.27:.09,.46,.14,iron)
   }
   lantern(side*4.75,.77,-10)
 }
 // Cart, ore bedding and bumper.
 b(cartX,.74,-3,2.08,.79,1.55,iron)
 for(let z of [-3.8,-2.2]){
  for(let x of [cartX-.65,cartX+.65])b(x,.35,z,.51,.52,.21,black)
  b(cartX,1.18,z,2.22,.19,.15,bronze)
 }
 for(let i=0;i<8;i++)b(cartX-.65+rnd()*1.3,1.18+rnd()*.2,-3.4+rnd()*.8,.4,.42,.42,crystal[i%3],i%2,0,.23,rnd())
 aura(cartX,1.54,-3,crystal[1],4,2.4)
 crate(cacheX,0,cacheZ,1.24);crate(cacheX+1.2,0,cacheZ+.24,1);lantern(cacheX,1.74,cacheZ)
 if(t.kind==='home'){
   crate(-5,0,3.35,1.22);crate(-6.2,0,3.49,1);lantern(-5,1.85,3.35,1.25)
   const gem=t.hangingGem
   cluster(gem?gem.x-t.x:-6.5,0,gem?gem.z-t.z:2.2,1.6)
 }
 if(t.kind==='boss'){
   for(let i=0;i<40;i++){
     const a=i*Math.PI/20,x=Math.sin(a)*5.6,z=Math.cos(a)*5.6
     // Flush metalwork follows the room lighting. Keep combat colours for
     // the keeper's wind-up and for persistent hazards with real collision.
     if(m.threat){
       b(x,.061,z,.885,.037,.139,iron,0,0,0,a)
       if(i%5===0)b(x,.084,z,.26,.044,.26,bronze,0,0,0,a+Math.PI/4)
     }else b(x,.066,z,.68,.04,.26,palette?.gem[1]??0xff6724,1,0,0,a)
   }
 }
 dress(m,t,b,aura)
 if(m.stairs)dressLevel(m,t,blocks,lights,b,aura)
 if(landmark)dressLandmark(m,t,b,aura)
 return {blocks,lights}
}
export function chestArt(open=false,royal=false){
 const {blocks,b}=builder(),band=royal?0xffad33:0xe89942,body=royal?0x88224d:0x80432b
 b(0,.47,0,1.62,.76,1.13,body)
 b(0,.83,0,1.46,.09,1.04,light,1)
 b(0,open?1.23:1.03,open?-.51:0,1.66,open?.85:.38,open?.31:1.14,body)
 for(const sx of [-1,1]){
   b(sx*.61,.48,0,.15,.82,1.17,band)
   b(sx*.61,open?1.23:1.04,open?-.51:0,.15,open?.91:.44,open?.38:1.19,band)
 }
 b(0,.21,0,1.7,.14,1.16,bronze);b(0,.79,.59,.37,.4,.1,band)
 b(0,.79,.66,.16,.16,.05,open?iron:light,open?0:1,Math.PI/4)
 return blocks
}
export function gateArt(on){
 const {blocks,b}=builder(),c=on?ice:0x275686
 for(let i=0;i<24;i++){
   let a=Math.PI*i/12
   b(Math.sin(a)*1.61,.105,Math.cos(a)*1.61,.394,.12,.18,c,on?1:0,0,0,a)
 }
 for(let d of [-1,1]){
   b(1.87*d,1.48,-.98,.71,2.96,.78,iron)
   b(1.87*d,1.48,-.56,.23,2.44,.1,c,on?1:0)
   for(const y of [.38,2.61])b(1.87*d,y,-.98,.92,.32,.94,bronze)
   b(1.87*d,3.07,-.98,.5,.55,.52,c,on?1:0)
   b(1.34*d,3,-.98,.64,.57,.62,iron)
 }
 b(0,3.42,-.98,2.76,.42,.72,iron)
 b(0,3.38,-.51,.78,.78,.2,c,on?1:0,.785)
 return blocks
}
