import {oathBit,oathStatus,oaths} from '../oaths.js'
import {styles} from '../forge.js'
import {comboTip} from '../reactions.js'
import {disciplines,disciplineBit} from '../discipline.js'
import {matchStyle,weapons,kinds,elements,rites,redStart,ripostes} from '../weapons.js'
import {weaponSprite} from './armory-art.js'

const grades=['开拓','精工','传世','命名神器']
const tones=['#98ccde','#59edd2','#ffca65','#ff6555']
const hex=n=>'#'+n.toString(16).padStart(6,'0')
const pageSize=16
// A purchase can synchronously replace the entire panel. Keep its filter
// only for the duration of that transaction, never for a fresh visit.
const restore=new WeakMap()

export function weaponIcon(id,size=48){
  if(!weapons[id])return ''
  return `<img class="am-icon" src="${weaponSprite(id)}" alt="" width="${size}" height="${size}" draggable="false">`
}

const paths={
  back:'M7 2H5V4H3V6H1V8H3V10H5V12H7V10H5V8H13V6H5V4H7Z',
  locked:'M4 1H10V3H12V6H13V13H1V6H2V3H4V6H10V3H4ZM6 8V11H8V8Z',
  checked:'M1 7H3V9H5V7H7V5H9V3H11V1H13V5H11V7H9V9H7V11H5V13H3V11H1Z',
  seal:'M5 0H9V2H12V5H14V9H12V12H9V14H5V12H2V9H0V5H2V2H5ZM6 2V8H8V2ZM6 10V12H8V10Z',
  track:'M6 0H8V2H11V3H12V6H14V8H12V11H11V12H8V14H6V12H3V11H2V8H0V6H2V3H3V2H6ZM4 4V10H10V4ZM6 6H8V8H6Z',
  trial:'M1 1H4V2H5V3H6V4H7V5H8V6H9V7H10V6H12V8H11V9H12V10H13V13H10V12H9V11H8V12H6V10H7V9H6V8H5V7H4V6H3V5H2V4H1Z',
  source:'M1 3H3V1H11V3H13V7H8V6H6V7H1ZM1 8H6V10H8V8H13V13H1Z'
}
const glyph=k=>`<svg class="am-mark" aria-hidden="true" viewBox="0 0 14 14"><path fill="currentColor" fill-rule="evenodd" d="${paths[k]}"/></svg>`

function inventory(profile,run){
  const e=profile.estate,owned=new Set(run?run.armory:e.arsenal),sealed=new Set(run?[]:e.sealed)
  const equipped=run?run.p.weapon:e.weapon
  const available=weapons.filter(w=>!run||owned.has(w.id))
  const groups={all:available,owned:available.filter(w=>owned.has(w.id)),
    locked:available.filter(w=>!owned.has(w.id)&&!sealed.has(w.id)),
    relic:available.filter(w=>w.grade===3),seal:available.filter(w=>sealed.has(w.id))}
  return {run,oaths:e.oaths||0,masters:run?run.expedition?.masters:e.masters,found:run?.masterFinds,owned,sealed,equipped,groups,offhand:run?.expedition?.offhand??e.offhand,playing:!!run,target:run?null:e.target}
}
function tile(w,s,active){
  const {id,name,grade}=w
  const [icon,status]=s.equipped===id?['checked','已携带']:s.owned.has(id)?['','已获得']:
    s.sealed.has(id)?['seal','待鉴定']:s.target===id?['track','追寻中']:['locked','未获得']
  return `<button type="button" id="am-pick-${id}" data-pick="${id}" style="--metal:${tones[grade]};--aura:${hex(w.color)}"
      aria-pressed="${active}" ${active?'data-pad-default':''} aria-label="${name}，${grades[grade]}，${status}">
    ${weaponIcon(id,84)}<span>${name}</span>
    ${icon?`<i class="am-${icon}">${glyph(icon)}</i>`:''}
  </button>`
}

function comparison(w,s){
  const stats=(v,heading)=>`<div><b>${heading}</b><span>${v.power}</span><span>${(v.period/30).toFixed(2)} 秒</span><span>${v.ranged?16.6:v.reach} 米</span></div>`
  return `<div><b>基础属性</b><span>威力</span><span>攻击间隔</span><span>攻击距离</span></div>
    ${stats(weapons[s.equipped],'已携带')}
    ${stats(w,w.name)}`
}

function page(items,index,s,id){
  const total=Math.ceil(items.length/pageSize)
  const visible=items.slice(index*pageSize,(index+1)*pageSize)
  return `<div class="am-grid" role="group" aria-label="武器图鉴">
    ${visible.map(w=>tile(w,s,w.id===id)).join('')}
    ${visible.length<=8?`<div class="am-compare">${comparison(weapons[id],s)}</div>`:''}
    </div>
    <div class="am-pages" ${total<2?'hidden':''}>
      <button type="button" id="am-prev" data-turn="-1">${glyph('back')}上一页</button>
      <b>${index+1}　/　${total}</b>
      <button type="button" id="am-next" data-turn="1">下一页${glyph('back')}</button>
    </div>`
}

