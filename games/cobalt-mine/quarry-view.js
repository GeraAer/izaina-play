// All dimensions are room-local metres. This runs once per loaded chamber,
// before the existing light map, instancing, shadow and cell culling passes.
const night=0x142039,iron=0x354660,steel=0x839bb5,oak=0x793b2f,
 copper=0xaf6037,brass=0xf2b957,bone=0xffe3af,pearl=0xfff5d6
const schemes=[
 [0x1a4867,0x256982,0x1bbadd,0x8affff],
 [0x184943,0x447364,0x21bd96,0xa0ffb0],
 [0x572f39,0x894835,0xff581d,0xffc854],
 [0x362a58,0x5b4b88,0x9861fa,0xffadff]
]
const both=[-1,1],quarter=Math.PI/4

export function dressQuarry(m,t,blocks,lights){
 const {kind,side,beds}=t.quarry
 const [shade,tile,glow,tip]=schemes[kind]
 const foot=m.rocks[t.id*4+(side===1?3:1)]
 const X=foot.x-t.x,Z=foot.z-t.z
 // Replace the south deposit's cluster after the old dressing pass. The
 // old picker still runs exactly once and leaves the surrounding art intact.
 const site=(x,z)=>Math.abs(x-X)<2.12&&z>6.27&&z<10.63
 const local=beds.map(a=>({...a,x:a.x-t.x,z:a.z-t.z}))
 let n=0
 for(const a of blocks){
   const [x,y,z,w,h]=a
   const bed=local.find(q=>Math.abs(x-q.x)<q.w&&Math.abs(z-q.z)<q.d)
   const paving=w===.986&&h===.49
   if(!paving&&site(x,z)&&y>.04)continue
   if(bed?.low&&(paving||y<.41&&y>-.4&&w<=1&&h<=.5))continue
   // Follow the quarry's working lanes with broad bands of different
   // paving. Keep the old stone heights, bevels and mineral variation.
   if(paving){
     const u=Math.abs(x),v=Math.abs(z)
     const band=[Math.hypot(u,v),v,u,Math.abs(x+z)*.707][kind]
     if(band>3&&band<7)a[6]=(Math.floor(u+v)%3)?tile:shade
     if(Math.abs(band-7)<.52||Math.abs(band-3)<.52)a[6]=copper
   }
   blocks[n++]=a
 }
 blocks.length=n
 const b=(x,y,z,w,h,d,c,l=0,r=0,p=0,a=0)=>blocks.push([x,y,z,w,h,d,c,l,r,p,a])
 // Reuse the original crystal's light slot for the new machine.
 const lamp=lights.find(a=>site(a[0],a[2]))
 if(lamp)lamp.splice(0,6,X+.53,2.15,Z+.72,glow,5.76,4.38)
 for(const q of local){
   const {x,z,w,d,low}=q
   const wide=w>d,L=Math.max(w,d),W=Math.min(w,d)
   function slab(u,y,v,len,h,depth,c,l=0){
     if(wide)b(x+u,y,z+v,len,h,depth,c,l)
     else b(x+v,y,z+u,depth,h,len,c,l)
   }
   if(low){
     // Open, recessed sluice. Slivers of light under the coping and the
     // reflection broken up by baffles give depth without overlay planes.
     slab(0,-.64,0,L*2,.19,W*2,shade)
     slab(0,-.525,0,L*2-.13,.025,W*1.82,glow,1)
     for(const j of both){
       slab(0,-.18,j*(W-.096),2*L,.64,.194,iron)
       slab(j*(L-.096),-.18,0,.193,.64,2*W-.386,iron)
       slab(0,.172,j*(W-.096),2*L+.05,.071,.16,copper)
       slab(0,-.31,j*(W-.234),2*L-.21,.076,.11,tip,1)
     }
     for(let k=0;k<2*L;k++){
       const u=k-L+.5
       slab(u,-.43,0,.15,.23,W*2-.31,shade)
       slab(u+.21,-.403,.12*(k%3-1),.105,.074,W*.69,tip,1)
       for(const j of both)slab(u,.217,j*(W-.1),.16,.086,.197,brass)
     }
   }else{
     slab(0,.23,0,2*L,.46,2*W,night)
     slab(0,.51,0,2*L,.113,2*W,copper)
     for(let i=0;i<5;i++){
       const u=(i-2)*L*.4,h=.68+(i%2)*.29
       slab(u,.53+h*.5,0,L*.4-.024,h,2*W-.096,shade)
       slab(u,.52+h,0,L*.4,.12,2*W,steel)
       slab(u,.88,W-.03,L*.24,.29,.07,night)
       slab(u,.88,W+.015,L*.16,.12,.054,glow,1)
     }
   }
 }

 // A low round stone pedestal faced with brass. Orient the front panel
 // towards the player so the relief stays legible from the approach.
 const yaw=.646,c=Math.cos(yaw),s=Math.sin(yaw)
 function box(u,y,f,w,h,d,col,lit=0,a=0){
   b(X+c*u+s*f,y,Z-s*u+c*f,w,h,d,col,lit,a,0,yaw)
 }
 function rim(x,y,f,r,w,depth,color,lit=0,count=12){
   for(let j=0;j<count;j++){
     const a=j*Math.PI*2/count
     box(x+r*Math.cos(a),y+r*Math.sin(a),f,w,(r+w*.45)*2*Math.tan(Math.PI/count),depth,color,lit,a)
   }
 }
 function rod(x,y,X,Y,f,w,d,color,lit=0){
   box((x+X)/2,(y+Y)/2,f,Math.hypot(X-x,Y-y)+.04,w,d,color,lit,Math.atan2(Y-y,X-x))
 }
 for(let j=0;j<12;j++){
   const a=j*Math.PI/6,x=X+Math.sin(a)*1.45,z=Z+Math.cos(a)*1.45
   b(x,.27,z,.911,.62,.64,j%2?iron:shade,0,0,0,a)
   b(x,.61,z,.921,.107,.69,j%3?copper:brass,0,0,0,a)
   if(j%2)b(x+.343*Math.sin(a),.32,z+.343*Math.cos(a),.35,.16,.072,glow,1,0,0,a)
 }
 box(0,.34,0,2.21,.66,2.21,night)
 box(0,.71,0,2.81,.17,1.89,steel)
 ;[whale,wheel,kiln,loom][kind]({box,rim,rod,shade,tile,glow,tip})
}

