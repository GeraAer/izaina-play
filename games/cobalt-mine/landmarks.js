// The south-west lip is in front of the camera. Keep the whole diorama in
// the void, below the line of sight to the ledge, beside the bridge rails.
// All dimensions are in metres. Local +v points up the inclined face.
const steel=0x697d94,iron=0x37465e,black=0x192235,oak=0x814936,copper=0xb66638,
 brass=0xf0ad51,ivory=0xffedbc,ice=0x5cecfe,jade=0x65ffb0,amber=0xffac37,
 lilac=0xc38bff,flame=0xff6220,sides=[-1,1],quarter=Math.PI/4

const scenes=[
 [['逆悬绞盘',winch],['沉钟潜舱',divingBell]],
 [['翡翠引水槽',fern],['荧伞菌瀑',mushrooms]],
 [['断轨金车',wreck],['琥珀蜂巢',honeycomb]],
 [['鸣晶风琴',organ],['失落星仪',orrery]],
 [['龙骨熔炉',dragon],['断链巨砧',anvil]]
]
function scene(m,t){
 if(!m?.armoryEra||!t)return
 // The first descent arrives at home. Following the western stairs brings
 // the miner to the far landing instead. The first lift is always distinct.
 const landing=m.floor===1?m.start:m.rooms.length-1
 if(t.id===landing)return scenes[m.floor-1]?.[0]
 if(t.id===(m.floor===1?m.gates[0]?.room:m.start))return scenes[m.floor-1]?.[1]
}
export function landmarkName(m,t){return scene(m,t)?.[0]??''}

export function dressLandmark(m,t,b,aura){
 const choice=scene(m,t)
 if(!choice)return
 const pitch=-.18,c=Math.cos(pitch),s=Math.sin(pitch)
 function box(u,v,f,w,h,d,col,lit=0,r=0){
   b(-5.72+u,-1.65+c*v-s*f,13.72+s*v+c*f,w,h,d,col,lit,r,pitch)
 }
 function glow(u,v,f,col,size){
   aura(-5.72+u,-1.65+c*v-s*f,13.72+s*v+c*f,col,size,3.4)
 }
 function bar(x,y,X,Y,f,w,d,col,lit=0){
   box((x+X)/2,(y+Y)/2,f,Math.hypot(X-x,Y-y)+.025,w,d,col,lit,Math.atan2(Y-y,X-x))
 }
 function ring(x,y,f,r,w,d,n,col,lit=0,phase=0){
   for(let i=0;i<n;i++){
     const a=i*2*Math.PI/n+phase
     box(x+r*Math.cos(a),y+r*Math.sin(a),f,w,(r+w*.45)*2*Math.tan(Math.PI/n),d,col,lit,a)
   }
 }
 function chain(x,y,f,count){
   for(let i=0;i<count;i++){
     const h=y-i*.39
     if(i%2)box(x,h,f,.105,.55,.27,steel)
     else ring(x,h,f,.18,.1,.11,4,iron)
   }
 }
 // The timbers run out from the cliff, with an iron crossbeam carrying
 // the load. More of the underside comes into view near the room edge.
 for(const i of sides){
   b(-5.72+i*1.57,-1.56,12.71,.5,.48,1.42,oak)
   b(-5.72+i*1.57,-1.56,12.27,.63,.62,.22,copper)
 }
 box(0,0,-.66,4.13,.47,.42,iron)
 choice[1]({box,bar,ring,chain,glow})
}

// Counterweighted hoist. The cable exits the two different drum radii.
function winch({box,bar,ring,chain,glow}){
 for(const i of sides){
   box(i*1.44,-.13,-.57,.41,5.3,.48,oak,0,-i*.45)
   bar(i*2.58,1.54,0,-.32,-.46,.38,.37,copper)
   box(i*2.53,1.52,-.44,.83,.56,.83,iron)
   box(i*2.53,1.82,-.43,.74,.095,.78,brass)
 }
 chain(-2.1,.1,-.29,16)
 chain(1.56,.1,-.27,11)
 box(1.56,-4.26,-.27,.71,1.11,.68,iron)
 box(1.56,-4.24,-.27,.74,.16,.71,brass)
 ring(0,0,0,2.03,.37,.73,20,copper)
 ring(0,0,.4,2.02,.12,.11,20,brass)
 ring(0,0,.12,1.71,.09,.23,20,ice,1)
 for(let i=0;i<16;i++){
   const a=i*Math.PI/8,x=Math.cos(a),y=Math.sin(a)
   box(x*2.31,y*2.31,0,.35,.37,.64,iron,0,a)
   if(i%2)continue
   box(x,y,.02,1.91,.28,.39,steel,0,a)
   box(x*1.98,y*1.98,.5,.17,.17,.12,ivory,0,a)
 }
 box(0,0,.19,1.11,1.11,1.29,iron,0,quarter)
 box(0,0,.83,.87,.87,.16,brass,0,quarter)
 box(0,0,.94,.59,.59,.15,ice,1,quarter)
 glow(0,0,1.09,ice,4.6)
}

