import {styles,affixes} from '../forge.js'
import {merchants,price,craftCost,scrapValue,recommended,jobs,ransom} from '../estate.js'
import {pixelMarkup} from './pixels.js'
import {mark,tokenFrame} from './market-marks.js'

const coin=pixelMarkup('coin'),crystal=pixelMarkup('ore2')
const tabs={hub:'灯火集市',styles:'流派',gear:'词条背包',shop:'蓝图商',smith:'锻造师',jobs:'安全员'}
const emblems={shop:'plans',smith:'hammer',jobs:'scroll'}
const groupNames=['剑弩火','霜雷血','盾影药','钟机金','连携','应变']
const icon=id=>mark(affixes[id].style,affixes[id].color,tokenFrame(id))
const school=id=>mark(id,styles[id].color)
const amount=(value,material=false)=>`<span class="mk-value${material?' mk-shards':''}" aria-label="${value}${material?' 碎晶':' 银币'}">${material?crystal:coin}${value}</span>`
const action=(type,id,label,disabled=false,primary=false)=>`<button type="button" data-act="${type}" data-id="${id}"${primary?' class="primary"':''}${disabled?' disabled':''}>${label}</button>`
const link=(tab,id,name)=>`<button type="button" data-go="${tab}" data-id="${id}">${name}</button>`
const all=arr=>arr.join('')

function header(tab,estate,coins,guest){
  const hub=tab==='hub'
  const offer=estate.contract!=null?'悬赏进行中 · 换单':'远征悬赏　已交付 '+(estate.stamps?.length||0)
  return `<header class="mk-head">
    <button type="button" id="marketBack"><i></i>${hub?'营地':'集市'}</button>
    <div class="mk-title">${mark('lantern','#52efe8')}<strong>灯火集市</strong></div>
    ${hub?`<button type="button" id="contractsBtn">${mark('scroll','#e59943')}${offer}</button><button type="button" id="codexBtn">首领信物</button>`:
      `<span class="mk-path">${tabs[tab]}</span>`}
    <div class="mk-purse">${guest?'<span class="mk-guest">游客试炼</span>':''}
      <span>${amount(coins)}<i>银币</i></span><span>${amount(estate.shards,true)}<i>碎晶</i></span>
    </div>
  </header>`
}
const ready=j=>!j.claimed&&j.current>=j.target
function hub(estate){
  const spec=styles[estate.style],active=estate.affixes
  const work=jobs(estate),claims=work.filter(ready).length,lost=estate.lost.length
  const signs={shop:'选购词条',smith:'锻造与熔炼',jobs:lost?'遗失品赎回 × '+lost:claims?'领取委托 × '+claims:'委托与赎回'}
  const stalls=merchants.map(({name,role,tab,color})=>
    `<button type="button" class="mk-stall" id="mk-${tab}" data-go="${tab}" style="--tone:${color}">
      <span class="mk-sign">${mark(emblems[tab],color)}<span><strong>${name}</strong> <em>${role}</em>
      <span>${signs[tab]}</span></span><i></i></span>
    </button>`)
  const equipped=Array.from({length:4},(_,i)=>active[i]!=null?
    `<span>${icon(active[i])}<i>${affixes[active[i]].name}</i></span>`:'<span class="mk-empty">+</span>')
  return `<div class="mk-stalls" role="group" aria-label="灯火集市商人">${all(stalls)}</div>
    <div class="mk-journal">
      <span>最深抵达<b>${estate.bestFloor?estate.bestFloor+' 层':'未出发'}</b></span>
      <span>词条收集<b>${estate.owned.filter(Boolean).length} / ${affixes.length}</b></span>
      <span>已领委托<b>${work.filter(j=>j.claimed).length} / ${work.length}</b></span>
    </div>
    <div class="mk-dock">
      <button type="button" id="mk-styles" data-go="styles" data-pad-default>${school(estate.style)}
        <span><i>流派　${styles.length} 种可选</i><strong>${spec.name}</strong></span><b></b>
      </button>
      <button type="button" id="mk-gear" data-go="gear">
        <span><i>装备　${active.length} / 4</i><strong>词条背包</strong></span>
        <span class="mk-equipped">${all(equipped)}</span><b></b>
      </button>
      <button type="button" class="primary" id="mk-depart">进入矿井<b></b></button>
    </div>`
}

