import * as T from './vendor/three.module.min.js'
import {rng,walkable} from './map.js'
import {ribbonMaterial,fragmentMaterial} from './fx-shaders.js'
import {colors,enemies,CHANNEL,HZ} from './sim.js'
import {cutPhase} from './actors.js'
import {weaponModel} from './weapon-view.js'

const {sin,cos,PI,abs}=Math, tau=2*PI
const clamp=t=>Math.max(0,Math.min(1,t)),mix=(a,b,t)=>a+(b-a)*t
function ease(t){t=clamp(t);return t*t*(3-2*t)}
const aqua=0x20eaff,blue=0x268aff,ice=0xb8ffff,snow=0xfffdec
const amber=0xffae20,gold=0xffed89,orange=0xff6d19,red=0xff3619,hot=0xff9664
const mint=0x69ff99,green=0x37f583,rock=0x664860,coal=0x342a47
const amethyst=0xc277ff,lilac=0xf3d6ff
const elements={steel:ice,fire:orange,ice:aqua,storm:0xb397ff,blood:0xff3053,void:amethyst,wind:0x46ffd0,venom:0x91fc4e,light:gold}
const loot=colors.map(c=>parseInt(c.slice(1),16))
const matrix=new T.Matrix4(),quat=new T.Quaternion(),size=new T.Vector3()
const spin=new T.Euler(),pos=new T.Vector3(),tint=new T.Color()
const unit=new T.Vector3(0,0,1),axis=new T.Vector3()
const priority={arc:1,hazard:2,shard:3,halo:4}

// Ribbons, blast fronts and attack telegraphs share an indexed strip buffer.
// The inner and outer edges have independent alpha. One draw per ribbon shader.
class Strips {
  constructor(scene,trail,capacity){
    this.capacity=capacity
    const g=this.geometry=new T.BufferGeometry()
    const indices=new Uint16Array(capacity*6)
    for(let i=0;i<capacity;i++){
      const j=i*2
      indices.set([j,j+1,j+2,j+2,j+1,j+3],i*6)
    }
    g.setIndex(new T.BufferAttribute(indices,1))
    this.xyz=new T.BufferAttribute(new Float32Array((capacity+1)*6),3).setUsage(T.DynamicDrawUsage)
    this.rgba=new T.BufferAttribute(new Float32Array((capacity+1)*8),4).setUsage(T.DynamicDrawUsage)
    g.setAttribute('position',this.xyz);g.setAttribute('color',this.rgba)
    const mat=ribbonMaterial(!trail)
    this.mesh=new T.Mesh(g,mat)
    this.mesh.name=trail?'Rifts / light trails':'Rifts / attack areas'
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=trail?priority.arc:priority.hazard
    scene.add(this.mesh)
    this.reset()
  }
  reset(){this.mesh.visible=false;this.n=0}
  // Degenerate index triangles prevent a bridge between separate strips.
  pair(x,y,z,X,Y,Z,inner,outer,start=false){
    if(this.n>=this.capacity)return
    const i=this.n++
    this.xyz.setXYZ(i*2,x,y,z);this.xyz.setXYZ(i*2+1,X,Y,Z)
    this.rgba.setXYZW(i*2,tint.r,tint.g,tint.b,inner)
    this.rgba.setXYZW(i*2+1,tint.r,tint.g,tint.b,outer)
    const seam=(i-1)*6,ix=this.geometry.index.array
    if(i>0&&start){
      ix.fill(2*i,seam,seam+6)
    }else if(i>0&&ix[seam]!==2*i-2){
      const j=2*i-2
      ix[seam]=j;ix[seam+1]=j+1;ix[seam+2]=j+2
      ix[seam+3]=j+2;ix[seam+4]=j+1;ix[seam+5]=j+3
    }
  }
  ring(x,y,z,r,w,c,alpha,start=0,sweep=tau,inner=alpha){
    tint.setHex(c)
    const segments=Math.max(3,Math.ceil(abs(sweep)*Math.min(14,5+r*1.6)))
    const low=Math.max(0,r-w)
    for(let i=0;i<=segments;i++){
      const a=start+sweep*i/segments,s=sin(a),q=cos(a)
      this.pair(x+s*low,y,z+q*low,x+s*r,y,z+q*r,inner,alpha,!i)
    }
  }
  // Draw a tapered lane in the direction of an incoming projectile.
  line(x,y,z,a,near,far,w,c,alpha,fade=alpha){
    tint.setHex(c)
    const s=sin(a),q=cos(a),dx=q*w*.5,dz=-s*w*.5
    this.pair(x+s*near-dx,y,z+q*near-dz,x+s*near+dx,y,z+q*near+dz,alpha,alpha,true)
    this.pair(x+s*far-dx,y,z+q*far-dz,x+s*far+dx,y,z+q*far+dz,fade,fade)
  }
  flush(){
    if(this.n<2)return
    this.mesh.visible=true
    this.geometry.setDrawRange(0,(this.n-1)*6)
    upload(this.xyz,this.n*6);upload(this.rgba,this.n*8);upload(this.geometry.index,(this.n-1)*6)
  }
  dispose(){
    this.mesh.removeFromParent();this.geometry.dispose();this.mesh.material.dispose()
  }
}
function upload(attribute,length){
  attribute.clearUpdateRanges();attribute.addUpdateRange(0,length);attribute.needsUpdate=true
}
class Instances {
  constructor(scene,glow,capacity){
    this.capacity=capacity
    const geometry=glow?new T.PlaneGeometry():new T.BoxGeometry()
    const material=fragmentMaterial(glow)
    if(glow){
      this.energy=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage)
      geometry.setAttribute('energy',this.energy)
    }else{
      this.shape=new T.InstancedBufferAttribute(new Uint8Array(capacity),1).setUsage(T.DynamicDrawUsage)
      geometry.setAttribute('fxShape',this.shape)
    }
    const mesh=this.mesh=new T.InstancedMesh(geometry,material,capacity)
    mesh.name=glow==='radiant'?'Rifts / radiance':glow?'Rifts / glows':'Rifts / shards'
    mesh.renderOrder=glow==='radiant'?priority.arc+.5:glow?priority.halo:priority.shard
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.setColorAt(0,tint);mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    scene.add(mesh)
    this.reset()
  }
  reset(){this.mesh.visible=false;this.mesh.count=0}
  put(x,y,z,w,h,d,q,c,k=1,style=0){
    const m=this.mesh
    if(m.count>=this.capacity||k<=0||w<=0||h<=0)return
    pos.set(x,y,z);size.set(w,h,d)
    m.setMatrixAt(m.count,matrix.compose(pos,q,size))
    if(this.energy)this.energy.setXY(m.count,k,style)
    else this.shape.setX(m.count,style)
    m.setColorAt(m.count++,tint.setHex(c))
  }
  block(x,y,z,w,h,d,c,pitch=0,yaw=0,roll=0){
    this.put(x,y,z,w,h,d,quat.setFromEuler(spin.set(pitch,yaw,roll)),c)
  }
  streak(x,y,z,w,length,dx,dy,dz,c,profile=1){
    axis.set(dx,dy,dz).normalize()
    this.put(x,y,z,w,w,length,quat.setFromUnitVectors(unit,axis),c,1,profile)
  }
  flush(){
    const m=this.mesh
    if(!m.count)return
    if(this.energy)upload(this.energy,m.count*2)
    else upload(this.shape,m.count)
    m.visible=true;upload(m.instanceMatrix,16*m.count);upload(m.instanceColor,3*m.count)
  }
  dispose(){
    const m=this.mesh
    m.removeFromParent();m.dispose();m.geometry.dispose();m.material.dispose()
  }
}