// Counterweights for the inspection bench.
function lamp(){
  const chain=Array.from({length:7},(_,i)=>`<g transform="translate(0 ${i*7})">
    <path fill="#475166" d="M6 0h4v6H6z"/><path fill="#06101a" d="M7 1h2v4H7z"/>
    <path fill="#ad8753" d="M6 0h1v3H6zM8 4h1v4H8z"/></g>`).join('')
  return `<svg class="am-lamp" viewBox="0 0 16 69" shape-rendering="crispEdges">
    ${chain}
    <path fill="#080e1e" d="M5 48h6v3h2v2h2v3h-2v9h1v2H2v-2h1v-9H1v-3h2v-2h2z"/>
    <path fill="#9a5b30" d="M6 49h4v2H6zM4 52h8v2H4zM2 54h12v1H2zM4 56h8v8H4zM3 65h10v1H3z"/>
    <path fill="#f6ab50" d="M6 50h3v1H6zM4 52h5v1H4zM2 54h4v1H2zM5 56h6v8H5zM3 65h3v1H3z"/>
    <path fill="#ffdf84" d="M5 57h6v5H5z"/><path fill="#fffcce" d="M6 58h3v4H6z"/>
    <path fill="#e37c2b" d="M4 59h8v1H4z"/>
  </svg>`
}
import {cadences} from '../cadence.js'
// The dial is drawn once. Its light and suspended motes take their hue from the blade.
function chamber(id){
  const ticks=Array.from({length:48},(_,i)=>`<path transform="rotate(${i*7.5})" d="M0 -97v${i%4?3:8}" stroke-width="${i%4?1:2}"/>`)
  const runes=Array.from({length:8},(_,i)=>`<path transform="rotate(${i*45})" d="M-10 -83h5l5 -5 5 5h5M-6 -80l6 6 6 -6M0 -83v5"/>`)
  const motes=Array.from({length:27},(_,i)=>`<i style="left:${8+i*23%84}%;top:${8+i*47%90}%;animation-delay:-${i*.31}s"></i>`)
  return `<div class="am-chamber" aria-hidden="true">
    <svg class="am-dial" viewBox="-104 -104 208 208" fill="none" stroke="currentColor" stroke-width=".65">
      <circle r="99"/><circle r="89"/><circle r="71"/><circle r="68" stroke-dasharray="1.5 3"/>
      ${ticks.join('')}${runes.join('')}
      <path d="M-70 0 0 -70 70 0 0 70Z M-50 -50H50V50H-50Z"/>
    </svg>
    ${lamp()}${lamp()}${motes.join('')}
    <img alt="" draggable="false" class="am-hero" src="${weaponSprite(id,true)}">
  </div>`
}

