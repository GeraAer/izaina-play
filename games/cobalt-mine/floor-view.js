import {alongStair,acrossStair,stairSteps,stairRun,stairHeight,stairLanding} from './map.js'
import {FLOORS} from './floors.js'

// All stair and workshop parts are normal terrain instances. They receive
// the same local irradiance, material grain and shadow pass as the mine.
const iron=0x34425b,black=0x192138,steel=0x8494a2,copper=0xaf6536,brass=0xefaf52
const oak=0x794634,ivory=0xfff6c5
export const upLight=0xffbd42,downLight=0x38ffe0
export const strata=[
  null,
  {rocks:[0x42656a,0x38615f,0x596e67,0x366567],edge:[0x1b3842,0x243944,0x263d4a,0x274a4d],
   gem:[0x167975,0x26d995,0xabffd1],sky:0x071d24,mist:0x123a39},
  {rocks:[0x71574c,0x705a59,0x765846,0x68505b],edge:[0x352831,0x4a3631,0x424151,0x483941],
   gem:[0xb95326,0xfda536,0xffef84],sky:0x180f21,mist:0x443042},
  {rocks:[0x555177,0x555c7c,0x635479,0x59537c],edge:[0x342348,0x272945,0x2c3051,0x332757],
   gem:[0x5e2788,0xb467fb,0xffc4ff],sky:0x160c30,mist:0x322059},
  {rocks:[0x674450,0x553e4b,0x52374a,0x76504d],edge:[0x282437,0x3c2639,0x411e2f,0x352839],
   gem:[0xbe281e,0xff581a,0xffd170],sky:0x230d1d,mist:0x4a2233}
]

// A brass destination board with a raised mineral-glass arrow and a
// seven-segment number, mounted on the far post, clear of the player's head.
function plaque(b,x,z,dir,to,light){
  const a=.646,s=Math.sin(a),c=Math.cos(a)
  function panel(u,v,d,w,h,t,color,lit=0,roll=0){
    b(x+c*u+s*d,2.08+v,z-s*u+c*d,w,h,t,color,lit,roll,0,a)
  }
  b(x,.83,z,.17,1.67,.17,iron)
  b(x,1.27,z,.29,.17,.29,copper)
  panel(0,0,0,1.87,1.66,.24,black)
  panel(0,0,.128,1.7,1.49,.06,iron)
  panel(0,0,.17,1.56,1.34,.044,0x09192e)
  panel(-.35,0,.22,.118,.86,.062,light,1)
  for(const side of [-1,1]){
    panel(side*.827,0,.157,.088,1.63,.087,brass)
    panel(0,side*.755,.157,1.74,.077,.084,copper)
    panel(-.35+side*.142,.237*dir,.223,.116,.49,.064,light,1,dir*side*.72)
    for(const k of [-1,1])panel(side*.822,k*.76,.212,.112,.112,.054,ivory)
  }
  const segments=['','bc','abged','abgcd','fgbc','afgcd'][to]
  const bars={a:[0,1],b:[1,.5],c:[1,-.5],d:[0,-1],e:[-1,-.5],f:[-1,.5],g:[0,0]}
  for(const id of segments){
    const [u,v]=bars[id]
    panel(.361+.192*u,.45*v,.22,u?.096:.403,u?.383:.096,.066,ivory,1)
  }
}

