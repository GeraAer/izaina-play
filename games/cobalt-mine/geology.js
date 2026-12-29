// Every mark is part of the shared scene. No texture or terrain files are read.
import {rng} from './map.js'
const wood=0x805039,copper=0xb36a38,brass=0xf0b252,iron=0x2d3e52,dark=0x1b2438,stone=0x4a5970
export function dress(m,t,b,aura){
 const random=rng(m.seed^((t.id+1)*63809)),pick=a=>a[Math.floor(random()*a.length)]
 const lava=t.theme==='magma',hot=t.theme==='amber'||lava,leaf=t.theme==='moss'
 const color=leaf?0x7ae593:hot?0xff913d:0x22d4eb,lamp=hot?0xffd469:0xabffff
 const rivet=(x,y,z,s=.09)=>b(x,y,z,s,s,.055,brass)
 function border(x,z,side){
  for(let i=0;i<4;i++){
   const k=i*.18-.28
   b(x+k,yBase+.01,z,.11,.08,.31,i%2?dark:copper,0,-.05,.04,-.42)
  }
  b(x,.12,z+.24*side,1,.085,.095,iron)
 }
 const yBase=.108
 for(let x of [-3.6,3.6])for(let side of [-1,1])border(x,side*10.32,side)
 // Mitred corners of the transport turntable.
 const turn=t.kind==='boss'?4.02:2.43
 for(let i=0;i<24;i++){
   const a=i*Math.PI/12,dx=Math.cos(a),dz=Math.sin(a)
   if(Math.abs(turn*dz+3)<.94)continue
   b(turn*dx,.067,turn*dz,.126,.048,turn*.255,iron,0,0,0,-a)
   b((turn-.11)*dx,.079,(turn-.11)*dz,.065,.031,turn*.189,i%3===0?brass:copper,0,0,0,-a)
   if(!(i%3))b((turn+.12)*dx,.087,(turn+.12)*dz,.131,.126,.13,0xa39679,0,0,0,-a)
 }
 // Broken floor plates, brass floor fasteners, hairline fracture patterns.
 for(let i=0;i<60;i++){
    let x=Math.floor(random()*20)-9.5,z=Math.floor(random()*20)-9.5
    if(Math.abs(z+3)<1||Math.abs(x)<1.7||Math.abs(z)<1.6)continue
    let c=pick([0x273549,0x384560,0x465878]),n=Math.floor(1+random()*3)
    for(let j=0;j<n;j++){
      b(x-.23+j*.14,.054,z+.11-j*.13,.23,.014,.045,c,0,0,0,.07)
      b(x-.13+j*.14,.054,z+.055-j*.13,.047,.014,.13,c)
    }
    if(i%4===0)b(x+.31,.055,z-.31,.1,.025,.093,copper)
 }
 // Planked supports and cleats on the suspended bridge approaches.
 for(let id of t.links){
   const target=m.rooms[id],dx=(target.x-t.x)/32,dz=(target.z-t.z)/32
   for(let sign of [-1,1]){
    for(let k of [12.15,14.76]){
     let x=k*dx+sign*dz*2.01,z=k*dz-sign*dx*2.01
     b(x,-.02,z,.32,1.27,.32,wood)
     b(x,.55,z,.36,.18,.36,iron)
     b(x,.68,z,.28,.1,.28,color,1)
     b(x,-.38,z,.41,.17,.41,copper)
    }
    for(let k=0;k<7;k++){
      const s=12.28+k*.42
      b(s*dx+sign*dz*2.04,.39-.073*Math.sin(k*Math.PI/6),s*dz-sign*dx*2.04,dx?.49:.08,.085,dx?.08:.49,0x94623b)
    }
   }
   for(let k=0;k<4;k++){
     let j=k+12.51
     for(let sign of [-1,1])b(j*dx+sign*dz*1.1,.02,j*dz-sign*dx*1.1,dx?.09:.14,.067,dx?.14:.09,iron)
   }
 }
 function barrel(x,z,k){
   const y=.62*k
   b(x,y,z,.91*k,1.21*k,.91*k,wood)
   b(x,y,z,.995*k,.83*k,.99*k,0x976341)
   for(let yy of [.19,.92])b(x,yy*k,z,1.02*k,.13*k,1.02*k,iron)
   b(x,1.234*k,z,.79*k,.04*k,.8*k,0x644237)
   b(x+.19*k,1.282*k,z-.15*k,.17*k,.08*k,.14*k,copper)
 }
 function cog(x,y,z,r){
   const n=12
   for(let j=0;j<n;j++){
     const a=j*Math.PI*2/n,dx=Math.cos(a),dy=Math.sin(a)
     b(x+r*dx,y+r*dy,z,r*.22,r*.56,.24,bronze,0,a)
     b(x+1.18*r*dx,y+1.18*r*dy,z,r*.24,r*.21,.21,copper,0,a)
     if(j%3===0)b(x+.48*r*dx,y+.48*r*dy,z,r*.98,r*.13,.19,iron,0,a)
   }
   b(x,y,z,r*.51,r*.51,.37,iron,0,.7854)
   b(x,y,z+.21,r*.29,r*.29,.19,brass)
 }
 const bronze=0x744532
 function banner(x,y,z){
   const tone=lava?0x8f2534:leaf?0x23564b:hot?0x843735:0x154a66
   b(x,y,z,1.3,2.17,.105,tone)
   b(x,y+1.11,z,1.73,.15,.22,copper)
   for(let i of [-1,1]){
      b(x+.53*i,y-.11,z+.08,.054,1.98,.035,brass)
      b(x+.232*i,y-.6,z+.084,.062,.71,.046,brass,0,-i*.82)
      rivet(x+.72*i,y+1.12,z+.123,.15)
   }
   b(x,y-.62,z,.68,1.03,.105,tone)
   b(x,y+.16,z+.13,.5,.5,.066,brass,0,.785)
   b(x,y+.16,z+.17,.31,.31,.066,color,1,.785)
 }
 // The northern wall changes silhouette by room function.
 if(t.kind==='boss'||t.kind==='elite'){
   for(let side of [-1,1]){
    let x=side*6.25
    b(x,1.96,-11,1.8,3.95,1.06,iron)
    b(x,4.1,-11,2.05,.42,1.48,stone)
    b(x,4.43,-11,1.57,.31,1.03,copper)
    b(x,4.66,-11,1.02,.18,.71,color,1)
    banner(x,2.47,-10.39)
    aura(x,2.8,-10.1,color,4,2.1)
   }
 }else if(t.title==='水泵站'||t.title==='旧绞盘'||t.kind==='home'){
   for(let side of [-1,1]){
     const x=side*6.7
     b(x,1.76,-11.73,.81,3.52,.76,iron)
     b(x,3.62,-11.73,3,.49,.93,wood)
     for(let q of [.34,3.07])b(x,q,-11.73,1,.32,1,copper)
     for(let q of [-1,1])b(x+q*.69,3.16,-11.62,.27,1.82,.32,bronze,0,-q*.78)
     cog(x,2.04,-11.09,1.2)
     for(let k=0;k<10;k++){
       const y=3.25-k*.32
       b(x+side*1.19,y,-10.82,k%2?.1:.2,.36,.13,iron)
     }
   }
 }else{
   for(let side of [-1,1]){
     const x=side*5.9
     for(let j=0;j<5;j++){
       b(x+side*j*.64,1.2,-11,.6,2.4,1,stone)
       b(x+side*j*.64,2.6,-11,.63,.43,1.1,iron)
     }
     for(let j of [0,1])b(x+side*1.1,1.05+j*.72,-10.35,3,.41,.5,copper)
     for(let j of [0,1,2])b(x+side*j*1.04,1.41,-10.29,.17,1.31,.67,iron)
     b(x+.5*side,1.4,-9.98,.41,.44,.18,color,1)
   }
 }
 for(let side of [-1,1]){
   // Occasional bundles of moss, safety rails and fallen masonry along the edges.
   for(let row of [-1,1]){
     for(let i=0;i<4;i++){
       const x=(4.64+i*1.27)*side,z=11.28*row
       if(row===1){
         b(x,.41,z,1.22,.31,.8,pick([0x293549,iron,0x394862]))
         b(x,.64,z,.94,.14,.61,stone)
       }
       for(let n=0;n<(leaf?6:2);n++){
         const h=random()*.97+.2
         b(x+random()-.5,.27-h*.5,z+row*(.6+random()*.3),.16+random()*.29,h,.14,pick(leaf?[0x408256,0x1e6458,0x80a054]:[0x1b3744,0x19364a,0x284b56]))
       }
     }
   }
   // Shaft pipes, wood and brass clamps.
   for(let k=0;k<6;k++){
     const z=-3.5+k*1.42,x=11.57*side
     if(Math.abs(z)<2.8)continue
     b(x,.63,z,.46,.48,1.41,hot?copper:0x346276)
     b(x,.63,z+.53,.59,.59,.13,bronze)
     if(k%2===1)b(x,.98,z+.56,.21,.21,.2,brass)
   }
 }
 barrel(8.2,5.9,1.13);barrel(9.23,5.57,.96)
 const offset=t.kind==='home'?1:0
 for(let j=0;j<3;j++){
   let x=7.2+j*.53,z=-4.98-offset
   b(x,1.17,z,.26,.21,.32,j===1?brass:iron,0,0,.2,j*.51)
 }
 // Quartz splinters, ore flecks and mushroom colonies on the rocky plinths.
 for(const o of m.rocks.filter(o=>o.room===t.id)){
    const x=o.x-t.x,z=o.z-t.z
    for(let j=0;j<14;j++){
       const angle=random()*Math.PI*2,v=random()*.81+.32
       const dx=x+Math.cos(angle)*(o.r+.29),dz=z+Math.sin(angle)*(o.r+.29)
       if(Math.abs(dx)>10.8||Math.abs(dz)>10.9)continue
       if((leaf||j<4)&&!lava){
          b(dx,.19*v,dz,.12*v,.43*v,.13*v,0xbeb7a0)
          b(dx,.42*v,dz,.42*v,.16*v,.38*v,j%2?0xc94935:0xdd793b)
          b(dx,.54*v,dz,.28*v,.1*v,.28*v,j%2?0xe6623e:0xedaa4e)
          b(dx+.054*v,.612*v,dz-.046*v,.08*v,.04*v,.1*v,0xffe797)
       }else{
          b(dx,.13*v,dz,.29*v,.22*v,.42*v,iron,0,0,0,angle)
          b(dx,.28*v,dz,.13*v,.1*v,.28*v,j%4===1?lamp:color,j%4===1?1:0,0,0,angle)
       }
    }
 }
}
