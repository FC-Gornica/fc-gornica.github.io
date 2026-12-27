import {corrected} from './club-match.mjs'
import {checkTelegram} from './assists.mjs'
import fs from 'node:fs/promises'
import {setTimeout as wait} from 'node:timers/promises'

const minute=60000
const file='site/club.json'
export function kickoff(s,now){
 return [...s.fixtures,...(s.awaiting||[]),s.lastFinal]
  .map(f=>Date.parse(f?.at))
  .filter(t=>now-t>=-100*minute&&now-t<18*60*minute)
  .sort((a,b)=>b-a)[0]
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const played=table=>table.rows.find(r=>r[0]==='Горница')[1]
export function changes(data,table,squad){
 const patch={}
 if(table&&!same(data.sports.table.rows,table.rows)&&played(table)>=played(data.sports.table)){
  patch.table={before:data.sports.table.rows,value:table}
 }
 if(squad&&(!same(data.squad.players,squad.players)||!same(data.squad.leagueAt17,squad.leagueAt17))){
  patch.squad={before:data.squad.players,value:squad}
 }
 return patch
}
export function apply(data,patch){
 let changed=false
 if(patch.table&&same(data.sports.table.rows,patch.table.before)){
  data.sports.table=patch.table.value
  data.sports.league=true
  data.status.table=true
  data.tableChecked=new Date().toISOString()
  changed=true
 }
 if(patch.squad&&same(data.squad.players,patch.squad.before)){
  data.squad=patch.squad.value
  changed=true
 }
 if(patch.assists&&same(data.assists||{},patch.assists.before)){
  const valid=Object.entries(patch.assists.value).every(([key,v])=>
   same(data.assists?.[key],v)||data.sports.results.some(r=>r.kind==='alf'&&r.date+'|'+r.opponent===key&&
    v.entries.every(([name])=>data.squad.players.some(p=>p[0]===name))&&v.entries.reduce((n,[,a])=>n+a,0)<=r.us))
  if(valid){data.assists=patch.assists.value;changed=true}
 }
 if(changed)data.sports.revision=(data.sports.revision||0)+1
 return changed
}
async function out(key,value){
 if(process.env.GITHUB_OUTPUT)await fs.appendFile(process.env.GITHUB_OUTPUT,key+'='+value+'\n')
}
async function main(mode){
 const data=JSON.parse(await fs.readFile(file,'utf8'))
 const start=kickoff(data.sports,Date.now())
 if(mode==='publish'){
  if(apply(data,JSON.parse(process.env.STATS_PATCH))){
   await fs.writeFile(file,JSON.stringify(data))
   await out('changed','yes')
  }
  if(start&&Date.now()<start+200*minute)await out('resume','yes')
  return
 }
 const probe=process.env.PROBE==='true'
 if(mode==='plan'){
  if(start||probe)await out('check','yes')
  console.log('ALF stats:',start?new Date(start).toISOString():'outside match window')
  return
 }
 if(!probe&&!start)return
 if(!probe)await wait(Math.max(0,start+30*minute-Date.now()))
 const {chromium}=await import('playwright-core')
 const {readTable,squadFromLeague}=await import('./league-stats.mjs')
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  if(probe){
   for(const func of ['showPlan&mode=1','showResultsRank']){
    const page=await browser.newPage()
    try{
     await page.goto('https://www.alfoot.net/tournaments/?func='+func+'&p=244',{waitUntil:'domcontentloaded',timeout:30000})
     await page.locator('table').filter({hasText:/Горница/i}).first().waitFor({timeout:15000}).catch(()=>{})
     console.log('ALF page',func,await page.title(),(await page.locator('body').innerText()).slice(0,180))
     console.log('ALF groups',JSON.stringify(await page.evaluate(()=>Array.from(document.querySelectorAll('table')).filter(t=>/Горница/i.test(t.innerText)).map(t=>[document.body.innerText.split(t.innerText)[0].slice(-150),Array.from(t.rows,r=>Array.from(r.cells,c=>c.innerText.trim()).filter(Boolean))]))).slice(0,6000))
    }catch(e){console.warn(e.message.slice(0,180))}finally{await page.close()}
   }
  }
  let errors=0
  do{
   const now=Date.now()
   const telegram=async()=>{
    // Score publication can happen while this job is still running.
    let sports=data.sports
    if(!probe&&Date.parse(sports.lastFinal?.at)!==start){
     const r=await fetch('https://fc-gornica.github.io/club.json?assists='+now,{signal:AbortSignal.timeout(12000)})
     if(!r.ok)throw Error('Score lookup HTTP '+r.status)
     sports=(await r.json()).sports
     if(Date.parse(sports.lastFinal?.at)!==start)return data.assists||{}
    }
    return checkTelegram({...data,sports},2)
   }
   const [rank,roster,tg]=await Promise.allSettled([readTable(browser,data.sports.table,true),squadFromLeague(browser).then(raw=>corrected(raw,data.squad)),telegram()])
   for(const r of [rank,roster,tg])if(r.status==='rejected')console.warn(String(r.reason).slice(0,200))
   const table=rank.value,squad=roster.value
   const patch=changes(data,table,squad)
   if(tg.value&&!same(data.assists||{},tg.value))patch.assists={before:data.assists||{},value:tg.value}
   console.log('ALF stats:',table?.rows.find(r=>r[0]==='Горница'),squad?.players.length,'players',squad?.players.reduce((s,p)=>s+p[2],0),'goals',squad?.players.reduce((s,p)=>s+p[3],0),'minutes. Changes:',Object.keys(patch))
   if(probe){
    if(!table||!squad||!tg.value)throw Error('Incomplete ALF probe')
    return
   }
   if(Object.keys(patch).length){
    await out('patch',JSON.stringify(patch))
    return
   }
   errors=table&&squad&&tg.value?0:errors+1
   if(errors>=5)throw Error('ALF temporarily unavailable')
   if(Date.now()>=start+200*minute){
    if(errors)throw Error('Incomplete ALF check')
    return
   }
   await wait(Math.max(1000,now+minute-Date.now()))
  }while(Date.now()<start+200*minute)
 }finally{await browser.close()}
}
if(['plan','watch','publish'].includes(process.argv[2]))await main(process.argv[2])
