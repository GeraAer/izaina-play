import {relicOffer,inscription,inscriptions,preferredRelic} from '../shifts.js'
import {relics,paths,goals,pageCount,relicReady,recoveredPages,ALL_PAGES,ALL_RECORDS,FINAL_PAGE,epilogue,relicStatus} from '../relics.js'
import {pixelMarkup} from './pixels.js'

const icons=relics.map(r=>pixelMarkup(r.icon))
const subtitles=['绞车旁有十盏灯。昨夜升井的只有九个人。','九个人都说，最后一趟绞车是自己下去的。','熔炉里响了三声。有人还在井下敲着收工的暗号。']
const shipLines=['每逢日落，船长都往海里扔一只空瓶。今天有一只从云层下面飞了回来。','裁缝拆开瓶口的金线。里面是一张航海图，针脚还带着血。','航图上没有归港的线。船长把最后一针递给了你。']
const tideLines=['涨潮前，渔村每一户都把灯挂在了门外。','七盏灯，七条船。第八条船上坐着一个正在吹熄星星的孩子。','纸船停在窗前。孩子朝你挥了挥手，水里传来最后一声钟。']
const shelves=[[0,1,2,3,4,5,6,7,8],[12,10,11,15,13,14,18,16,17],[21,19,20,24,22,23,27,25,26]]
const books=['第十盏灯','摆渡人的信','海上的星图']
const owns=(mask,id)=>!!(mask&(1<<id))
const marked=(mask,id)=>owns(mask,id)?'已归档':'未归档'
const className=id=>'path-'+id%3
const names=s=>s.relics.map(id=>relics[id].name).join(' · ')
const finalGoal='单局装备三件遗物，搜过首领秘藏后撤离，带回名册末页。'
const objective=mask=>(mask&ALL_PAGES)===ALL_PAGES?epilogue:
 mask&FINAL_PAGE?'名册末页已带回。集齐九件遗物的记录，查明第十盏灯的主人。':
 '集齐九件遗物的记录。'+finalGoal