function details(w,s){
  const {id,grade,name,element,kind,skill,desc,source,traits}=w
  const own=s.owned.has(id),current=id===s.equipped,pending=s.sealed.has(id)
  const button=(act,text,disabled=false,icon='')=>`<button type="button" id="am-${act}" data-do="${act}" ${disabled?'disabled class="am-'+icon+'"':'class="primary"'}>${icon?glyph(icon):''}${text}</button>`
  const action=current?button('equip','已携带',true,'checked'):
    own?button('equip','立即装备'):pending?button('identify','鉴定神器',false,'seal'):
    grade===3&&!s.playing?button('track',id===s.target?'追寻中':'追寻此神器',id===s.target,'track'):button('equip','未获得',true,'locked')
  const route=grade===3&&!own&&!pending?'5F 击败赤曜君王 → 开启首领秘藏 → 誓约试炼 · '+rites[id-redStart]+' → 撤离鉴定':source
  const other=weapons[s.offhand],hand=weapons[s.equipped]
  const tip=comboTip(current?w:hand,current?other:w)||comboTip(current?other:w,current?w:hand)
  const suggested=matchStyle(w)
  const echo=grade===3&&own?oaths[id-24]:null
  const stat=s.run?oathStatus(s.run,id):null,lit=!!(oathBit(id)&s.oaths)
  const rank=stat?.ready?'撤离觉醒':stat?.unlocked||lit?'已觉醒':stat?'进度 '+stat.value+'/'+stat.target:'神器回响'
  const trial=echo?'<div class="am-tech am-oath"><b>'+rank+' · '+echo.name+'</b>'+(lit||stat?.unlocked?'':'<span>'+(stat?'':'带作主手或副手，')+echo.goal+'后撤离。</span>')+'<span>觉醒效果　'+echo.ability+'</span></div>':''
  const traitsList=grade===3&&!own?'<div class="am-traits seal-marks"><span>◆ 封印中</span><span>鉴定揭开六条属性</span></div>':traits?.length?`<div class="am-traits">${traits.map(t=>`<span>${t}</span>`).join('')}</div>`:''
  return `<div class="am-info" data-pad-scroll>
    <div class="am-heading"><strong>${name}</strong><span>${kinds[kind]}　<b>${elements[element]}</b></span></div>
    <div class="am-desc"><b>${skill}</b><span class="am-mouse">${desc}</span><span class="am-pad">${desc.replaceAll('右键',' LT ').replaceAll('左键',' RT ')}</span></div>
    <div class="am-tech"><b>闪避追击 · ${ripostes[kind][0]}</b>　${ripostes[kind][1]}</div>
    <div class="am-tech am-strike"><b style="color:${cadences[element].color}">换入 · ${cadences[element].name}</b>　${cadences[element].desc}<span>连中两击或反制后，1.2 秒内换入这把武器。抢前 0.4 秒打出强拍。</span></div>
    <div class="am-tech mastery"><b>${s.masters&disciplineBit(kind)?'已习得':s.found&disciplineBit(kind)?'撤离领悟':'专精'} · ${disciplines[kind].name}</b>　${disciplines[kind].desc}
    <span>${s.masters&disciplineBit(kind)?'击杀或完美闪避蓄满六格后发动战技。':s.found&disciplineBit(kind)?'带回营地后，同类武器都可使用。':'用'+kinds[kind]+'击杀精英或首领后撤离。'}</span></div>
    ${trial}
    ${traitsList}
    ${tip?`<div class="am-pair">${current?other.name:hand.name}　·　${tip}</div>`:''}
    <div class="am-source">${glyph('source')}<span>${pending?'已带回营地，可鉴定此神器':route}</span></div>
  </div>
  <div class="am-actions">
    ${action}
    ${!s.playing&&!own&&!pending&&(id>=32||id<24||id===s.target)?button('seek',id===54?'紫灯追魂':id>=52?'护送矿车':id>=50?'去风帆索道':id>=48?'去熔枷炉':id>=45?'标记对手':id>=42?'前往沉城':id===37?'查看追猎令':id>=38&&id<=40?'登上坠星号':'指引取武','', 'track'):''}
    ${!s.playing&&own?button('fit',styles[suggested].name+'套装'):''}
    ${!s.playing&&own&&!current?button('offhand',id===s.offhand?'已设副手':'设为副手',id===s.offhand):''}
    ${s.playing?'':`<button type="button" id="am-trial" data-do="trial">${glyph('trial')}去试武</button>`}
  </div>`
}

export function armoryPanel(profile,selected,run=null){
  const s=inventory(profile,run),{groups,equipped}=s
  const id=groups.all.find(w=>w.id===selected)?.id??equipped
  const tabs=s.playing?{all:'本局背包'}:{all:'全部',owned:'已获得',locked:'未获得',relic:'神器',seal:'待鉴定'}
  const filters=Object.entries(tabs).filter(([k])=>groups[k].length).map(([k,label])=>
    `<button type="button" id="am-${k}" data-filter="${k}" aria-pressed="${k==='all'}">${label}${k==='seal'?' '+groups[k].length:''}</button>`)
  return `<div id="armoryHub" data-selection="${id}">
    <header class="am-head">
      <button type="button" id="am-back">${glyph('back')}返回</button>
      <strong>武器库</strong>
      <span class="am-tally">${s.playing?'随身':'收集'} <b>${groups.owned.length}</b>${s.playing?'':' / '+weapons.length}</span>
      ${s.playing?'':'<button id="am-buddies" type="button">矿井伙伴</button><button id="am-runes" type="button">元素刻印</button>'}
      <div class="am-carried">${weaponIcon(equipped)}<span>已携带</span><b>${weapons[equipped].name}</b>${weapons[s.offhand]&&!s.playing?`<span>＋</span>${weaponIcon(s.offhand)}<b class="am-second">${weapons[s.offhand].name}</b>`:""}</div>
    </header>
    <div class="am-shelf">
      <div class="am-filters" role="group" aria-label="筛选武器">${filters.join('')}</div>
      <div class="am-list">${page(groups.all,Math.floor(groups.all.findIndex(w=>w.id===id)/pageSize),s,id)}</div>
    </div>
    <div class="am-display" style="--metal:${tones[weapons[id].grade]};--aura:${hex(weapons[id].color)}">
      ${chamber(id)}
      <span class="am-grade">${grades[weapons[id].grade]}<em>换入 · ${cadences[weapons[id].element].name}</em></span>
      <button type="button" id="am-mastery" aria-pressed="false">连携与专精</button>
      <div class="am-data" aria-live="polite">${details(weapons[id],s)}</div>
    </div>
  </div>`
}