function flight(t,a,b,aura){
  const {dx,dz,dir}=a,x=a.x-t.x,z=a.z-t.z
  const up=dir>0,signal=up?upLight:downLight,cap=up?0xffeb96:0xb1fffe
  const span=stairRun/stairSteps,step=dir*stairHeight/stairSteps
  const rise=dir*stairHeight,slope=Math.atan2(rise,stairRun)
  const side=dz-dx>0?-1:1
  function beam(d,u,y,len,w,h,color,lit=0,tilt=0,turn=0){
    b(x+dx*d+dz*u,y,z+dz*d-dx*u,dx?len:w,h,dx?w:len,color,lit,dx*tilt,-dz*tilt,turn)
  }
  // Split treads, capped risers and toe reflectors inset in the two rails.
  for(let i=0;i<stairSteps;i++){
    const d=(i+.5)*span,y=(i+.5)*step
    const slat=up?[0x9b633f,0x85513d,0x885940,0x9b6045]:[0x405c6c,0x435372,0x546378,0x445d7a]
    beam(d,0,y-.169,span-.009,4,.338,slat[i%4])
    beam(d-dir*(span*.5-.045),0,y+.014,.08,3.82,.038,i%4?steel:brass)
    for(const sign of [-1,1]){
      beam(d,sign*1.694,y+.022,.237,.149,.048,i%3?iron:signal,i%3?0:1)
    }
  }
  for(let j=0;j<4;j++){
    const width=stairLanding/4,d=stairRun+width*(j+.5)
    beam(d,0,rise-.184,width-.009,4,.368,j%2?iron:black)
    if(j%2)beam(d,0,rise+.009,.054,3.82,.038,signal,1)
  }
  // The far half of the shaft continues beyond the room's collision seam.
  for(let i=0;i<3;i++){
    const d=stairRun+stairLanding+(i+.5)*span
    beam(d,0,rise+step*(i+.5)-.154,span-.012,3.9,.308,i?black:iron)
  }
  // Hazard markings are inlaid into the approach, level with the floor.
  beam(-.45,0,.061,.86,3.91,.086,black)
  for(let i=-5;i<=5;i++)beam(-.46,i*.314,.123,.51,.163,.042,i%2?black:brass,0,0,.56)
  for(const sign of [-1,1]){
    const u=sign*2.04
    const chord=Math.hypot(stairRun,rise)
    beam(4,u,rise*.5-.432,chord+.24,.281,.506,iron,0,slope)
    beam(4,u,rise*.5+.73,chord,.152,.174,copper,0,slope)
    beam(4,u,rise*.5+.83,chord,.08,.066,signal,1,slope)
    beam(4,u,rise*.5+.335,chord,.072,.074,steel,0,slope)
    beam(9,u,rise+.73,2.14,.154,.18,brass)
    beam(9,u,rise-.45,2.21,.38,.52,iron)
    for(const d of [0,2,4,6,8,9.8]){
      const y=rise*Math.min(1,d/stairRun),end=d===0||d>9
      beam(d,u,y+.216,.263,.263,1.416,oak)
      beam(d,u,y-.266,.33,.33,.192,iron)
      beam(d,u,y+.78,.349,.349,.221,iron)
      beam(d,u,y+.943,.286,.286,.104,brass)
      beam(d,u,y+1.053,.211,.211,.116,signal,1)
      if(!end)continue
      beam(d,u,y-1.74,.36,.36,2.74,iron)
      beam(d,u,y-2.92,.54,.54,.41,copper)
      beam(d,u,y+1.242,.22,.22,.59,cap,1)
      beam(d,u,y+1.58,.384,.384,.121,iron)
    }
    for(const d of [1,3,5,7]){
      beam(d,u,rise*d/stairRun-.68,.34,.41,.32,copper)
      beam(d,u,rise*d/stairRun-.892,.141,.143,.15,brass)
    }
  }
  const sx=x+side*dz*1.99,sz=z-side*dx*1.99
  plaque(b,sx,sz,dir,a.to,signal)
  aura(sx,1.39,sz,signal,4.8,3.27)
  aura(x-side*dz*1.97,1.33,z+side*dx*1.97,signal,3.9,2.96)
}

