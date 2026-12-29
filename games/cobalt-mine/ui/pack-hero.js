import {Euler,Matrix4,Vector3} from '../vendor/three.module.min.js'
import {character} from '../actors.js'
import {weaponModel} from '../weapon-view.js'
import {vestFinish} from '../vest-view.js'

// A still cut from the game's own cuboids. Only the maths classes are used.
// Coordinates in the portrait camera are +Y up and +Z towards the viewer.
const size=220,cache=new Map(),D=Math.PI/4
const {abs,min,max,round}=Math
const rotate=(x,y,z,order='XYZ')=>new Matrix4().makeRotationFromEuler(new Euler(x,y,z,order))
const vector=(x,y,z)=>new Vector3(x,y,z)
const extent=(axes,k)=>abs(axes[0][k])+abs(axes[1][k])+abs(axes[2][k])

function project(blocks,frame){
  return blocks.map(([x,y,z,w,h,d,color,glow=0,rz=0,rx=0,ry=0])=>{
    const orientation=frame.clone().multiply(rotate(rx,ry,rz)).setPosition(0,0,0)
    const axes=[vector(w/2,0,0),vector(0,h/2,0),vector(0,0,d/2)]
    for(const axis of axes)axis.applyMatrix4(orientation)
    return {center:vector(x,y,z).applyMatrix4(frame),axes,color,glow}
  })
}

function plinth(){
  const slate=0x203448,ink=0x0f1d31,gold=0xd68939,ice=0x49e9dc,brass=0xffcd67
  const blocks=[]
  // Diamond cut stone, recessed luminous seam, stepped corners and brass clips.
  const tier=(y,width,height,color,glow=0)=>blocks.push([0,y,0,width,height,width,color,glow,0,0,D])
  tier(-.172,1.36,.122,ink)
  tier(-.135,1.48,.036,ice,.6)
  tier(-.074,1.62,.095,slate)
  tier(-.027,1.65,.033,gold)
  tier(-.012,1.57,.035,0x32586a)
  tier(.002,1.32,.016,slate)
  for(const d of [-1,1]){
    for(let i=0;i<5;i++){
      const x=.185+i*.19
      blocks.push([x*d,-.117,1.126-x,.22,i%2?.19:.107,.094,i%2?ink:slate,0,0,0,d*D])
      blocks.push([x*d,-.059,1.152-x,.113,.038,.078,i===2?brass:ice,.48,0,0,d*D])
    }
    for(const [x,z,h,r] of [[.87,-.08,.31,.12],[1.02,.02,.52,.147],[1.145,.08,.221,.105],[.802,.153,.165,.101]]){
      const height=d>0?h*.69:h
      blocks.push([d*x,-.051,z,r*1.67,.174,r*1.53,slate,0,0,0,D])
      const tilt=d*(x-1)*-2.1
      blocks.push([d*x,height*.42,z,r,height,r,0x0e8ea0,.1,tilt,0,D])
      blocks.push([d*x-height*.4*Math.sin(tilt),height*.85,z,r*.8,r*.75,r*.8,ice,.46,tilt,0,D])
      blocks.push([d*x,height*.34,z+r*.66,.025,height*.6,.019,ice,.86,tilt])
    }
    blocks.push([d*.695,.03,.25,.112,.136,.112,gold,0,.27,0,D])
    blocks.push([d*1.225,.43,-.14,.062,.062,.062,brass,.48,D,0,D])
    blocks.push([d*1.019,.702,-.18,.035,.035,.035,ice,.65,D])
  }
  for(const [z,r,c,l] of [[1.105,.19,gold,0],[1.158,.141,ink,0],[1.201,.087,ice,1]]){
    blocks.push([0,-.102,z,r,r,.086,c,l,D])
  }
  return blocks
}