// A riveted whale-shaped bathyscaphe with a bent lantern arm and split tail.
function whale({box,rod,rim,shade,tile,glow,tip}){
 for(const j of both){
   box(j*.94,1.5,-.26,.28,1.52,.41,copper,0,-j*.27)
   box(j*.84,1.01,-.27,.49,.24,.64,brass)
 }
 box(.09,2.14,0,2.87,1.41,1.36,shade)
 box(.28,2.01,.04,2.69,1.16,1.5,tile)
 box(.33,1.51,.05,2.54,.49,1.41,bone)
 box(.64,1.34,.04,1.88,.34,1.19,bone)
 box(.36,2.92,-.06,2.15,.41,1.14,0x338eb0)
 box(.33,3.2,0,1.43,.17,.78,copper)
 box(1.59,2.13,0,.46,.94,1.21,tile)
 box(1.18,1.78,.72,1.08,.103,.137,night)
 for(let j=0;j<6;j++)box(.27+j*.23,1.47,.76,.073,.26,.05,copper)
 rim(.76,2.32,.79,.388,.139,.174,brass)
 box(.76,2.32,.81,.518,.518,.13,glow,1,quarter)
 box(.89,2.35,.907,.171,.171,.084,pearl,1)
 rod(-1.04,2.1,-1.83,2.42,0,.62,.95,tile)
 for(const j of both){
   rod(-1.83,2.42,-2.25,2.55+j*.63,0,.38,.72,shade)
   rod(-2.23,2.54+j*.56,-2.38,2.59+j*.89,0,.216,.51,glow,1)
   box(-.62,1.73,j*.84,1.12,.46,.39,shade,0,.53)
   box(-.75,1.55,j*1.049,.75,.087,.123,glow,1,.53)
 }
 rod(.05,3.28,.05,3.92,0,.15,.163,iron)
 rod(.05,3.89,.62,4.24,0,.17,.168,copper)
 rod(.58,4.23,1.58,4.23,0,.146,.174,brass)
 box(1.51,3.95,0,.082,.61,.089,iron)
 box(1.51,3.55,0,.43,.43,.43,tip,1,quarter)
 for(let j=0;j<3;j++)box(-.86-j*.267,3.14+j*.38,.18,.18+j*.04,.18+j*.04,.21,glow,1,quarter)
}

// The water wheel's copper buckets catch a broken jade cascade.
function wheel({box,rod,rim,shade,tile,glow,tip}){
 for(const j of both){
   box(j*1.21,2.24,-.68,.36,3.05,.37,oak)
   rod(j*1.49,.92,0,2.46,.57,.246,.181,copper)
   box(j*1.2,3.63,-.66,.51,.27,.51,brass)
 }
 box(0,3.97,-.65,3.56,.39,.89,shade)
 box(0,4.19,-.65,3.57,.09,.92,glow,1)
 rim(0,2.31,0,1.53,.22,.67,copper,0,16)
 rim(0,2.31,.368,1.41,.116,.122,brass,0,16)
 for(let i=0;i<16;i++){
   const a=i*Math.PI/8,x=Math.cos(a),y=Math.sin(a)
   if(i%2)rod(0,2.31,x*1.45,2.31+y*1.45,0,.18,.31,oak)
   box(1.72*x,2.31+1.72*y,0,.44,.18,.95,tile,0,a-.23)
   box(1.68*x,2.31+1.68*y,.51,.32,.097,.074,tip,1,a-.23)
 }
 box(0,2.31,.36,.81,.81,.96,iron,0,quarter)
 box(0,2.31,.87,.6,.6,.18,brass,0,quarter)
 box(0,2.31,.99,.33,.33,.09,tip,1,quarter)
 for(let i=0;i<5;i++){
   const x=-1.82+.132*i,h=2.1+Math.sin(i*4.3)*.85
   box(x,4.12-h/2,.02,.138,h,.51,i%2?glow:0x189cab,1)
   box(x,4-h,.31,.11,.29,.124,tip,1,quarter)
 }
 for(let i=0;i<7;i++){
   const x=.16+.285*i,y=4.15+.42*Math.sin(i*.63)
   box(x,y,-.41,.47,.244,.37,i%2?0x2f9d62:0x96bd4d,0,.71-.236*i)
   box(x,y-.23,-.19,.123,.53,.156,i%3?tile:tip,i%3?0:1,.35)
 }
}

