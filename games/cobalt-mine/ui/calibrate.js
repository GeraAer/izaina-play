import {deadzone} from '../gamepad.js'

// No controller id, history, device fingerprint or additional polling loop.
export function calibrationPanel(){
 const dial=(key,title,caption)=>`<div class="stick-dial" data-axis="${key}">
  <div class="stick-label">${caption}<b>${title}</b></div>
  <div class="scope"><i></i><span></span></div>
  <div class="stick-state"><b>—</b><span>未连接</span></div>
 </div>`
 const range=(key,title)=>`<label class="stat slider">${title}<input type="range" min="8" max="45" step="1" data-zone="${key}" aria-label="${title}" ${key==='moveZone'?'data-pad-default':''}><b></b></label>`
 return `<section data-stick-preview>
  <div class="stick-pair">${dial('moveZone','移动','L')}${dial('aimZone','瞄准','R')}</div>
  ${range('moveZone','左摇杆死区')}${range('aimZone','右摇杆死区')}
  <p id="stickHelp">按手柄任意键连接。松手后若仍有输入，可调大对应死区。</p>
  <div class="camp-actions"><button id="testRumble">测试振动</button><button id="resetZones">恢复默认</button><button id="axesBack" class="primary">返回设置</button></div>
  <div id="motorState" role="status"></div>
 </section>`
}
export function bindCalibration(panel,pad,options,save,back){
 const el=id=>panel.querySelector('#'+id),message=el('motorState')
 const dials=[...panel.querySelectorAll('[data-axis]')].map(node=>{
   const key=node.dataset.axis,range=panel.querySelector('[data-zone='+key+']')
   const dot=node.querySelector('.scope span'),value=node.querySelector('.stick-state b'),status=node.querySelector('.stick-state span')
   function refresh(){
    const percent=Math.round(100*deadzone(options[key]))
    range.value=percent;range.nextElementSibling.textContent=percent+'%'
    node.querySelector('.scope i').style.width=percent+'%'
   }
   refresh()
   range.oninput=()=>{options[key]=Number(range.value)/100;refresh();save()}
   let previous=''
   function draw(x,y,active){
    const r=Math.hypot(x,y),scale=50/Math.max(1,r),connected=active!=null
    const v=connected?Math.min(100,Math.round(r*100))+'%':'—'
    const label=connected?(active?'输入中':'静止'):'未连接'
    const transform='translate('+ (x*scale).toFixed(1)+'%,'+(y*scale).toFixed(1)+'%)'
    const now=v+label+transform
    if(previous===now)return
    previous=now
    node.classList.toggle('live',!!active)
    dot.style.transform=transform
    value.textContent=v;status.textContent=label
   }
   return {refresh,draw}
 })
 el('axesBack').onclick=back
 el('resetZones').onclick=()=>{
   options.moveZone=options.aimZone=deadzone()
   for(const d of dials)d.refresh()
   save();message.textContent='左右摇杆死区已恢复至 23%'
 }
 const button=el('testRumble')
 button.onclick=async()=>{
   if(!pad.connected){message.textContent='请先连接标准手柄';return}
   if(!options.vibration){message.textContent='请先在设置中开启振动';return}
   message.textContent=await pad.testRumble()?'已发送振动请求':'设备或浏览器未能执行振动'
 }
 const hint=el('stickHelp'),offline=hint.textContent
 let connected=false
 return ()=>{
   const p=pad.inspect()
   if(!!p!==connected){
    connected=!!p
    hint.textContent=connected?'圆圈表示死区。松手后若仍有输入，调大对应数值。用方向键调整，LB 和 RB 切换。':offline
    message.textContent=''
   }
   dials[0].draw(p?.x??0,p?.y??0,p?.moving)
   dials[1].draw(p?.rx??0,p?.ry??0,p?.aiming)
 }
}