function customer(tab,e){
  const m=merchants.find(m=>m.tab===tab),spec=styles[e.style]
  const aside=m?`<strong style="color:${m.color}">${m.name}</strong><span>${m.role}</span><p>${m.desc}</p>`:
    `<span>当前流派</span><strong style="color:${spec.color}">${spec.name}</strong>
      <p>已装备 ${e.affixes.length} / 4　${e.affixes.map(i=>affixes[i].name).join(' · ')}</p>`
  return `<aside class="mk-host">${aside}</aside>`
}
function nav(tab){
  const items=Object.entries(tabs).slice(1).map(([id,title])=>{
    const retain=['shop','smith','gear'].includes(tab)&&['shop','smith','gear'].includes(id)
    const color=merchants.find(m=>m.tab===id)?.color||'#8cf2ec'
    return `<button type="button" id="mk-${id}" data-go="${id}"${retain?' data-follow':''} aria-pressed="${id===tab}">
      ${id==='gear'?pixelMarkup('pack'):mark(emblems[id]||'sword',color)}${title}</button>`
  })
  return `<div class="mk-tabs" role="group" aria-label="集市地点">${all(items)}
    <button type="button" class="primary" id="mk-depart">进入矿井</button></div>`
}
function choice(id,active,body,label=''){
  return `<button type="button" id="mk-pick-${id}" data-pick="${id}" aria-pressed="${id===active}" ${id===active?'data-pad-default':''} ${label?'aria-label="'+label+'"':''}>${body}</button>`
}
function preview(id,active,body){
  return `<div class="mk-preview" data-detail="${id}"${id===active?'':' hidden'}>${body}</div>`
}
function styleShelf(e,selection){
  const id=styles[selection]?.id??e.style
  const grid=styles.map(s=>choice(s.id,id,
    `${school(s.id)}<span>${s.name}</span>${s.id===e.style?'<i class="mk-on">出战</i>':''}`))
  const info=styles.map(s=>{
    const list=recommended(s.id),count=list.filter(i=>e.owned[i]).length
    const items=list.map(i=>link('gear',i,`${icon(i)}${affixes[i].name}<i>${e.owned[i]?'已持有':'未获得'}</i>`))
    return preview(s.id,id,`<div class="mk-byline"><h3>${s.name}<span style="color:${s.color}">${s.gear}</span></h3>
        <div class="mk-actions">${action('style',s.id,s.id===e.style?'当前流派':'只换流派',s.id===e.style)}
        ${action('preset',s.id,'换流派并装配 '+count+'/4',false,true)}</div></div>
      <p>${s.desc}</p><p class="mk-tip">战术　${s.tip}</p>
      <div class="mk-match"><span>推荐词条</span>${all(items)}</div>`)
  })
  return `<div class="mk-kicker"><strong>选择流派</strong><span>${styles.length} 种全开放　·　切换免费</span></div>
    <div class="mk-grid mk-schools" role="group" aria-label="选择流派">${all(grid)}</div>
    <div class="mk-details" aria-live="polite">${all(info)}</div>`
}
function sockets(e){
  const slots=Array.from({length:4},(_,i)=>{
    const id=e.affixes[i]
    if(id==null)return '<span class="mk-vacant">空槽</span>'
    return action('unequip',id,`${icon(id)}${affixes[id].name}<i>卸下</i>`)
  })
  return `<div class="mk-sockets" role="group" aria-label="已装备的词条">
    ${all(slots)}${action('clear',0,'全卸下',!e.affixes.length)}</div>`
}
function gearActions(tab,e,id,coins){
  const held=e.owned[id],used=e.affixes.includes(id),full=held>=9,limit=e.affixes.length>=4
  const buy=action('buy',id,full?'已满 9/9':(price(id)>coins?'不足 ':'购入 ')+amount(price(id)),full||price(id)>coins,true)
  const craft=action('craft',id,full?'已满 9/9':(craftCost(id)>e.shards?'不足 ':'锻造 ')+amount(craftCost(id),true),full||craftCost(id)>e.shards,true)
  const dress=used?action('unequip',id,'卸下词条'):action('equip',id,limit?'请先卸下一枚':'装入词条',!held||limit,true)
  if(tab==='gear')return held?dress:link('shop',id,'选购 '+amount(price(id)))+link('smith',id,'锻造 '+amount(craftCost(id),true))
  if(tab==='shop')return (held?link('gear',id,'去装备'):link('smith',id,'去锻造'))+buy
  return (held<2?link('gear',id,'查看背包'):action('salvage',id,'熔炼 +'+amount(scrapValue(id),true)))+craft
}
function catalog(tab,e,selection,coins){
  const gear=tab==='gear',shop=tab==='shop'
  const id=affixes[selection]?.id??(shop?recommended(e.style).find(i=>!e.owned[i]):gear?e.affixes[0]:e.owned.findIndex(n=>n>1))
  const active=affixes[id]?.id??recommended(e.style)[0]
  const page=Math.floor(active/12),items=affixes.slice(page*12,(page+1)*12)
  const pages=groupNames.map((label,n)=>`<button type="button" data-go="${tab}" data-id="${12*n}" aria-pressed="${page===n}">${label}</button>`)
  const grid=items.map(a=>{
    const n=e.owned[a.id],equipped=e.affixes.includes(a.id)
    const status=equipped?'已装备':n?'持有 ×'+n:'未获得'
    const text=gear?status:shop?amount(price(a.id)):amount(craftCost(a.id),true)
    const flag=!gear&&n?`<i class="mk-on">×${n}</i>`:''
    return choice(a.id,active,`<span class="mk-token${gear&&!n?' mk-faded':''}">${icon(a.id)}</span>
      <span class="mk-item">${a.name}<i class="${equipped?'mk-using':''}">${text}</i></span>${flag}`,
      a.name+'，'+status+(gear?'':shop?'，'+price(a.id)+' 银币':'，'+craftCost(a.id)+' 碎晶'))
  })
  const info=items.map(a=>{
    const n=e.owned[a.id],match=e.style===a.style
    const meta=`${match?'当前流派 · ':''}${styles[a.style].name}推荐　·　持有 ${n} / 9`
    return preview(a.id,active,`<div class="mk-byline">
      <h3>${a.name}<span style="color:${a.color}">${meta}</span></h3>
      <div class="mk-actions">${gearActions(tab,e,a.id,coins)}</div></div>
      <p>${a.desc}</p>`)
  })
  const summary=gear?'装备 '+e.affixes.length+' / 4':shop?'蓝图选购':'定向锻造'
  return `<div class="mk-kicker"><strong>${summary}</strong>
    <span>${!gear&&!shop?'仅可熔炼重复词条　·　':''}已收集 ${e.owned.filter(Boolean).length} / ${affixes.length}</span></div>
    ${gear?sockets(e):''}
    <div class="mk-groups" role="group" aria-label="词条分类">${all(pages)}</div>
    <div class="mk-grid mk-tokens" role="group" aria-label="装备词条">${all(grid)}</div>
    <div class="mk-details" aria-live="polite">${all(info)}</div>`
}

