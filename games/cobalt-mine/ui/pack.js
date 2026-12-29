import {packStage} from './pack-stage.js'
import {FLOORS} from '../floors.js'
import {styles,affixes} from '../forge.js'
import {enchantments} from '../enchant.js'
import {pieces,slots,locker} from '../satchel.js'
import {lootNames,prices,colors} from '../sim.js'
import {weapons,kinds,elements} from '../weapons.js'
import {vests} from '../vest.js'
import {pixelMarkup} from './pixels.js'
import {weaponIcon} from './armory.js'
import {packHero} from './pack-hero.js'
import {packCoat} from './pack-coats.js'
import {packIcon} from './pack-icons.js'

const gradeNames=['开拓','精工','传世','命名神器']
const colorsByGrade=['#8bbad5','#6cf0cb','#ffca68','#ff8a6f']
const index=(type,id)=>id==null?'':type+id
const slotNames=['主手','副手','防具',...slots]
const icon=(it,size=72)=>it.type==='w'?weaponIcon(it.id,size):it.type==='g'?packIcon(it.data.kind):it.type==='v'?packCoat(it.id):pixelMarkup('ore'+it.id)
const tag=(it)=>it.type==='w'?kinds[it.data.kind]+' · '+elements[it.data.element]:it.type==='v'?'防具':it.type==='g'?slots[it.data.slot]:'矿藏'
const itemTitle=it=>it.quality+' '+it.name
const tick=n=>Number(n.toFixed(2))
const tiny=(label,attr,cls='')=>'<button type="button" '+attr+' class="'+cls+'">'+label+'</button>'
const action=(label,what,cls='',disabled=false)=>tiny(label,'data-act="'+what+'"'+(disabled?' disabled':''),cls)
const rich=(t)=>t.replace(/\d+(?:\.\d+)?%?/g,'<strong>$&</strong>')
const compareStats=(other,now)=>{
 const stats=[['威力',w=>w.power,75],['攻速',w=>30/w.period,6],['射程',w=>w.reach,18]]
 return '<div class="pkBars">'+stats.map(([key,fn,top])=>{
   const a=tick(fn(other)),b=tick(fn(now)),color=b===a?'#b2d0dc':b>a?'#83efbb':'#ff9d83'
   return '<div style="--tone:'+color+'"><span>'+key+'</span><i><i style="width:'+Math.min(100,b/top*100)+'%"></i><em style="left:'+Math.min(100,a/top*100)+'%"></em></i><span>'+(a===b?'':a+' › ')+'<b>'+b+'</b></span></div>'
 }).join('')+'</div>'
}

