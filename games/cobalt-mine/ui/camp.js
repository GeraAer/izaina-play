import {pixelMarkup} from './pixels.js'
import {bookLink} from './relics.js'
import {silverTitle} from './silver.js'

const $=id=>document.getElementById(id)
const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const icons=Object.fromEntries(['pack','armor','bow','duo','coin','miner','partner'].map(id=>[id,pixelMarkup(id)]))
const gear={standard:icons.pack,vanguard:icons.armor,ranger:icons.bow}
const message='<div class="err" id="campError" role="alert"></div>'
const squadRules='双人固定速掘 T1，使用标准配装。战利品共享，合作成绩单独排名。'

export function campMenu({user,kit,kits,room}){
  const active=user&&!room&&kits[kit]?kit:'standard'
  const {name,cost}=kits[active]
  const loadout=$('loadout'),squad=$('squad')
  $('camp').hidden=false
  document.body.classList.toggle('in-squad',!!room)
  loadout.disabled=!!room
  loadout.innerHTML=gear[active]+'整备 <span>'+safe(name)+'</span>'+(cost?'<b>押金 '+cost+'</b>':'')
  loadout.title=room?'小队固定使用标准配装':cost?'出击时扣除 '+cost+' 银币，撤离后返还':'更换出击配装'
  squad.classList.toggle('in-room',!!room)
  squad.innerHTML=icons.duo+(room?'小队 '+room.members.length+'/2':'双人小队')
}

function stat(label,amount,extra,percent=false){
  const value=percent?(extra?'+'+extra+'%':'基础'):amount+extra
  return `<span class="kit-stat"><span>${label}</span><b class="${extra?'bonus':''}">${value}</b></span>`
}
export function loadoutPanel({user,kit,kits,mode,tier,pages=0}){
  const balance=user?.coins||0
  const current=user&&kits[kit]?.cost<=balance?kit:'standard'
  const cards=Object.entries(kits).map(([id,k])=>{
    const short=k.cost>balance
    const lock=short?(user?'银币不足':'登录后可选'):''
    const picked=id===current
    return `<button type="button" id="kit-${id}" data-kit="${id}" class="kit${picked?' on':''}"
      aria-pressed="${picked}" ${picked?'data-pad-default':''} ${short?'disabled title="'+lock+'"':''}>
      ${gear[id]}<span class="kit-name">${safe(k.name)}</span>
      <span class="kit-cost${short&&user?' short':''}">${k.cost?'押金 '+k.cost+' 银币':'免押金'}</span>
      ${stat('生命',100+(user?.level||0)*8,k.hp)}
      ${stat('近战',0,k.melee,true)}
      ${stat('弩伤',0,k.bow,true)}
      ${stat('药剂',3,k.med)}
      ${stat('弩矢',16,k.arrows)}
    </button>`
  }).join('')
  return `<div id="kitPanel" class="camp-panel">
    <div class="brief"><span>${mode==='mine'?'标准':'速掘'}　/　T${tier}</span>
      <button type="button" id="silverTrial" aria-haspopup="dialog">${icons.coin}${silverTitle}</button>
      <span>${user?icons.coin+'<strong>'+balance+' 银币</strong>':'游客可用标准配装'}</span>
    </div>
    <div id="kits" role="group" aria-label="出击配装">${cards}</div>
    <p>${user?'':'登录后可选重甲和游侠。'}出击时扣除押金，成功撤离全额返还。倒地、超时或放弃会失去押金。</p>
    ${message}
    <div class="camp-actions">
      <button type="button" class="primary" id="saveKit">保存配装</button>
      ${user?'':'<button type="button" id="kitLogin">登录 / 注册</button>'}
      ${bookLink(pages)}
    </div>
  </div>`
}

// The app owns persistence and network requests. Keep failures in the dialog
// that initiated the request and ignore duplicate confirms while it is pending.
function actions(root){
  const error=root.querySelector('#campError')
  return async (fn,...args)=>{
    if(root.getAttribute('aria-busy')==='true')return
    error.textContent=''
    root.setAttribute('aria-busy','true')
    try {await fn(...args)}
    catch(e){error.textContent=e.message||'操作失败，请重试'}
    finally {root.removeAttribute('aria-busy')}
  }
}
export function bindLoadout(save,login){
  const root=$('kitPanel'),run=actions(root)
  const buttons=[...root.querySelectorAll('[data-kit]')]
  for(const b of buttons)b.onclick=()=>{
    for(const other of buttons){
      other.classList.toggle('on',other===b)
      other.setAttribute('aria-pressed',String(other===b))
      other.toggleAttribute('data-pad-default',other===b)
    }
  }
  $('saveKit').onclick=()=>run(save,root.querySelector('.kit.on').dataset.kit)
  if($('kitLogin'))$('kitLogin').onclick=()=>run(login)
}

