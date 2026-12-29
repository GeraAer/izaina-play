import {affixes} from '../forge.js'
import {enchantments,enchantOffer,enchantTitle} from '../enchant.js'
import {pixelMarkup} from './pixels.js'
import {mark,tokenFrame} from './market-marks.js'
import {arrows} from './market.js'

const crystal=pixelMarkup('ore2')
const grimoire=`<svg aria-hidden="true" viewBox="0 0 32 26" shape-rendering="crispEdges">
 <path fill="#0c0c28" d="M1 8h10v1h3v1h4V9h3V8h10v15H20v2h-8v-2H1z"/>
 <path fill="#935ed5" d="M0 8h2v11h9v1h4v2h2v-2h4v-1h9V8h2v14H20v1h-8v-1H0z"/>
 <path fill="#d5acff" d="M2 7h8v1h3v2h2v10h-3v-1H9v-1H2zM30 7h-8v1h-3v2h-2v10h3v-1h3v-1h7z"/>
 <path fill="#fff8e5" d="M3 6h7v1h3v2h1v8h-2v-1H9v-1H3zM29 6h-7v1h-3v2h-1v8h2v-1h3v-1h6z"/>
 <path fill="#ac75d2" d="M5 9h5v1H5zM5 12h7v1H5zM22 9h5v1h-5zM20 12h7v1h-7z"/>
 <path fill="#ffb953" d="M15 0h2v3h2v2h3v2h-3v2h-2v3h-2V9h-2V7h-3V5h3V3h2zM23 16h3v9h-1v-1h-1v1h-1z"/>
 <path fill="#fff8cd" d="M15 3h2v2h2v2h-2v2h-2V7h-2V5h2zM6 1h2v2H6zM24 2h2v2h-2z"/>
</svg>`
const gem=id=>mark(affixes[id].style,affixes[id].color,tokenFrame(id))
const numbers=text=>text.replace(/\d+(?:\.\d+)?%?/g,'<b>$&</b>')
const btn=(type,id,text,primary=true,disabled=false)=>
 `<button data-action="${type}" data-id="${id}"${primary?' class="primary"':''}${disabled?' disabled':''}>${text}</button>`

