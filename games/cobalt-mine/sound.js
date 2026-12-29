import {weapons} from './weapons.js'
import {scoreHits,contact} from './impact.js'
import {instrument,sampleRate} from './sound-bank.js'
import {createScore} from './score.js'
import {rng} from './map.js'
import {HZ,CHANNEL,enemies} from './sim.js'

const limit=(n,min=0,max=1)=>Math.max(min,Math.min(max,n))
// Each sample already contains its own acoustic decay. Keep transients
// direct, with a separate gain stage to clear a little space in the score.
function graph(ctx){
 function gain(v,dest){
  const node=ctx.createGain()
  node.gain.value=v;if(dest)node.connect(dest);return node
 }
 const out=gain(0,ctx.destination),compressor=ctx.createDynamicsCompressor()
 compressor.threshold.value=-12;compressor.knee.value=9;compressor.ratio.value=6
 compressor.attack.value=.002;compressor.release.value=.115;compressor.connect(out)
 const filter=ctx.createBiquadFilter()
 filter.type='highpass';filter.frequency.value=33;filter.Q.value=.67;filter.connect(compressor)
 const music=gain(0),sfx=gain(0,filter),ui=gain(0,filter)
 const duck=gain(1,filter)
 music.connect(duck)
 return {out,music,sfx,ui,duck}
}

// The same 24 m stone platforms and 4 m timber catwalks as roomArt().
function timber(p){
 return Math.max(Math.abs(p.x-Math.round(p.x/32)*32),Math.abs(p.z-Math.round(p.z/32)*32))>12
}
function surface(p){return timber(p)?'board':'stone'}
const degree=e=>Number(e.value?.[0])||0
function priority(a,b){
 // One physical impact per action, even if a sweep kills several guards.
 // Prefer a boss, then an elite, then the largest hit on an equal target.
 const rank=e=>e.tag==='boss'?3:e.tag==='elite'?2:e.tag==='guard'?1:0
 if(a){
   const score=e=>(e.remote?0:16)+(e.contact?1+e.contact.rank:0)
   if(score(a)!==score(b))return score(a)>score(b)?a:b
 }
 if(!a||rank(b)>rank(a)||rank(b)===rank(a)&&b.value>a.value)return b
 return a
}