function memberList(room){
  return [true,false].map(host=>{
    const m=room.members.find(member=>member.host===host)
    if(!m)return `<div class="miner-row empty">${icons.partner}<div class="miner-name">等待队友加入</div></div>`
    const role=(host?'房主':'队员')+(host===room.host?' · 我':'')
    return `<div class="miner-row">${host?icons.miner:icons.partner}
      <div class="miner-name">${safe(m.name)}<span>${role}</span></div>
      <strong class="ready-state${m.ready?' ready':''}">${m.ready?'已准备':'未准备'}</strong></div>`
  }).join('')
}
const canStart=room=>room.host&&room.members.length===2&&room.members.every(m=>m.ready)
export function squadPanel({user,room}){
  let content
  if(room){
    content=`<div class="room-code">房间码<output id="inviteCode">${safe(room.code)}</output></div>
      <div id="roster" aria-live="polite">${memberList(room)}</div>
      <p>两人准备后由房主开始。小队使用标准配装，战利品共享。</p>
      <div class="camp-actions">
        <button id="readyRoom" data-pad-default class="${room.ready?'on':'primary'}" aria-pressed="${room.ready}">${room.ready?'取消准备':'准备'}</button>
        <button id="startRoom" class="primary" ${room.host?'':'hidden'} ${canStart(room)?'':'disabled'}>开始出击</button>
        <button id="leaveRoom" data-danger>离开小队</button>
      </div>`
  }else{
    const banner=`<div id="team-banner" aria-hidden="true">${icons.miner}<b>+</b>${icons.partner}</div>`
    content=banner+'<p>'+squadRules+'</p>'+(user?`
      <div class="camp-actions"><button id="createRoom" class="primary" data-pad-default>创建房间</button></div>
      <form id="joinRoom" novalidate>
        <input id="roomCode" name="code" aria-label="房间码" placeholder="输入 6 位房间码" autocomplete="off" autocapitalize="characters" spellcheck="false">
        <button type="submit" id="joinButton">加入小队</button>
      </form>`:`
      <div class="camp-actions"><button id="teamLogin" class="primary" data-pad-default>登录 / 注册后组队</button></div>`)
  }
  return `<div id="squadPanel" class="camp-panel"><div class="brief"><span>速掘　/　T1</span><span><strong>双人合作</strong></span></div>
    ${content}${message}</div>`
}

export function squadRefresh(room){
  const roster=$('roster')
  if(!room||!roster||!$('modal').open)return
  const html=memberList(room)
  if(roster.innerHTML!==html)roster.innerHTML=html
  if($('inviteCode').textContent!==room.code)$('inviteCode').textContent=room.code
  const ready=$('readyRoom'),start=$('startRoom')
  ready.textContent=room.ready?'取消准备':'准备'
  ready.setAttribute('aria-pressed',String(room.ready))
  ready.classList.toggle('on',room.ready)
  ready.classList.toggle('primary',!room.ready)
  start.hidden=!room.host
  start.disabled=!canStart(room)
}

export function bindSquad({login,create,join,ready,leave,start}){
  const run=actions($('squadPanel'))
  if($('teamLogin')){
    $('teamLogin').onclick=()=>run(login)
  }else if($('joinRoom')){
    const field=$('roomCode')
    $('createRoom').onclick=()=>run(create)
    field.oninput=()=>{
      const code=field.value.replace(/[^a-z0-9]/gi,'').toUpperCase().slice(0,6)
      if(code!==field.value)field.value=code
      field.removeAttribute('aria-invalid')
      $('campError').textContent=''
    }
    $('joinRoom').onsubmit=e=>{
      e.preventDefault()
      const code=field.value.trim().toUpperCase()
      if(!/^[A-Z0-9]{6}$/.test(code)){
        $('campError').textContent='房间码由 6 位字母或数字组成。'
        field.setAttribute('aria-invalid','true')
        field.focus()
        return
      }
      run(join,code)
    }
  }else{
    const button=$('readyRoom')
    button.onclick=()=>run(ready,button.getAttribute('aria-pressed')!=='true')
    $('leaveRoom').onclick=()=>run(leave)
    if($('startRoom'))$('startRoom').onclick=()=>run(start)
  }
}