// A twin-draught furnace, its sliding fire grate framed by a bull's muzzle.
function kiln({box,rod,shade,tile,glow,tip}){
 box(0,1.72,-.13,2.74,1.97,1.34,shade)
 box(0,2.76,-.13,2.93,.22,1.58,copper)
 box(0,1.71,.56,2.33,1.37,.23,night)
 box(0,1.53,.68,1.87,1.04,.12,glow,1)
 for(let i=-3;i<=3;i++){
   box(.25*i,1.29,.76,.16,.26+.24*Math.cos(i*2.97),.08,tip,1)
   box(.252*i,1.54,.84,.086,1.14,.14,iron)
 }
 for(const j of both){
   const x=j*.72
   box(x,3.44,-.44,.72,1.42,.78,iron)
   for(const y of [3.18,3.93])box(x,y,-.44,.8,.14,.86,copper)
   for(let i=0;i<3;i++){
     box(x+.12*Math.sin(i*3+j),4.2+.33*i,-.39,.25-i*.06,.29,.23,i%2?glow:tip,1,.52)
   }
   rod(j*1.06,2.55,j*1.81,3.09,.27,.45,.73,bone)
   rod(j*1.78,3.01,j*1.96,3.82,.27,.31,.49,pearl)
   box(j*1.5,2.86,.27,.18,.56,.79,brass,0,j*.56)
   box(j*.69,2.56,.63,1.39,.94,.78,tile)
   box(j*.71,2.51,1.052,.77,.37,.127,night,0,j*.37)
   box(j*.71,2.51,1.142,.52,.163,.082,tip,1,j*.37)
   box(j*.68,2.86,1.02,1.41,.24,.31,brass,0,j*.37)
   box(j*.37,2.07,1.04,.72,.52,.64,copper)
   box(j*.4,2.11,1.38,.23,.16,.1,night,0,-j*.24)
 }
 box(0,3,.61,.87,.87,.88,iron,0,quarter)
 box(0,3,1.09,.61,.61,.11,brass,0,quarter)
 box(0,3,1.17,.36,.36,.08,glow,1,quarter)
}

// Crystal warp and weft. A brass shuttle trapped between two bent spars,
// with the last unfurled edge of the fabric trailing off the front beam.
function loom({box,rod,rim,shade,tile,glow,tip}){
 for(const j of both){
   rod(.91*j,.8,1.71*j,2.62,-.27,.39,.59,tile)
   rod(1.71*j,2.6,1.4*j,3.92,-.27,.36,.56,shade)
   rod(1.4*j,3.88,2.02*j,4.38,-.27,.24,.47,brass)
   rim(j*1.65,2.64,.12,.324,.131,.13,brass,0,8)
   box(j*1.65,2.64,.14,.39,.39,.12,tip,1,quarter)
   box(j*1.71,1.42,0,.24,.24,.21,glow,1,quarter)
 }
 for(const y of [1.19,3.78]){
   box(0,y,0,3.29,.29,.36,iron)
   box(0,y,.2,3.33,.066,.113,brass)
 }
 for(let i=-4;i<=4;i++){
   const x=i*.295
   box(x,2.43,0,.052,2.58,.052,i%2?glow:tip,1)
   box(x,3.78,.19,.167,.34,.18,copper)
   box(x,3.55,.19,.11,.13,.11,pearl)
   const h=.79-.126*Math.abs(i)
   box(x,1.24-h*.5,.71,.276,h,.21,i%2?shade:tile)
   box(x,1.29-h,.84,.274,.12,.08,brass)
   box(x,1.06-h,.81,.082,.24,.09,glow,1)
 }
 box(0,2.43,.17,1.18,1.18,.31,shade,0,quarter)
 box(0,2.43,.36,.95,.95,.18,brass,0,quarter)
 box(0,2.43,.48,.74,.74,.091,glow,1,quarter)
 box(0,2.43,.56,.35,.35,.091,tip,1,quarter)
 rod(-1.08,1.45,1.15,1.75,.49,.21,.39,copper)
 box(0,4.18,0,.46,.46,.32,tip,1,quarter)
}
