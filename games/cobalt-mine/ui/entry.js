// A local edit buffer. Commit through the existing form, including its validation
// and room-code normalization. Never mirror a password into markup or storage.
export function controllerEntry(dialog){
 let editor
 const panel=dialog.querySelector('#panel'),close=dialog.querySelector('#close')
 function dismiss(restore=true){
  if(!editor)return false
  const {field,node}=editor
  editor=null
  node.remove();panel.hidden=close.hidden=false
  dialog.setAttribute('aria-labelledby','panel-title')
  if(restore&&field.isConnected){
   field.focus()
   field.scrollIntoView({block:'nearest'})
  }
  return true
 }
 function open(field){
  if(editor||!dialog.open||!panel.contains(field))return
  const room=field.name==='code',secret=field.type==='password'
  const maximum=room?6:secret?96:16
  const title=room?'房间码':secret?'密码':'矿工昵称'
  const note=room?'6 位字母或数字':secret?'至少 8 位':'2–16 个汉字、字母、数字或下划线'
  const node=document.createElement('section')
  node.dataset.padEntry=''
  node.innerHTML=`<header class="entry-title"><h2 id="entryTitle">${title}</h2><span>${note}</span></header>
   <div class="entry-value"><output aria-label="${title}"></output><b></b></div>
   <div class="entry-keys" role="group" aria-label="手柄键盘"></div>
   <div class="entry-row">
    <button type="button" data-cancel><kbd class="pad-b">B</kbd> 取消</button>
    <button type="button" data-erase><kbd class="pad-x">X</kbd> 删除</button>
    ${room?'':'<button type="button" data-shift><kbd class="pad-y">Y</kbd> 大小写</button><button type="button" data-symbols></button>'}
    <button type="button" data-accept class="primary">Menu　完成</button>
   </div>`
  const keys=node.querySelector('.entry-keys')
  const alphabet='1234567890qwertyuiopasdfghjkl'+(room?'':'_')+'zxcvbnm'+(secret?'!@#':'')
  const alternative=secret?Array.from({length:95},(_,i)=>String.fromCharCode(i+32)).filter(c=>!/\w/.test(c)||c==='_').join('')+'1234567':
    '夜班矿工小满阿蓝星云风雪林火山河海明月光金银铁石钴芒黑白红龙飞虎机甲勇士剑影无双'
  let value=field.value,upper=room,alternate=false
  function paint(){
   const out=node.querySelector('output')
   out.textContent=secret?'●'.repeat([...value].length):value
   out.scrollLeft=out.scrollWidth
   node.querySelector('.entry-value b').textContent=value.length+' / '+maximum
  }
  function letters(){
   const chars=alternate?alternative:upper?alphabet.toUpperCase():alphabet
   for(const [i,key] of [...keys.children].entries()){
    key.textContent=chars[i]===' '?'空格':chars[i]
    key.classList.toggle('space-key',chars[i]===' ')
   }
   const toggle=node.querySelector('[data-symbols]')
   if(toggle)toggle.textContent='RT '+(alternate?'字母':secret?'符号':'汉字')
  }
  for(const [index,letter] of [...alphabet].entries()){
   const key=document.createElement('button')
   key.type='button'
   if(letter==='a')key.dataset.padDefault=''
   key.onclick=()=>{
    if(value.length>=maximum)return
    value+=alternate?alternative[index]:key.textContent
    paint()
   }
   keys.append(key)
  }
  node.querySelector('[data-cancel]').onclick=()=>dismiss()
  node.querySelector('[data-erase]').onclick=()=>{value=[...value].slice(0,-1).join('');paint()}
  if(!room){
   node.querySelector('[data-shift]').onclick=()=>{alternate=false;upper=!upper;letters()}
   node.querySelector('[data-symbols]').onclick=()=>{alternate=!alternate;letters()}
  }
  node.querySelector('[data-accept]').onclick=()=>{
   field.value=value
   field.dispatchEvent(new Event('input',{bubbles:true}))
   field.dispatchEvent(new Event('change',{bubbles:true}))
   dismiss()
  }
  editor={field,node}
  panel.hidden=close.hidden=true
  dialog.setAttribute('aria-labelledby','entryTitle')
  dialog.append(node);dialog.scrollTop=0
  letters()
  keys.querySelector('[data-pad-default]').focus()
  paint()
 }
 return {open,dismiss}
}