export function relicPanel(s,mask){
 const n=s.relics.length
 // Highlight the player's last path or their starting kit. Nothing is locked.
 const preferred=preferredRelic(s,n),modern=s.expedition?.relicSet===2
 const cards=paths.map((path,i)=>{
   const id=relicOffer(s,n,i),r=relics[id],bonus=inscriptions[inscription(s,id)]
   return `<button type="button" data-relic="${id}" ${i===preferred?'data-pad-default':''} class="relic-card ${className(id)}">
     <span class="relic-class">${path}${modern&&i===preferred?' · 推荐':''}</span>${icons[id]}<strong>${r.name}</strong>
     <span class="relic-effect">${r.effect}</span>
     <span class="relic-flag">${bonus?bonus[0]+' · '+bonus[1]:s.silverGoal?'本局有效':marked(mask,id)}</span>
   </button>`
 }).join('')
 return `<div id="relicPanel">
   <p class="relic-quote"><b>${s.tide?'潮下童谣':s.voyage?'瓶中航图':'夜班名册'}　0${n+1}</b>${(s.tide?tideLines:s.voyage?shipLines:subtitles)[n]}</p>
   <div class="relic-grid" aria-label="三选一，本局有效" role="group">${cards}</div>
   <div class="relic-footer">
    <div><b>${n?'已装备　'+names(s):'战局暂停 · 三选一'}</b>
      <p>${s.silverGoal?'可自由混搭。挑战局不记录刻字。':modern?'武器、流派和行动影响候选。撤离后解读刻字。':'仅本局生效，可混搭。成功撤离后解读刻字。'}</p></div>
    <button id="laterRelic">返回背包 · 仍暂停</button>
   </div>
 </div>`
}
export function relicInventory(s){
 if(!s.relics)return ''
 const list=s.relics.map(id=>{
   const r=relics[id]
   const status=relicStatus(s,id)
   const effect=id===6&&s.p.saved?'护心甲已破碎。':r.effect+(status?'　'+status:'')
   return `<div class="relic-item ${className(id)}">${icons[id]}<b>${r.name}</b><span>${effect}</span></div>`
 }).join('')
 const ready=relicReady(s)
 const next=ready?'<button class="primary" id="claimRelic" data-pad-default>挑选遗物</button>':
   s.relics.length<3?'下一件 · '+goals[s.relics.length]:
   s.silverGoal?'挑战局 · 遗物已满':s.tide||s.voyage?'本航程已集齐三件，撤离保存刻字。':
   (s.royalOpened||s.m.chests.some(c=>c.royal&&c.open))?'已取得名册末页，带它撤离。':'搜首领秘藏，带回名册末页。'
 return `<div class="relic-inventory">${list}<div class="relic-line"><b>${s.tide?'潮下遗物':s.voyage?'航海遗物':'夜班遗物'}　${s.relics.length}/3</b><span>${next}</span></div></div>`
}
export function bookLink(mask){
 const firstOnly=mask&&!(mask&~ALL_PAGES)
 return `<button type="button" id="openBook" aria-label="夜班名册，已归档 ${pageCount(mask)} 件遗物">
   ${pixelMarkup('ore2')}<span>夜班名册</span><b>${firstOnly?'首卷 ':''}${pageCount(mask)} / ${firstOnly?9:27}</b><span aria-hidden="true">›</span>
 </button>`
}
export function bookPanel(mask,guest){
 const tabs=shelves.map((ids,i)=>`<button data-book="${i}" aria-pressed="${!i}">${books[i]} · ${ids.filter(id=>owns(mask,id)).length}/9</button>`).join('')
 const grid=shelves.map((ids,i)=>`<div class="relic-grid" role="group" aria-label="${books[i]}" ${i?'hidden':''}>`+ids.map(id=>{
   const r=relics[id]
   const owned=owns(mask,id)
   return `<button class="book-slot ${className(id)} ${owned?'found':''}" data-page="${id}" aria-label="${r.name} · ${marked(mask,id)}">
     ${icons[id]}<span>${r.name}</span><b aria-hidden="true">${owned?'◆':'◇'}</b></button>`
 }).join('')+'</div>').join('')
 return `<div id="nightBook">
   <p class="relic-quote"><b>${(mask&ALL_PAGES)===ALL_PAGES?'终章 · ':''}第十盏灯</b>${objective(mask)}</p>
   <div class="book-tabs" aria-label="名册分卷">${tabs}</div>
   ${grid}
   <div id="pageDetail" aria-live="polite"></div>
   <div class="relic-footer"><div><b>已归档　${pageCount(mask)} / 27　·　末页${mask&FINAL_PAGE?'已带回':'未带回'}</b>
   <p>${guest?'游客记录保留至刷新页面。':'单人成功撤离后，记录会保存在账号内。'}</p></div>
   <button id="bookBack">返回</button></div>
 </div>`
}
export function bindBook(mask,back,first){
 const slots=new Map([...document.querySelectorAll('#nightBook [data-page]')].map(b=>[Number(b.dataset.page),b]))
 const tabs=[...document.querySelectorAll('#nightBook [data-book]')]
 const grids=[...document.querySelectorAll('#nightBook .relic-grid')]
 const detail=document.getElementById('pageDetail')
 function read(id){
   const r=relics[id],n=shelves.findIndex(ids=>ids.includes(id))
   grids.forEach((g,i)=>{g.hidden=i!==n;tabs[i].setAttribute('aria-pressed',String(i===n))})
   slots.forEach((b,i)=>{
     b.classList.toggle('reading',i===id);b.setAttribute('aria-pressed',String(i===id))
     if(i===id)b.dataset.padDefault=''
     else delete b.dataset.padDefault
   })
   detail.innerHTML=`<div class="relic-line"><b>${r.name} · ${paths[id%3]}</b><span>三选一 · 单局有效</span></div>
    <p>${r.effect}</p><p>${owns(mask,id)?r.note:'携带这件遗物撤离，解读上面的刻字。'}</p>`
 }
 slots.forEach((b,i)=>{b.onfocus=b.onclick=()=>read(i)})
 tabs.forEach((b,i)=>b.onclick=()=>{const id=shelves[i][0];read(id);slots.get(id).focus({preventScroll:true})})
 const id=slots.has(first)?first:relics.findIndex((r,i)=>r&&owns(mask,i))
 const active=id<0?0:id
 read(active)
 slots.get(active).focus({preventScroll:true})
 document.getElementById('bookBack').onclick=back
}
export function relicReport(s,prior,archived){
 if(!s.relics?.length)return ''
 const pages=recoveredPages(s)
 if(!pages||!archived)return `<div class="relic-line"><b>本局遗物</b><span>${names(s)}</span></div>`
 const mask=prior|pages
 const first=s.relics.find(id=>!owns(prior,id))??s.relics.at(-1)
 const reward=mask===ALL_RECORDS&&prior!==mask?'二十七件遗物全部归档。小满把最后一封信交给守门人，绞车旁的灯亮了一整夜。':
   (mask&ALL_PAGES)===ALL_PAGES&&(prior&ALL_PAGES)!==ALL_PAGES?epilogue:
   (pages&~prior&FINAL_PAGE)?objective(mask):relics[first].note
 return `<div class="relic-report"><div class="relic-line">
   <b>${pages&~prior?'新增记录':'本局遗物'}</b><span>${names(s)}</span></div>
   <p>${reward}</p>${bookLink(mask)}</div>`
}
export const relicGuide='<h3>单人 · 夜班名册</h3><p>每局最多带三件遗物。'+goals.join('。下一次选择需')+'。目标按本局累计。首次持开山一式下井会遇到入门组合。其余候选从 27 件遗物中随机抽取，武器、流派、翻滚、搜箱和攻击方式都会影响结果。达成目标时选项就会固定，可稍后从背包挑选。</p><p>破阵、追风、共振可以混搭。遗物只在本局生效，带出后在「整备」查看三卷刻字。集齐首卷九件记录可解开第十盏灯之谜。'+finalGoal+'</p>'