// Ribbed copper bell, luminous pressure glass and a severed air hose.
function divingBell({box,ring,bar,chain,glow}){
 chain(-2.35,2.29,-.32,16)
 bar(-2.32,1.89,0,1.89,-.24,.32,.37,steel)
 box(0,1.75,0,.83,.82,.81,iron)
 box(0,1.26,0,1.98,.7,1.12,copper)
 box(0,-.15,0,2.97,2.32,1.35,0x84422d)
 for(const i of sides){
   box(i*1.46,-.31,.05,.22,2.72,1.37,brass,0,.13*i)
   box(i*1.19,1,.06,.23,1.18,1.29,brass,0,.75*i)
   box(0,-1.52+i*.15,.05,3.79,.27,1.69,i===1?copper:iron)
 }
 ring(0,.05,.76,.91,.21,.3,12,brass)
 box(0,.05,.8,1.34,1.34,.11,0x128cce,1,quarter)
 for(let i=-1;i<=1;i++)box(i*.4,.04,.97,.09,i?1.42:1.78,.13,iron)
 for(let i=0;i<6;i++)box(1.98+Math.sin(i*2.8)*.32,-1.3+i*.62,.35,.16+i*.04,.16+i*.04,.26,ice,1,quarter)
 glow(0,.05,1,ice,4.7)
}

function fern({box,bar,glow}){
 box(0,-.89,-.2,5.67,.71,1.25,0x28596a)
 box(0,-.52,-.1,5.47,.14,1.09,0x19b7b5,1)
 for(const j of [-2.4,-1.1,1.1,2.4]){
   box(j,-.87,-.11,.18,.96,1.42,copper)
   box(j,-.88,.65,.13,.14,.15,brass)
 }
 for(const i of sides){
   bar(i*2.49,-.87,i*1.57,-2.7,-.45,.28,.31,oak)
   for(let k=0;k<2;k++){
     const a=k?.9:1.18,h=k?1.16:1.54
     for(let j=0;j<5;j++){
       const x=i*(j+.45)*.49*a,y=h*Math.sin(.54*j+.3)-.28+k*.82
       const tilt=i*(.96-.39*j)
       box(x,y,k*.42,.82,.29,.36,[0x1b6657,0x198460,0x31a758,0x73c653,0xb6df71][j],0,tilt)
       box(x,y-.19,.23+k*.42,.23,.64,.23,j===4?jade:0x72c96d,j===4?1:0,tilt+i*.65)
     }
   }
 }
 for(let j=-2;j<=2;j++){
   const h=3.5+Math.cos(j*4)
   box(j*.274,-.54-h/2,.55,.26,h,.26,j%2?0x1d91b1:0x56e5d4,1)
   box(j*.29,-.65-h,.58,.15,.37,.21,jade,1)
 }
 glow(0,-.58,.86,jade,4.1)
}

function mushrooms({box,bar,glow}){
 for(const [x,y,k,f] of [[-1.71,.47,.88,-.13],[.28,1.49,1.19,-.07],[1.86,-.45,.77,.4],[-.55,-1.41,.8,.58]]){
   bar(x*.73,y-2.51*k,x,y,f,.46*k,.46*k,0x8ca890)
   box(x,y-.28*k,f,1.87*k,.19*k,1.02,jade,1)
   box(x,y,f,2.27*k,.4*k,1.16,0x14857d)
   box(x,y+.32*k,f,1.74*k,.34*k,.91,0x31af88)
   box(x,y+.57*k,f,1.07*k,.22*k,.68,0x83d155)
   for(let j=-1;j<=1;j++){
     box(x+j*.61*k,y+.12,f+.59,.16*k,.16*k,.11,ivory,1,quarter)
     const h=(j===1?1.28:.73)*k
     box(x+j*.77*k,y-.2-h*.5,f+.39,.06,h,.06,0x377a58)
     box(x+j*.77*k,y-.2-h,f+.39,.14,.23,.15,jade,1)
   }
 }
 glow(.28,1.11,.63,jade,4.2)
 glow(-.55,-1.66,1.25,jade,3.1)
}