function machine(m,t,b,aura,hue){
  const unit=t.machine,x=unit.x-t.x,z=unit.z-t.z
  b(x,.19,z,unit.w*2,.38,unit.d*2,black)
  b(x,.39,z,unit.w*2+.076,.114,unit.d*2+.076,copper)
  if(m.floor===2){
    // Twin filter columns and a copper spigot surrounded by wild ferns.
    for(const sign of [-1,1]){
      const q=z+sign*.46
      b(x,1.09,q,.81,1.31,.778,0x337671)
      b(x+.41,1.136,q,.094,1.04,.237,hue,1)
      for(const y of [.586,1.613])b(x,y,q,.936,.14,.862,brass)
      b(x,1.772,q,.608,.18,.57,iron)
      for(let j=0;j<5;j++){
        const angle=(j-2)*.41,k=(j%2?.43:.596)
        b(x+Math.sin(angle)*.26,1.794+.5*k*Math.cos(angle),q+.071*j,.176,k,.123,j%2?0x227659:0x60a553,0,-angle)
      }
    }
    b(x-.43,1.486,z,.233,.233,1.21,copper)
    b(x,1.27,z+.92,.37,.385,.48,copper)
    b(x,1.27,z+1.18,.266,.266,.085,hue,1,.785)
  }else if(m.floor===4){
    for(let j=-1;j<=1;j++){
      const h=j?1.16:1.94,a=-j*.356,q=x+j*.51
      b(q,.394+h*.39,z-.17*j,.39,h*.84,.45,0x7846bc,0,a)
      b(q+j*.139,.408+h*.835,z-.17*j,.315,h*.395,.373,hue,1,a)
      b(q+j*.163,.376+h*1.067,z-.17*j,.205,.179,.213,0xffc9ff,1,a)
      b(q,.473,z+.53,.282,.65,.29,0x66469b,0,a)
      b(q,.791,z+.53,.176,.156,.176,hue,1,a)
    }
  }else{
    const hot=m.floor===5
    b(x,.89,z,2.33,.92,1.28,iron)
    b(x,.866,z+.629,1.91,.558,.13,black)
    for(let j=-4;j<=4;j++){
      b(x+.203*j,.865,z+.7,.123,.346+.09*(j%2),.073,j%2?hue:0xff8a24,1)
    }
    b(x,1.32,z,2.53,.17,1.44,copper)
    b(x,1.426,z,2.17,.083,.98,hot?0xff6422:0x653723,hot?1:0)
    for(let j=-3;j<=3;j++){
      const h=.366+.188*Math.cos(j*3.91)
      b(x+j*.248,1.49+h*.47,z+.167*Math.sin(j*2),.326,h,.325,hot?0xffaf31:0xf2af42,hot?1:0,0,0,j*.39)
    }
    for(const side of [-1,1]){
      b(x+1.067*side,.89,z+.62,.147,.91,.19,brass)
      b(x+1.071*side,1.73,z-.37,.232,.864,.29,iron)
      b(x+1.071*side,2.18,z-.37,.347,.154,.384,copper)
    }
  }
  aura(x,1.64,z+.35,hue,4.51,3.64)
}

export function dressLevel(m,t,blocks,lights,b,aura){
  if(t.stairs){
    // Carve both the standard floor and the trim generated by geology.
    // Never leave a flat slab across a descending flight.
    const trim=list=>{
      let n=0
      for(const v of list){
        const x=t.x+v[0],z=t.z+v[2]
        let remove=false
        for(const a of t.stairs){
          const d=alongStair(a,x,z),side=Math.abs(acrossStair(a,x,z))
          if(d>0&&(side<2||v[1]>3.72&&side<3.33)){remove=true;break}
        }
        if(!remove)list[n++]=v
      }
      list.length=n
    }
    trim(blocks);trim(lights)
    for(const a of t.stairs)flight(t,a,b,aura)
  }
  if(m.floor<2)return
  const hue=FLOORS[m.floor-1].hue
  if(t.machine)machine(m,t,b,aura,hue)
  const cache=m.caches.find(c=>c.room===t.id)
  if(cache){
    const x=cache.x-t.x,z=cache.z-t.z
    b(x,.064,z,1.25,.119,1.25,black,0,0,0,.785)
    b(x,.126,z,.92,.049,.92,iron,0,0,0,.785)
    for(let i=0;i<8;i++){
      const a=i*.785398,r=.937
      b(x+r*Math.sin(a),.121,z+r*Math.cos(a),.593,.121,.13,i%2?brass:copper,0,0,0,a)
    }
  }
  // Suspended pipes, amethyst pendants or molten seams make the ledges
  // legible even before a player can see the workshop on top.
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const x=side*(3.6+i*1.18),h=1.33+.91*Math.sin(t.id+i*2.123)
      if(Math.abs(x)+11.5>=t.rim)continue
      const icy=m.floor===4,lava=m.floor===5
      b(x,-h*.5,11.992,.284,h,.198,icy?0x6324b1:lava?0x973321:copper)
      b(x,-h-.14,12.016,.219,.31,.157,hue,1)
      if(m.floor===2)b(x+.15,-h*.28,12.127,.154,h*.88,.121,0x338559,0,.18)
    }
  }
}