function commissions(e,coins){
  const work=jobs(e)
  const missing=[...new Set(e.lost)].map(id=>{
    const count=e.lost.filter(i=>i===id).length
    const full=e.owned[id]>=9
    return `<div class="mk-recovery">${icon(id)}<strong>${affixes[id].name}${count>1?' × '+count:''}</strong>
      ${action('recover',id,full?'仓库已满':(ransom(id)>coins?'不足 ':'赎回 ')+amount(ransom(id)),full||ransom(id)>coins)}</div>`
  })
  const tasks=work.map(j=>{
    const progress=Math.min(j.target,j.current),can=ready(j)
    return `<div class="mk-job${j.claimed?' mk-done':can?' mk-ready':''}" id="mk-job-${j.id}">
      <div><strong>${j.title}</strong><span>${j.desc}</span></div>
      <div class="mk-progress">${progress} / ${j.target}<i style="--done:${100*progress/j.target}%"></i></div>
      <div class="mk-reward">${amount(j.coins)}${amount(j.shards,true)}</div>
      ${action('claim',j.id,j.claimed?'已领取':can?'领取':'进行中',!can,can)}</div>`
  })
  return `<div class="mk-kicker"><strong>安全员委托</strong><span>已领取 ${work.filter(j=>j.claimed).length} / ${work.length}</span></div>
    <div class="mk-ledger" tabindex="-1" data-pad-scroll role="region" aria-label="遗失品与委托">
      ${missing.length?`<h3>遗失品赎回　<span>最近一次阵亡</span></h3>
        <div class="mk-lost">${all(missing)}</div><h3>委托簿</h3>`:''}
      ${all(tasks)}
    </div>`
}