function wreck({box,ring,bar,glow}){
 // The broken trestle and its load share the same sloping track.
 const a=-.42,c=Math.cos(a),s=Math.sin(a)
 const car=(x,y,z,w,h,d,col,lit=0,roll=0)=>box(x*c-y*s,x*s+y*c,z,w,h,d,col,lit,a+roll)
 bar(-2.77,-3.8,-2.77,1.65,-.39,.29,.31,oak)
 bar(-2.78,-2.6,-.42,-.78,-.36,.29,.32,oak)
 for(let j=-3;j<=1;j++)car(j,-1.31,-.01,.34,.32,1.49,oak)
 for(const i of sides){
   car(-.82,-1.08,i*.54,4.79,.18,.21,steel)
   ring(i*c+.58*s,i*s-.58*c,.57,.4,.21,.23,8,black)
   car(i,-.58,.57,.39,.39,.23,brass)
 }
 car(0,.38,0,3.63,1.19,1.28,0x8a452c)
 for(const i of sides){
   car(i*1.46,.37,0,.19,1.24,1.42,iron)
   car(0,.39+i*.54,0,3.93,.18,1.51,steel)
 }
 for(let j=-2;j<=2;j++){
   const h=1.12-.26*Math.abs(j)
   car(j*.57,1.04+h*.29,-.14,.58,h,.62,j%2?0xe38b2a:amber,1,-j*.26)
   car(j*.57+j*.09,.99+h*.81,-.14,.38,.23,.39,ivory,1,-j*.26)
   box(2.38+Math.sin(j*4)*.39,-1.91+j*.73,.11,.37,.45,.39,amber,1,j)
 }
 glow(.63,1.31,.32,amber,4.5)
}

function honeycomb({box,ring,glow}){
 for(const [x,y] of [[0,0],[1.56,0],[-1.56,0],[-.78,1.35],[.78,1.35],[-.78,-1.35],[.78,-1.35]]){
   ring(x,y,0,.76,.13,.85,6,copper)
   ring(x,y,.47,.76,.11,.13,6,brass)
   if(x*y>0)continue
   box(x,y,.21,.96,.96,.52,0xd5711c,1,quarter)
   box(x,y,.53,.54,.54,.32,amber,1,quarter)
   if(y>=0)continue
   for(const i of sides){
     const h=1.8+.67*i
     box(x+i*.21,y-h/2,.74,.14,h,.17,0xff912a,1)
     box(x+i*.21,y-h-.33,.74,.2,.24,.21,ivory,1,quarter)
   }
 }
 glow(0,0,.83,amber,4.1)
}

function organ({box,glow}){
 box(0,-1.59,-.13,5.66,.91,1.06,0x463453)
 for(let i=-4;i<=4;i++){
   const x=i*.58,h=[3.68,2.25,1.47,2.24,3.16][Math.abs(i)]
   const f=-.28+Math.abs(i)*.125
   box(x,-1.39+h/2,f,.53,h,.63,i%2?0x502d83:0x7c45ac)
   box(x,-1.36+h/2,f+.33,.09,h,.07,0x9551ed,1)
   box(x,h-1.83,f,.58,.17,.71,brass)
   box(x,h-1.39,f,.4,.4,.53,lilac,1,quarter)
   box(x,h-2.13,f+.35,.31,.23,.13,black)
   box(x,h-2.17,f+.42,.22,.043,.06,ivory,1)
   box(x,-2.23,f,.33,.81,.49,0x965de7,1)
   box(x,-2.65,f,.24,.21,.34,lilac,1,quarter)
 }
 box(0,-1.61,.65,4.88,.65,.66,black)
 for(let j=0;j<15;j++){
   const x=(j-7)*.31
   box(x,-1.63,.99,.28,.57,.44,ivory)
   if(![2,6].includes(j%7))box(x+.15,-1.51,1.24,.15,.39,.21,black)
 }
 glow(0,1.91,.24,lilac,4.1)
 glow(0,-2.4,.76,lilac,4.3)
}

