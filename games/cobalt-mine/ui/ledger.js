import {species} from '../bestiary.js'
import {FLOORS} from '../floors.js'
import {villageWardens} from '../wardens.js'
import {keepsakes} from '../keepsakes.js'
import {pixelMarkup} from './pixels.js'
export function ledger(e,floor){
 const has=i=>!!(e.crowns&(1<<(i-1)))
 const [boss,move,counter]=villageWardens[floor-1], [seal,effect,lore,tint,icon]=keepsakes[floor]
 const speciesList=floor===1?
  [['钻芒卫兵','保持连击，挥斩可以打断追击。'],['凿岩射手','横向移动，或用掩体挡住弩矢。'],['癫狂矿工','等红圈蓄满，向身侧翻滚。']]:
  species.slice(1+(floor-2)*3,4+(floor-2)*3)
 const buttons=FLOORS.map(({name},idx)=>{
   const id=idx+1,wearing=e.seal===id
   const status=wearing?'佩戴中':has(id)?'已带回':'未收集'
   return '<button data-floor="'+id+'" class="'+(floor===id?'on':'')+'" aria-pressed="'+(floor===id)+'">'+
    pixelMarkup(keepsakes[id][4])+'<span>'+id+'F　'+name+'<i>'+status+'</i></span></button>'
 }).join('')
 const creatures=speciesList.map(([name,desc],n)=>{
   const found=floor===1||e.sightings&(1<<((floor-2)*3+n))
   return '<p class="ledgerRow"><b style="color:'+(found?tint:'#afc0cd')+'">'+(found&&floor>1?'★ ':'')+name+'</b>　'+desc+'</p>'
 }).join('')
 return '<section id="ledger" style="--dye:'+tint+'"><div class="shelf">'+buttons+'</div>'+
  '<div class="ledgerPage"><small>0'+floor+'　/　'+FLOORS[floor-1].name+'</small><h2>'+boss+'</h2><p><b>'+move+'</b>　'+counter+'</p>'+
  '<article>'+pixelMarkup(icon)+'<div><b>'+seal+'</b><p>'+effect+'</p></div></article>'+
  '<p class="diary">'+(has(floor)?lore:'击败'+boss+'后，从任意楼层安全撤离，带回信物并解开这段记忆。')+'</p>'+
  '<h3>本层守卫'+(floor>1?'　·　带回击杀记录点亮星标':'')+'</h3>'+creatures+
  '<div class="camp-actions"><button id="ledgerBack">返回集市</button>'+
  '<button class="primary" id="useSeal" '+(has(floor)?'':'disabled')+'>'+(has(floor)?e.seal===floor?'卸下信物':'佩戴信物':'尚未带回')+'</button></div></div></section>'
}
