import * as T from './vendor/three.module.min.js'
import {boxFaces,boxShadow,luminousMaterial,stoneMaterial} from './stone.js'
import {ensureWorkshops,bladeRadius,sawX} from './workshops.js'

const {PI,sin,cos,min,max,hypot}=Math,tau=PI*2
const coal=0x111b30,iron=0x334358,steel=0x8facc6,copper=0xb3633a,brass=0xffb852
const pearl=0xffefbf,warn=0xff5035,orange=0xff9a28,amethyst=0xb47cff
const hues=[0,0xffc340,0x58ffed,0xff9849,0xe0a1ff,0xff5926]
const sides=[-1,1],node=new T.Object3D(),ink=new T.Color()
const cap=n=>max(0,min(1,n))

// Two batches per nearby station, including the warning geometry. Static
// plates, casings and trim stay at the front of the buffers. Only upload
// the animated suffix after the first frame. Use the terrain's three-face
// box layout, bevels, normal lighting and shadow depth from Stage.load.
function batch(scene,cube,material,lit,origin){
  const mesh=new T.InstancedMesh(cube,material,lit?272:186)
  mesh.name=(lit?'workshop-lamps-':'workshop-iron-')+origin.type
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,ink.setHex(0))
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.position.set(origin.x,0,origin.z)
  mesh.castShadow=mesh.receiveShadow=!lit
  if(!lit)mesh.customDepthMaterial=boxShadow
  // Includes a fully extended leftward saw and a hammer at apex.
  mesh.boundingSphere=new T.Sphere(new T.Vector3(-5.33,2,3),19)
  mesh.count=0
  scene.add(mesh)
  let n=0,base=0,first=true
  function box(x,y,z,w,h,d,c,ry=0,rz=0,rx=0){
    node.position.set(x,y,z)
    node.rotation.set(rx,ry,rz)
    node.scale.set(w,h,d)
    node.updateMatrix()
    mesh.setMatrixAt(n,node.matrix)
    mesh.setColorAt(n++,ink.setHex(c))
  }
  function lock(){base=n}
  function finish(){
    mesh.count=n
    const start=first?0:base
    if(n>start)for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(start*attr.itemSize,(n-start)*attr.itemSize)
      attr.needsUpdate=true
    }
    n=base;first=false
  }
  function release(){mesh.removeFromParent();mesh.dispose()}
  return {box,lock,finish,release,mesh}
}

// Local X runs along the rails, the treadle is in front on positive Z.
const pad=2.68
function treadle(b,l,w){
  b(0,.072,pad,1.92,.12,1.92,coal)
  b(0,.147,pad,1.73,.076,1.73,copper)
  b(0,.198,pad,1.49,.052,1.49,0x884324)
  b(0,.241,pad,.92,.064,.92,brass,PI/4)
  b(0,.279,pad,.67,.042,.67,iron,PI/4)
  for(const sign of sides){
    b(.818*sign,.176,pad,.107,.12,1.57,brass)
    b(0,.176,pad+.818*sign,1.53,.12,.107,brass)
    b(sign*.32,.092,1.456,.14,.098,.79,copper)
    for(const side of sides){
      b(sign*.818,.215,pad+side*.818,.22,.124,.22,iron)
      b(sign*.818,.283,pad+side*.818,.091,.05,.091,steel)
    }
  }
  for(let i=0;i<3;i++)b(0,.127,1.18+i*.233,.79,.074,.116,iron)
  // Seat the station on existing railheads, with brass clamping paws.
  b(0,.29,0,1.76,.22,1.83,coal)
  for(const sign of sides){
    b(.76*sign,.371,0,.26,.242,1.936,iron)
    for(const side of sides){
      b(.76*sign,.458,.75*side,.32,.226,.255,copper)
      b(.76*sign,.588,.75*side,.138,.052,.13,brass)
    }
  }
  l(0,.466,.947,1.192,.099,.09,hues[w.type])
}
function signal(b,l,w,time){
  const live=w.age>=0,ready=!live&&!w.cool&&!w.latched,c=live?warn:ready?0xffd24f:0x506779
  for(const sign of sides){
    l(sign*.665,.23,pad,.082,.072,1.37,c)
    l(0,.23,pad+sign*.665,1.32,.072,.082,c)
  }
  l(0,.306,pad,.325,.065,.325,w.press?pearl:c,PI/4)
  if(!ready)return
  // Floating double chevron faces the isometric camera. The switch itself
  // remains clear and legible when a miner stands directly on it.
  const y=.96+.116*sin(time*3.5)-w.press*.082
  for(let i=0;i<2;i++)for(const sign of sides){
    l(sign*.125,y+i*.28,pad-sign*.094,.117,.445,.112,i?0xff9d31:pearl,.646,-sign*.824)
  }
}
function circle(l,x,z,r,c,n=20,y=.322,thin=.081,phase=0){
  for(let k=0;k<n;k++){
    const a=tau*k/n+phase
    l(x+sin(a)*r,y,z+cos(a)*r,r*5.3/n,.056,thin,c,a)
  }
}
function stripe(l,x,z,q,u,y,width,color){
  const d=hypot(q-x,u-z)
  if(d>.01)l((x+q)*.5,y,(z+u)*.5,width,.08,d,color,Math.atan2(q-x,u-z))
}
function targets(l,w,age){
  for(const m of w.marks){
    const left=m.at-age
    if(left<0)continue
    const d=w.type===3?37:w.type===2?52:31
    const x=m.x-w.rail.x,z=m.z-w.rail.z,r=m.r
    circle(l,x,z,r,left>8?warn:pearl,24,.323,.105)
    circle(l,x,z,.1+(r-.1)*cap(left/d),left>8?orange:warn,18,.348,.079,age*.023)
    for(const sign of sides)l(x+.127*sign,.37,z,.576,.063,.082,warn,sign*PI/4)
  }
}