function orrery({box,ring,glow}){
 ring(0,0,-.19,2.31,.13,.26,24,brass)
 ring(0,0,-.22,1.66,.1,.22,16,steel)
 for(let j=0;j<20;j++){
   const a=j*Math.PI/10
   const u=Math.cos(a),v=Math.sin(a)
   box(2.16*u,2.16*v,0,j%5?.25:.59,.079,.14,j%5?brass:ivory,0,a)
   // A tilted second orbit passes in front of and behind the core.
   const x=2.58*u,y=.59*v
   const k=Math.hypot(2.58*v,.59*u)*.33
   box(x*.9-y*.43,y*.9+x*.43,.33+.84*v,k,.13,.14,lilac,1,.45+Math.atan2(.59*u,-2.58*v))
 }
 for(const i of sides){
   box(i*1.13,i*-1.21,.07,.51,.51,.49,iron,0,quarter)
   box(i*1.13,i*-1.21,.32,.32,.32,.31,ice,1,quarter)
   box(i*2.33,i*1.11,.32,.56,.56,.53,copper,0,quarter)
 }
 box(0,0,.04,1.26,1.26,1.02,0x6f39a2,0,quarter)
 box(0,0,.53,.86,.86,.35,lilac,1,quarter)
 box(0,0,.74,.43,.43,.18,ivory,1,quarter)
 glow(0,0,1.12,lilac,5.38)
}

function dragon({box,bar,glow}){
 const bone=0xe3bc89
 box(0,-.14,-.3,3.88,3.04,.73,0x471f30)
 box(0,-.98,.07,2.12,1.49,.18,flame,1)
 for(let j=-3;j<=3;j++){
   const h=3.56+Math.cos(j*2)*1.22
   box(j*.253,-1.48-h/2,.34,.245,h,.27,j%2?0xd23017:flame,1)
   box(j*.253,-1.56,.51,.13,1.2,.14,amber,1)
 }
 for(const i of sides){
   // Horns fork out from the temples. The eye sockets sit under the brow.
   bar(i*1.38,.61,i*2.39,1.47,.11,.56,.84,bone)
   bar(i*2.39,1.39,i*2.68,2.42,.09,.34,.67,ivory)
   box(i*1.23,.08,.42,1.24,.58,.43,black,0,i*.28)
   box(i*1.23,.08,.78,.74,.26,.17,flame,1,i*.28)
   box(i*1.22,.08,.91,.11,.33,.09,amber,1)
   box(i*1.16,.58,.53,1.61,.38,.47,bone,0,i*.28)
   box(i*.67,-.38,.82,.94,.72,.75,bone)
   box(i*.45,-.27,1.23,.31,.24,.11,black,0,-i*.29)
   box(i*.83,-.99,1,.29,.83,.36,ivory,0,-i*.18)
   for(let j=0;j<3;j++){
     bar(i*(1.66+j*.44),-.24,i*(1.83+j*.43),-1.42+j*.18,.36,.32,.32,bone)
     bar(i*(1.83+j*.43),-1.42+j*.18,i*(1.39+j*.45),-2.33+j*.22,.36,.22,.24,ivory)
   }
 }
 box(0,.58,.49,1.13,1.66,.64,bone)
 box(0,1.11,.89,.71,.71,.28,copper,0,quarter)
 box(0,1.11,1.08,.39,.39,.11,flame,1,quarter)
 glow(0,-1.35,1.32,flame,5.11)
}

function anvil({box,bar,chain,glow}){
 chain(-2.45,2.28,-.3,12)
 chain(2.45,2.28,-.3,5)
 bar(-2.45,-1.93,0,-2.73,-.21,.33,.37,copper)
 box(0,-2.21,0,3.16,.56,1.17,iron)
 box(0,-1.63,0,1.77,.74,.98,steel)
 box(-.24,-.98,0,3.29,.69,1.21,iron)
 box(-.24,-.56,0,3.35,.21,1.23,brass)
 for(let j=0;j<3;j++){
   const h=.63-j*.21
   box(1.61+j*.34,-.55-h*.5,0,.37,h,.95-j*.23,steel)
 }
 bar(-.99,.61,1.77,2.39,-.06,.31,.45,oak)
 box(-.74,.74,.05,1.61,1.34,1.12,steel,0,-.48)
 for(const i of sides){
   box(-.74+i*.33,.74+i*.64,.05,1.72,.23,1.19,iron,0,-.48)
   box(-.74+i*.51,.74-i*.26,.06,.13,1.55,1.21,brass,0,-.48)
 }
 box(.18,-.38,.51,2.36,.16,.41,flame,1)
 for(let j=0;j<13;j++){
   const a=j*.22,r=1.04+.5*Math.cos(j*17)
   box(.07+r*Math.cos(a),-.38+r*Math.sin(a),.83,.29,.073,.11,j%2?flame:amber,1,a)
 }
 glow(.14,-.34,.91,flame,4.8)
}