// Short forms share the same numeric source as combat. Exact trigger rules,
// cooldowns and comparison text are available in the inspector.
const perkText=[
 n=>'对残血敌人增伤 +'+n+'%',n=>'对受寒目标增伤 +'+n+'%',n=>'命中 3 次回能 +'+n,n=>'击杀回血 +'+n,
 n=>'弹反减冷却 '+(n/30).toFixed(1)+' 秒',n=>'喝药加盾 +'+n,n=>'半血救急护盾 +'+n,n=>'远射增伤 +'+n+'%',
 n=>'开箱移速 +'+n+'%',n=>'闪避加盾 +'+n,n=>'翻滚后附霜 '+n/30+' 秒',n=>'翻滚后挥斩 +'+n+'%'
]
const coatText=['基础防具','开箱加盾 +12','闪避后再翻滚','站定减伤 50%','喝药持续回血','受伤后挥斩 +80%','换手命中加盾 +10','远射加盾 +6','震荡吸收敌弹']
const mark=path=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="'+path+'"/></svg>'
const marks={
 all:mark('M3 3H11V11H3ZM13 3H21V11H13ZM3 13H11V21H3ZM13 13H21V21H13Z'),
 w:mark('M16 2H22V8L12 17L14 19L12 21L8 17L4 22L2 20L7 15L3 11L5 9L7 11Z'),
 g:mark('M8 2H16L19 6L12 12L5 6ZM4 8L7 11V16L9 18H15L17 16V11L20 8V17L16 21H8L4 17Z'),
 v:mark('M7 2H9L11 5H13L15 2H17L23 6L22 11H18V21H6V11H2L1 6Z'),
 o:mark('M2 13L5 8L10 18L7 21ZM8 7L13 1L17 7L13 21H11ZM18 11L22 10L21 17L15 21Z'),
 sort:mark('M2 4H15V7H2ZM2 10H12V13H2ZM2 16H9V19H2ZM16 9H19V16H23L17.5 22L12 16H16Z'),
 lock:mark('M5 10H6V6L9 3H15L18 6V10H20V21H4V10ZM9 10H15V7L14 6H10L9 7ZM11 13V18H13V13Z'),
 open:mark('M6 10V6L9 3H15L18 6V8H15V7L14 6H10L9 7V10H20V21H4V10ZM11 13V18H13V13Z'),
 check:mark('M2 12L5 9L10 14L19 5L22 8L10 20Z')
}
const gloss='<i class="pkCorners" aria-hidden="true"></i>'
const named=(label,content,attr,cls='')=>tiny(content,'aria-label="'+label+'" title="'+label+'" '+attr,cls)
const shortPower=it=>it.type==='g'?perkText[it.data.kind](it.data.power):it.type==='v'?coatText[it.id]:
 it.type==='w'?it.data.skill:'共 '+it.amount*prices[it.id]+' 银币'
const hintIcon=(it)=>it.type==='o'?pixelMarkup('coin'):it.type==='w'?marks.w:it.type==='v'?marks.v:
 pixelMarkup(['sword','ore2','burst','heart','sandglass','heal','armor','bow','gullBoot','armor','ore2','sword'][it.data.kind])
