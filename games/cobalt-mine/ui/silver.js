import {demoSeed} from '../director.js'
import {create,value} from '../sim.js'

export const silverGoal=743
export const silverTitle=silverGoal+' 银币挑战'
export const silverRules='免费挑战 · 不扣押金，不入榜，不计入仓库和名册。'
// The marker lives only on this local playthrough. A regular run can have
// exactly the same seed and must still settle with its own server ticket.
export function silverRun(){
 const s=create(demoSeed,1,'rush',0,'standard')
 s.silverGoal=silverGoal
 return s
}
export function silverResult(s){
 if(!s.silverGoal)return null
 const goal=s.silverGoal,held=value(s),extracted=s.done==='win'
 const secured=extracted?held:0,passed=secured>=goal
 const title=passed?'挑战成功':'挑战未达标'
 const outcome=extracted?
   passed?'已安全撤离，目标达成。':'已撤离，还差 '+(goal-secured)+' 银币。':
   s.done==='abandon'?'已放弃挑战。':s.done==='time'?'撤离超时。':'倒在井下。'
 return {goal,held,secured,passed,title,outcome}
}
export function silverPanel(){
 return `<div id="silverPanel">
   <p class="relic-quote"><b>短片同图</b>带着至少 ${silverGoal} 银币的战利品，从蓝门安全撤离。</p>
   <div class="stat"><span>固定矿井</span><b>${demoSeed}　/　速掘 T1</b></div>
   <div class="stat"><span>初始装备</span><b>标准配装　/　锻造 +0</b></div>
   <div class="stat"><span>时限</span><b>04:00　/　守门 3 秒</b></div>
   <p>沿短片路线追平纪录，也可以另找矿脉。地图固定，战斗和搜箱顺序会影响收获。</p>
   <p>${silverRules}无需登录，本局不存档。</p>
   <div class="camp-actions"><button class="primary" id="startSilver" data-pad-default>开始挑战</button><button id="silverBack">返回整备</button></div>
 </div>`
}