function tableau(item,vest){
  const camera=rotate(.224,0,0),body=camera.clone().multiply(rotate(0,.49,0))
  const boxes=project(plinth(),camera),hands=[],lights=[]
  for(const {name,pivot,blocks} of character('hero','standard',true,vest).rig){
    const frame=body.clone().multiply(new Matrix4().makeTranslation(...pivot))
    const right=name.endsWith('R'),side=right?1:-1
    if(name==='head'){
      frame.multiply(rotate(-.099,-.152,-.047))
      lights.push([vector(0,.754,.699).applyMatrix4(frame),.364,vestFinish(vest)?.glow||0xffb63c])
      for(const d of [-1,1])lights.push([vector(.17*d,.425,.482).applyMatrix4(frame),.182,0x38edff])
    }
    if(name==='scarf')frame.multiply(rotate(.198,-.168,-.22))
    if(name.startsWith('leg')){
      boxes.push(...project([[side*.33,.013,-side*.08+.052,.476,.004,.652,0x081225,0,0,0,side*.147]],body))
      frame.multiply(rotate(0,side*.147,side*.163))
      frame.multiply(new Matrix4().makeTranslation(0,.031,right?-.079:.079))
    }
    if(name.startsWith('arm')){
      const spread=item.kind==='bow'?.627:.26
      frame.multiply(rotate(right?-.588:-.42,right?.087:-.214,right?spread:-.286))
      if(right||item.pair||item.key==='miner'){
        const grip=vector(0,-.58,.137).applyMatrix4(frame)
        hands.push([right||item.pair?item:weaponModel(8),side,grip])
      }
    }
    boxes.push(...project(blocks,frame))
  }
  const top=max(...boxes.map(b=>b.center.y+extent(b.axes,'y')))
  const bottom=min(...boxes.map(b=>b.center.y-extent(b.axes,'y')))
  const zoom=(size-9)/(top-bottom),base=4+top*zoom
  const origin=item.pair?110:99
  // Fit each casting about its unscaled grip. A hammer's silhouette needs
  // more lateral room than a spearhead, even if both shafts are equally long.
  for(const [w,side,grip] of hands){
    const {kind}=w
    let pitch=-1.08,yaw=1.19,roll=-.19,k=.89
    if(kind==='bow'){pitch=.16;yaw=1.18;roll=-.35;k=.75}
    if(kind==='crossbow'){pitch=side<0?.55:-.12;yaw=1.01;roll=-.91;k=side<0?.57:.83}
    if(kind==='dagger'){pitch=side<0?.421:-.935;yaw=1.06;k=.96}
    if(kind==='gauntlet'){pitch=side<0?.28:-.357;yaw=.73;k=1.09}
    if(kind==='scythe'){pitch=-1.47;yaw=1.29;roll=.08}
    if(kind==='axe'||kind==='staff'||kind==='hammer')pitch=-1.167
    const arm=project(w.pair?w.blocks:w.preview,rotate(pitch,side*yaw,side*roll,'YXZ'))
    for(const {center,axes} of arm){
      const dx=extent(axes,'x'),dy=extent(axes,'y')
      const right=(size-origin-4)/zoom-grip.x,left=(origin-4)/zoom+grip.x
      k=min(k,right/max(.001,dx+center.x),left/max(.001,dx-center.x),
        (top-grip.y)/max(.001,dy+center.y),(grip.y+.035)/max(.001,dy-center.y))
    }
    for(const b of arm){
      b.center.multiplyScalar(k).add(grip)
      for(const axis of b.axes)axis.multiplyScalar(k)
      boxes.push(b)
    }
  }
  for(const {center,axes} of boxes){
    center.multiplyScalar(zoom)
    center.x+=origin;center.y=base-center.y
    for(const a of axes){a.multiplyScalar(zoom);a.y=-a.y}
  }
  // Concentric translucent glints keep the eyes and headlamp readable.
  // These are local colours only, with no SVG filters or global ids.
  let glints=''
  for(const [point,r,color] of lights){
    const x=round(origin+point.x*zoom),y=round(base-point.y*zoom)
    for(let i=1;i<=7;i++){
      glints+='<circle cx="'+x+'" cy="'+y+'" r="'+round(i*r*zoom/7)+'" fill="#'+color.toString(16).padStart(6,'0')+'" opacity=".062"/>'
    }
  }
  return {boxes,glints}
}

