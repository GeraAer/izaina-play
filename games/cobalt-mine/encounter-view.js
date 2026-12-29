import * as T from './vendor/three.module.min.js'
import {MINE_RADIUS,PULSE_RADIUS,AID_RADIUS} from './encounters.js'

const {PI,sin,cos}=Math,tau=2*PI
const basalt=0x19263c,iron=0x46586b,copper=0x98532b,brass=0xdf9a36
const cream=0xfff9c2,gold=0xffcc4e,amber=0xf99118,hot=0xff471c,red=0xc32816
const green=0x168560,mint=0x54ffa0,white=0xf2ffed,ice=0x6cffff
const box=new T.Object3D(),color=new T.Color()

function batch(scene,name,geometry,mat,capacity){
  const m=new T.InstancedMesh(geometry,mat,capacity)
  m.name=name;m.count=0;m.visible=false;m.frustumCulled=false
  m.setColorAt(0,color)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.instanceColor.setUsage(T.DynamicDrawUsage)
  scene.add(m)
  return m
}
function block(m,x,y,z,w,h,d,tint,yaw=0,roll=0,pitch=0){
  box.position.set(x,y,z);box.scale.set(w,h,d)
  box.rotation.set(pitch,yaw,roll,'YXZ');box.updateMatrix()
  m.setMatrixAt(m.count,box.matrix)
  m.setColorAt(m.count++,color.setHex(tint))
}
function rim(m,o,y,r,n,width,edge,tint,progress=1,rotation=0){
  const amount=Math.round(n*progress)
  for(let j=0;j<amount;j++){
    const a=tau*j/n+rotation
    block(m,o.x+r*sin(a),y,o.z+r*cos(a),width,.039,edge,tint,a)
  }
}

