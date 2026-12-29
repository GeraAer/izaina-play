import {weapons} from './weapons.js'
// Standard Gamepad layout. Sample on every animation frame, consume on simulation ticks.
import {input} from './sim.js'
import {walkable} from './map.js'

const A=1,B=2,X=4,Y=8,LB=16,RB=32,LT=64,RT=128,VIEW=256,MENU=512
const UP=4096,DOWN=8192,LEFT=16384,RIGHT=32768
const actions=b=>(b&RT?1:0)|(b&LT?2:0)|(b&(B|RB)?4:0)|(b&Y?8:0)|(b&(A|X)?16:0)|(b&LB?32:0)
const clamp=v=>Math.max(-1,Math.min(1,Number(v)||0))
const yaw=.646, pitch=.783 // Stage's fixed gameplay camera, radians
export const deadzone=value=>Number.isFinite(value)?Math.min(.45,Math.max(.08,value)):.23
function stick(axes,i,old,zone){
 const x=clamp(axes[i]),y=clamp(axes[i+1]),r=Math.hypot(x,y)
 // A radial dead zone with hysteresis avoids snapping to cardinal directions.
 if(r<(old ? zone-Math.min(.06,zone*.3) : zone))return null
 return {x:x/r,y:y/r,length:Math.min(r,1)}
}
function buttons(p,old){
 let bits=0
 for(let i=0;i<16;i++){
  const b=p.buttons[i],bit=1<<i
  if(b?.pressed||(b?.value??b)>=((old&bit) ? .27 : .5))bits|=bit
 }
 return bits
}
function unobstructed(s,target,d){
 if(!s.m)return true
 const n=Math.ceil(d/.55),dx=(target.x-s.p.x)/n,dz=(target.z-s.p.z)/n
 for(let i=1;i<n;i++)if(!walkable(s.m,s.p.x+dx*i,s.p.z+dz*i,0))return false
 return true
}
import {collectorTarget} from './collector.js'
export function assisted(s,face,manual,melee){
 // Respect deliberate right-stick aim. With the stick released, favour near threats.
 const w=weapons[s.p.weapon]
 if(w?.ranged)melee=false
 let best=Infinity,result=face
 const owl=s.collector&&collectorTarget(s)
 for(let i=owl?-1:0;i<s.foes.length;i++){
  const e=i<0?owl:s.foes[i]
  if(e.hp<=0)continue
  const dx=e.x-s.p.x,dz=e.z-s.p.z,d=Math.hypot(dx,dz)
  if(d<.01||d>(melee?Math.max((w?.reach||0)+(i<0?.85:0),i<0||e.tag==='boss'?3.8:2.95):12.6))continue
  const angle=Math.atan2(dx,dz),diff=Math.acos(clamp(Math.cos(angle-face)))
  if(manual&&diff>(melee ? .48 : .24))continue
  const score=d+(manual?12:1.8)*diff
  if(score<best&&unobstructed(s,e,d)){best=score;result=angle}
 }
 // Shootable workshop targets still need a clear aim. When there is no
 // thumbstick or mouse aim, touch can acquire a pod after dealing with guards.
 if(!manual&&best===Infinity&&s.m.trials){
   const c=s.m.trials.find(v=>v.phase==='active'&&!v.resolved&&(v.kind===1||v.kind===3))
   if(c?.target){
     const o=c.target,dx=o.x-s.p.x,dz=o.z-s.p.z,d=Math.hypot(dx,dz)
     if(d<(melee?w?.reach||3:15.5)&&unobstructed(s,o,d))return Math.atan2(dx,dz)
   }
 }
 return result
}

// Resolve targets from the live DOM so replacing a panel never retains stale buttons.
const selectors='button, input:not([type=hidden]), select, textarea, a[href], [tabindex]'
const eligible=e=>e&&e.isConnected&&!e.matches(':disabled, [aria-disabled=true]')&&
 e.tabIndex>=0&&!e.closest('[hidden], [inert], [aria-hidden=true]')&&e.getClientRects().length>0&&
 e.ownerDocument.defaultView.getComputedStyle(e).visibility!=='hidden'
