import {cadenceTiming} from './cadence.js'
import {disciplineMeter,disciplineBit} from './discipline.js'
import {weapons} from './weapons.js'
import {pixelMarkup} from './ui/pixels.js'
import {input,nearestChest} from './sim.js'
import {assisted} from './gamepad.js'

// Mobile controls for the solo web edition. Pointer capture keeps each thumb independent.
export function thumbs({pause,inventory,toggleMap,assist,follow,swap}){
 const pad=document.createElement('section')
 pad.id='thumbs';pad.hidden=true;pad.setAttribute('aria-label','触控操作')
 const names=['近战','连弩','翻滚','喝药','搜箱','震荡']
 const icons=['sword','bow','roll','heal','chest','burst']
 pad.innerHTML='<div id="moveRing" role="group" aria-label="移动摇杆"><i></i></div>'+
  '<div id="fieldMenu"><button>暂停</button><button>地图</button><button>背包</button></div>'+
  '<div id="actionDeck">'+icons.map((icon,k)=>'<button class="act-'+icon+'" aria-label="'+names[k]+'">'+pixelMarkup(icon)+'<span>'+names[k]+'</span></button>').join('')+'</div>'
 document.body.append(pad)
 const stick=pad.querySelector('#moveRing'),nub=stick.firstElementChild,buttons=[...pad.querySelectorAll('#actionDeck button')]
 const [menu,chart,pack]=pad.querySelectorAll('#fieldMenu button')
 // A separate, edge-triggered command, never bit 6 of the input flags.
 // Leave all movement and attack pointers captured when changing hands.
 const quick=document.createElement('button')
 quick.className='act-swap';quick.hidden=true
 quick.setAttribute('aria-label','快速换武器')
 quick.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M2 7h18l-5-5M22 17H4l5 5"/></svg><span>换武</span>'
 pad.querySelector('#actionDeck').append(quick)
 quick.onpointerdown=e=>{
   e.preventDefault()
   if(quick.hidden||e.button!==0)return
   quick.setPointerCapture(e.pointerId);quick.classList.add('held');swap()
 }
 quick.onlostpointercapture=quick.onpointercancel=quick.onpointerup=()=>quick.classList.remove('held')
 quick.onclick=e=>{if(!e.detail&&!quick.hidden)swap()}
 let enabled=matchMedia('(pointer: coarse)').matches,active=false,owner=null,move=null,strength=1,tapped=0
 const pressed=new Map()
 function cancel(){
   owner=move=null;tapped=0;pressed.clear();nub.style.transform=''
   quick.classList.remove('held')
   for(const b of buttons)b.classList.remove('held')
 }
 menu.onclick=()=>{cancel();pause()};pack.onclick=()=>{cancel();inventory()};chart.onclick=()=>{cancel();toggleMap()}
 function pointer(e){
   if(e.pointerId!==owner)return
   const r=stick.getBoundingClientRect(),dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2
   const radius=r.width*.35,len=Math.hypot(dx,dy),c=Math.min(1,radius/Math.max(len,.01))
   strength=Math.min(len/radius,1)
   move=strength<.2?null:Math.atan2(dx,dy)+.646
   nub.style.transform='translate('+dx*c+'px,'+dy*c+'px)'
 }
 stick.onpointerdown=e=>{
   e.preventDefault();if(owner!==null)return
   owner=e.pointerId;stick.setPointerCapture(owner);pointer(e)
 }
 stick.onpointermove=pointer
 stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{
   if(e.pointerId===owner){owner=move=null;nub.style.transform=''}
 }
 buttons.forEach((b,i)=>{
  b.onpointerdown=e=>{
   e.preventDefault();b.setPointerCapture(e.pointerId)
   pressed.set(e.pointerId,i);tapped|=1<<i;b.classList.add('held')
  }
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{
   pressed.delete(e.pointerId)
   if(![...pressed.values()].includes(i))b.classList.remove('held')
  }
 })
 window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')enabled=true;else if(e.pointerType==='mouse'&&!pad.contains(e.target))enabled=false},{capture:true})
 window.addEventListener('keydown',()=>{enabled=false})
 window.addEventListener('blur',cancel)
 document.addEventListener('visibilitychange',cancel)
 pad.oncontextmenu=e=>e.preventDefault()
 function update(show,s,full){
  const on=show&&enabled
  if(on!==active){cancel();active=on;pad.hidden=!on}
  if(!active)return false
  pad.classList.toggle('chart',full)
  if(full){if(chart.textContent!=='收起')chart.textContent='收起';return true}
  if(chart.textContent!=='地图')chart.textContent='地图'
  const p=s.p,chest=nearestChest(s)
  quick.hidden=!swap||!(s.armory?.length>1)||!!s.m.skyrail?.riding
  const timing=cadenceTiming(s)
  quick.classList.toggle('near',!!timing)
  quick.classList.toggle('accent',!!timing?.strong)
  const action=timing?'连携':'换武'
  if(quick.lastChild.textContent!==action)quick.lastChild.textContent=action
  buttons[4].classList.toggle('near',!!chest&&(!chest.royal||!!s.kills[2]))
  buttons[5].classList.toggle('near',p.charge===100)
  const weapon=weapons[p.weapon]
  const school=weapon&&s.expedition?.quarry===1&&(s.expedition.masters&disciplineBit(weapon.kind))?disciplineMeter(s):null
  buttons[1].classList.toggle('near',!!school?.ready)
  const names2=[weapon?.ranged?'射击':'近战',school?.ready?'宗师':school&&weapon.id?'技 '+school.value+'/6':weapon?.id?'战技':'弩 '+p.arrows]
  if(buttons[0].lastChild.textContent!==names2[0])buttons[0].lastChild.textContent=names2[0]
  const values=[p.blade/(weapon?.period||15),weapon?.id?s.weaponState.cool/(s.weaponState.duration||60):p.bolt/17,p.dash/45,p.heal/135,0,1-p.charge/100]
  buttons.forEach((b,i)=>{
   const q=Math.min(100,Math.round(100*values[i]))
   if(b.dataset.cool!==String(q)){b.dataset.cool=q;b.style.setProperty('--wait',q+'%')}
   if(i===1||i===3||i===5){
    const label=i===1?names2[1]:i===3?'药 '+p.med:p.charge===100?'震荡':Math.floor(p.charge)+'%'
    if(b.lastChild.textContent!==label)b.lastChild.textContent=label
   }
  })
  return true
 }
 function consume(s){
  let flags=tapped;tapped=0
  for(const bit of pressed.values())if(bit<2)flags|=1<<bit
  let face=move??s.p.angle
  if(assist()&&(flags&3))face=assisted(s,face,false,!!(flags&1))
  const seek=s.nav===10&&s.m?.revenant&&nearestChest(s)
  if(seek)flags&=~16
  const trail=move==null&&s.armory&&(seek||!nearestChest(s))&&[...pressed.values()].includes(4)
  return input(trail?follow?.(s)??null:move,face,flags,trail?1:strength)
 }
 return {update,consume,cancel,get active(){return active}}
}