export function createSound(options={}){
 const offline=typeof options.clock==='function'
 const host=offline?null:options.host??globalThis.window,doc=host?.document
 const time=options.clock||(()=>ctx.currentTime)
 const settings={volume:.85,music:.65,sfx:.85,muted:false,solo:!!options.solo}
 const samples=new Map(),prepared=new Map(),voices=new Set(),played=new Map()
 const random=rng(1267897),musicRandom=rng(71145)
 let ctx,bus,unlocked=false,resuming=false,hidden=!!doc?.hidden,destroyed=false
 let scene='lobby',paused=false,tracks,threat=0
 let channel=0,charged=false,lastTick=0
 let worker,timeout,preparedOnce=false
 function stopWorker(){
  worker?.terminate();worker=null;clearTimeout(timeout)
 }
 function prewarm(){
  if(!host?.Worker||preparedOnce||destroyed||settings.muted||!settings.volume)return
  preparedOnce=true
  try{
   worker=new host.Worker(new URL('./sound-worker.js',import.meta.url),{type:'module'})
   worker.onmessage=({data})=>{
    if(!data){stopWorker();return}
    if(!samples.has(data.name))prepared.set(data.name,data.samples)
   }
   worker.onerror=e=>{e.preventDefault();stopWorker()}
   timeout=setTimeout(stopWorker,4000)
  }catch{stopWorker()} // CSP or old browser: generate each sample lazily.
 }
 function levels(){
  if(!bus)return
  const {volume,music,sfx,muted}=settings
  const set=(node,v)=>node.gain.setTargetAtTime(v,time(),.025)
  set(bus.out,(muted||hidden)?0:volume)
  set(bus.music,music*(paused ? .38 : scene==='end' ? .57 : 1))
  set(bus.sfx,sfx*(paused ? .31 : .83));set(bus.ui,sfx)
 }
 function configure(changes){
  for(const k of ['volume','music','sfx'])if(Number.isFinite(changes[k]))settings[k]=limit(changes[k])
  if(changes.muted!==undefined)settings.muted=!!changes.muted
  levels();prewarm()
 }
 configure(options)
 function unlock(event){
  if(destroyed||hidden)return
  try{
   if(!ctx){
    const Context=host?.AudioContext||host?.webkitAudioContext
    if(!Context&&!options.context)return
    ctx=options.context||new Context({latencyHint:'interactive'})
    bus=graph(ctx);levels()
    if(ctx.decodeAudioData)tracks=createScore(ctx,bus,time,offline)
   }
   if(offline||ctx.state==='running'){unlocked=true;return}
   // A gamepad-only attempt may remain pending under browser autoplay rules.
   // Retry inside the next trusted gesture while transient activation is valid.
   if(!resuming||(event?.isTrusted&&!event.repeat)){
    resuming=true
    ctx.resume().then(()=>{unlocked=true},()=>{}).finally(()=>{resuming=false})
   }
  }catch{/* Audio unavailable, leave the simulation operational. */}
 }
 function visibility(){
  hidden=!!doc?.hidden
  levels()
  if(!ctx||options.context)return
  if(hidden&&ctx.state==='running')ctx.suspend().then(()=>{if(!hidden)unlock()}).catch(()=>{})
  if(!hidden&&unlocked)unlock()
 }
 host?.addEventListener('pointerdown',unlock,true)
 host?.addEventListener('keydown',unlock,true)
 doc?.addEventListener('visibilitychange',visibility)
 function ready(){return bus&&!destroyed&&!hidden&&!settings.muted&&settings.volume>0&&(offline||ctx.state==='running')}
 function sample(name){
  if(!samples.has(name)){
   const data=prepared.get(name)??instrument(name)
   prepared.delete(name)
   const buffer=ctx.createBuffer(1,data.length,sampleRate)
   buffer.getChannelData(0).set(data)
   samples.set(name,buffer)
  }
  return samples.get(name)
 }
 function play(group,name,level,rate=1,pan=0,delay=0,trial=false,offset=0){
  if(!ready()||level<=.001||(!offline&&voices.size>=56)||!(group==='music'?settings.music:settings.sfx))return
  const src=ctx.createBufferSource(),amp=ctx.createGain()
  src.buffer=sample(name);src.playbackRate.value=rate
  amp.gain.value=level;src.connect(amp)
  let sink=amp
  if(ctx.createStereoPanner&&Math.abs(pan)>.001){
   sink=ctx.createStereoPanner();sink.pan.value=limit(pan,-1,1);amp.connect(sink)
  }
  sink.connect(bus[group])
  if(!offline){
   voices.add(src)
   const entry=trial?{src,amp}:null
   if(entry)trials.add(entry)
   src.onended=()=>{
    voices.delete(src)
    if(entry)trials.delete(entry)
    src.disconnect();amp.disconnect();if(sink!==amp)sink.disconnect()
   }
  }
  const when=time()+Math.max(0,delay)
  if(offset&&amp.gain.linearRampToValueAtTime){
    amp.gain.setValueAtTime(0,when)
    amp.gain.linearRampToValueAtTime(level,when+.0025)
  }
  src.start(when,offset)
 }
 // Do not let UI changes or music beats perturb the variation of footsteps.
 const alternates=new Map(),warned=new Set()
 function take(key,count){
  const prev=alternates.get(key)
  let n=Math.floor(random()*(prev==null?count:count-1))
  if(n>=prev)n++
  alternates.set(key,n)
  return key+n
 }
 let duckedAt=-1, lastPhase=0,lastStepTick=-1, lastStepX, lastStepZ, mineStage=0
 function clearSpace(){
   const now=time()
   if(now-duckedAt<.09)return
   duckedAt=now
   const param=bus.duck.gain
   param.cancelScheduledValues?.(now)
   param.setTargetAtTime(.819,now,.009)
   param.setTargetAtTime(1,now+.096,.114)
 }
 function cut(sound,combo,rate){
   const i=limit((combo||1)-1,0,2),hand=i===1?-1:1
   sound('cut'+i,[.39,.45,.584][i],rate,.001,-.23*hand)
   if(i===2)sound('gear',.21,rate*.93,.036,.16*hand)
 }
 // Dry, measured sample onsets. Air before contact, the transient and
 // weight together, then the release of the armour or haft after the bind.
 function swing(sound,tool,combo,rate){
   const hand=combo===2?1:-1,fast=tool==='dagger'||tool==='rapier'
   const heavy=tool==='hammer'||tool==='greatsword'||tool==='axe'
   const speed=fast?1.54:tool==='gauntlet'?1.29:tool==='spear'?1.19:heavy?.78:tool==='scythe'?.85:1
   sound(take('cut',3),fast?.33:heavy?.57:tool==='gauntlet'?.3:.46,rate*speed,0,.21*hand)
   if(heavy||tool==='scythe')sound('rush',tool==='hammer'?.23:.15,rate*1.16,.006,-.15*hand)
 }
 function land(sound,e,rate){
   const h=e.contact,t=h.delay,r=rate*h.pitch,tool=h.kind
   const fast=tool==='dagger'||tool==='rapier',fist=tool==='gauntlet'
   const pressure=h.heavy||h.finish||h.broken
   const at=Math.max(0,t-.003),side=h.combo===2?-.14:.14
   // The leading hit is the weapon. Only add the short response of what it hit.
   let attack
   if(tool==='hammer')attack=h.broken||h.finish?'slam':(take('mallet',2)==='mallet0'?'maul':'slam')
   else if(tool==='axe')attack='chop'
   else if(tool==='scythe')attack='rake'
   else if(tool==='spear')attack='haft'
   else if(fast||h.bolt)attack=take('pierce',2)
   else if(fist)attack=take('body',3)
   else attack=take('edge',3)
   sound(attack,h.bolt?.52:fast?.59:pressure?.82:.71,r,at)
   if(h.broken){
     sound('lugs',.54,.97*rate,at,-side)
     sound('shale',.34,1.33*rate,t+.038,side)
     sound('iron2',.2,.83*rate,t+.132,-side)
   }else if(h.armoured){
     const ring=(h.finish||e.critical||tool==='counter')&&!throttleRing()
     sound(take(ring?'clang':'iron',3),fist?.16:ring?.43:h.heavy?.21:.27,r,at+.005,side)
   }else if(!fist) sound(take('body',3),fast?.24:.32,r*.94,at+.004,-side)
   if(tool==='spear'||h.bolt)sound('peg',.24,r*1.18,at+.006,-side)
   if(tool==='axe'||tool==='hammer'&&!h.broken)sound(take('crush',3),.3,.94*rate,t+.026,side)
   if(tool==='greatsword')sound('rake',.32,.94*rate,t+.015,side)
   if(tool==='sword'||tool==='rapier'){
     // Release of the edge travels to the opposite ear after the bind.
     sound(tool==='sword'?'rake':'iron2',h.armoured?.225:.12,rate*(fast?1.41:1.09),t+h.hold*.71,-side*2.35)
   }
   if(pressure||e.critical||tool==='counter')sound('deep',h.heavy?.52:.34,.96*rate,at+.002,-.04)
 }
 function strike(sound,e,melee,rate){
   if(e.contact)return land(sound,e,rate)
   const armoured=e.tag==='guard'||e.tag==='boss'||e.tag==='elite'
   const strong=e.value>=35||e.tag==='boss'
   const at=melee ? .041:.003
   sound(take('body',3),strong ? .713:.538,(strong ? .82:1)*rate,at)
   if(armoured){
     const ring=e.value>=48&&!throttleRing()
     sound(take(ring?'clang':'iron',3),ring?.244:.369,rate*(e.tag==='boss'?.78:.94),at+.004,.062)
   }
   else sound(take('crush',3),.38,rate*1.18,at+.006)
   if(strong)sound('deep',.265,.94*rate,at+.01,-.075)
 }
 function throttleRing(){
   const at=time()
   if(at-(played.get('ring')??-2)<.74)return true
   played.set('ring',at);return false
 }
 function chest(sound,rate,rare){
   sound('latch',.49,rate)
   sound(take('lid',3),.52,rate,.064)
   sound(take('pocket',2),.36,rate,.338,.16)
   if(rare)sound('coin',.375,1.15,.455,-.11)
 }
 function cue(kind){
  if(!ready())return
  const id='cue-'+kind
  if(time()-(played.get(id)??-1)<.045)return
  played.set(id,time())
  const sound=(...args)=>play('ui',...args)
  switch(kind){
   case 'move':sound('peg',.105,1.35+musicRandom()*.075);break
   case 'open':sound('gear',.16,1.15);sound('peg',.128,.97,0,.014);break
   case 'confirm':sound('click',.158,1.12);sound('peg',.138,.95,0,.021);break
   case 'back':sound('peg',.14,.79);sound('roll',.094,1.45,0,.03);break
   case 'start':
    sound('rack',.46,.87);sound('gear',.24,1.05,.13,.145)
    sound('lift',.195,.88,0,.236);sound('slam',.29,.83,0,.28)
    break
   case 'win':
    sound('lift',.37,1.13);sound('slam',.3,.92,0,.04)
    sound('pocket1',.34,1,.17,.56)
    break
   case 'lose':
    sound('crush1',.53,.91);sound('quake',.39,.82);sound('fall0',.38,.74,0,.146)
    break
  }
 }
 // Use the action layers themselves for an immediate test, even when paused.
 let previewAfter=-1
 const trials=new Set()
 function preview(name){
  unlock()
  if(!ready()||!settings.sfx||time()<previewAfter)return false
  const now=time()
  for(const {src,amp} of trials){
   amp.gain.setTargetAtTime(0,now,.004)
   src.stop(now+.022)
  }
  trials.clear()
  const sound=(id,v,rate=1,delay=0,pan=0)=>play('ui',id,v,rate,pan,delay,true)
  previewAfter=now+.105
  if(name==='blade'){
    swing(sound,'sword',3,1)
    land(sound,{contact:contact({source:'slash',weapon:0,tag:'guard',value:42},{combo:3})},1)
  }else if(name==='bolt')sound(take('bow',2),.676,1)
  else if(name==='cache')chest(sound,1,true)
  else if(name==='walk'){
    for(const [i,m] of ['stone','stone','board','board'].entries())
     sound(take(m,4),.215,1,i*.253,i%2 ? .11:-.11)
  }
  return true
 }
 function events(list,s){
  if(!ready()||paused||!settings.sfx||!s)return
  if(s.tick<lastTick){
    channel=mineStage=0;charged=false;played.clear();lastPhase=0;warned.clear()
    lastStepTick=-1
  }
  lastTick=s.tick
  const now=time(),p=s.p
  const throttle=(kind,d)=>{
    if(now-(played.get(kind)??-10)<d)return true
    played.set(kind,now)
    return false
  }
  let bestHit,bestKill,treasure,hasChest=false,melee=false,burst=false,seaBreak=false
  for(const e of list){
   if(e.kind==='hit')bestHit=priority(bestHit,e)
   if(e.kind==='kill')bestKill=priority(bestKill,e)
   if(e.kind==='loot'&&(!treasure||degree(e)>degree(treasure)))treasure=e
   if(e.kind==='chest')hasChest=true
   if(e.kind==='slash')melee=true
   if(e.kind==='burst')burst=true
   if(e.kind==='seaBreak')seaBreak=true
  }
  for(const e of list){
   const {kind:k,x=p.x,z=p.z,value}=e
   if(e.departed||e.shield==='split'&&e.contact)continue
   if(k==='hit'&&e!==bestHit||k==='kill'&&e!==bestKill||k==='loot'&&(hasChest||treasure!==e))continue
   // One audible answer to a successful counter, even if all six
   // bollards, the skill and the discovery notice fire on this tick.
   if(seaBreak&&(k==='element'||k==='encounter'||k==='deflect'||k==='seaCast'||
      k==='hit'&&(e.source==='silk'||e.source==='sunfall')))continue
   if(k==='ouch'||k==='hit'||k==='slam')threat=now+2.75
   if(throttle(e.shield?'shield-'+e.shield:e.contact&&k==='hit'?'contact':e.legacy?'legacy-'+e.legacy:k==='element'?e.charging?'prepare':e.element==='storm'&&e.value<2?'jump':'cast-'+e.element:k,k==='loot'?.16:k==='encounter'?.32:k==='hit'?.066:.045))continue
   const dx=x-p.x,dz=z-p.z
   const pan=limit((dx*.8-dz*.602)*.13,-.79,.79),distance=Math.hypot(dx,dz)
   const gain=(e.remote ? .72:1)*(burst&&k!=='burst'&&k!=='ouch'?.65:1)/(1+Math.max(0,distance-3)*.117),vary=.944+random()*.112
   const sound=(name,v,rate=1,delay=0,offset=0)=>{
     play('sfx',name,gain*v*(e.contact&&k==='slash'?.81:1),rate,pan+offset,delay)
   }
   const weapon=weapons[e.weapon],kind=e.contact?.kind??weapon?.kind
   const weight=kind==='hammer'||kind==='greatsword'||kind==='axe'
   const light=kind==='dagger'||kind==='rapier'||kind==='gauntlet'
   switch(k){
    case 'seaCue':
     clearSpace()
     if(e.i===0){
       sound('peg',.46,1.16);sound('peg',.47,1.54,.074)
     }else if(e.i===1){
       sound('draw',.52,1.23,0,-.28);sound('latch',.42,1.49,.067,.24)
     }else{
       sound('lift',.33,1.42);sound('clang2',.39,1.5,.09)
     }
     break
    case 'seaBreak':
     clearSpace()
     if(e.i===0){
       sound('clang0',.53,1.14);sound('slam',.51,.88,.04,-.41)
       sound('crush2',.48,.76,.101,.41);sound('rack',.35,.83,.235)
     }else if(e.i===1){
       sound('latch',.61,1.61);sound('cut1',.48,1.35,.02,-.43)
       sound('cut0',.42,1.53,.063,.43);sound('coin',.36,1.46,.135)
     }else{
       sound('rush',.47,.74);sound('quake',.61,.83,.035)
       sound('shale',.38,.89,.098);sound('clang2',.28,.61,.167)
     }
     break
    case 'seaCast':
     if(e.i===0){sound('slam',.32,1.13,.035,-.25);sound('slam',.28,1.07,.105,.25)}
     else if(e.i===1)sound('latch',.42,1.61)
     else sound('quake',.42,1.11)
     break
    case 'lampSignal':
     // Each knock is its own tick event, so pausing holds the answer.
     if(value==='knock'||value==='answer'){
       const echo=value==='answer'
       clearSpace()
       sound('seal',echo?.67:.64,echo?.82:1.11)
       sound('iron1',.26,echo?.87:1.32,.018)
       sound('seal',.12,echo?.72:1.02,.157,echo?.35:-.29)
     }else if(value==='wheels'){
       sound('lugs',.53,vary);if(!throttle('axle',.8))sound('axle',.39,vary,.017,-.1)
     }else if(value==='whistle'){
       clearSpace()
       sound('axle',.44,.72);sound('rush',.34,.71,.11,.16);sound('deep',.36,.81,.33)
     }else if(value==='fall'){
       clearSpace()
       sound('shale',.31,1.09);sound('quake',.32,.76,.045);sound('fall1',.45,.77,.148,-.24)
     }else if(value==='warn'){
       sound('draw',.43,.81);sound('rack',.26,.95,.17)
     }else if(value==='frost'){
       sound('frost',.52,1.03);sound('shale',.26,1.23,.062);sound('frost',.22,.73,.17,.28)
     }else if(value==='relay'){
       sound('latch',.46,1.29);sound('rush',.38,.83,.07);sound('lift',.45,1.2,.31)
     }else if(value==='board'){
       sound('latch',.34,.76);sound('peg',.31,1.21,.09);sound('clang1',.23,1.29,.16)
     }
     break
    case 'cadence':
     sound('latch',.32,1.36,0,-.2);sound('cut1',.29,.92,.046,.18)
     if(e.strong)sound('clang1',.29,1.51,.097)
     break
    case 'deflect':
     sound('clang0',.59,1.23*vary,0,-.09);sound('gear',.34,.87,.018,.05)
     sound(e.arrow?'cut1':'crush2',.32,e.arrow?1.34:1.05,.055,.16)
     break
    case 'master':{
     // Close, dry foley. Pan the moving parts around the initial contact.
     switch(kind){
       case 'sword':sound('cut1',.29,1.12,.072,-.27);sound('gear',.21,1.47,.19,.26);break
       case 'greatsword':sound('crush0',.41,.78,.013);sound('shale',.35,1.48,.085,-.21);break
       case 'dagger':for(let i=0;i<4;i++)sound('cut'+(i%2),.21,1.55-i*.1,.04+.19*i,i%2?.22:-.22);break
       case 'spear':sound('peg',.34,1.1,.012);sound('crush2',.31,.79,.495);break
       case 'axe':sound('gear',.28,.94,.035,-.22);sound('cut0',.33,.88,.31,.25);break
       case 'hammer':for(let i=0;i<3;i++)sound('crush'+i,.36-i*.054,.85-i*.072,i*.298);break
       case 'scythe':sound('draw',.33,.78,.04);sound('body2',.26,.71,.18);break
       case 'gauntlet':for(let i=0;i<3;i++)sound('body'+i,.29+i*.035,1.27-i*.18,.02+i*.291,i===1?-.13:.12);break
       case 'staff':sound('peg',.36,.79,.04);sound('rack',.22,1.36,.126,.14);break
       case 'bow':sound('draw',.27,1.09,.023);sound('bow1',.24,1.27,.25,.18);break
       case 'crossbow':sound('latch',.31,.86,.048);sound('gear',.29,.71,.139);break
       case 'rapier':sound('rush',.29,1.24,.021,-.16);sound('clang1',.27,1.58,.108,.12)
     }
     break
    }
    case 'element':{
     if(e.shield==='block'){
       sound('iron0',.54,1.35*vary);sound('latch',.18,1.34,.026,-.09)
       break
     }
     if(e.legacy){
       const part={
        guard:['rack','edge2',.85],catch:['iron1','seal',1.23],beam:['edge1','frost',1.14],
        plant:['peg','lugs',1.32],fuse:['draw','axle',1.27],blast:['deep','shale',.81],
        echo:['edge0','draw',1.17],rewind:['axle','edge2',.92]
       }[e.legacy]
       if(part){sound(part[0],.44,part[2]*vary);sound(part[1],.28,part[2],.058,.17)}
       break
     }
     if(e.element==='storm'){
       // One thunder roll per group. Extra jumps still get a nearby electrical snap.
       if(e.charging){
         sound(take('arc',2),.26,1.38*vary,.013,.04)
         if(e.weapon===3)sound('draw',.21,1.22*vary,.061)
         break
       }
       const major=e.value>=2||!Number.isFinite(e.fromX)
       if(!major&&throttle('arc',.104))break
       const first=major&&!throttle('thunder',1.07)
       sound(take('arc',2),first?.62:.34,vary,0,.09)
       if(first){
         clearSpace()
         sound('thunder',.71,.974*vary,.022,-pan*.52)
         // Quiet, distant answer from the other side of the chamber.
         sound('thunder',.165,.811*vary,.119,pan>0?-.72:.72)
         sound(take('arc',2),.31,.86*vary,.09,-.25)
       }
       break
     }
     if(throttle('element-'+e.element,.29))break
     // Existing dry foley transients keep attack starts in front of ambience.
     const material={steel:'iron2',ice:'frost',fire:'rush',light:'seal',wind:'roll',blood:'body2',venom:'drink',void:'rush'}
     sound(material[e.element]||'rack',.21,e.element==='ice'?1.48:e.element==='void'?.69:1.03,.016)
     break
    }
    case 'weapon':sound('latch',.46,.96);sound('rack',.39,1.13,.093);sound('coin',.34,1.22,.19);break
    case 'slash':
     if(e.contact||e.whiff){swing(sound,kind,e.contact?.combo||p.combo,vary);break}
     if(kind==='gauntlet'){sound(take('body',3),.29,1.25*vary);sound('gear',.21,1.37,.018);break}
     if(weight){sound('rush',.25,.83*vary);cut(sound,3,.81*vary);break}
     if(light){cut(sound,1,1.27*vary);break}
     if(kind==='spear'){sound('draw',.39,1.32*vary);sound('cut1',.32,1.17*vary,.019);break}
     if(kind==='scythe'){sound('gear',.21,.82*vary);cut(sound,2,.86*vary);break}
     cut(sound,s.players?.[e.owner]?.combo??p.combo,vary)
     break
    case 'bolt':
     if(kind==='staff'){sound('rush',.31,1.31*vary);sound('peg',.32,.79*vary,.018);break}
     if(kind==='crossbow'){sound('rack',.33,1.28*vary);sound('latch',.29,1.23,.046)}
     sound(take('bow',2),.676,vary);break
    case 'hit':
     if(e.source&&!e.contact&&e.source!=='slash'&&e.source!=='bolt'&&!burst){
       // A periodic effect must not impersonate a fresh physical blow.
       if(!throttle('residual',.156))sound('stone1',.125,1.42*vary)
       break
     }
     clearSpace()
     if(e.contact||!burst)strike(sound,e,melee,e.contact?vary:vary*(weight?.82:light?1.18:1))
     else sound(take('iron',3),.28,vary,.066)
     break
    case 'kill':
     sound(take('fall',2),burst ? .22:.31,vary*(value ? .84:1.07),e.contact?e.contact.delay+e.contact.hold+.034:.092)
     break
    case 'loot':
     sound(take('pocket',2),bestKill&&degree(e)<2?.084:.237,vary,bestKill ? .233:.075,.08)
     if(degree(e)>2)sound('coin',.296,1.14,.335,-.11)
     break
    case 'ouch':
     clearSpace()
     sound(take('crush',3),.84,.84*vary)
     sound('gear',.31,vary,.065)
     break
    case 'slam':
     sound('deep',value>=3 ? .53:.41,vary*(value>=3 ? .84:1.12))
     if(value>=3&&!throttle('debris',.45))sound('shale',.28,vary,.049)
     if(value>=4){
       clearSpace()
       if(!throttle('rumble',.74))sound('quake',.24,vary,.026)
       if(s.foes.find(u=>u.id===e.id)?.pattern==='barrage')sound('rush',.52,1.23,.068)
     }
     break
    case 'dash':
     sound('roll',.54,vary)
     sound('gear',.208,1.11,.077,.126)
     break
    case 'revive':sound('gear',.42,.91);sound('rack',.49,1.04,.117);break
    case 'encounter':
     if(String(value).includes('矿脉')){sound('shale',.39,1.33);sound('clang0',.262,.8,.154)}
     else{sound('gear',.22,1.12);sound('latch',.144,1.19,.094)}
     break
    case 'down':sound('fall1',.65,.75);sound('crush0',.4,.71,.096);break
    case 'heal':sound('drink',.54,vary);sound('gear',.193,1.15,.36);break
    case 'burst':
     clearSpace()
     sound('deep',.63,.91)
     sound('rush',.61,1.19,0,-.13)
     sound('shale',.24,.94,.121,.23)
     if(!throttle('rumble',.74))sound('quake',.69,.94,.014)
     break
    case 'chest':chest(sound,vary,treasure&&degree(treasure)>2);break
    case 'gate':
     sound('lift',.52,.85)
     sound('quake',.25,1.18,.436)
     break
    case 'boss':
     sound('quake',.66,.72,.123);sound('snarl',.39,.64,.084);sound('shale',.65,.72,.47)
     break
    case 'break':sound('rack',.42,.68);break
   }
  }
  for(const e of s.foes){
   if(e.hp<=0)continue
   if(!e.wind)warned.delete(e.id)
   const release=e.tag==='bow'&&e.strike===12&&!e.wind
   if(!release&&(!e.wind||e.wind!==enemies[e.tag]?.[5]||warned.has(e.id)))continue
   const d=Math.hypot(e.x-p.x,e.z-p.z)
   if(d>14)continue
   const pan=limit(((e.x-p.x)*.8-(e.z-p.z)*.602)*.13,-.74,.74)
   if(release){
    if(!throttle('enemy-bolt',.1))play('sfx',take('bow',2),.33,1.31,pan)
   }else{
    warned.add(e.id)
    if(e.tag!=='boss'&&throttle('warn',.132))continue
    if(e.tag==='boss'){
     play('sfx','snarl',.53,e.pattern==='barrage'?1.28:.87,pan)
     if(e.pattern==='barrage')play('sfx','rack',.36,1.17,pan,.119)
    }else if(e.tag==='bow')play('sfx','rack',.29,1.24,pan)
    else play('sfx','draw',e.tag==='elite' ? .36:.254,e.tag==='elite' ? .72:.99,pan)
   }
  }
  // Alternate soles by actual gait phase and suppress running in place at walls.
  const moved=lastStepTick<0||Math.hypot(p.x-lastStepX,p.z-lastStepZ)>.006
  lastStepX=p.x;lastStepZ=p.z
  const phase=Math.floor(((p.step||0)+Math.PI*.5)/Math.PI)
  if(moved&&p.hp!==0){
    const landing=p.roll===1
    if(landing||p.walk&&!p.roll&&phase!==lastPhase){
      const side=phase%2 ? .11:-.11,pace=p.pace??1
      if(!throttle('step',.113)){
       play('sfx',take(surface(p),4),landing ? .401:.119+.096*pace,.927+random()*.141,side)
       if(landing||phase%5===1)play('sfx','gear',landing ? .125:.048,.78+random()*.28,-side,.045)
      }
    }
  }
  lastPhase=phase;lastStepTick=s.tick
  const vein=s.encounters?.vein
  const stage=vein?Math.floor(vein.progress/15):0
  if(stage>mineStage){
   play('sfx','clang2',.293,.92+random()*.17)
   play('sfx','shale',.22,1.65,.15,.026)
  }
  mineStage=stage
  if(p.charge>=100&&!charged)play('sfx','rack',.32,1.27,0,.098)
  charged=p.charge>=100
  const tooth=n=>Math.floor(n*6/CHANNEL)
  if(s.channel&&(!channel||tooth(s.channel)>tooth(channel))){
   const i=tooth(s.channel)
   if(i<6)play('sfx','click',.283+.018*i,i%2?1.13:.94,(i%2?1:-1)*.16,.027)
   else play('sfx','latch',.46,.84)
  }
  channel=s.channel
 }
 function update(state,s,isPaused=false){
  if(scene!==state||paused!==isPaused){
   scene=state;paused=isPaused;levels()
   if(scene==='lobby')threat=0
  }
  if(!ready())return
  tracks?.update(scene,s,paused,settings,threat)
 }
 async function prepare(){
   await tracks?.prepare(settings)
 }
 function destroy(){
  destroyed=true;tracks?.destroy()
  stopWorker();prepared.clear()
  host?.removeEventListener('pointerdown',unlock,true)
  host?.removeEventListener('keydown',unlock,true)
  doc?.removeEventListener('visibilitychange',visibility)
  for(const v of voices)v.stop()
  trials.clear();voices.clear();samples.clear();bus?.out.disconnect()
  if(ctx&&!options.context)ctx.close().catch(()=>{})
 }
 return {configure,prepare,unlock,cue,preview,events,update,destroy,get ready(){return !!ready()}}
}