function saw(b,l){
  // Catcher at the end of the track, ratchet and striped bumper.
  for(const x of [-11.1,0]){
    b(x,.296,0,1.29,.169,1.88,iron)
    for(const j of sides){
      b(x,.473,j*.947,1.58,.381,.19,coal)
      for(let i=-2;i<=2;i++)b(x+i*.297,.492,j*1.05,.117,.36,.052,brass,0,-.414)
    }
  }
  for(let i=0;i<11;i++){
    b(-i-.413,.175,0,.947,.094,.22,iron)
    l(-i-.413,.229,0,.27,.048,.142,0xd1682b)
  }
  return (w,t,a)=>{
    const x=w.age<0?0:sawX(w,a)-w.rail.x
    const y=.594+(w.age<0?.081:cap(a/27)*cap((66-a)/6)*.572)
    const rot=t*(w.age<0?1.86:9.5)
    b(x,y,0,.28,.277,1.82,copper)
    for(const j of sides){
      const z=.572*j
      for(let i=0;i<12;i++){
        const ang=tau*i/12+rot
        b(x+.658*cos(ang),y+.658*sin(ang),z,.38,.227,.181,steel,0,ang-.52)
      }
      for(let i=0;i<3;i++)b(x,y,z,1.27,.735,.193,iron,0,rot+i*PI/3)
      b(x,y,z,.748,.748,.245,copper,0,rot)
      b(x,y,z,.366,.366,.384,coal,0,-rot)
      l(x,y,z,.176,.176,.441,pearl,0,rot)
    }
    if(w.age<0||a>60)return
    const n=11.1+x
    for(const sign of sides){
      l(-5.55+x/2,.33,sign*bladeRadius,n+1.38,.075,.097,warn)
      for(let k=0;k<8;k++){
        const u=x-((t*4+k*1.5)%12)
        if(u< -11.1)continue
        l(u,.353,sign*.214,.617,.077,.098,orange,-.72*sign)
      }
    }
    l(x-.69,.407,0,.11,.079,2*bladeRadius,pearl)
  }
}
function pump(b,l){
  // Intake grate with a cut-away impeller and two return pipes.
  for(let i=0;i<8;i++){
    const a=tau*i/8,x=sin(a),z=cos(a)
    b(.784*x,.721,.784*z,.643,.644,.275,0x235567,a)
    b(.796*x,.994,.796*z,.651,.142,.247,brass,a)
    l(.901*x,.746,.901*z,.232,.32,.053,0x69faff,a)
  }
  b(0,.762,0,1.29,.243,1.29,coal)
  for(const s of sides){
    b(s*1.117,.601,0,.314,.775,.326,copper)
    b(.965*s,1,0,.579,.254,.318,copper)
    for(const h of [.377,.879])b(s*1.117,h,0,.379,.134,.381,iron)
    l(s*1.117,.541,0,.34,.139,.339,0x45dddf)
  }
  return (w,t,a)=>{
    const spin=t*(w.age>=0?8.81:1.83)
    for(let i=0;i<6;i++){
      const angle=tau*i/6+spin
      b(sin(angle)*.399,1.04,cos(angle)*.399,.233,.122,.581,steel,angle+.441,0,.176)
      l(sin(angle)*.572,1.118,cos(angle)*.572,.201,.077,.142,0x5dffe2,angle)
    }
    b(0,1.092,0,.385,.291,.385,brass,-spin)
    if(w.age<0)return
    targets(l,w,a)
    for(let j=0;j<23;j++){
      const u=(j/23+a/27)%1,d=.38+5.23*(1-u)**2
      const angle=j*2.402+t*3.18
      l(d*sin(angle),.405+u*1.21,d*cos(angle),.302,.084,.103,j%2?0x96ffff:0x2cd3df,angle+.56)
    }
  }
}
function hammer(b,l){
  b(0,.492,0,1.344,.225,1.395,iron)
  b(0,.647,0,1.133,.124,1.117,copper)
  for(let j=-2;j<=2;j++){
    l(j*.213,.723,0,.116,.086,.974,orange)
    b(j*.213,.62,.72,.131,.248,.136,brass)
  }
  for(const sign of sides){
    b(.829*sign,.917,0,.26,.882,.639,iron)
    b(.829*sign,1.227,0,.362,.162,.792,brass)
    l(.829*sign,.884,.324,.12,.476,.086,pearl)
  }
  return (w,t,a)=>{
    const m=w.marks[0]
    const u=m?cap(a/31):0,back=m?cap((48-a)/8):1
    const f=u*u*(3-2*u)*back
    const x=m?(m.x-w.rail.x)*f:0,z=m?(m.z-w.rail.z)*f:0
    const y=m?1.33+3.9*sin(PI*.5*u)*cap((37-a)/6)-.613*cap((a-31)/6)*back:1.33+.08*sin(t*1.8)
    b(x,y,z,1.31,.866,1.145,iron)
    b(x,y+.56,z,.542,.691,.542,copper)
    b(x,y+.948,z,.89,.226,.883,brass)
    b(x,y-.424,z,1.563,.277,1.388,steel)
    for(const side of sides){
      b(x+.572*side,y+.086,z,.188,.857,1.204,copper)
      b(x+.849*side,y+.42,z,.312,.937,.627,brass,0,-side*.59)
      l(x+.62*side,y-.513,z,.197,.138,1.456,orange)
      b(x,y+.059,z+.593*side,.64,.64,.144,brass,0,PI/4)
      l(x,y+.059,z+.681*side,.399,.399,.115,orange,0,PI/4)
    }
    if(m)targets(l,w,a)
  }
}
function prism(b,l){
  for(let j=0;j<3;j++){
    b(0,.492+.174*j,0,1.465-j*.311,.186,1.465-j*.311,j===1?copper:iron,PI/4)
  }
  for(const sign of sides){
    b(.718*sign,1.036,0,.212,1.207,.295,brass,0,-sign*.287)
    l(.914*sign,1.693,0,.255,.342,.258,amethyst,0,-sign*.287)
  }
  return (w,t,a)=>{
    const y=1.522+.135*sin(t*2.6),spin=t*.86
    b(0,y,0,.799,.799,.799,0x7435a9,spin,PI/4,.618)
    for(const s of sides){
      l(0,y+.498*s,0,.373,.373,.373,amethyst,spin,PI/4,.618)
      l(0,y+.74*s,0,.153,.153,.153,pearl,spin)
    }
    circle(l,0,0,.663,0xffc8ff,8,y,.052,-spin)
    if(w.age<0)return
    let x=0,z=0
    for(const m of w.marks){
      const q=m.x-w.rail.x,u=m.z-w.rail.z,d=hypot(q-x,u-z)||1
      for(const sign of sides){
        const dx=(u-z)*sign*m.r/d,dz=(x-q)*sign*m.r/d
        stripe(l,x+dx,z+dz,q+dx,u+dz,.309,.078,warn)
      }
      circle(l,q,u,m.r,warn,12)
      stripe(l,x,z,q,u,.39,.067,amethyst)
      if(a>=41){
        let px=x,pz=z
        for(let i=1;i<=9;i++){
          const j=i===9?0:.266*sin(t*69+i*9)
          const xx=x+(q-x)*i/9+(u-z)*j/d,zz=z+(u-z)*i/9+(x-q)*j/d
          stripe(l,px,pz,xx,zz,1.03,.121,i%2?pearl:0xe4bcff)
          px=xx;pz=zz
        }
      }
      x=q;z=u
    }
  }
}
function furnace(b,l){
  for(let i=0;i<4;i++){
    const k=1.251+i*.144
    b(0,.531+i*.282,0,k,.286,k,i===2?0x80413a:iron)
  }
  for(const sign of sides){
    b(sign*.716,.918,0,.199,1.132,1.398,copper)
    b(sign*.716,1.56,0,.253,.137,1.829,brass)
    for(const dz of sides){
      b(sign*.794,1.749,dz*.663,.228,.883,.244,coal,0,-sign*.17)
      l(sign*.871,2.147,dz*.663,.233,.198,.247,orange,0,-sign*.17)
    }
  }
  b(0,1.614,0,1.319,.111,1.541,coal)
  l(0,1.702,0,1.176,.081,1.365,warn)
  b(0,1.131,.784,1.113,.586,.189,coal)
  for(let i=-2;i<=2;i++)l(i*.196,1.119,.898,.119,.432,.062,orange)
  return (w,t,a)=>{
    for(let j=0;j<9;j++){
      const x=(j%3-1)*.335,z=(Math.floor(j/3)-1)*.353,h=.4+sin(j*5.32+t*6.3)*.263
      l(x,1.788+.5*h,z,.293,h,.276,j%2?orange:pearl,.12*j)
    }
    if(w.age<0)return
    targets(l,w,a)
    for(const mark of w.marks){
      if(mark.at<a)continue
      for(let i=0;i<6;i++){
        const k=cap(1-(mark.at-a+i)/31),u=k*k*(3-2*k),size=.42-.053*i
        if(k>0)l((mark.x-w.rail.x)*u,2.196-1.79*k+3.27*sin(k*PI),(mark.z-w.rail.z)*u,
          size,size,size,i<1?pearl:i<3?orange:warn,t*4,i+t*3)
      }
    }
  }
}
const types=[null,saw,pump,hammer,prism,furnace]
function station(scene,w,cube,metal,lit){
  const steelBatch=batch(scene,cube,metal,false,{...w.rail,type:w.type})
  const lamps=batch(scene,cube,lit,true,{...w.rail,type:w.type})
  const b=steelBatch.box,l=lamps.box
  treadle(b,l,w)
  const moving=types[w.type](b,l)
  steelBatch.lock();lamps.lock()
  // Include the inactive iron saw bed and the longest possible cast
  // shadow. Never use these bounds for an active target or attack.
  const {x,z}=w.rail,bounds=new T.Box3(new T.Vector3(x-(w.type===1?13:4),-10,z-9),new T.Vector3(x+12,6,z+5))
  return {
    draw(t,alpha,view){
      const visible=!view||w.age>=0||w.marks.length>0||view.intersectsBox(bounds)
      steelBatch.mesh.visible=lamps.mesh.visible=visible
      if(!visible)return
      signal(b,l,w,t)
      moving(w,t,max(0,w.age-1+alpha))
      steelBatch.finish();lamps.finish()
    },
    release(){steelBatch.release();lamps.release()}
  }
}
let fallback
export function createWorkshopView(scene,s,cube,metal,lit){
  const machines=ensureWorkshops(s)||[]
  const layers=[]
  function draw(s,time,dt,alpha=1,view){
    for(let i=0;i<machines.length;i++){
      const w=machines[i]
      const d=(s.p.x-w.rail.x+5.33)**2+(s.p.z-w.rail.z-3)**2
      if(d>42*42){
        if(layers[i]){layers[i].release();layers[i]=null}
        continue
      }
      if(!layers[i]){
        if(d>31*31)continue
        if(!cube){
          fallback??=[boxFaces(new T.BoxGeometry()),stoneMaterial(),luminousMaterial()]
          ;[cube,metal,lit]=fallback
        }
        layers[i]=station(scene,w,cube,metal,lit)
      }
      layers[i].draw(time,alpha,view)
    }
  }
  function release(){for(const l of layers)l?.release();layers.length=0}
  return {draw,release}
}