const isText=e=>e?.matches('input:not([type=range],[type=checkbox],[type=radio],[type=submit],[type=button]), textarea')
function key(e){
 if(e.id)return '#'+e.id
 if(e.name)return e.tagName+'-'+e.name
 for(const k of ['mode','tier','q','level','tab','padKey'])if(e.dataset[k]!=null)return k+'-'+e.dataset[k]
 return null
}
function initial(list){
 return list.find(e=>e.matches('[data-pad-default], [autofocus]'))||
        list.find(e=>e.id==='go')||list.find(isText)||list.find(e=>e.matches('.primary'))||
        list.find(e=>!e.matches('#close, #logout, #abandon, [data-danger]'))||list[0]
}
function neighbour(list,from,dir){
 const h=dir===RIGHT||dir===LEFT,sign=dir===UP||dir===LEFT?-1:1
 const a=from.getBoundingClientRect(),x=a.left+a.width/2,y=a.top+a.height/2
 let choice,score=Infinity
 for(const e of list){
  if(e===from)continue
  const b=e.getBoundingClientRect()
  const dx=b.left+b.width/2-x,dy=b.top+b.height/2-y
  // Keep horizontal navigation in its visual row. A wide field above two
  // buttons can have a nearer centre than the adjacent button to the right.
  const sameRow=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
  if(h!==sameRow)continue
  const along=(h?dx:dy)*sign,offset=Math.abs(h?dy:dx)
  if(along<2)continue
  const crossSize=h?a.height+b.height:a.width+b.width
  const outside=Math.max(0,offset-crossSize*.5)
  // Prefer the next row or column. On sparse screens LB/RB also cycle in DOM order.
  const cost=along+offset*.5+outside*1.75+outside*outside/along
  if(cost<score-.5){choice=e;score=cost}
 }
 return choice
}
function adjust(e,delta){
 const prev=e.value
 if(e.type==='range'){
  if(e.step==='any'){
   const a=Number(e.min||0),b=Number(e.max||100)
   e.value=String(Number(prev)+delta*(b-a)/20)
  }else if(delta>0)e.stepUp()
  else e.stepDown()
 }else if(e.tagName==='SELECT'){
  for(let i=e.selectedIndex+delta;i>=0&&i<e.options.length;i+=delta){
   if(!e.options[i].disabled){e.selectedIndex=i;break}
  }
 }else return false
 if(e.value!==prev){
  const Event=e.ownerDocument.defaultView.Event
  e.dispatchEvent(new Event('input',{bubbles:true}))
  e.dispatchEvent(new Event('change',{bubbles:true}))
 }
 return true
}
function menuNavigation(doc,callbacks){
 let target,identity,scope,remembered
 function focus(e){
  target?.classList.remove('pad-focus')
  target=e;identity=e?key(e):null
  if(!e)return
  e.classList.add('pad-focus')
  e.focus({preventScroll:true})
  e.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
 }
 function sync(root,page){
  const changed=scope!==page
  if(changed&&scope==='lobby'&&root!==doc.body)remembered=target
  if(changed||!eligible(target)||!root.contains(target)||target!==doc.activeElement){
   const list=[...root.querySelectorAll(selectors)].filter(eligible)
   const prev=!changed&&identity&&list.find(e=>key(e)===identity)
   const restored=changed&&page==='lobby'&&list.includes(remembered)&&remembered
   const active=(!changed||isText(doc.activeElement)||doc.activeElement?.hasAttribute('data-pad-restore'))&&list.includes(doc.activeElement)&&doc.activeElement
   if(active)active.removeAttribute('data-pad-restore')
   focus(active||prev||restored||initial(list))
   if(page==='lobby')remembered=null
   scope=page
  }
 }
 function scroll(root,stick,dt){
  if(!stick||Math.abs(stick.y)*stick.length<.32)return
  const delta=stick.y*stick.length*dt*Math.max(.54,doc.defaultView.innerHeight/1100)
  let scroller=target||root
  while(scroller!==root&&scroller.scrollHeight<=scroller.clientHeight+1)scroller=scroller.parentElement
  const nested=root.querySelector('[data-pad-scroll], #rank')
  if(nested&&nested.scrollHeight>nested.clientHeight+1)scroller=nested
  else if(scroller.scrollHeight<=scroller.clientHeight+1){
   scroller=[...root.querySelectorAll('[data-pad-scroll], #panel, #rank, section, table')].find(e=>e.scrollHeight>e.clientHeight+1)||root
  }
  scroller.scrollTop+=delta
 }
 function act(root,dir,press){
  if(press&(B|MENU)){
   callbacks.ui?.('back');callbacks.back?.();return
  }
  if(!target)return
  const cycle=press&RB?1:press&LB?-1:0
  if(dir||cycle){
   if(!cycle&&target.closest('#rKeys')){
    const key=dir===LEFT?'l':dir===RIGHT?'r':dir===UP?'u':'d'
    const steer=root.querySelector('#rKeys [data-dir="'+key+'"]')
    if(steer&&eligible(steer)){
     if(target!==steer)focus(steer)
     steer.click()
    }
    return
   }
   if(!cycle&&(dir===LEFT||dir===RIGHT)&&adjust(target,dir===LEFT?-1:1)){
    callbacks.ui?.('move');return
   }
   const list=[...root.querySelectorAll(selectors)].filter(eligible)
   const next=cycle?list[(list.indexOf(target)+cycle+list.length)%list.length]:neighbour(list,target,dir)
   if(next&&next!==target){focus(next);callbacks.ui?.('move')}
  }else if(press&A){
   // Reading a long page with the right stick can leave focus above the
   // viewport. The first confirm reveals it instead of pressing a hidden item.
   if(root.matches('dialog')){
    const bounds=root.getBoundingClientRect(),item=target.getBoundingClientRect()
    const footer=root.querySelector('#modalHint')?.getBoundingClientRect()
    const bottom=footer?.height?Math.min(bounds.bottom,footer.top):bounds.bottom
    if(item.bottom<=bounds.top||item.top>=bottom){
      focus(target);callbacks.ui?.('move');return
    }
   }
   if(isText(target)){
    target.focus()
    if(callbacks.entry)callbacks.entry(target)
    else callbacks.notify?.('请使用键盘输入文字')
    return
   }
   if(target.type==='range')return
   if(!target.hasAttribute('data-listen'))callbacks.ui?.('confirm')
   if(target.tagName==='SELECT')adjust(target,1)
   else target.click()
  }
 }
 return {sync,scroll,act,clear(){focus(null);scope=null;remembered=null}}
}