// Dense active prefix with constant-time swap removal. Overflow is cosmetic
// and never consumes simulation RNG or changes authoritative events.
class Pool {
  constructor(capacity){this.items=Array.from({length:capacity},()=>({}));this.n=0}
  take(){
    if(this.n===this.items.length)return null
    const item=this.items[this.n++]
    item.age=0
    return item
  }
  free(i){
    const item=this.items[i]
    this.items[i]=this.items[--this.n];this.items[this.n]=item
  }
}

export class CombatFX {
  constructor(scene,game){
    this.game=game;this.scene=scene
    this.rand=rng((game.m?.seed||7)^0x77c64d3)
    this.shards=new Instances(scene,false,640)
    this.glows=new Instances(scene,true,112)
    this.warnings=new Strips(scene,false,2400)
    this.arcs=new Strips(scene,true,1800)
    this.layers=[this.shards,this.glows,this.warnings,this.arcs]
    this.particles=new Pool(320);this.events=new Pool(72)
    this.camera=new T.Quaternion();this.inverseCamera=new T.Quaternion()
    this.footfall=-1;this.rollTick=-1
    this.previous=[];this.pending=new Pool(64)
    this.lanes=new WeakMap()
  }
  dispose(){for(const batch of this.layers)batch.dispose()}
  socket(marker,cam){
    const w=marker.matrixWorld.elements,c=cam.matrixWorld.elements
    const r=Math.hypot(w[0],w[1],w[2])
    this.halo(w[12]+c[8]*.136,w[13]+c[9]*.136,w[14]+c[10]*.136,r,marker.tint,marker.power)
  }
  halo(x,y,z,r,c,power=.48){
    this.glows.put(x,y,z,r,r,1,this.camera,c,power)
  }
  particle(x,y,z,vx,vy,vz,c,w,life,gravity=16,shape='chip'){
    const b=this.particles.take()
    if(!b)return
    b.x=x;b.y=y;b.z=z;b.vx=vx;b.vy=vy;b.vz=vz;b.c=c;b.w=w;b.life=life
    b.gravity=gravity;b.shape=shape;b.spin=(this.rand()-.5)*26
  }
  scatter(x,y,z,c,c2,n,r,up,w,shape='chip',angle=0,spread=tau){
    const rand=this.rand
    for(let i=0;i<n;i++){
      const a=angle+spread*((i+rand())/n-.5),v=r*(.23+.77*rand())
      this.particle(x,y,z,sin(a)*v,up*(.36+.9*rand()),cos(a)*v,i%3?c:c2,w*(.55+.72*rand()),
        .27+.32*rand(),shape==='spark'?9:17,shape)
    }
  }
  effect(e,live=false){
    if(!live&&e.contact&&e.kind!=='slash'){
      const h=e.contact,delay=h.delay+(e.kind==='kill'?h.hold+.036:0)
      if(delay>0){
        const slot=this.pending.take()
        if(slot){slot.event=e;slot.start=this.game.tick+delay*HZ;return}
      }
    }
    const {kind,x,z,value,tag,source,critical,empowered}=e,p=this.game.players?.[e.owner]||this.game.p
    const a=e.angle??p.angle??0,combo=e.contact?.combo||p.combo||1
    const item=weaponModel(e.weapon??p.weapon),element=e.element??item?.element
    const tone=item&&item.element===element?item.color:elements[element]
    const power=e.contact?.hard||critical||empowered||source==='slash'&&combo===3
    let life,c,y=tag==='boss'?1.92:tag==='elite'?1.32:1.09
    // combatHeight applies stair elevation once to each streamed vertex.
    const skin=tag==='boss'?1.016:tag==='elite'?.726:.563
    switch(kind){
      case 'slash': life=combo===3||item?.kind==='scythe'?.344:.268;c=tone??(empowered?amethyst:combo===3?gold:aqua);break
      case 'element':
        if(e.charging){
          this.scatter(x,.73,z,0xb495ff,snow,4,1.35,3.94,.048,'spark')
          return
        }
        life=element==='storm'?.398:element==='ice'?.53:.439
        c=tone??aqua
        this.scatter(x,.546,z,c,item?.edge??snow,6,3.65,3.66,.061,'spark')
        break
      case 'burst':
        life=.54;c=empowered?amethyst:aqua
        this.scatter(x,.42,z,c,ice,32,12,6,.081,'spark')
        this.scatter(x,.36,z,blue,ice,14,8,6,.134)
        break
      case 'dash':
        life=.34;c=aqua
        this.scatter(x,.22,z,ice,blue,8,3.9,3,.068,'spark',(p.rollDir??a)+PI,1.9)
        break
      case 'bolt':
        life=.147;c=tone??(empowered?amethyst:ice)
        this.scatter(x+.91*sin(a),1.05,z+.91*cos(a),tone??(empowered?amethyst:aqua),item?.edge??ice,empowered?12:7,5,2,.055,'spark',a,1.62)
        break
      case 'hit':
      case 'ouch':{
        if(kind==='hit'&&!e.contact&&(source==='burn'||source==='poison'||source==='bleed'||source==='arc'||source==='element'||source==='burst')){
          // Residual damage is already described by the active spell.
          this.scatter(x,y,z,tone??amber,item?.edge??snow,3,1.75,2.54,.05,'spark')
          return
        }
        life=power?.235:e.contact?.heavy?.219:e.contact?.bolt?.145:.174
        c=kind==='ouch'?red:tone??(critical?gold:empowered?amethyst:power?amber:ice)
        const dir=kind==='ouch'?a+PI:source==='bolt'?a:Math.atan2(x-p.x,z-p.z)
        const sx=x-skin*sin(dir),sz=z-skin*cos(dir)
        if(source==='slash'){
          // Only the corresponding player's current swing catches on armour.
          for(let i=this.events.n-1;i>=0;i--){
            const swing=this.events.items[i]
            if(swing.kind==='slash'&&swing.owner===p&&swing.tick===this.game.tick){swing.connected=true;break}
          }
        }
        if(!e.contact)this.scatter(sx,y,sz,kind==='ouch'?hot:c,kind==='hit'&&item?item.edge:amber,power?16:9,power?8:6,3.3,power?.083:.064,'spark',
          source==='bolt'?dir+PI:dir,source==='bolt'?2.65:4.44)
        if(power||e.contact?.heavy)this.scatter(sx,y,sz,rock,coal,6,4.7,4.75,.151,'chip',dir,3.4)
        if(e.contact?.broken){
          this.scatter(sx,y,sz,0xfdb54b,0x89e7ff,9,5.82,5.7,.222,'chip',dir,4.1)
          c=gold
        }
        break
      }
      case 'kill':{
        life=.35;c=orange
        const k=1+(+value||0)*.52
        this.scatter(x,y,z,tag==='boss'?amber:red,amber,Math.round(14*k),5*k,4.6,.087,'spark')
        this.scatter(x,y*.8,z,coal,rock,Math.round(15*k),4.4*k,5,.266*k)
        break
      }
      case 'boss':life=.72;c=amber;break
      case 'slam':
        life=.44;c=red
        this.scatter(x,.22,z,orange,gold,18,Math.max(5,value*3),4,.081,'spark')
        this.scatter(x,.25,z,rock,coal,11,Math.max(5,value*2.3),4.6,.183)
        break
      case 'heal':
        life=.68;c=mint
        for(let i=0;i<9;i++){
          const q=tau*i/9,r=.52+.68*this.rand()
          this.particle(x+r*sin(q),.5+this.rand(),z+r*cos(q),0,2.22,0,i%2?mint:green,.203,.49+.28*this.rand(),0,'plus')
        }
        break
      case 'loot':life=.924;c=loot[value[0]]||ice;break
      case 'chest':
        life=.63;c=amber
        this.scatter(x,1,z,amber,gold,19,3.15,6.6,.108)
        break
      default:return
    }
    const f=this.events.take()
    if(!f)return
    f.kind=kind;f.x=x;f.y=y;f.z=z;f.life=life;f.c=c;f.value=value;f.combo=combo
    f.a=kind==='slash'&&Number.isFinite(value)?value:kind==='dash'?(p.rollDir??a):a
    f.seed=this.rand()*tau;f.skin=skin;f.owner=p;f.tick=this.game.tick;f.connected=false
    f.source=source;f.power=power;f.critical=critical;f.empowered=empowered
    f.contact=e.contact
    f.dir=source==='bolt'?a:Math.atan2(x-p.x,z-p.z)
    // One primary flash per tight group. Preserve every damage event and
    // source-target path. Extra jumps get only the connecting filament.
    f.fromX=e.fromX;f.fromZ=e.fromZ;f.link=false
    if(kind==='element'&&element==='storm')for(let j=this.events.n-2;j>=0;j--){
      const o=this.events.items[j]
      if(o.kind==='element'&&o.element==='storm'&&o.age<.1&&(o.x-x)**2+(o.z-z)**2<6.25){
        if(!Number.isFinite(e.fromX)){f.fromX=o.x;f.fromZ=o.z}
        f.link=true;break
      }
    }
    if(kind==='slash'&&e.contact)f.connected=true
    f.item=item;f.element=element
  }
  // A thrust, a ground strike and a sweep share the weapon clock but reach
  // different parts of the arena. Keep these in the existing four batches.
  strike(f,t){
    const {x,z,a,c,item,combo}=f
    const slam=item.kind==='hammer',punch=item.kind==='gauntlet'
    const progress=cutPhase(t*f.life,1,f.connected,f.contact)
    const fade=1-ease((t-.33)/.67),s=sin(a),q=cos(a)
    const offset=punch?(combo===2?-.31:.31):.14
    const cx=x+offset*q,cz=z-offset*s
    if(slam){
      if(f.contact&&t*f.life<f.contact.delay)return
      const ox=cx+s*1.84,oz=cz+q*1.84,r=1.35*ease(t*1.64)+.13
      // The hammer blows the floor apart in the direction of travel.
      for(let j=-2;j<=2;j++){
        const angle=a+j*.56,span=r*(j%2?.86:1.12)
        this.arcs.line(ox,.137,oz,angle,.15,span,.166*fade,0x472b28,fade,0)
      }
      for(let i=0;i<7;i++){
        const h=f.seed+i*tau/7,dx=sin(h),dz=cos(h)
        this.shards.streak(ox+dx*r*.88,.299+.371*sin(PI*t),oz+dz*r*.88,.13*fade,.621*fade,dx,.846,dz,i%2?c:item.edge)
      }
      this.halo(ox,.439,oz,3.1,c,.43*fade)
      return
    }
    const r=.83+(item.reach-1.1)*ease(progress*1.97),y=(punch?1.19:.953)
    const ox=cx+s*r,oz=cz+q*r
    this.arcs.line(cx,y,cz,a,.429,r,punch?.438:.234,c,0,.94*fade)
    this.arcs.line(cx,y+.013,cz,a,.682,r+.224,.075,item.edge,.06*fade,fade)
    this.arcs.line(cx,.16,cz,a,.577,r,.468,c,0,.43*fade)
    this.halo(ox,y,oz,punch?2.385:1.674,c,.94*fade)
    for(let i=0;i<(punch?7:4);i++){
      const h=t*2.21+i*tau/(punch?7:4),v=(punch?.35:.18)*cos(h)
      this.shards.streak(ox+q*v,y+(punch?.35:.18)*sin(h),oz-s*v,.061*fade,(punch?.54:.957)*fade,s+q*v,.281*sin(h),q-s*v,i%2?c:item.edge)
    }
  }
  trail(f,t){
    const {x,z,a,combo,c,item}=f
    const kind=item?.kind
    const third=combo===3&&!item?.pair&&kind!=='spear'&&kind!=='rapier'||kind==='scythe'
    const sign=third?1:combo===2?-1:1
    if(!third&&(kind==='spear'||kind==='rapier'||kind==='gauntlet'||kind==='hammer'))return this.strike(f,t)
    // The contact edge has a firm silhouette. The edge colour is kept
    // separate from the metal sparks, even when using elemental weapons.
    const start=sign*1.46+a,release=cutPhase(t*f.life,third?3:1,f.connected,f.contact)
    const sweep=third?tau:2.95,head=release*sweep
    const life=kind==='dagger'?.72:third?.95:.84
    const tail=Math.max(head-(third?3.8:2.1),head*ease((t-.25)/(life-.25)))
    if(head-tail<.028)return
    const strength=(1-ease((t-.39)/(life-.39)))*(f.connected?.98:.74)
    const radius=item?Math.min(4.71,item.reach-(third?.09:.371)):third?2.93:2.46
    const thick=kind==='dagger'?.36:kind==='greatsword'||kind==='axe'?.91:third?.85:.635
    const dx=f.owner.x-x,dz=f.owner.z-z,carry=Math.hypot(dx,dz)<2.2?1:0
    const n=Math.max(6,Math.ceil((head-tail)*10))
    const dual=kind==='dagger'
    for(let j=0;j<(dual?4:3);j++){
      const mirror=dual&&j>1,hand=mirror?-1:1,body=j===0||dual&&j===2
      const ribbon=j===2&&!dual
      const core=f.empowered?lilac:third?0xffedab:0xf0ffff
      tint.setHex(body?(f.empowered?amethyst:c):ribbon?c:core)
      for(let i=0;i<=n;i++){
        const q=i/n,d=mix(tail,head,q),angle=a+hand*(start-a-sign*d)
        // Calligraphic cut. Widen on the loaded part of the blade, then
        // draw into a pointed nose instead of ending in a blunt rectangle.
        const taper=Math.pow(sin(q*PI),.68)*(.37+q)
        const op=strength*(body?.96:ribbon?.68:1)*Math.min(1,q*3.8)
        const w=(body?thick:ribbon?.074:.133)*taper
        const r=radius-.27+.28*release+(ribbon?-.79+.45*q:body?0:.043)
        const s=sin(angle),k=cos(angle)
        const y=(third?1.13+.43*cos(d):1.14+sign*hand*.614*cos(d))-.092*release+(mirror?.18:0)
        const shift=hand*(third?.12:.36)
        const ox=x+cos(a)*shift+dx*carry*q,oz=z-sin(a)*shift+dz*carry*q
        this.arcs.pair(ox+s*(r-w),y+w*.42,oz+k*(r-w),ox+s*r,y,oz+k*r,body?.06*op:.98*op,op,i===0)
      }
    }
    if(f.connected&&release>.4){
      for(let j=0;j<5;j++){
        const q=.12+j*.18,d=mix(tail,head,q),h=start-sign*d
        const w=.053*strength,r=radius+.09+.19*sin(j*3.7)*t
        this.shards.streak(x+r*sin(h),1.14+.66*cos(d)*sign,z+r*cos(h),w,w*(3+4*q),cos(h),.17*sin(j),-sin(h),j%2?c:ice,5)
      }
    }
  }
  radiate(x,y,z,r,c,gain,style=0){
    if(gain<.009||r<=0)return
    if(!this.radiance){
      this.radiance=new Instances(this.scene,'radiant',96)
      this.layers.push(this.radiance)
    }
    // A horizontal quad hugs the shock front. Billboard flares obey scene
    // depth too, so a flash in the next room cannot shine through a wall.
    const q=style===2?quat.setFromEuler(spin.set(-PI/2,0,0)):this.camera
    this.radiance.put(x,y,z,r,style===1?r*.71:r,1,q,c,gain,style)
  }
  // Leader, return stroke, re-strike and residual current run on the
  // same clock. A chain is horizontal, only its first major hit reaches sky.
  lightning(f,t,fade){
    const {x,z,fromX,fromZ}=f
    const chain=Number.isFinite(fromX)&&Number.isFinite(fromZ)
    const big=+f.value>=2,sky=(big||!chain)&&!f.link
    const key=f.seed,tip=0xf4fcff,hot=0x89caff,violet=0x6d4aff
    const forkPhase=clamp((t-.395)*22)
    const strike=(1-ease((t-.174)/.26))+.68*forkPhase*(1-ease((t-.455)/.335))
    const watts=Math.min(1,strike+.24*fade)
    if(sky){
      this.radiate(x,1.27,z,big?6.38:3.37,violet,(big?1.07:.58)*watts)
      this.radiate(x,1.29,z,big?4.73:2.33,hot,1.36*strike,1)
    }
    // Several sharp elbows carry the charge. Fine cracks trace their own
    // paths without redrawing the main skeleton every frame.
    for(let pass=0;pass<(chain&&sky?2:1);pass++){
      const up=sky&&pass===0,steps=up?14:8
      const h0=up?(big?7.93:4.51):1.32
      const lean=(sin(key)>.0?1:-1)*(1.32+.7*cos(key*3))
      const x0=up?x+lean:chain?fromX:x+.6,z0=up?z-.71:chain?fromZ:z-.37
      let ax=x0,ay=h0,az=z0
      for(let i=1;i<=steps;i++){
        const q=i/steps,wave=sin(q*PI)
        const k=key+i*8.17
        const swing=.38*sin(key*1.7+q*13)+.29*sin(k)+.13*cos(1.88*k+forkPhase*2)
        const bx=mix(x0,x,q)+wave*(up?swing:.18*sin(k)),bz=mix(z0,z,q)+wave*.224*cos(k*1.62)
        const by=mix(h0,up?.41:1.14,q)+wave*(up?.161:.28)*cos(1.25*k)
        const width=(up?big?.176:.124:.088)*(.74+.39*wave+.11*sin(k))*(.16+.84*watts)
        if(!up||q>t*.84-.32){
          this.zap(ax,ay,az,bx,by,bz,width,up?hot:0xcfa4ff)
          if(i%2===0)this.radiate(bx,by,bz,up?2.52:1.17,violet,(up?.64:.32)*watts)
        }
        if(up&&big&&(i===3||i===6||i===9)&&watts>.28){
          let fx=bx,fy=by,fz=bz
          const sign=(i===6?1:-1)*(lean>0?1:-1)
          for(let j=0;j<5;j++){
            const u=k+2.2*j,dx=sign*(.34+.335*sin(u)),dz=-.17*sign+.17*sin(1.74*u),dy=-.27+.29*cos(u)
            this.zap(fx,fy,fz,fx+dx,fy+dy,fz+dz,width*(.58-.085*j),j<2?0x9c8cff:tip)
            fx+=dx;fy+=dy;fz+=dz
          }
        }
        ax=bx;ay=by;az=bz
      }
    }
    if(!sky)return
    const extent=(big?Math.min(3.4,+f.value):1.03)*(.16+.84*(1-(1-t)**4))
    for(let i=0;i<(big?7:4);i++){
      const a=key+i*(big?.898:1.571),scale=extent*(.81+.19*cos(i*27.71+key))
      let px=x,py=.2,pz=z
      for(let j=1;j<=4;j++){
        const r=j*.25*scale,angle=a+(j%2?.168:-.092)
        const bx=x+sin(angle)*r,bz=z+cos(angle)*r,by=.14+(j===2?.17:.025)*strike
        this.zap(px,py,pz,bx,by,bz,(5-j)*.022*fade,0xb4a5ff)
        px=bx;py=by;pz=bz
      }
      if(big){
        const length=(.46+.43*cos(i*2.69))*watts
        this.shards.streak(px,.26+length*.6,pz,.084*watts,length,sin(a)*.49,1,cos(a)*.49,tip,5)
      }
    }
  }
  zap(ax,ay,az,x,y,z,w,c){
    if(w<.009)return
    const dx=x-ax,dy=y-ay,dz=z-az,len=Math.hypot(dx,dy,dz)
    if(len>.001)this.shards.streak((ax+x)*.5,(ay+y)*.5,(az+z)*.5,w,len+w*.6,dx,dy,dz,c,2)
  }
  element(f,t){
    const {x,z,c,element,seed}=f
    const radius=Math.min(8,Math.max(.422,+f.value||.964))
    const fade=1-ease((t-.277)/.723),rise=sin(PI*ease(t))
    const r=radius*(1-(1-t)**4),edge=f.item?.element===element?f.item.edge:snow
    const wind=element==='wind',voided=element==='void',blood=element==='blood'
    const light=element==='light',frost=element==='ice'
    const ground=blood?radius*(1-t):r
    if(rise<.35)this.halo(x,.725,z,1.75,c,Math.max(0,1-t*4))
    if(element==='storm'){
      this.lightning(f,t,fade)
      return
    }
    if((frost||element==='fire')&&radius>1.2){
      const splinters=frost?5:7
      for(let i=0;i<splinters;i++){
        const a=seed+i*tau/splinters,d=r*(.69+.17*cos(seed+i*7.03))
        this.arcs.line(x,.14,z,a,.17*d,d,.224*fade,c,.023,.88*fade)
      }
    }
    if(Number.isFinite(f.fromX)&&Number.isFinite(f.fromZ)){
      const dx=x-f.fromX,dz=z-f.fromZ,a=Math.atan2(dx,dz),d=Math.hypot(dx,dz)
      this.arcs.line(f.fromX,.894,f.fromZ,a,0,d,.178*fade,c,.084*fade,.943*fade)
      this.arcs.line(f.fromX,.913,f.fromZ,a,0,d,.056*fade,edge,.037*fade,.819*fade)
      this.halo(f.fromX+dx*ease(t),.917,f.fromZ+dz*ease(t),1.57,c,fade)
    }
    if(wind||voided){
      // Two tapered streams in opposite winding directions.
      for(let side=-1;side<=1;side+=2){
        tint.setHex(side>0?edge:c)
        for(let i=0;i<=18;i++){
          const u=i/18,angle=seed+side*PI*.5+(wind?1:-1)*(tau*t+u*3.67)
          const reach=r*(wind?.701+u*.29:1-u*.743)
          const px=x+reach*sin(angle),pz=z+reach*cos(angle),y=.173+u*(wind?1.406:.617)
          this.arcs.pair(px,y,pz,px,y+.176*sin(PI*u),pz,fade*u,0,i===0)
        }
      }
    }
    for(let i=0;i<8;i++){
      const a=seed+tau*i/8+(blood?1.58:wind?2.73:.21)*t,dx=sin(a),dz=cos(a)
      const v=.77+.23*sin(3.72*i+seed),d=ground*v,px=x+dx*d,pz=z+dz*d
      const k=.114*fade*v
      if(frost||light){
        const h=(light?2.17:1.414)*rise*v
        const lean=light?0:.417
        this.shards.streak(px,.217+h*.434,pz,k*(light?.583:1.694),h+.049,dx*lean,1,dz*lean,i%3?c:edge,frost?3:1)
        if(frost)this.shards.streak(px,.263+h*.25,pz,k*.907,h*.674,dx,.77,dz,edge,3)
      }else if(element==='fire'){
        const h=.97*v*sin(PI*clamp((t-.074*(i%3))*1.19))
        this.shards.streak(px,.421+h*.584,pz,2.16*k,.156+h,dx*.186,1,dz*.186,c,4)
        this.shards.block(px,.649+1.327*t*v,pz,k,k,k,edge,a,t*5,.748)
      }else if(element==='venom'){
        const y=.204+t*v*1.63
        this.shards.block(px,y,pz,k*1.48,k*1.48,k*1.48,i%2?c:edge,a,a+t,t*6)
        this.arcs.line(px,.192,pz,a,-.231,.166,.15*fade,c,0,.629*fade)
      }else{
        this.shards.streak(px,.258+rise*v,pz,k,.507*fade,wind||voided?dz:dx,blood?-.73:.488,wind||voided?-dx:dz,i%2?c:edge)
      }
    }
  }
  // Read live areas directly from the simulation. A well stays visible
  // between its pulses and disappears immediately on a floor transition.
  seaFields(s,time,alpha){
    const {thread,mark}=s.seaArts,p=s.p
    if(thread&&p.roll){
      // Two sides of one taut golden shuttle. The braid twists through
      // the roll rather than tracking the aim stick or the camera.
      const a=p.rollDir,dx=cos(a),dz=-sin(a)
      for(const side of [-1,1]){
        tint.setHex(side>0?gold:amber)
        for(let j=0;j<=12;j++){
          const u=j/12,theta=tau*u+time*12,k=side*.242*cos(theta)
          const x=mix(thread.x,p.x,u)+dx*k,z=mix(thread.z,p.z,u)+dz*k
          const y=.62+.242*side*sin(theta)
          this.arcs.pair(x,y-.069,z,x,y+.069,z,u,1,!j)
        }
        this.shards.block(p.x+dx*side*.488,.67,p.z+dz*side*.488,.156,.148,.684,gold,.38,a,PI*.25)
      }
    }
    if(!mark)return
    const {x,z,r}=mark,remaining=clamp((mark.at-s.tick+1-alpha)/24)
    const free=(x-p.x)**2+(z-p.z)**2>r*r,c=free?gold:amethyst
    this.arcs.ring(x,.164,z,r,.112,c,.93)
    this.arcs.ring(x,.183,z,r-.146,.146,lilac,.92,-PI,tau*remaining)
    const h=.45+4.3*remaining*remaining
    this.shards.block(x,h,z,.48,.482,.483,c,.65,time*5,.79)
    this.shards.streak(x,h+.43,z,.129,1.22,0,1,0,lilac)
    this.halo(x,h,z,2.16,c,.69)
    for(let i=0;i<6;i++){
      const a=i*PI/3
      this.arcs.line(x,.19,z,a,1.38,r-.15,.105,c,.05,.89)
    }
  }
  weaponFields(s,time){
    const {p,tick,weaponState}=s,item=weaponModel(p.weapon)
    if(item&&p.parry){
      const a=p.angle,k=clamp(p.parry*.35)
      const dx=sin(a),dz=cos(a),cx=p.x+.858*dx,cz=p.z+.858*dz
      for(let i=0;i<8;i++){
        const h=i*PI*.25+time*1.716,rad=.817+.023*sin(time*14)
        this.shards.streak(cx+dz*rad*sin(h),1.294+rad*cos(h),cz-dx*rad*sin(h),
          .073*k,.441*k,dz*cos(h),-sin(h),-dx*cos(h),i%2?item.edge:item.color)
      }
      this.halo(cx,1.264,cz,3.61,item.color,.463*k)
      this.arcs.ring(p.x,.213,p.z,1.298,.115,item.color,.724*k,a-1.21,2.42,0)
    }
    if(item&&p.glide){
      const a=(p.moveAngle??p.angle)+PI
      for(let j=-1;j<=1;j+=2){
        const x=p.x+j*.591*cos(a),z=p.z-j*.591*sin(a)
        this.arcs.line(x,.34,z,a,.214,1.52+2.52*p.glide,.121,item.color,.89,0)
        this.arcs.line(x,.713,z,a,.414,1.794+p.glide,.087,item.edge,.68,0)
      }
    }
    if(!weaponState?.zones)return
    for(const zone of weaponState.zones){
      const {x,z,r,id,type,at,period}=zone,w=weaponModel(id)
      if(!w||type==='blast'||type==='inferno'||type==='feather'||this.arcs.n+154>=this.arcs.capacity)continue
      const k=clamp((at-tick)/period),c=w.color
      const strength=.463+.097*sin(time*6)
      if(type==='hammer'){
        // Telegraph a descending stone maul. Its vertical path converges on
        // the damage point. No danger-coloured disc below the player.
        const v=clamp((at-tick)/13),h=.53+4.3*(1-(1-v)**2)
        const a=.28+v*.56,d=cos(a),b=-sin(a)
        const pulse=1-v
        this.shards.block(x,h,z,1.16,.59,.61,0x313257,0,a)
        this.shards.block(x,h,z,.22,.72,.69,0x86c5ff,0,a)
        this.shards.block(x,h+.91,z,.194,1.36,.18,0x49364e,0,a)
        this.shards.block(x,h+1.54,z,.3,.24,.31,0xffc361,0,a)
        for(let side=-1;side<=1;side+=2){
          const sx=x+d*side*.62,sz=z+b*side*.62
          this.shards.block(sx,h,sz,.213,.73,.756,0xffbb46,0,a)
          this.shards.block(sx+d*side*.14,h,sz+b*side*.14,.094,.61,.65,0xfff4b4,0,a)
          const bend=.28*sin(tick*1.3+side)
          this.zap(sx,h,sz,sx+bend,h+.65,sz,.054,lilac)
          this.zap(sx+bend,h+.65,sz,x,h+1.57,z,.041,snow)
        }
        this.radiate(x,h,z,3.7,0x9381ff,.55+.56*pulse)
        for(let j=0;j<6;j++){
          const angle=tau*j/6
          this.arcs.line(x,.136,z,angle,.19+v*r*.52,.59+v*r*.71,.091,c,.9,.04)
          this.arcs.ring(x,.14,z,r,.075,c,.67,angle-.19,.38,.04)
        }
        continue
      }
      this.arcs.ring(x,.139,z,r,.131,c,strength,0,tau,0)
      if(type==='fire'&&zone.n===1){
        const v=clamp((at-tick)/12),y=.294+4.536*v
        this.arcs.ring(x,.145,z,.21+v*(r-.21),.09,w.edge,.724)
        this.shards.block(x,y,z,.359,.359,.359,c,.69,time*6,.69)
        this.halo(x,y,z,2.68,c,.772)
      }else if(type==='coil'||type==='shrine'){
        this.shards.block(x,.694,z,.083,1.302,.083,w.edge)
        this.shards.block(x,1.329,z,.197,.218,.197,c,.416,time*2,.791)
        if(type==='shrine')this.shards.block(x,.87,z,.942,.091,.076,w.edge,0,.622)
        this.halo(x,1.23,z,2.379,c,.727)
        for(let i=0;i<3;i++)this.arcs.ring(x,.471+i*.18,z,.312,.066,c,.751,time+i*2.09,3.61)
      }else if(type==='web'){
        for(let i=0;i<8;i++)this.arcs.line(x,.146,z,i*PI*.25,.12,r,.042,w.edge,.489,.217)
        this.arcs.ring(x,.158,z,r*.584,.052,c,.526)
      }else if(type==='well'){
        for(let j=0;j<3;j++)this.arcs.ring(x,.213,z,r*k+.041,.146,c,.817,j*tau/3-time*3,1.474,0)
        this.halo(x,.748,z,2.679,c,.659)
      }else{
        for(let i=0;i<7;i++){
          const h=i*tau/7,v=r*(.682+.113*sin(time*3+i))
          this.shards.block(x+v*sin(h),.209+.256*abs(sin(time*5+i)),z+v*cos(h),.098,.116,.098,c,h,time,h)
        }
      }
    }
    // Show progressive soul and frost marks only while the relevant
    // weapon is in hand, so the player can see when to use the skill.
    if(item?.key!=='named_soul_end'&&item?.key!=='named_viola'&&item?.key!=='named_night_feather')return
    for(const e of s.foes){
      if(e.hp<=0||abs(e.x-p.x)>16||abs(e.z-p.z)>16)continue
      const soul=item.key==='named_soul_end',viola=item.key==='named_viola'
      const marks=soul?Math.min(6,e.souls||0):viola?e.weakUntil>=tick?e.frost:0:e.feather>=tick?1:0
      if(!marks)continue
      const y=e.tag==='boss'?5.43:e.tag==='elite'?3.45:2.731
      const full=marks===(soul?6:viola?3:1)
      for(let i=0;i<marks;i++){
        const a=time*1.819+i*tau/marks
        this.shards.block(e.x+.433*sin(a),y+.139*cos(a),e.z+.433*cos(a),.133,.139,.133,full?item.edge:item.color,0,a,.786)
      }
      if(full)this.halo(e.x,y,e.z,1.596,item.color,.629+.121*sin(time*12))
    }
  }
  novaFront(f,t,r,y,edge,fade){
    // Rolling plates of pressure. Keep the centre open and break up the
    // circumference as the wave runs out, without adding another pass.
    const {x,z,c,seed}=f
    const step=tau/10,arc=this.arcs,bow=sin(PI*clamp(t*1.68))
    for(let j=0;j<10;j++){
      const a=seed+step*j+.17*t,lean=sin(j*2.37+seed),k=cos(j*7.53+seed)
      const start=a+.06*t,span=step*(.97-.43*t+.08*lean)
      const radius=r*(.975+.032*k),h=(.19+.38*bow)*(.95+.5*lean)*fade
      for(let face=0;face<2;face++){
        for(let i=0;i<=6;i++){
          const l=i/6,angle=start+span*l,d=sin(angle),b=cos(angle)
          const ridge=Math.max(0,1-abs(l-(j%2?.33:.66))*2.14)
          const u=radius*(.936+.064*ridge),rise=y+h*(.24+.76*ridge)
          const v=face?u-.094*fade:u*(.83-.29*ridge-.103*k)
          tint.setHex(face?edge:i<3?c:f.empowered?0x7841ed:blue)
          arc.pair(x+d*v,face?rise-.08*fade:y,z+b*v,x+d*u,rise,z+b*u,
                   face?.54*fade:0,(face?1:.7)*fade,!i)
        }
      }
      if(j%2===0){
        const l=radius*(.65-.21*lean)
        arc.line(x,y+.07,z,a+.1,l*.37,l,.09*fade,edge,0,.94*fade)
      }
    }
  }
  wave(f,t){
    const {x,z,c,kind,value}=f
    if(kind==='kill')return
    const blast=kind==='burst',heal=kind==='heal',ground=kind==='slam'
    const radius=blast?5.8:ground?value+.32:heal?1.72:kind==='boss'?6.43:kind==='kill'?1.16:1.73
    const r=radius*(1-(1-t)**3),fade=1-ease((t-.165)/.835),y=heal?.167+t*1.05:.173
    const edge=f.empowered?lilac:ground?hot:heal?mint:blast?ice:gold
    if(blast)this.novaFront(f,t,r,y,edge,fade)
    else{
      this.arcs.ring(x,y,z,r,Math.min(.894,r*.25),c,.54*fade,0,tau,0)
      this.arcs.ring(x,y+.016,z,r,.087+.094*fade,edge,.86*fade)
    }
    this.halo(x,1,z,Math.min(6.4,radius*2.73),c,.9*fade*fade)
    if(blast||kind==='boss'){
      const power=fade*(1-ease((t-.26)/.53))
      this.radiate(x,1.15,z,10.8,c,.68*power)
      this.radiate(x,1.46,z,6.9,edge,.92*power,1)
      this.radiate(x,y+.024,z,2.52*r,c,.65*fade,2)
    }
    if(blast||ground||kind==='boss'){
      const aftershock=1-(1-clamp((t-.174)/.826))**2
      if(aftershock&&!blast)this.arcs.ring(x,y+.052,z,aftershock*radius,.127,c,.73*fade,0,tau,0)
      for(let i=0;i<12;i++){
        const angle=tau*i/12+f.seed+(blast?.131*cos(i*7.55):0)
        const reach=r*(.876+.1*sin(i*7.3))
        this.arcs.line(x,y+.022,z,angle,reach*.71,reach,.06+.123*fade,c,0,.77*fade)
        const size=(.057+.092*abs(cos(i*4.04)))*Math.sqrt(fade)
        const h=(blast?1.71:.73)*sin(PI*clamp(t*1.51))*(1+.44*cos(i*3.51))
        if(h>.1)this.shards.streak(x+reach*sin(angle),.147+h*.39,z+reach*cos(angle),size,h,sin(angle)*.42,1,cos(angle)*.42,i%2?c:edge)
      }
    }
  }
  treasure(f,t){
    const {x,z,c,seed,owner:p}=f
    const flight=ease((t-.424)/.576)
    const px=mix(x+.862*sin(seed),p.x,flight),pz=mix(z+.862*cos(seed),p.z,flight)
    const y=mix(.713+1.42*(1-(clamp(t*2)*2-1)**2),1.28,flight)+.537*sin(flight*PI)
    const k=(.27+.043*sin(t*11))*(1-ease((t-.86)/.14))
    this.shards.block(px,y,pz,k,k,k,c,.16,t*7.12,PI*.25)
    this.shards.block(px,y+.473*k,pz,k*.62,k*.69,k*.78,snow,.16,t*7.12,PI*.25)
    this.halo(px,y,pz,1.69,c,.82)
    this.arcs.line(px,.148,pz,seed,-k,k,.06,c,.68,.4)
    for(let i=0;i<4;i++){
      const a=seed+i*PI*.5+t*5.86,d=.453*k+.246
      this.shards.block(px+sin(a)*d,y+cos(a)*.355,pz+cos(a)*d,k*.205,k*.205,k*.205,c,t,a,t)
    }
  }
  contact(f,t,x,y,z){
    const h=f.contact,fade=1-ease(t),side=h.combo===2?-1:1
    const heavy=h.heavy||h.broken,thrust=h.thrust,glove=h.kind==='gauntlet'
    const steel=h.armoured&&!glove
    // Derive the screen-space direction from the incoming blow. The cut
    // is tangential, the shard fan carries the momentum on through it.
    axis.set(sin(f.dir),0,cos(f.dir)).applyQuaternion(this.inverseCamera)
    const heading=Math.atan2(axis.y,axis.x)
    const roll=h.kind==='hammer'?1.46:thrust?heading:heading+side*(glove?.23:.84)
    const strength=(heavy?1.26:glove?.76:thrust?.8:h.kind==='dagger'?.73:1)*h.drive
    const pigment=h.broken?0xff821d:steel?0xffae32:h.finish?gold:f.c
    const fly=1-(1-t)**3,flare=1-ease((t-.13)/.57)
    if(flare>0){
      const style=heavy?2:thrust?3:glove?4:1
      const span=strength*2.29*(.78+.36*fly)*(.76+.24*flare)
      quat.setFromAxisAngle(unit,roll).premultiply(this.camera)
      this.glows.put(x,y,z,span,span,1,quat,pigment,flare,style)
    }
    // A single strike sends hot steel out in two uneven fans. The long
    // splinters describe the blow, the short ones drop into the floor.
    const count=heavy?13:thrust?6:8
    for(let j=0;j<count;j++){
      const bias=sin(f.seed+j*23.75),u=cos(f.seed+j*8.232)
      const q=(j%3===1?roll+PI:heading)+bias*(heavy?1.42:thrust?.48:1.03)
      const length=(.91+.44*u)*strength
      const r=length*(.19+fly*1.17)
      axis.set(cos(q),sin(q),0).applyQuaternion(this.camera)
      const dx=axis.x,dy=axis.y,dz=axis.z
      const hot=j%4===0?0xfffedd:j%3===0?0xff7822:pigment
      this.shards.streak(x+dx*r,y+dy*r-.49*t*t,z+dz*r,(.067+.019*bias)*fade,
        length*fade*(.26+.35*fly),dx,dy-t*.4,dz,hot,5)
    }
    if(heavy||glove){
      const edge=0x302434
      const size=(h.kind==='gauntlet'?.68:h.kind==='hammer'?1.93:1.31)*(.31+.69*fly)
      // Broken floor seams, distinct from circular danger zones.
      for(let j=0;j<6;j++){
        const a=f.seed+j*1.047,reach=size*(j%2?.73:1)
        this.arcs.line(f.x,.089,f.z,a,reach*.24,reach,.112*fade,edge,fade,0)
        if(j%2===0){
          const px=f.x+sin(a)*reach*.62,pz=f.z+cos(a)*reach*.62
          this.arcs.line(px,.092,pz,a+.74,0,.43*reach,.078*fade,f.c,fade,.02)
        }
      }
    }
  }
  impact(f,t){
    const {x,z,y,a,c,kind}=f,fade=1-ease(t)
    if(kind==='dash'){
      const p=f.owner
      const length=Math.min(3.76,Math.hypot(x-p.x,z-p.z))
      for(let d=-1;d<=1;d++){
        const k=d*.316
        this.arcs.line(x+k*cos(a),.49+.134*sin(d+1),z-k*sin(a),a,0,length,.057+.055*fade,aqua,0,.79*fade)
      }
      this.halo(x,.633,z,2.21,aqua,.58*fade)
      return
    }
    const muzzle=kind==='bolt',s=muzzle?1.07:0
    // Put the glint on the visible surface of the armour. Depth testing
    // still hides the impact behind nearer walls and scenery.
    pos.set(0,0,muzzle?0:f.skin*1.56).applyQuaternion(this.camera)
    const cx=x+sin(a)*s+pos.x,cy=y+pos.y,cz=z+cos(a)*s+pos.z
    if(!f.contact)this.halo(cx,cy,cz,(muzzle?1.87:2.46)*(f.power?1.15:1),c,.87*fade)
    if(f.contact){
      const depth=.69*f.skin
      this.contact(f,t,cx-depth*sin(f.dir),cy,cz-depth*cos(f.dir))
    }
    if(kind==='hit'&&f.item&&!f.contact){
      const fire=f.element==='fire',ice=f.element==='ice',shade=f.element==='void'
      const blood=f.element==='blood',storm=f.element==='storm'
      for(let i=0;i<4;i++){
        const angle=f.seed+i*PI*.5+t*(shade?2.41:.439),dx=sin(angle),dz=cos(angle)
        const r=blood?1.024-.826*t:.334+.717*t
        this.shards.streak(cx+dx*r,cy+(fire?t*.87:ice?t*.427:-.14),cz+dz*r,
          (ice?.17:.085)*fade,(fire||ice?.784:.478)*fade,shade?-dz:dx,
          fire||ice?2.47:storm?sin(i*13.624):.373,shade?dx:dz,i%3?c:f.item.edge)
      }
    }
    if(f.source==='bolt'){
      // A short shaft buckles back from the hit along the incoming trajectory.
      const offset=f.skin+.42+Math.sin(t*PI)*.16,dx=sin(a),dz=cos(a)
      this.shards.streak(x-offset*dx,1.064,z-offset*dz,.082*fade,1.18*fade,dx,.21*t,dz,c)
      this.arcs.line(x,1.064,z,a,-f.skin-2.48,-f.skin,.14*fade,c,0,fade)
      this.arcs.line(x,.132,z,a,-f.skin-2.48,-f.skin,.32*fade,c,0,.46*fade)
    }
    if(f.critical){
      // A broken four-point corona in screen space is distinct from a
      // ground warning ring, even at the most distant camera setting.
      for(let j=0;j<4;j++){
        const q=j*PI*.5+.24*t
        axis.set(cos(q),sin(q),0).applyQuaternion(this.camera)
        const r=.63+1.03*ease(t)
        this.shards.streak(cx+axis.x*r,cy+axis.y*r,cz+axis.z*r,.136*fade,.75*fade,axis.x,axis.y,axis.z,gold)
      }
    }
    if(f.contact)return
    for(let i=0;i<4;i++){
      const q=i*PI*.25+f.seed
      axis.set(cos(q),sin(q),0).applyQuaternion(this.camera)
      const length=(i%2?1.01:1.93)*fade*(muzzle?.71:f.power?1.29:1)
      const dx=axis.x,dy=axis.y,dz=axis.z
      this.shards.streak(cx,cy,cz,.094*fade,length,dx,dy,dz,i%2?c:snow)
    }
  }
  projectiles(alpha){
    const {shots,m}=this.game
    // The simulation moves a bolt to its collision point before removing it.
    // Reuse those final coordinates for sparks when a wall stops a shot.
    for(const b of this.previous){
      if(b.life<=0||shots.includes(b)||b.vx==null||walkable(m,b.x,b.z,0))continue
      const x=b.x-b.vx*.67,z=b.z-b.vz*.67
      this.scatter(x,1.04,z,b.friendly?weaponModel(b.weapon)?.color??ice:hot,amber,7,3.6,1.92,.049,'spark',b.a+PI,2.4)
    }
    this.previous.length=0
    for(const b of shots){
      this.previous.push(b)
      const {a,friendly,empowered}=b,y=1.064,s=sin(a),q=cos(a)
      const item=friendly&&weaponModel(b.weapon)
      const c=b.cannon?orange:b.blue?0x549aff:item?item.color:empowered?amethyst:friendly?aqua:red
      const tip=b.cannon?gold:b.blue?0xa4efff:item?item.edge:empowered?lilac:friendly?ice:gold
      const age=Math.max(0,(friendly?26:52)-b.life-(1-alpha))
      const x=b.x-(b.vx||0)*(1-alpha),z=b.z-(b.vz||0)*(1-alpha)
      const length=friendly?Math.min(2.06,age*.59+.24):Math.min(1.43,age*.29+.21)
      if(b.cannon){
        this.shards.block(x,y,z,.346,.347,.404,c,0,a,age*.46)
        this.shards.block(x+s*.142,y,z+q*.142,.237,.241,.246,tip,0,a,age*.46)
        this.shards.block(x-s*.083,y,z-q*.083,.39,.39,.114,amber,0,a,age*.46)
      }else if(item?.kind==='staff'){
        this.shards.block(x,y,z,.326,.326,.326,c,age*.213,a,age*.184)
        this.shards.block(x+s*.153,y,z+q*.153,.199,.199,.199,tip,0,a,.785)
        for(let i=0;i<3;i++){
          const theta=age*.419+tau*i/3,v=.252*cos(theta)
          this.shards.block(x+v*q-s*.063,y+.252*sin(theta),z-v*s-q*.063,.132,.132,.227,tip,0,a,theta)
        }
      }else{
        this.shards.block(x,y,z,.139,.139,.714,tip,0,a,.785)
        this.shards.block(x+s*.17,y,z+q*.17,.206,.206,.206,c,0,a,.785)
        this.shards.block(x+s*.314,y,z+q*.314,.103,.103,.128,snow,0,a,.785)
        for(let d=-1;d<=1;d+=2){
          this.shards.block(x-s*.25+d*q*.103,y,z-q*.25-d*s*.103,.062,.092,.261,c,0,a-d*.53,0)
        }
      }
      this.arcs.line(x,y,z,a,-length,.061,.172,c,0,.932)
      this.arcs.line(x,.122,z,a,-length,.051,.344,c,0,.38)
      if(empowered||item?.key==='named_night_feather'){
        for(let d=-1;d<=1;d+=2){
          tint.setHex(b.cannon?d>0?amber:gold:item?.key==='named_night_feather'?d>0?0x66b4ff:c:d>0?lilac:amethyst)
          for(let j=0;j<=12;j++){
            const t=j/12,r=.16*d*(1-.52*t),phase=age*.98+tau*t,v=r*cos(phase)
            const sx=x-s*t*length+q*v,sy=y+r*sin(phase),sz=z-q*t*length-s*v
            this.arcs.pair(sx-.037*q,sy-.026,sz+.037*s,sx+.037*q,sy+.026,sz-.037*s,1-t,1-t,!j)
          }
        }
      }
      this.halo(x,y,z,empowered?2.37:1.72,c,.879)
      this.halo(x,.175,z,1.55,c,.37)
    }
  }
  // Hostile bolts advance by .29 per tick. Cache the last valid point
  // until a shooter moves, turns, or changes its attack pattern.
  attackLanes(e,count){
    const {x,z,angle}=e
    const cached=this.lanes.get(e)
    if(cached&&cached.x===x&&cached.z===z&&cached.angle===angle&&cached.end.length===count)return cached.end
    const end=new Float32Array(count)
    for(let i=0;i<count;i++){
      const a=angle+tau*i/count,dx=sin(a)*.29,dz=cos(a)*.29
      let px=x,pz=z
      for(let n=1;n<52;n++){
        px+=dx;pz+=dz
        if(!walkable(this.game.m,px,pz,0))break
        end[i]=n*.29
      }
    }
    this.lanes.set(e,{x,z,angle,end})
    return end
  }
  telegraph(e,time){
    // These keepers show intent on the weapon itself. Only the pump's
    // persistent, already active pool needs a boundary on the ground.
    if(e.warden?.village){
      const pool=e.warden.pool
      if(pool){
        const {x,z,r}=pool
        this.warnings.ring(x,.146,z,r,r,green,.115,0,tau,.04)
        this.warnings.ring(x,.15,z,r,.076,mint,.63)
        for(let j=0;j<9;j++){
          const a=2.4*j+time*.3,d=r*(.41+.061*j),u=(time+j*.4)%1
          this.shards.block(x+d*sin(a),.16+u*.81,z+d*cos(a),.083,.132,.083,mint,a,u,a)
        }
      }
      return
    }
    const {x,z,angle:a,tag}=e
    const bow=tag==='bow',barrage=tag==='boss'&&(e.pattern==='barrage'||e.pattern===1)
    const r=bow?1.066:enemies[tag][4]+.32
    const phase=1-e.wind/enemies[tag][5],y=.138
    const pressure=.48+.46*phase+.061*sin(time*23)
    const c=bow?orange:red,hotEdge=phase>.82?gold:hot
    const w=this.warnings
    w.ring(x,y,z,r,r,c,.146+.143*phase,0,tau,.032)
    w.ring(x,y+.01,z,r,.082,c,pressure)
    w.ring(x,y+.014,z,r-.113,.069,hotEdge,.924,a,tau*phase)
    w.ring(x,y+.019,z,(r-.21)*phase,.36,c,.58,0,tau,0)

    if(bow||barrage){
      const lanes=bow?1:12,end=this.attackLanes(e,lanes)
      for(let i=0;i<lanes;i++){
        const angle=a+tau*i/lanes,far=end[i]
        if(far<=r)continue
        w.line(x,y+.029,z,angle,r-.024,far,bow?.355:.251,red,pressure*.421,.069)
        w.line(x,y+.031,z,angle,r-.024,far,.062,hotEdge,pressure,.15)
        const mark=r+((time*4.1)%2.34)
        if(mark+.064>far)continue
        for(let side=-1;side<=1;side+=2){
          w.line(x+sin(angle)*mark,y+.036,z+cos(angle)*mark,angle+side*.606,-.341,.064,.071,hotEdge,pressure)
        }
      }
    }
  }
  extract(){
    const {m,channel,p}=this.game
    const q=clamp(channel/CHANNEL)
    for(const {x,z,on} of m.gates){
      if(!on||(p.x-x)**2+(p.z-z)**2>1.7**2)continue
      // Three notches correspond to the three seconds spent in the lift.
      this.arcs.ring(x,.24,z,1.82,.102,ice,.97,-PI,tau*q)
      for(let j=0;j<3;j++){
        const angle=j*tau/3-PI
        const lit=q>=(j+1)/3
        this.arcs.ring(x,.251,z,1.7,.061,lit?gold:aqua,lit?1:.63,angle+.058,tau/3-.116)
        const r=1.74,px=x+sin(angle)*r,pz=z+cos(angle)*r
        this.shards.block(px,.31,pz,.15,.15,.15,lit?gold:ice,0,angle,PI/4)
      }
      for(let i=0;i<13;i++){
        const a=i*2.41+q*4,r=1.46-.38*q
        const t=(i*.481+q*2.3)%1,w=.069*sin(PI*t)
        this.shards.streak(x+r*sin(a),.25+t*(1.28+q*2.2),z+r*cos(a),w,w*(3+q*6),0,1,0,i%2?aqua:ice)
      }
    }
  }
  footsteps(){
    const s=this.game,p=s.p
    if(p.roll){
      if(this.rollTick===s.tick)return
      this.rollTick=s.tick
      this.scatter(p.x,.21,p.z,aqua,ice,3,2.6,3.4,.062,'spark',(p.rollDir??p.angle)+PI,2)
    }else if(p.walk){
      const foot=Math.floor(p.step/PI)
      if(this.footfall===foot)return
      this.footfall=foot
      const w=foot%2?.225:-.225,a=p.moveAngle??p.angle
      this.scatter(p.x+w*cos(a),.16,p.z-w*sin(a),0xae8571,0x78627a,3,1.38,1.86,.102,'chip',a+PI,1.94)
    }
  }
  drawParticles(dt){
    const pool=this.particles
    for(let i=pool.n-1;i>=0;i--){
      const b=pool.items[i],age=b.age
      if(age>=b.life){pool.free(i);continue}
      b.age+=dt
      const t=age/b.life,s=b.w*(1-ease((t-.34)/.66)),a=b.spin*age
      if(b.shape==='spark'){
        this.shards.streak(b.x,b.y,b.z,s,s*(2.28+Math.min(4,abs(b.vy))),b.vx,b.vy,b.vz,b.c)
      }else if(b.shape==='plus'){
        this.shards.put(b.x,b.y,b.z,s,s*.32,s*.35,this.camera,b.c)
        this.shards.put(b.x,b.y,b.z,s*.32,s,s*.35,this.camera,b.c)
      }else{
        this.shards.block(b.x,b.y,b.z,s,s*.84,s*.946,b.c,a,a*.734,a*.612)
      }
      b.x+=b.vx*dt;b.z+=b.vz*dt
      b.y+=b.vy*dt-.5*b.gravity*dt*dt
      b.vy-=b.gravity*dt
      if(b.y<.084+s*.5&&b.vy<0){
        if(b.shape==='spark'){pool.free(i);continue}
        b.y=.084+s*.5;b.vy*=-.341;b.vx*=.57;b.vz*=.57;b.spin*=.739
      }
    }
  }
  draw(dt,time,camera,alpha=1){
    const {game:s,events:pool}=this
    this.camera.copy(camera.quaternion)
    this.inverseCamera.copy(this.camera).invert()
    for(let i=this.pending.n-1;i>=0;i--){
      const entry=this.pending.items[i]
      if(s.tick+alpha<entry.start)continue
      this.effect(entry.event,true)
      entry.event=null;this.pending.free(i)
    }
    for(const layer of this.layers)layer.reset()
    for(const e of s.foes)if(e.hp>0&&(e.wind||e.warden?.village&&e.warden.pool))this.telegraph(e,time)
    this.projectiles(alpha)
    this.footsteps()
    if(s.channel)this.extract()
    for(let i=pool.n-1;i>=0;i--){
      const f=pool.items[i]
      if(f.age>=f.life){pool.free(i);continue}
      const t=f.age/f.life
      f.age+=dt
      switch(f.kind){
        case 'element':this.element(f,t);break
        case 'slash':{
          const phase=clamp((s.tick-f.tick+alpha)/(HZ*f.life))
          this.trail(f,f.contact?phase:Math.max(t,phase));break
        }
        case 'loot':this.treasure(f,t);break
        case 'hit':case 'ouch':case 'dash':case 'bolt':this.impact(f,t);break
        default:this.wave(f,t)
      }
    }
    if(s.seaArts)this.seaFields(s,time,alpha)
    if(s.weaponState)this.weaponFields(s,time)
    this.drawParticles(dt)
    for(const layer of this.layers)layer.flush()
  }
}
