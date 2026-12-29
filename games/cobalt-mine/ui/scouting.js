import {scoutArt} from './scout-art.js'
import {weaponIcon} from './armory.js'
import {weapons} from '../weapons.js'

const captions=['自由搜寻','君王的秘藏','救回伙伴','第十盏灯','首领王箱','短线掘金','工匠试炼','矿工夺包','熔枷炉','风帆索道','坠星号','盐灯沉城']
const floors=['1F 起','5F','2F 起','3–5F','各层','各层','各层','1F','3F','4F','空港','深海']
const copy=[
 '矿井会记住最后一个走进蓝门的人。',
 '王座下有八只封匣，每一只都在等一个名字。',
 '矿车到岔口了。往绿轨走，那边还有人敲管子。',
 '第九个名字被人划掉了。今晚，轮你守灯。',
 '没有钥匙。你得让守箱的人放下手里的锤子。',
 '熟手不贪最后一箱。至少他们都是这么说的。',
 '工匠不收银币，只认手艺。',
 '矿井里还有人在赶路。赶在他把行囊吊上去之前。',
 '阿锻被锁在熔炉上。开闸救人，还是保住这一炉铁水？',
 '出了站，就没有桥了。接住风里还在招手的人。',
 '一艘回不去的船，和三座等你靠岸的空港。',
 '有人听见钟声从鲸鱼的肚子里传来。'
]
const order=[0,5,1,4,2,3,6,7,8,9,10,11]
function allRoutes(rows,e){
 const all=rows.concat([
   [10,38,'浮空远航','登上坠星号，依次挑战三位首领。每战后可选航标加成，也能提前归航。'],
   [11,44,'盐灯沉城','点灯两座拿贝灯，五座拿鲛剪。三灯唤醒吞钟巨鲸，击败它夺鲸歌。']
 ])
 if(!all.some(([id])=>id===7))all.push([7,45,'截击矿工 · 1F','成功撤离一次后开放。击败对手，拾取行囊，带走他用的武器。'])
 return new Map(all.map(r=>[r[0],r]))
}
export function scoutPanel(rows,e,active,help){
 const byId=allRoutes(rows,e)
 const cards=order.map(id=>{
   const [,n]=byId.get(id),locked=id===7&&!e.progress.wins
   const tone=id>=10?'sea':id===1||id===3?'ember':id>=7?'guild':'mine'
   return '<button type="button" data-plan="'+id+'" data-tone="'+tone+'" aria-pressed="'+(active===id)+'" '+(active===id?'data-pad-default ':'')+(locked?'aria-disabled="true"':'')+'>'+weaponIcon(n,54)+'<span><small>'+(locked?'撤离后开放':floors[id])+'</small><b>'+captions[id]+'</b></span></button>'
 }).join('')
 return '<section id="trailList"><div class="scoutCards">'+cards+'</div><article id="scoutInfo"></article><p id="scoutHelp">'+help+'　'+(e.progress.wins?'途中可以随时改道。':'第一次下井，建议先开一箱、带回一把武器。')+'</p></section>'
}
export function bindScouts(panel,rows,e,active,select){
 const host=panel.querySelector('#scoutInfo')
 const byId=allRoutes(rows,e)
 let shown
 const cards=panel.querySelectorAll('[data-plan]')
 const reveal=id=>{
   if(shown===id)return
   shown=id
   const [,n,title,desc]=byId.get(id)
   const reward=id===0?'开第一箱 → 蓝门守住 3 秒':id===3?'夜班·归灯':id===7?'铆钉巨锤 / 分叉弩 / 孢子瓶':id===8?'迸星钳 / 流火锤':id===9?'纸鸢弓 / 棱光仪':id===10?'炮矛 / 裁雨 / 日轮':id===11?'贝灯 / 鲛剪 / 鲸歌':id===2?'矿井伙伴':id===6?'锚枪 / 蕨弓 / 炉锤 / 双梭':id===4?'本层首领的秘藏':id===5?'精英箱 · 两件武器':weapons[n].name
   host.innerHTML='<div class="scoutScene"><img src="'+scoutArt[id]+'" alt="'+captions[id]+'实景"><b>'+title+'</b></div><div class="scoutCopy"><strong>'+copy[id]+'</strong><p>'+desc+'</p><span>'+reward+'</span></div>'
   for(const c of cards)c.classList.toggle('scouting',+c.dataset.plan===id)
 }
 for(const [i,b] of [...cards].entries()){
   const id=+b.dataset.plan
   const view=()=>reveal(id)
   b.onpointermove=ev=>{if(ev.pointerType==='mouse'&&(ev.movementX||ev.movementY))view()};b.onfocus=view
   b.onkeydown=ev=>{
     const delta={ArrowUp:-2,ArrowDown:2,ArrowLeft:-1,ArrowRight:1}[ev.key]
     if(delta&&cards[i+delta]){ev.preventDefault();cards[i+delta].focus()}
   }
   b.onclick=()=>{view();if(b.getAttribute('aria-disabled')!=='true')select(id)}
 }
 reveal(active)
 panel.querySelector('[data-plan="'+active+'"]')?.focus({preventScroll:true})
}
