import {promotionText} from '../dispatch.js'
import {lootNames, colors, prices} from '../sim.js'
import {pixelMarkup} from './pixels.js'

const icons=lootNames.map((_,index)=>pixelMarkup('ore'+index))
const crests={PROFILE:'miner',LEADERBOARD:'crown',INVENTORY:'chest',VAULT:'ore5',LOADOUT:'pack',SQUAD:'duo',RELICS:'ore3','NIGHT SHIFT':'ore2',success:'victory',loss:'loss'}

export function tiers(current, max=1) {
  return [1,2,3,4].map(n=>{
    const locked=n>max
    return `<button data-tier="${n}" aria-pressed="${n===current}" class="${n===current?'on':''}" ${locked?'disabled aria-label="T'+n+' 未解锁" title="T'+(n-1)+' · '+promotionText[n-1]+'后撤离"':''}>T${n}</button>`
  }).join('')
}
export function bag(items){
  return '<div class="bag">'+items.map((v,i)=>
    `<span class="item${v?' owned':''}" style="--ore:${colors[i]}" title="${lootNames[i]} · 每件 ${prices[i]} 银币">${icons[i]}<b>× ${v}</b>${lootNames[i]}</span>`).join('')+'</div>'
}
export function panelMarkup(title, html){
  const kind = html.includes('id="return"') ? (title.includes('成功')?'success':'loss') : ''
  const section = kind ? 'RAID REPORT' :
    title.includes('末班车') ? 'LAST TRAIN' :
    title.includes('远征地图') ? 'EXPEDITIONS' :
    title.includes('信物') ? 'MINE RECORDS' :
    title.includes('悬赏') ? 'EXPEDITIONS' :
    title.includes('集市') ? 'LANTERN MARKET' :
    title.includes('仓库') ? 'VAULT' :
    title.includes('账号') ? 'PROFILE' :
    title.includes('榜') ? 'LEADERBOARD' :
    title.includes('手册') ? 'FIELD GUIDE' :
    title.includes('校准') ? 'CONTROLLER' :
    title.includes('设置') ? 'OPTIONS' :
    title.includes('整备') ? 'LOADOUT' :
    title.includes('银币挑战') ? 'FILM CHALLENGE' :
    title.includes('遗物') ? 'RELICS' :
    title.includes('名册') ? 'NIGHT SHIFT' :
    title.includes('小队') ? 'SQUAD' :
    title.includes('暂停') ? 'PAUSED' :
    title.includes('背包') ? 'INVENTORY' : 'BTC DUNGEON'
  const label=title.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const icon=crests[kind||section]
  const crest=icon?pixelMarkup(icon):'<img src="data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgNDQgNDgiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CiAgPHBhdGggZmlsbD0iI2ZmY2U3OSIgZD0iTTAgMTAgMTUgMnY1TDUgMTN2MTRsMTQgMTB2N0wwIDMwek00NCAxMCAyOSAydjVsMTAgNnYxNEwyNSAzN3Y3bDE5LTE0eiIvPgogIDxwYXRoIGZpbGw9IiNiYTcwMzgiIGQ9Ik0wIDI1IDE5IDM5djVMMCAzMHpNNDQgMjUgMjUgMzl2NWwxOS0xNHoiLz4KICA8cGF0aCBmaWxsPSIjMzVlMGRmIiBkPSJNMjIgMCAzNCAxNnY4TDIyIDM0IDEwIDI0di04eiIvPgogIDxwYXRoIGZpbGw9IiNjOWZmZmYiIGQ9Ik0yMiAwIDE4IDE3bC04LTF6Ii8+CiAgPHBhdGggZmlsbD0iIzFiOWNhZSIgZD0ibTEwIDE2IDggMSA0IDE3LTEyLTEweiIvPgogIDxwYXRoIGZpbGw9IiMxMTgzOTQiIGQ9Ik0zNCAxNmgtOWwtMyAxOCAxMi0xMHoiLz4KICA8cGF0aCBmaWxsPSIjNzdmZmYyIiBkPSJtMTggMTcgNy0xLTMgMTh6Ii8+Cjwvc3ZnPgo=" alt="">'
  return `<header class="panel-head ${kind}">${crest}<div><small>${section}</small><h2 id="panel-title" class="${title.length>12?'long-title':''}">${label}</h2></div></header>`+html
}