function focus(b){
  if(!b)return
  b.dataset.padRestore=''
  b.focus({preventScroll:true})
  b.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
}

export function bindArmory(panel,profile,selected,run,actions){
  const root=panel.querySelector('#armoryHub'),s=inventory(profile,run)
  const get=q=>root.querySelector(q),area=get('.am-display'),list=get('.am-list')
  let id=+root.dataset.selection,group='all',index=Math.floor(s.groups.all.findIndex(w=>w.id===id)/pageSize)
  function pick(next){
    if(id===next)return
    const w=weapons[next],old=get('[data-pick][aria-pressed=true]'),b=get('#am-pick-'+next)
    if(!b)return
    old?.setAttribute('aria-pressed','false')
    old?.removeAttribute('data-pad-default')
    b.setAttribute('aria-pressed','true')
    b.dataset.padDefault=''
    area.style.setProperty('--metal',tones[w.grade])
    area.style.setProperty('--aura',hex(w.color))
    get('.am-hero').src=weaponSprite(next,true)
    get('.am-grade').innerHTML=grades[w.grade]+'<em>换入 · '+cadences[w.element].name+'</em>'
    get('.am-data').innerHTML=details(w,s)
    get('#am-mastery').textContent=area.classList.contains('show-art')?'武器详情':'连携与专精'
    const compare=get('.am-compare')
    if(compare)compare.innerHTML=comparison(w,s)
    id=next
    root.dataset.selection=id
    actions.select(id)
  }
  function show(key,turn=0,retained=false){
    group=key
    const items=s.groups[key],count=Math.ceil(items.length/pageSize)
    index=retained?Math.floor(items.findIndex(w=>w.id===id)/pageSize):turn?(index+turn+count)%count:0
    for(const b of root.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===key))
    const prefer=key==='relic'?items.find(w=>s.sealed.has(w.id))||items.find(w=>s.target===w.id):null
    const next=retained?id:prefer?.id??items[index*pageSize].id
    list.innerHTML=page(items,index,s,next)
    pick(next)
    focus(get('[data-pad-default]'))
  }
  root.onfocusin=e=>{if(e.target.dataset.pick!=null)pick(+e.target.dataset.pick)}
  root.onclick=async e=>{
    const b=e.target.closest('button')
    if(!b||b.disabled||root.hasAttribute('aria-busy'))return
    const d=b.dataset
    if(b.id==='am-mastery'){
      const on=area.classList.toggle('show-art')
      b.textContent=on?'武器详情':'连携与专精'
      b.setAttribute('aria-pressed',String(on))
      get('.am-info').scrollTop=0
    }else if(b.id==='am-back')actions.back()
    else if(d.filter)show(d.filter)
    else if(d.turn)show(group,+d.turn)
    else if(d.pick!=null){
      pick(+d.pick)
      if(!e.detail)focus(get('.am-actions button:enabled'))
    }else if(d.do){
      root.setAttribute('aria-busy','true')
      if(d.do!=='trial')restore.set(panel,{group,id})
      try{await actions[d.do](id)}finally{
        restore.delete(panel)
        root.removeAttribute('aria-busy')
      }
    }
  }
  root.onkeydown=e=>{
    const b=e.target,d=b.dataset
    if(['PageUp','PageDown'].includes(e.key)){
      e.preventDefault()
      if(s.groups[group].length>pageSize)show(group,e.key==='PageUp'?-1:1)
      return
    }
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[e.key]
    if(!step)return
    e.preventDefault()
    const row=[...b.parentElement.querySelectorAll(':scope > button:enabled')]
    const pos=row.indexOf(b)
    const across=d.pick!=null&&Math.abs(step)===1&&Math.floor((pos+step)/4)!==Math.floor(pos/4)
    const next=!across&&(d.pick!=null||Math.abs(step)===1)&&row[pos+step]
    if(next)focus(next)
    else if(d.pick!=null){
      if(step===-4)focus(get('[data-filter][aria-pressed=true]'))
      if(step===4)focus(get('.am-pages:not([hidden]) button:last-child')||get('.am-actions button:enabled'))
      if(step===1)focus(get('.am-actions button:enabled'))
    }else if(d.filter){
      if(step===-4)focus(get('#am-back'))
      if(step===4)focus(get('[data-pad-default]'))
    }else if(d.turn||d.do){
      if(step===-4||step===-1)focus(get('[data-pad-default]'))
      else if(d.turn)focus(get('.am-actions button:enabled'))
    }else if(step>0)focus(get('[data-filter][aria-pressed=true]'))
  }
  const last=restore.get(panel)
  if(last?.id===id&&last.group!=='all'&&s.groups[last.group].some(w=>w.id===id))show(last.group,0,true)
  else focus(get('[data-pad-default]'))
}