export const packFrame='<section id="packRoot"><div id="pkSurface"></div><div id="pkFoot"></div></section>'
export function mountPack(root,opts){
 const {run,profile,pending,wear,equip,trade,sound}=opts
 const surface=root.querySelector('#pkSurface')
 let expanded=false,tab='all',sort=0,selected=opts.pick||'',prompt='',lastKey='',gridPosition=0
 const recent=run?.pack.drops.at(-1)
 const tabs=[['all','全部'],['w','武器'],['g','饰品'],['v','防具'],...(run?[['o','矿藏']]:[])]
 const sorts=['最新','品质','部位']
 const map=new Map()
 let slotsNow,chosen,entries,vest,main,side,locked,bank,owned
 function inventory(){
   const e=profile().estate
   const stored=locker(e)
   const arms=run?run.armory:e.arsenal
   main=run?run.p.weapon:e.weapon
   side=run?[opts.second(),run.expedition.offhand,...arms].find(n=>arms.includes(n)&&n!==main):e.offhand
   vest=run?run.vest?.id||0:e.vest
   locked=stored.locked
   bank=stored.stash
   owned=run?run.pack.stock:bank
   const worn=run?pending()||run.pack.worn:stored.worn
   slotsNow=[index('w',main),index('w',side),index('v',vest),...worn.map(n=>index('g',n))]
   map.clear()
   function add(type,id,data,quality,ink,rank,fresh=false,amount=1){
     const key=index(type,id),slot=slotsNow.indexOf(key)
     map.set(key,{key,type,id,data,name:data.name,quality,ink,rank,fresh,amount,slot,locked:type==='g'&&locked.includes(id)})
   }
   for(const n of owned.slice().reverse()){
     const g=pieces[n],count=run?.pack.drops.filter(x=>x===n).length||0
     add('g',n,g,g.quality,g.ink,g.grade+1,count>0,count||1)
   }
   for(const n of arms){
     const w=weapons[n]
     add('w',n,w,gradeNames[w.grade],colorsByGrade[w.grade],w.grade,!!run?.weaponFinds?.includes(n))
   }
   for(let n=0;n<vests.length;n++)if(n===0||n===vest||!run&&(e.wardrobe>>(n-1)&1)){
     const v=vests[n]||{name:'矿工服',desc:'标准制服，不附加防具效果。',color:'#94b4c6'}
     add('v',n,v,n?'精工':'基础',v.color,n?1:0)
   }
   run?.bag.forEach((count,n)=>{if(count)add('o',n,{name:lootNames[n]},'藏品',colors[n],n,true,count)})
   entries=[...map.values()].filter(it=>tab==='all'||it.type===tab)
   entries.sort((a,b)=>sort===1?b.rank-a.rank:sort===2?a.type.localeCompare(b.type)||a.id-b.id:Number(b.fresh)-Number(a.fresh))
   if(!selected)selected=recent!=null?'g'+recent:run?slotsNow[0]:slotsNow[3]||index('g',bank[0])
   chosen=entries.find(it=>it.key===selected)||entries[0]
   selected=chosen?.key||''
 }
 function frame(){
   const info=profile()
   const resource=(kind,value,label)=>'<span title="'+label+'" aria-label="'+label+' '+value+'">'+pixelMarkup(kind)+value+'</span>'
   const top=run?resource('heart',Math.ceil(run.p.hp)+' / '+run.p.max,'生命')+resource('heal',run.p.med,'药剂')+
      resource('bow','弩矢 × '+run.p.arrows,'弩矢')+resource('coin',opts.value(),'预计银币'):
      resource('coin',info.coins,'银币')+resource('ore3',info.estate.shards,'碎晶')
   const area=run?(run.tide?'盐灯沉城':run.voyage?'浮空远航':(run.floor||1)+'F '+FLOORS[(run.floor||1)-1].name):''
   return '<div class="pkTop">'+pixelMarkup('pack')+'<h2>背包</h2>'+(area?'<span class="pkCaption">'+area+'</span>':'')+'<div>'+top+'</div></div>'
 }
 function destination(){
   if(!chosen||chosen.type==='o')return -1
   if(chosen.slot>=0)return chosen.slot
   return chosen.type==='g'?3+chosen.data.slot:chosen.type==='v'?2:0
 }
 function actor(){
   return '<div class="pkLeft"><div class="pkFigure"><div class="pkStage">'+packStage()+'</div>'+packHero(main,vest)+'</div><div class="pkSlots">'+slotsNow.map((key,i)=>{
     const it=map.get(key),name=slotNames[i]+' · '+(it?it.name:'空位')
     return named(name,(it?icon(it):'<span class="pkGhost">'+packIcon((i-3)*4)+'</span>')+(!it?'<span class="pkEmptyLabel">'+slotNames[i]+'</span>':''),
        'data-slot="'+i+'" style="--ink:'+(it?.ink||'#738298')+'"',i===destination()?'pkActive':'')
   }).join('')+'</div></div>'
 }
 function grid(){
   const empty=tab==='o'?'尚未搜到矿藏':'开箱或击败精英可获得饰品'
   const chips=tabs.map(([k,t])=>named(t,marks[k]+'<span>'+t+'</span>','data-cat="'+k+'" aria-pressed="'+(k===tab)+'"')).join('')
   const sorting=named('排序 · '+sorts[sort],marks.sort,'data-sort','pkSort')
   return '<div class="pkBag"><div class="pkTabs">'+chips+sorting+'</div><div class="pkGrid" aria-label="装备格">'+entries.map(it=>{
     const {key,ink,amount,slot}=it
     const rank=it.type==='g'?it.data.grade+1:it.type==='w'?it.rank:0
     return tiny('<span class="pkArt">'+icon(it)+'</span>'+gloss+(rank?'<i aria-hidden="true" class="pkPips">'+'◆'.repeat(rank)+'</i>':'')+
       (slot>=0?'<span class="pkCheck">'+marks.check+'</span>':it.fresh&&it.type!=='o'?'<span class="pkNew">新</span>':'')+
       (it.locked?'<i class="pkLock">'+marks.lock+'</i>':'')+(amount>1?'<span class="pkCount">×'+amount+'</span>':''),
       'data-item="'+key+'" style="--ink:'+ink+'" aria-label="'+itemTitle(it)+(slot>=0?' 已装备':'')+'" aria-pressed="'+(key===selected)+'" '+(key===selected?'data-pad-default':''),'pkTile')
   }).join('')+(!entries.length?'<div class="pkEmpty">'+pixelMarkup('chest')+empty+'</div>':Array.from({length:Math.max(0,16-entries.length)},()=>'<div class="pkVoid"></div>').join(''))+'</div></div>'
 }
 function info(it){
   if(!it)return '<div class="pkInfo pkEmpty">'+pixelMarkup('pack')+'选择物品</div>'
   const {id,type,data:d,ink,quality,slot,locked:protectedItem}=it
   const active=slot>=0
   const other=map.get(slotsNow[type==='w'?0:type==='v'?2:3+d.slot])
   const block=(label,text,cls='')=>'<div class="pkBlock '+cls+'"><b>'+label+'</b><div>'+rich(text)+'</div></div>'
   let detail='',primary='',extras='',lock='',replace='',meta=''
   if(type==='g'){
     detail=block(d.ability,d.desc)
     if(!active&&other)detail+=block('换下 '+itemTitle(other),other.data.desc)
     if(!active&&other)replace='<span class="pkTrade">'+icon(other)+' 换下'+other.name+'</span>'
     if(run){
       const dupe=it.amount-(bank.includes(id)?0:1)
       if(it.fresh)detail+=block('撤离收益',(!bank.includes(id)?'收入仓库　':'')+(dupe>0?'重复品转为 '+dupe*d.dust+' 碎晶':''))
       if(run.m.skyrail?.riding)meta='落地后可换装'
       primary=action(active?'卸下':'穿戴','wear','primary',!!run.m.skyrail?.riding)
     }else{
       const saved=profile().estate.outfits?.some(plan=>plan?.worn.includes(id))
       const next=pieces[id+1],can=d.cost&&!bank.includes(id+1)
       if(d.cost)detail+=block('升阶至'+next.quality,can?shortPower({...it,data:next}):'仓库已有该品阶','pkUpgrade')
       lock=named(protectedItem?'解除分解保护':'锁定，防止分解',protectedItem?marks.lock+'<span>防分解</span>':marks.open,'data-act="lock" aria-pressed="'+protectedItem+'"','pkToggle')
       primary=action(active?'卸下':'穿戴','wear','primary')
       extras=(d.cost?action('找铁砂升阶 '+pixelMarkup('ore3')+d.cost,'upgrade','',!can||profile().estate.shards<d.cost):'')+
          action(saved?'方案保护':'分解 +'+d.dust,'salvage','',!!(saved||active||protectedItem))
     }
   }else if(type==='w'){
     detail=block(d.skill,d.desc)+compareStats(other.data,d)
     if(main!==id)detail+=block('对比主手　'+other.name,other.data.skill+' · '+tag(other))
     primary=action(main===id?'主手已装备':run?'换上并继续':'装备主手','main','primary',main===id)
     if(!run)extras=action(side===id?'副手已装备':'设为副手','side','',active)
     const delta=d.power-other.data.power
     if(delta&&main!==id)replace='<span class="pkDelta" data-up="'+(delta>0)+'">威力 '+(delta>0?'+':'')+delta+'</span>'
   }else if(type==='v'){
     detail=block('穿戴效果',d.desc)+(!active?block('换下 '+other.name,other.data.desc):'')
     if(run)meta='回营地更换'
     else primary=action(active&&id?'换回矿工服':active?'已装备':'穿戴','coat','primary',active&&!id)
   }else{
     meta='× '+it.amount
     detail=block('每件 '+prices[id]+' 银币','撤离后自动结算，矿藏无法穿戴。')
   }
   const status=active?'已装备 · '+slotNames[slot]:it.fresh?'本局拾取':''
   const badge='<b>'+status+'</b>'
   const title='<div class="pkTitle"><div class="pkName"><h2>'+it.name+'</h2></div><div class="pkKind"><span>'+(type==='g'?'<i aria-hidden="true">'+('◆'.repeat(d.grade+1))+'</i>':'')+quality+' · '+tag(it)+'</span>'+badge+'</div></div>'
   const art='<div class="pkShow" aria-hidden="true"><div>'+icon(it,208)+'</div></div>'
   const effect='<div class="pkPerk">'+hintIcon(it)+'<span>'+rich(shortPower(it))+'</span></div>'
   const fold=action(expanded?'收起 ‹':!run&&type==='g'&&d.cost?'详情与升阶 ›':'详情 ›','more','pkMore')
   const confirmation=prompt==='salvage'
   if(confirmation){
     detail=block('分解'+it.name+'？','获得 '+d.dust+' 碎晶，物品将永久消失。','pkWarn')
     primary=action('取消','cancel','primary')+action('确认分解','destroy','danger')
     extras=lock=''
   }
   return '<div class="pkInfo'+(expanded?' pkFull':'')+'" style="--ink:'+ink+'">'+art+title+
      (expanded?'':'<div class="pkSummary">'+effect+(meta?'<span>'+meta+'</span>':replace)+'</div>')+
      '<div class="pkText" '+(expanded?'':'hidden')+'>'+detail+'</div>'+
      '<div class="pkActions"><div class="pkPrimary">'+primary+'</div><div class="pkExtras" '+(expanded?'':'hidden')+'>'+extras+'</div>'+
      (confirmation?'':'<div class="pkLinks">'+lock+fold+'</div>')+'</div></div>'
 }
 let plans=false
 const swap=root.querySelector('#pkPlans')
 if(swap)swap.onclick=()=>{
   plans=!plans;expanded=false
   prompt=''
   swap.textContent=plans?'查看物品':'配装方案'
   draw(plans?'[data-plan-action]':current)
 }
 function outfitTable(){
   const e=profile().estate
   const describe=x=>styles[x.style].name+(x.enchant!=null?' · '+enchantments[x.enchant].name+' '+e.enchants[x.enchant]+' 阶':'')+'　·　'+(x.affixes.map(n=>affixes[n].name).join(' / ')||'未装词条')
   const row=(plan,i)=>{
     const slot=i+1
     const button=(text,kind,cls='')=>tiny(text,'data-plan-action="'+kind+'" data-index="'+i+'"',cls)
     const confirming=prompt==='save'+i||prompt==='delete'+i
     const actions=confirming?button('取消','undo')+button(prompt==='save'+i?'确认覆盖':'确认清除',prompt==='save'+i?'replace':'clear','danger'):
       plan?button('换上','use','primary')+button('覆盖','save')+button('清除','delete'):button('存入当前配装','store')
     const icons=plan?['w'+plan.weapon,'w'+plan.offhand,'v'+plan.vest,...plan.worn.map(n=>index('g',n))].map((key,k)=>{
       const it=map.get(key)
       return '<span style="--ink:'+(it?.ink||'#38536a')+'" title="'+slotNames[k]+(it?' · '+itemTitle(it):'空位')+'">'+(it?icon(it):slotNames[k])+'</span>'
     }).join(''):''
     return '<div class="pkSet"><div><b>0'+slot+'　'+(plan?weapons[plan.weapon].name+'　/　'+weapons[plan.offhand].name:'空方案')+'</b><div class="pkSetIcons">'+icons+'</div>'+(plan?describe(plan):'保存六个装备位、流派、附魔和词条')+'</div><div class="pkSetActions">'+actions+'</div></div>'
   }
   return '<div class="pkPlans"><div class="pkPlanTop"><b>当前配装</b>　'+describe(e)+'</div>'+[0,1,2].map(i=>row(e.outfits?.[i],i)).join('')+'</div>'
 }
 function planAction(b){
   const i=Number(b.dataset.index),what=b.dataset.planAction
   const selector=k=>'[data-index="'+i+'"][data-plan-action="'+k+'"]'
   if(what==='delete'||what==='save'||what==='undo'){
     prompt=what==='undo'?'':what+i
     draw(selector(what==='undo'?'use':'undo'));return
   }
   const op={store:'saveOutfit',replace:'saveOutfit',clear:'deleteOutfit',use:'useOutfit'}[what]
   if(!op)return
   trade(op,i,()=>{
     prompt=''
     if(what==='use'){
       plans=false;swap.textContent='配装方案';selected='w'+profile().estate.weapon;tab='all'
       draw(current,true)
     }else draw(selector(what==='clear'?'store':'use'))
     sound()
   })
 }
 function draw(focus='',reset=false){
   const old=surface.querySelector('.pkGrid')
   gridPosition=reset?0:old?.scrollTop||0
   inventory()
   const heroKey=[main,side,vest,...slotsNow].join('/')
   const keep=heroKey===lastKey?surface.querySelector('.pkLeft'):null
   lastKey=heroKey
   surface.innerHTML=frame()+'<div class="pkMain">'+(keep?'<div class="pkKeep"></div>':actor())+(plans?outfitTable():grid()+info(chosen))+'</div>'
   if(keep){
     surface.querySelector('.pkKeep').replaceWith(keep)
     for(const b of keep.querySelectorAll('[data-slot]'))b.classList.toggle('pkActive',+b.dataset.slot===destination())
   }
   const list=surface.querySelector('.pkGrid')
   if(list){
     list.scrollTop=gridPosition
     const selectedTile=list.querySelector('[aria-pressed=true]')
     if(selectedTile&&(!focus||reset||expanded)){
       const rect=selectedTile.getBoundingClientRect(),area=list.getBoundingClientRect()
       if(rect.bottom>area.bottom||rect.top<area.top)list.scrollTop+=rect.top-area.top-4
     }
   }
   if(focus){
     const target=surface.querySelector(focus)||list?.querySelector('[aria-pressed=true]')||surface.querySelector('[data-cat],[data-plan-action]')
     target.focus({preventScroll:true})
     if(target.matches('[data-item]'))target.scrollIntoView({block:'nearest'})
   }
 }
 const current='.pkTile[aria-pressed=true]'
 root.onPackBack=()=>{
   if(plans){swap.click();return true}
   if(!expanded)return false
   if(prompt==='salvage'){prompt='';draw('[data-act=salvage]');return true}
   expanded=false;draw(current);return true
 }
 // Selection follows focus. Keep the grid nodes in place while scrolling
 // so the gamepad never loses its anchor or regenerates the hero portrait.
 function inspect(b){
   selected=b.dataset.item;chosen=map.get(selected);prompt='';expanded=false
   const prev=surface.querySelector(current)
   prev?.setAttribute('aria-pressed','false')
   prev?.removeAttribute('data-pad-default')
   b.setAttribute('aria-pressed','true')
   b.setAttribute('data-pad-default','')
   for(const place of surface.querySelectorAll('[data-slot]'))place.classList.toggle('pkActive',+place.dataset.slot===destination())
   surface.querySelector('.pkInfo').outerHTML=info(chosen)
 }
 surface.addEventListener('focusin',ev=>{
   const b=ev.target.closest('[data-item]')
   if(b?.classList.contains('pad-focus')&&b.dataset.item!==selected)inspect(b)
 })
 surface.addEventListener('click',ev=>{
   const b=ev.target.closest('button')
   if(!b||b.disabled)return
   if(b.dataset.planAction){planAction(b);return}
   const {cat,item,slot,act}=b.dataset
   if(cat||slot!=null)expanded=false
   if(act==='more'||(item&&item===selected)){
     prompt='';expanded=!expanded
     const fromGrid=!!item
     surface.querySelector('.pkInfo').outerHTML=info(chosen)
     if(!fromGrid)surface.querySelector('[data-act=more]')?.focus({preventScroll:true})
     return
   }
   prompt=''
   if(cat){tab=cat;selected='';draw('[data-cat="'+cat+'"]',true)}
   else if(b.hasAttribute('data-sort')){sort=(sort+1)%3;draw('[data-sort]',true);opts.notify('按'+sorts[sort]+'排序')}
   else if(item){
     inspect(b)
   }else if(slot!=null){
     if(plans){plans=false;swap.textContent='配装方案'}
     const key=slotsNow[+slot]
     if(!key&&+slot>=3&&![...map.values()].some(it=>it.type==='g'&&it.data.slot===+slot-3)){
       opts.notify('还没有'+slotNames[+slot]+' · 开箱有机会获得')
       if(!surface.querySelector('.pkGrid'))draw(current,true)
       return
     }
     tab=key?'all':+slot===2?'v':+slot<2?'w':'g'
     selected=key||[...map.values()].find(it=>it.type==='g'&&it.data.slot===+slot-3)?.key||''
     draw(current,true)
   }else if(act&&chosen){
     const {id,data,slot:i}=chosen
     if(act==='salvage'){prompt=act;draw('[data-act=cancel]');return}
     if(act==='cancel'){draw('[data-act=salvage]');return}
     if(run){
       if(act==='main'){equip(id);return}
       if(act==='wear'){wear(data.slot,i>=0?null:id);draw(current);sound()}
     }else{
       const type={wear:i>=0?'removeGear':'wearGear',lock:'lockGear',upgrade:'temperGear',destroy:'recycleGear',main:'weapon',side:'offhand',coat:'vest'}[act]
       if(type)trade(type,act==='coat'&&i>=0?0:id,()=>{
         if(act==='upgrade')selected='g'+(id+1)
         if(act==='destroy'||act==='main'||act==='coat'||act==='wear'||act==='side')expanded=false
         if(act==='destroy')selected=''
         draw(current);sound()
       })
     }
   }
 })
 surface.addEventListener('keydown',ev=>{
   const b=ev.target.closest('[data-item]')
   if(!b||!ev.key.startsWith('Arrow'))return
   const buttons=[...surface.querySelectorAll('[data-item]')]
   const cols=getComputedStyle(b.parentElement).gridTemplateColumns.split(' ').length
   const pos=buttons.indexOf(b)
   const next=buttons[pos+({ArrowRight:1,ArrowLeft:-1,ArrowUp:-cols,ArrowDown:cols})[ev.key]]
   if(!next)return
   ev.preventDefault();inspect(next);next.focus()
 })
 draw()
}
export function packReport(r,before){
 if(!r.pack?.drops?.length)return ''
 const owned=new Set(before),added=[]
 let shards=0
 for(const n of r.pack.drops){
   if(owned.has(n))shards+=pieces[n].dust
   else added.push(pieces[n])
   owned.add(n)
 }
 const title=r.success?'撤离携回 · 装备 '+added.length+' 件'+(shards?'　重复转为 '+shards+' 碎晶':''):'留在井下 · '+r.pack.drops.length+' 件装备'
 return '<div class="pkReport"><b>'+title+'</b><div>'+(r.success?added:[...new Set(r.pack.drops)].map(n=>pieces[n])).map(a=>'<span style="color:'+a.ink+'">'+packIcon(a.kind)+a.quality+' '+a.name+'</span>').join('')+'</div></div>'
}
