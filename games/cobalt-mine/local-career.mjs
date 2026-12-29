import {promoted} from './dispatch.js'
// Browser-only companion edition. Score, inventory and unlocks never leave this browser.
import {estate,trade,expedition,settle} from './estate.js'
import {replay,kits} from './sim.js'
const key='cobalt.depths.solo.1'
const blank=()=>({user:{name:'矿工',coins:0,level:0,tier:1,wins:0,best:0,raids:0,vault:Array(7).fill(0),pages:0},active:null,rush:[],mine:[]})
const fail=msg=>{throw Error(msg)}
export function localCareer(storage,seed=()=>crypto.getRandomValues(new Uint32Array(1))[0],now=Date.now){
 function transact(action,body={}){
  const record=JSON.parse(storage.getItem(key)||'null')||blank(),u=record.user
  u.name='矿工';u.estate=estate(u.estate)
  if(record.active&&now()-record.active.issued>=7200000)record.active=null
  const a=record.active
  const commit=response=>{storage.setItem(key,JSON.stringify(record));return response}
  if(action==='me')return {user:u,active:a}
  if(action==='board?mode=rush'||action==='board?mode=mine'){
   const rows=record[action.slice(11)].map(r=>({name:u.name,points:+r.points,seconds:+r.seconds,tier:+r.tier}))
   return {rows}
  }
  if(action==='finish'){
   if(!a||a.ticket!==body.ticket)fail('本局已结束，请刷新后返回营地')
   const r=body.abandon?{success:false}:replay(a,body.log)
   if(a.expedition&&!body.abandon)u.estate=settle(u.estate,r)
   if(r.success){
    r.refund=kits[a.kit].cost
    u.wins++;u.coins+=r.coins+r.refund;u.pages|=r.pages||0
    u.best=Math.max(u.best,r.score);u.tier=Math.max(u.tier,promoted(r))
    u.vault=u.vault.map((n,i)=>n+r.bag[i])
    const list=record[a.mode]
    list.push({points:r.score,seconds:r.seconds,tier:r.tier})
    list.sort((x,y)=>y.points-x.points||x.seconds-y.seconds)
    record[a.mode]=list.slice(0,10)
   }
   record.active=null
   return commit({result:r,user:u})
  }
  if(a)fail('已有未结束的探索，请刷新后继续')
  if(action==='market'){
   const r=trade(u,body)
   u.coins=r.coins;u.estate=r.estate
   return commit({user:u,message:r.message})
  }
  if(action==='upgrade'){
   const fee=80*(u.level+1)
   if(u.level>=6||u.coins<fee)fail('锻造等级已满或银币不足')
   u.coins-=fee;u.level++
   return commit({user:u})
  }
  if(action==='start'){
   const {mode,tier,kit='standard'}=body
   if(!['rush','mine'].includes(mode)||!Number.isInteger(tier)||tier<1||tier>u.tier||!Object.hasOwn(kits,kit))fail('矿层或配装不可用')
   if(u.coins<kits[kit].cost)fail('银币不足，请更换配装')
   u.coins-=kits[kit].cost;u.raids++
   const issued=now(),id=seed()
   record.active={seed:id,issued,mode,tier,kit,level:u.level,ticket:[issued,id,u.raids].join('-')}
   if(body.expedition===true)record.active.expedition=expedition(u.estate,u.raids-1,body.tide===1?2:body.voyage===1)
   return commit({...record.active,user:u})
  }
  fail('单人版仅支持本机存档')
 }
 return async (...args)=>globalThis.window?.navigator?.locks?.request
  ?navigator.locks.request(key,()=>transact(...args)):transact(...args)
}