// Draw the three visible faces of each cuboid directly into a depth buffer.
// A narrow bevel along the lit edges keeps armour plates separate at UI size.
function raster(boxes){
  const depth=new Float32Array(size*size).fill(-999),ink=new Uint32Array(depth.length)
  for(const {center,axes,color,glow} of boxes){
    for(let k=0;k<3;k++){
      const n=axes[k],s=Math.sign(n.z)
      const a=axes[(k+1)%3],b=axes[(k+2)%3],det=a.x*b.y-a.y*b.x
      if(abs(det)<.001)continue
      const x=center.x+s*n.x,y=center.y+s*n.y,z=center.z+abs(n.z)
      const w=abs(a.x)+abs(b.x),h=abs(a.y)+abs(b.y)
      const normal=s/n.length()
      const light=normal*(-.478*n.x-.754*n.y+.449*n.z)
      const rim=max(0,normal*(.92*n.x-.33*n.y-.15*n.z))
      const gain=.614+.64*light+.436*glow
      const spec=max(0,light-.71)*119+glow*14
      const channel=(shift,tint,cold)=>min(255,max(0,((color>>shift)&255)*gain+spec*tint+cold*rim))|0
      const r=channel(16,1,8),g=channel(8,.91,58),blue=channel(0,.78,89)
      const edgeA=.84*Math.hypot(b.x,b.y)/abs(det),edgeB=.84*Math.hypot(a.x,a.y)/abs(det)
      for(let j=Math.ceil(y-h);j<=y+h;j++)for(let i=Math.ceil(x-w);i<=x+w;i++){
        const u=((i-x)*b.y-(j-y)*b.x)/det,v=((j-y)*a.x-(i-x)*a.y)/det
        if(abs(u)>1||abs(v)>1)continue
        const p=j*size+i,t=z+a.z*u+b.z*v
        if(depth[p]>t)continue
        depth[p]=t
        const bright=(abs(u)>1-edgeA&&u*(a.x+a.y*2)<0)||(abs(v)>1-edgeB&&v*(b.x+b.y*2)<0)
        const l=bright?round(21+max(0,light)*44+glow*16):0
        ink[p]=min(r+l,255)<<16|min(g+l,255)<<8|min(blue+l,255)
      }
    }
  }
  // A few screen-space depth taps give joints contact shadows, a warm key
  // along the left silhouette and a cool reflected edge on the right.
  const pixels=new Uint32Array(depth.length)
  for(let p=size+1;p<depth.length-size-1;p++){
    const z=depth[p],color=ink[p]
    if(z===-999){
      if(depth[p-1]>z||depth[p+1]>z||depth[p-size]>z||depth[p+size]>z)pixels[p]=0x071222
      continue
    }
    let shadow=0
    if(depth[p-size]>z+1.6)shadow+=2
    if(depth[p-1]>z+1.8)shadow++
    if(depth[p+1]>z+2)shadow++
    if(depth[p-3*size-2]>z+4)shadow+=2
    if(depth[p-6*size-4]>z+8)shadow++
    const key=depth[p-1]<z-7||depth[p-size]<z-7
    const cold=depth[p+1]<z-7
    const shade=1-min(3,shadow>>1)*.154
    const channel=(shift,w,c)=>min(15,round((((color>>shift)&255)*shade+(key?w:0)+(cold?c:0))/17))*17
    pixels[p]=(channel(16,76,19)<<16)|(channel(8,47,107)<<8)|channel(0,25,138)||0x071222
  }
  return pixels
}

// Coalesce equal runs vertically, then use a single path per pigment.
function sprite(pixels){
  const paths=new Map()
  for(let p=0;p<pixels.length;p++){
    const ink=pixels[p]
    if(!ink)continue
    let w=1,h=1
    while(pixels[p+w]===ink)w++
    pixels.fill(0,p,p+w)
    outer:for(let q=p+size;pixels[q]===ink;q+=size){
      for(let j=1;j<w;j++)if(pixels[q+j]!==ink)break outer
      pixels.fill(0,q,q+w);h++
    }
    const x=p%size,y=(p/size)|0
    paths.set(ink,(paths.get(ink)||'')+`M${x} ${y}h${w}v${h}H${x}Z`)
  }
  return Array.from(paths,([ink,d])=>`<path fill="#${ink.toString(16).padStart(6,'0')}" d="${d}"/>`).join('')
}

export function packHero(weaponId,vestId=0){
  const item=weaponModel(weaponId)||weaponModel(0)
  const vest=vestFinish(vestId)?vestId:0
  const key=item.id+'-'+vest
  if(cache.has(key))return cache.get(key)
  const {boxes,glints}=tableau(item,vest)
  const paths=sprite(raster(boxes))
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="220" height="220" aria-hidden="true" shape-rendering="crispEdges">${paths}${glints}</svg>`
  if(cache.size>=12)cache.delete(cache.keys().next().value)
  cache.set(key,svg)
  return svg
}