function magicInfo(e,id){
 const a=enchantments[id],{rank,cost,gift}=enchantOffer(e,id)
 const on=e.enchant===id
 const steps=a.powers.map((n,i)=>
  `<span class="${i<rank?'learned':''}">${i+1} 阶 <b>${n}</b></span>`).join('')
 const price=cost?crystal+cost:'首次免费'
 const raise=rank===3?'':btn('raiseEnchant',id,(rank?'升至 '+(rank+1)+' 阶':'解锁并装备')+'　'+price,!rank||on,cost>e.shards)
 const equip=!rank?'':on?btn('enchant',null,'卸下',false):btn('enchant',id,'装备')
 const note=cost>e.shards?'还差 '+(cost-e.shards)+' 碎晶，找铁砂熔炼重复词条。':
   gift!==null?'本次还可获得词条「'+affixes[gift].name+'」':rank===3?'附魔已满阶，随时可以换下。':'已解锁的附魔可免费切换。'
 return `<div class="ecLead">${mark(id,a.color)}<b>${a.name}</b><span>${on?'已装备 · ':''}${rank?rank+' 阶':'一阶预览'}</span></div>
   <p>${numbers(a.describe(a.powers[(rank||1)-1]))}</p>
   <div class="ecSteps">${steps}</div>
   <div class="ecActions">${equip}${raise}</div>
   <div class="ecNote">${note}</div>`
}
function tokenInfo(e,id,token,swap){
 const a=affixes[token],used=e.affixes.includes(token),owned=e.owned[token]
 const level=enchantments[id].pair.indexOf(token)===0?1:3
 const note=!owned?'升到 '+level+' 阶可获赠，也可在集市购买或锻造。':swap?'从下方选一枚换下，旧词条会放回背包。':'词条可与任意附魔搭配。'
 return `<div class="ecLead">${gem(token)}<b>${a.name}</b><span>词条 · ${used?'已装备':owned?'持有 '+owned+' 枚':'未获得'}</span></div>
   <p>${numbers(a.desc)}</p>
   <div class="ecActions"><button data-show-magic>返回附魔</button>
   ${!owned||swap?'':used?btn('unequip',token,'卸下词条'):btn('equip',token,'装入词条')}</div>
   <div class="ecNote">${note}</div>`
}
function inspect(e,id,token){
 const a=enchantments[id],swap=!!(e.owned[token]&&!e.affixes.includes(token)&&e.affixes.length===4)
 const matches=a.pair.map((n,i)=>{
   const hint=e.affixes.includes(n)?'已装备':e.owned[n]?'可装入':i?'三阶赠':'一阶赠'
   return `<button data-match="${n}" aria-pressed="${n===token}">${gem(n)}${affixes[n].name}<i>${hint}</i></button>`
 }).join('')
 const slots=Array.from({length:4},(_,i)=>{
   const n=e.affixes[i]
   if(n==null)return '<span>空槽</span>'
   return `<button data-slot="${n}"${swap?' class="ecSwap"':''} aria-pressed="${n===token}">${gem(n)}${swap?'换下 ':''}${affixes[n].name}</button>`
 }).join('')
 return `<div class="ecInfo" style="--ink:${a.color}">
    <div class="ecPreview" aria-live="polite">${token==null?magicInfo(e,id):tokenInfo(e,id,token,swap)}</div>
    <div class="ecMatch"><h3>搭配词条</h3><div>${matches}</div></div>
   </div>
   <footer class="ecSockets"><strong>${swap?'选择换下':'当前词条'}</strong><div>${slots}</div></footer>`
}
export function enchantPanel(e,id=e.enchant??e.style,token=null){
 const book=enchantments.map(a=>{
   const rank=e.enchants[a.id],used=e.enchant===a.id
   const pips=[1,2,3].map(n=>`<i${n<=rank?' class="lit"':''}></i>`).join('')
   return `<button data-enchant="${a.id}" aria-pressed="${a.id===id}" aria-label="${a.name}，${rank?rank+' 阶':'未解锁'}${used?'，已装备':''}"
     ${a.id===id?'data-pad-default':''} style="--ink:${a.color}">${mark(a.id,a.color)}${a.name}<span>${pips}</span>${used?'<em></em>':''}</button>`
 }).join('')
 const active=e.enchant==null?'未装备附魔':enchantTitle({id:e.enchant,rank:e.enchants[e.enchant]})
 return `<section id="enchantRoot">
   <header>${grimoire}<h2>附魔</h2><span>星棠</span><b>${crystal} 碎晶 ${e.shards}</b><button id="enchantBack">返回</button></header>
   <div class="ecBody">
    <div class="ecLibrary">
     <div class="ecNow"><strong>${active}</strong><span>已解锁 ${e.enchants.filter(Boolean).length} / 12</span></div>
     <div class="ecGrid" role="group" aria-label="选择附魔">${book}</div>
     <div class="ecGuide">出发时可带一种附魔和四枚词条</div>
    </div>
    <div class="ecInspect" data-token="${token??''}">${inspect(e,id,token)}</div>
   </div>
 </section>`
}
export function bindEnchant(root,e,{back,act}){
 const get=q=>root.querySelector(q),view=get('.ecInspect')
 let id=+get('[data-enchant][aria-pressed=true]').dataset.enchant
 let token=view.dataset.token===''?null:+view.dataset.token
 function focus(b){
   if(!b)return
   b.dataset.padRestore=''
   b.focus({preventScroll:true})
   b.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function pick(next,n=null){
   if(next===id&&token===n)return
   id=next;token=n
   for(const b of root.querySelectorAll('[data-enchant]')){
     b.setAttribute('aria-pressed',String(+b.dataset.enchant===id))
   }
   view.dataset.token=token??''
   view.innerHTML=inspect(e,id,token)
 }
 const tile=()=>get('[data-enchant][aria-pressed=true]')
 const selected=()=>get('[data-match][aria-pressed=true],[data-slot][aria-pressed=true]')||tile()
 const primary=()=>get('.ecActions .primary:enabled,.ecSwap')||get('.ecActions button:enabled')||get('[data-match]')
 root.onfocusin=ev=>{
   const n=ev.target.dataset.enchant
   if(n!=null&&!root.hasAttribute('aria-busy'))pick(+n)
 }
 root.onkeydown=ev=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(ev.key))return
   ev.preventDefault()
   arrows(root,ev.target,ev.key)
 }
 root.onclick=async ev=>{
   const b=ev.target.closest('button')
   if(!b||b.disabled||root.hasAttribute('aria-busy'))return
   const d=b.dataset
   if(b.id==='enchantBack'){back();return}
   if(d.enchant!=null){
     pick(+d.enchant)
     if(!ev.detail)focus(primary())
     return
   }
   if(d.showMagic!=null){pick(id);focus(tile());return}
   const swap=b.classList.contains('ecSwap')
   if(!swap&&(d.match!=null||d.slot!=null)){
     pick(id,+(d.match??d.slot))
     focus(!ev.detail?primary():selected())
     return
   }
   const action=swap?{type:'replaceAffix',id:token,replace:+d.slot}:
    {type:d.action,id:d.id==='null'?null:+d.id}
   root.setAttribute('aria-busy','true')
   try{await act(action,id,d.action==='unequip'?null:token)}
   finally{root.removeAttribute('aria-busy')}
 }
 focus(selected())
}