const rumble={
 seaBreak:[126,.72,.58],
 cadence:[107,.5,.54],
 deflect:[92,.63,.65],
 slash:[25,.04,.15],bolt:[46,.08,.29],dash:[58,.13,.27],hit:[62,.3,.42],
 kill:[75,.36,.4],chest:[98,.18,.35],slam:[104,.43,.25],
 burst:[180,.7,.49],ouch:[142,.63,.72],boss:[280,.84,.65],
 gate:[132,.12,.34],revive:[149,.16,.32]
}
function haptic(p,values){
 // Standard dual-rumble and older pulse actuators are both optional.
 try{
  const motor=p?.vibrationActuator||p?.hapticActuators?.[0]
  if(!motor||(!motor.playEffect&&!motor.pulse))return false
  const [duration,strongMagnitude,weakMagnitude,startDelay=0]=values||[0,0,0]
  const effect=!values&&motor.reset?motor.reset():motor.playEffect?
   motor.playEffect('dual-rumble',{duration,startDelay,strongMagnitude,weakMagnitude}):
   motor.pulse?.(Math.max(strongMagnitude,weakMagnitude),duration)
  return Promise.resolve(effect).then(v=>v!==false&&v!=='preempted',()=>false)
 }catch{return false}
}

export function createGamepad(options={}){
 const host=options.host??globalThis.window,doc=host?.document
 const read=options.read??(()=>host?.navigator?.getGamepads?.()||[])
 const menu=doc&&menuNavigation(doc,options)
 let assist=options.assist??true,vibration=options.vibration??true
 let moveZone=deadzone(options.moveZone),aimZone=deadzone(options.aimZone)
 const pads=new Map()
 let current=null,active=false,playing=false,pending=0
 let held=0,nextRepeat=0,lastTime=0,page='',sleeping=false,refocus=false,aimUntil=0,lastAim=null
 let buzzUntil=0,buzzStrength=0
 function release(){
  pending=held=aimUntil=0;lastAim=null;playing=false
  if(buzzUntil)haptic(current?.pad,null)
  buzzUntil=buzzStrength=0
 }
 function activate(p){
  if(current===p)return
  release();current=p
  if(active===!!p)return
  active=!!p
  doc?.body.classList.toggle('gamepad',active)
  if(!active)menu?.clear()
  options.change?.(active)
 }
 function keyboard(e){
  if(!current||e.repeat)return
  if(e.type==='pointermove'&&Math.abs(e.movementX||0)+Math.abs(e.movementY||0)<2)return
  for(const p of pads.values())p.blocked|=p.down
  activate(null)
 }
 // Focus also fires during ordinary DOM navigation. Pause polling only for the window.
 function blur(e){if(e.target===host){sleeping=true;refocus=true;release()}}
 function focus(e){if(e.target===host){sleeping=false;refocus=true}}
 const handlers={keydown:keyboard,pointerdown:keyboard,pointermove:keyboard,wheel:keyboard,blur,focus}
 for(const [event,fn] of Object.entries(handlers))host?.addEventListener(event,fn,true)
 function sample(){
  const connected=pads.size>0
  let list
  try{list=read()}catch{list=[]}
  let chosen
  for(const p of pads.values())p.present=false
  for(const pad of list||[]){
   if(!pad||pad.connected===false||pad.mapping!=='standard')continue
   let p=pads.get(pad.index)
   const fresh=!p||p.pad.id!==pad.id
   if(fresh){p={down:0,blocked:0};pads.set(pad.index,p)}
   p.pad=pad;p.present=true
   const down=buttons(pad,p.down),left=stick(pad.axes,0,p.left,moveZone),right=stick(pad.axes,2,p.right,aimZone)
   if(fresh||refocus)p.blocked=down
   p.blocked&=down
   p.press=down&~p.down&~p.blocked
   // An already held stick cannot keep stealing focus from mouse or keyboard.
   if(!refocus&&(p.press||(left&&!p.left)||(right&&!p.right)||(fresh&&down)))chosen=p
   p.down=down;p.left=left;p.right=right
  }
  const lost=current&&(!current.present||pads.get(current.pad.index)!==current)
  for(const [i,p] of pads)if(!p.present)pads.delete(i)
  if(connected!==(pads.size>0))options.onConnection?.(pads.size>0)
  if(lost){
   const pause=playing
   activate(null)
   if(pause)options.pause?.()
   options.notify?.(pause?(options.inParty?.()?'手柄已断开 · 小队仍在战斗':'手柄已断开 · 游戏已暂停'):'手柄已断开')
  }else if(chosen){
   activate(chosen)
   options.wake?.()
  }
  refocus=false
 }
 function repeat(dir,now){
  if(!dir){held=0;return 0}
  if(dir===held&&now<nextRepeat)return 0
  nextRepeat=now+(held===dir?115:350);held=dir
  return dir
 }
 function poll(now,state,paused=false,mapOpen=false){
  if(doc?.hidden||sleeping){refocus=true;return}
  const elapsed=Math.max(0,Math.min(65,now-lastTime));lastTime=now
  sample()
  const modal=doc?.querySelector('dialog[open]')
  const entry=modal?.querySelector('[data-pad-entry]')
  const scope=state+(entry?'|entry':modal?'|'+modal.id+'|'+(modal.querySelector('h2')?.textContent||''):paused?'|wait':'')
  const changed=scope!==page
  page=scope
  if(!current)return
  const p=current
  if(changed){
   release()
   p.blocked|=p.down&~p.press
   if(p.left)p.navLock=true
  }
  if(!p.left)p.navLock=false
  const down=p.down&~p.blocked,press=p.press
  if(state==='village'&&!modal){
   if(paused)return
   const stick=p.navLock?null:p.left
   options.village?.({
     x:stick?stick.x*stick.length:+!!(down&RIGHT)-!!(down&LEFT),
     y:stick?stick.y*stick.length:+!!(down&DOWN)-!!(down&UP),
     cycle:press&RB?1:press&LB?-1:0,
     talk:!!(press&A),career:!!(press&Y),exit:!!(press&B),pack:!!(press&(VIEW|X)),depart:!!(press&MENU)
   })
   return
  }
  if(modal||state==='lobby'||state==='demo'||state==='end'){
   if(paused&&!modal)return
   const root=entry||modal||doc?.body
   if(!root)return
   menu.sync(root,scope)
   if(entry&&(press&(X|Y|MENU|RT))){
    entry.querySelector(press&X?'[data-erase]':press&Y?'[data-shift]':press&RT?'[data-symbols]':'[data-accept]')?.click()
    return
   }
   if(state==='lobby'&&!modal&&(press&VIEW)){
     const pack=doc.getElementById('openPack')
     if(eligible(pack)){pack.click();return}
   }
   if(modal&&(press&(X|Y))&&modal.querySelector('#packRoot')){
     const item=modal.querySelector(press&X?'.pkActions .primary:enabled':'.pkActions [data-act="lock"]:enabled')
     if(item)item.click()
     return
   }
   if(state==='lobby'&&!modal&&(press&(X|Y))){
    const shortcut=doc.getElementById(press&X?'help':'gear')
    if(eligible(shortcut)){shortcut.click();return}
   }
   // While calibrating, raw stick movement must never change its own threshold.
   const preview=!!modal?.querySelector('[data-stick-preview]')
   if(!preview)menu.scroll(root,p.right,elapsed)
   const left=preview?null:p.left
   let dir=down&(LEFT|RIGHT|UP|DOWN)
   if(dir)dir&=-dir
   else if(!p.navLock&&left&&left.length>=.5)dir=Math.abs(left.x)>Math.abs(left.y)?
      (left.x<0?LEFT:RIGHT):(left.y<0?UP:DOWN)
   menu.act(root,repeat(dir,now),press)
   return
  }
  if(state!=='run'||paused)return
  if(!playing)menu?.clear()
  playing=true
  if(press&MENU){release();options.pause?.();return}
  if(press&1024){if(down&X)options.navigate?.(true);else options.navigate?.();return}
  if(press&2048){options.swap?.();return}
  if(press&DOWN){release();options.inventory?.();return}
  if((press&(VIEW|UP))||(mapOpen&&(press&B))){options.map?.();return}
  const zoom=repeat(down&(LEFT|RIGHT),now)
  if(zoom===LEFT||zoom===RIGHT)options.zoom?.(zoom===LEFT?-.08:.08)
  // Remember which button generated the interaction edge even if it is released before the next tick.
  pending|=actions(press)|(press&A?64:0)
 }
 function consume(s){
  if(!playing||!current)return input(null,s.p.angle)
  const {left,right,down,blocked}=current
  let flags=(pending&63)|actions(down&~blocked&(LT|RT))
  if(s.nav===10&&s.m?.revenant&&!(pending&64))flags&=~16
  pending=0
  const move=left?Math.atan2(left.x,left.y)+yaw:(down&~blocked&X)&&s.armory?(options.follow?.(s)??null):null
  if(right){
   // Undo vertical foreshortening: the arrow projects along the right stick.
   lastAim=Math.atan2(right.x*Math.sin(pitch),right.y)+yaw
   aimUntil=lastTime+220
  }
  const manual=right||lastTime<aimUntil
  let face=manual?lastAim:move??s.p.angle
  if(assist&&(flags&3))face=assisted(s,face,manual,!!(flags&1))
  return input(move,face,flags,left?.length)
 }
 function events(list){
  if(!playing||!current||!vibration||!list.length)return
  let best,strength=0
  for(const e of list){
   if(e.remote||e.departed||e.contact&&(e.kind==='slash'||e.kind==='kill'))continue
   const w=weapons[e.weapon]
   const r=e.kind==='hit'&&e.contact?e.contact.rumble:e.shield==='block'?[29,.05,.61]:
     e.kind==='hit'&&e.source&&e.source!=='slash'&&e.source!=='bolt'?null:
     e.kind==='master'&&w?(w.period>=17?[156,.61,.46]:[81,.28,.58]):e.kind==='weapon'?[125,.22,.28]:e.kind==='hit'&&w?
     w.period>=17?[94,.51,.36]:w.period<=9?[33,.12,.42]:rumble.hit:rumble[e.kind]
   if(r&&r[1]+r[2]>strength){best=r;strength=r[1]+r[2]}
  }
  if(!best||(lastTime<buzzUntil&&strength<=buzzStrength))return
  buzzUntil=lastTime+best[0]+(best[3]||0);buzzStrength=strength;haptic(current.pad,best)
 }
 return {
  poll,input:consume,events,
  inspect(){
   const p=current||pads.values().next().value
   if(!p)return null
   const axes=p.pad.axes
   return {x:clamp(axes[0]),y:clamp(axes[1]),rx:clamp(axes[2]),ry:clamp(axes[3]),
     moving:!!p.left,aiming:!!p.right}
  },
  testRumble(){
   const p=current||pads.values().next().value
   return !!p&&vibration&&!sleeping&&!doc?.hidden&&haptic(p.pad,[160,.35,.4])
  },
  get connected(){return pads.size>0},
  get active(){return active},
  configure(settings){
   assist=settings.assist??assist
   const move=deadzone(settings.moveZone??moveZone),aim=deadzone(settings.aimZone??aimZone)
   if(move!==moveZone||aim!==aimZone){
    for(const p of pads.values()){
     if(move!==moveZone)p.left=null
     if(aim!==aimZone)p.right=null
    }
    moveZone=move;aimZone=aim;aimUntil=0
   }
   if(settings.vibration===false&&vibration&&buzzUntil){
    haptic(current?.pad,null);buzzUntil=buzzStrength=0
   }
   vibration=settings.vibration??vibration
  },
  destroy(){
   activate(null);pads.clear()
   for(const [event,fn] of Object.entries(handlers))host?.removeEventListener(event,fn,true)
  }
 }
}