// A replay can use the exact game mixer without starting a realtime AudioContext,
// installing input listeners or drawing a single frame. Every tick starts at (f-1)/HZ.
export async function renderSoundtrack(frames,settings={}){
 const rate=settings.sampleRate??48000,tail=Math.max(0,settings.tail||0)
 const length=Math.round(rate*(frames.length/HZ+tail))
 if(!frames.length)throw Error('缺少演示帧')
 const context=new OfflineAudioContext(2,length,rate)
 let position=0
 const mixer=createSound({...settings,context,clock:()=>position})
 mixer.unlock()
 await mixer.prepare()
 if(!mixer.ready&&!settings.muted&&settings.volume!==0)throw Error('无法创建离线混音器')
 mixer.cue('start')
 frames.forEach((s,i)=>{
  position=i/HZ
  mixer.update('demo',s)
  mixer.events(scoreHits(s),s)
 })
 if(tail>0)mixer.cue(frames.at(-1).done==='win'?'win':'lose')
 const output=await context.startRendering()
 const fade=Math.min(length,Math.round(.19*rate))
 for(let ch=0;ch<2;ch++){
  const data=output.getChannelData(ch)
  for(let i=0;i<fade;i++)data[length-i-1]*=i/fade
 }
 mixer.destroy()
 return output
}

export async function renderDemoSoundtrack(settings={}){
 const {playDemo}=await import('./director.js')
 const frames=[]
 playDemo(s=>{
  const foes=s.foes.filter(e=>e.hp>0&&Math.hypot(e.x-s.p.x,e.z-s.p.z)<13).map(e=>({...e}))
  frames.push({mode:s.mode,tick:s.tick,channel:s.channel,done:s.done,p:{...s.p},foes,events:[...s.events]})
 })
 return renderSoundtrack(frames,settings)
}