// Derive everything from simulation ticks. Pausing, seeking or hiding a room
// can't change the mining countdown, the danger area or the drop position.
export class EncounterView {
  constructor(scene,s){
    this.scene=scene;this.s=s
    this.layers=[]
  }
  build(){
    const body=this.body=batch(this.scene,'Mine / survey gear',new T.BoxGeometry(),
      new T.MeshStandardMaterial({roughness:.73,metalness:.16}),56)
    const light=this.light=batch(this.scene,'Mine / signals',new T.BoxGeometry(),
      new T.MeshBasicMaterial({toneMapped:false}),228)
    const field=this.field=batch(this.scene,'Mine / pulse field',new T.CircleGeometry(1,48),
      new T.MeshBasicMaterial({depthWrite:false,transparent:true,opacity:.22}),4)
    this.layers=[body,light,field]
  }
  vein(v,tick,hz){
    const {x,z}=v,{body:b,light:l,field:f}=this
    const t=(tick-v.born)/hz
    const active=v.pulseAt>0&&!v.spent
    const energy=active?1-(v.pulseAt-tick)/v.warning:0
    const signal=active?hot:v.spent?ice:gold
    // Brass collar, segmented progress display and short prongs. Keep the
    // centre low enough for a miner standing on top to remain legible.
    block(b,x,.177,z,1.31,.225,1.31,basalt,PI/4)
    block(b,x,.304,z,1.17,.101,1.17,copper,PI/4)
    block(b,x,.36,z,.915,.084,.915,iron,PI/4)
    for(let i=0;i<4;i++){
      const a=i*PI/2,dx=sin(a),dz=cos(a)
      block(b,x+.718*dx,.438,z+.718*dz,.266,.448,.254,basalt,a)
      block(b,x+.718*dx,.595,z+.718*dz,.319,.115,.317,brass,a)
      block(l,x+.718*dx,.693,z+.718*dz,.163,.111,.17,signal,a)
    }
    rim(l,v,.295,MINE_RADIUS,32,.258,.073,gold)
    rim(l,v,.311,MINE_RADIUS-.158,40,.211,.114,cream,v.progress/v.required)
    block(f,x,.146,z,MINE_RADIUS,MINE_RADIUS,1,amber,0,0,-PI/2)
    const y=1.066+.117*sin(t*3.38)
    block(b,x,y,z,.592,.592,.495,copper,t*1.66,PI/4)
    block(l,x,y,z,.406,.406,.565,signal,t*1.66,PI/4)
    block(l,x,y,z,.218,.218,.586,cream,t*1.66,PI/4)
    for(let i=0;i<9;i++){
      const phase=(i/9+t*.53)%1,a=i*2.41+t*1.2,r=.396+.441*phase
      const w=.093*(1-phase)
      block(l,x+sin(a)*r,.65+1.76*phase,z+cos(a)*r,w,w*2.116,w,i%3?signal:cream,a)
    }
    if(!active)return
    // The outer ring is the actual hit test. The inner wave reaches the
    // perimeter on the damage tick, and a red floor remains visible between.
    block(f,x,.181,z,PULSE_RADIUS,PULSE_RADIUS,1,red,0,0,-PI/2)
    rim(l,v,.325,PULSE_RADIUS,48,.406,.103,hot)
    const r=.84+(PULSE_RADIUS-.84)*energy
    rim(l,v,.347,r,36,r*.173,.076,energy>.79?cream:hot)
    for(let i=0;i<8;i++){
      const a=tau*i/8,r=PULSE_RADIUS-.325
      const dx=x+r*sin(a),dz=z+r*cos(a)
      for(let side=-1;side<=1;side+=2){
        block(l,dx+side*.09*cos(a),.348,dz-side*.09*sin(a),.086,.067,.295,
          sin(24*t)>0?cream:hot,a+side*.731)
      }
    }
  }
  aid(a,tick,hz){
    const {body:b,light:l,field:f}=this,{x,z}=a
    const t=(tick-a.born)/hz
    const fall=Math.max(0,(a.lands-tick)/(a.lands-a.born))
    const h=fall>0?5.37*fall*fall:.157*Math.max(0,1-(t-1)*3.5)*Math.abs(sin((t-1)*18))
    const y=.591+h
    block(f,x,.142,z,AID_RADIUS,AID_RADIUS,1,green,0,0,-PI/2)
    rim(l,a,.214,AID_RADIUS,24,.294,.087,mint,1,t*.496)
    block(b,x,y,z,1.327,.793,1.084,green)
    block(b,x,y-.336,z,1.405,.156,1.131,basalt)
    block(b,x,y+.357,z,1.407,.175,1.149,iron)
    for(let i=0;i<4;i++){
      const side=i%2?-1:1
      block(b,x+side*.574,y,z+(i<2?1:-1)*.474,.183,.667,.206,basalt)
    }
    for(let side=-1;side<=1;side+=2){
      block(l,x,y,z+side*.563,.488,.124,.058,white)
      block(l,x,y,z+side*.561,.128,.481,.055,white)
      block(l,x+side*.689,y,z,.06,.123,.481,white)
      block(l,x+side*.686,y,z,.056,.474,.129,white)
    }
    block(l,x,y+.458,z,.481,.053,.128,white)
    block(l,x,y+.46,z,.127,.056,.483,white)
    const hover=y+1.24+sin(t*3.93)*.097
    block(l,x,hover,z,.635,.17,.17,mint,t)
    block(l,x,hover,z,.17,.17,.635,mint,t)
    block(l,x,hover,z,.183,.635,.183,white,t)
  }
  draw(){
    const {encounters:state,p,tick}=this.s
    const v=state?.vein,a=state?.aid
    const nearV=v&&Math.hypot(v.x-p.x,v.z-p.z)<25
    const nearA=a&&Math.hypot(a.x-p.x,a.z-p.z)<25
    if(!this.layers.length){
      if(!nearV&&!nearA)return
      this.build()
    }
    for(const m of this.layers)m.count=0
    if(nearV)this.vein(v,tick,state.hz)
    if(nearA)this.aid(a,tick,state.hz)
    for(const m of this.layers){
      m.visible=m.count>0
      if(m.visible){
        m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
      }
    }
  }
  dispose(){
    for(const m of this.layers){
      m.removeFromParent();m.dispose();m.geometry.dispose();m.material.dispose()
    }
    this.layers=[]
  }
}
