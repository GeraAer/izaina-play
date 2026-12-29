import {numberOf,count,objectives,anomalies} from '../hunts.js'
import {FLOORS} from '../floors.js'
import {pixelMarkup} from './pixels.js'

const marks=['ore2','ore1','ore4','ore3','ore6']
const briefs=[
 '升降机停在了井底。岚灯要你先确认，蓝门还能送人回家。',
 '泵站长满了藤。上一班矿工把指路的灯藏进了叶子里。',
 '铸炉第三次熄火时，铁砂把还没冷透的铁锤留给了你。',
 '今晚悬桥上多了一串回声。每声脚步之后，都会再响一次。',
 '你已经听见炉心在跳。把盖着王印的回执交还给白栎。'
]
export function contractsPanel(c,e){
 const got=e.stamps.includes(c.id),active=e.contract===c.id
 function buttons(key,values,id){
  return values.map((text,i)=>'<button data-'+key+'="'+i+'" aria-pressed="'+(i===id)+'" class="'+(i===id?'on':'')+'">'+text+'</button>').join('')
 }
 const job=objectives.map(([title],i)=>title+(e.stamps.includes(numberOf(c.floor,i,c.mod))?' ★':''))
 const modifier=anomalies.map(([title],i)=>title+(e.stamps.includes(numberOf(c.floor,c.task,i))?' ★':''))
 return '<section id="huntTable"><div class="huntBrief">'+pixelMarkup(marks[c.floor-1])+
 '<div><b>'+c.floor+'F　'+FLOORS[c.floor-1].name+'</b><p>'+briefs[c.floor-1]+'</p></div>'+
 '<strong>'+e.stamps.length+' / '+count+'<small>已盖章</small></strong></div>'+
 '<div class="huntFloor">'+buttons('dest',FLOORS.map((f,i)=>i+1+'F'),c.floor-1)+'</div>'+
 '<div class="huntColumns"><div><h3>01　行动目标</h3><div class="huntTasks">'+buttons('task',job,c.task)+'</div></div>'+
 '<div><h3>02　矿井异象</h3><div class="huntMods">'+buttons('mod',modifier,c.mod)+'</div></div></div>'+
 '<div class="huntReceipt"><div><b>'+c.floor+'F · '+c.name+'</b>　'+c.desc+'，从任意楼层撤离。</div>'+
 '<p><b>'+c.hazard+'</b>　'+c.detail+'</p></div>'+
 '<div class="huntFoot"><span>'+(got?'★ 已盖章 · 可重复挑战':'首通 +'+c.reward+' 碎晶')+'</span>'+
 '<button id="routePreview">同图演练</button><button id="nextHunt">换一单</button><button id="huntsBack">集市</button>'+
 (active?'<button id="cancelHunt">撤单</button><button id="departHunt" class="primary" data-pad-default>出发</button>':
 '<button id="takeHunt" class="primary" data-pad-default>'+(e.contract==null?'接取悬赏':'替换悬赏')+'</button>')+'</div></section>'
}
export function bindContracts(panel,c,{go,act,depart,back,focus}){
 const get=q=>panel.querySelector(q)
 for(const btn of panel.querySelectorAll('#huntTable button[data-dest],#huntTable button[data-task],#huntTable button[data-mod]')){
   btn.onclick=()=>{
     const {dest,mod,task}=btn.dataset
     go(numberOf(dest===undefined?c.floor:+dest+1,task===undefined?c.task:+task,mod===undefined?c.mod:+mod),
       dest!==undefined?'[data-dest].on':task!==undefined?'[data-task].on':'[data-mod].on')
   }
 }
 get('#huntsBack').onclick=back
 get('#nextHunt').onclick=()=>go((c.id+317)%count,'#nextHunt')
 if(get('#takeHunt'))get('#takeHunt').onclick=()=>act(c.id)
 if(get('#cancelHunt')){
  get('#cancelHunt').onclick=()=>act(null)
  get('#departHunt').onclick=depart
 }
 const target=get(focus||'[data-dest].on')
 if(target){target.dataset.padRestore='';target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})}
}