export function marketPanel({estate:e,coins=0,tab='hub',selection,guest=false}){
  const home=tab==='hub'
  const body=home?hub(e):tab==='styles'?styleShelf(e,selection):
    tab==='jobs'?commissions(e,coins):catalog(tab,e,selection,coins)
  return `<div id="marketHub" data-tab="${tab}">
    ${header(tab,e,coins,guest)}
    ${home?body:customer(tab,e)+'<div class="mk-desk">'+body+'</div>'+nav(tab)}
  </div>`
}

function reveal(button){
  button.dataset.padRestore=''
  button.focus({preventScroll:true})
  button.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
}
export function arrows(root,source,key){
  const h=key==='ArrowLeft'||key==='ArrowRight'
  const sign=key==='ArrowLeft'||key==='ArrowUp'?-1:1
  const a=source.getBoundingClientRect(),x=a.x+a.width/2,y=a.y+a.height/2
  let best,lowest=Infinity
  for(const b of root.querySelectorAll('button:enabled')){
    const r=b.getBoundingClientRect()
    if(!r.width||b===source)continue
    const dx=r.x+r.width/2-x,dy=r.y+r.height/2-y
    const overlap=Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)>1
    if(h!==overlap||(h?dx:dy)*sign<=1)continue
    const cost=h?Math.abs(dx)+.5*Math.abs(dy):Math.abs(dy)+.83*Math.abs(dx)
    if(cost<lowest){best=b;lowest=cost}
  }
  if(best)reveal(best)
}

export function bindMarket(panel,{go,act,depart,back,focus}){
  const root=panel.querySelector('#marketHub'),tab=root.dataset.tab
  const get=q=>root.querySelector(q),picks=[...root.querySelectorAll('[data-pick]')]
  let selected=get('[data-pick][aria-pressed=true]')?.dataset.pick
  function pick(id){
    if(id===selected||id==null)return
    selected=id
    for(const b of picks)b.setAttribute('aria-pressed',String(b.dataset.pick===id))
    for(const box of root.querySelectorAll('[data-detail]'))box.hidden=box.dataset.detail!==id
  }
  // Keep preview changes local, so held directions never rebuild the dialog.
  // Every transaction restores the actual tile, even if the new default page
  // moved because the last duplicate was salvaged or an item was equipped.
  root.addEventListener('focusin',e=>pick(e.target.dataset.pick))
  root.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
    if(e.target.matches('[data-pad-scroll]')&&['ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    arrows(root,e.target,e.key)
  }
  root.onclick=async event=>{
    const b=event.target.closest('button')
    if(!b||b.disabled||root.hasAttribute('aria-busy'))return
    const d=b.dataset
    if(b.id==='marketBack'){
      if(tab==='hub')back()
      else go('hub',undefined,'#mk-'+tab)
    }else if(b.id==='mk-depart')depart()
    else if(d.go){
      const id=d.follow!=null?selected:d.id
      go(d.go,id!=null?+id:undefined)
    }else if(d.pick!=null){
      pick(d.pick)
      if(event.detail===0){
        const first=get('[data-detail]:not([hidden]) button.primary:enabled')||
          get('[data-detail]:not([hidden]) button:enabled')||get('.mk-sockets button:enabled')
        if(first)reveal(first)
      }
    }else if(d.act){
      const restore=selected==null?'#mk-jobs':'#mk-pick-'+selected
      const scroll=get('.mk-ledger')||get('.mk-desk')
      const y=scroll.scrollTop
      root.setAttribute('aria-busy','true')
      try{
        await act({type:d.act,id:+d.id},restore)
        const current=panel.querySelector('#marketHub')
        if(current?.dataset.tab===tab){
          const area=current.querySelector('.mk-ledger')||current.querySelector('.mk-desk')
          area.scrollTop=y
        }
      }finally{root.removeAttribute('aria-busy')}
    }
  }
  if(tab==='jobs') (get('.mk-ledger button:enabled')||get('#mk-jobs')).dataset.padDefault=''
  let target=focus&&get(focus)
  if(!target&&focus?.startsWith('#mk-pick-')){
    const id=Number(focus.slice('#mk-pick-'.length))
    if(affixes[id]&&['shop','smith','gear'].includes(tab)){go(tab,id,focus);return}
  }
  target||=get('[data-pad-default]')
  if(target)reveal(target)
}
