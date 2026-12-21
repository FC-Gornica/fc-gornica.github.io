import fs from 'node:fs/promises'
import {setTimeout as wait} from 'node:timers/promises'
import {mergeCalendar,url} from './calendar.mjs'

const file='site/club.json'
const minute=60000
const clean=s=>s.replace(/^(ФК|FC)\s+/i,'').replace(/[«»"]/g,'').trim().toLowerCase()
export function matches(f,r){
 return r.kind==='alf'&&r.date===f.at.slice(0,10)&&clean(r.opponent)===clean(f.opponent)
}
export function target(s,now){
 return [...s.fixtures,...(s.awaiting||[])].filter(f=>{
  const age=now-Date.parse(f.at)
  return age>=-100*minute&&age<18*60*minute&&!s.results.some(r=>matches(f,r)&&r.url===url)
 }).sort((a,b)=>a.at.localeCompare(b.at))[0]
}
export function applyFinal(data,fixture,games,now){
 const updated=structuredClone(data)
 const verified=mergeCalendar(updated,games,now)
 const final=verified.confirmed.find(r=>matches(fixture,r))
 if(!final||Date.parse(fixture.at)>now)return
 if(data.sports.results.some(r=>matches(fixture,r)&&r.url===url&&r.us===final.us&&r.them===final.them))return
 updated.sports.lastFinal={...final,at:fixture.at}
 updated.sports.awaiting=(updated.sports.awaiting||[]).filter(f=>!matches(f,final))
 return updated
}
async function output(key,value){
 if(process.env.GITHUB_OUTPUT)await fs.appendFile(process.env.GITHUB_OUTPUT,key+'='+value+'\n')
}
async function main(mode){
 const data=JSON.parse(await fs.readFile(file,'utf8'))
 if(mode==='publish'){
  const {fixture,games}=JSON.parse(process.env.VERIFIED_GAMES)
  const updated=applyFinal(data,fixture,games,Date.now())
  if(!updated)return
  await fs.writeFile(file,JSON.stringify(updated))
  await output('changed','yes')
  console.log('Final score:',updated.sports.lastFinal)
  return
 }
 const fixture=target(data.sports,Date.now())
 if(mode==='plan'){
  if(fixture||process.env.GITHUB_EVENT_NAME==='workflow_dispatch')await output('check','yes')
  console.log('Monitoring:',fixture?.at||'outside match window')
  return
 }
 if(!fixture&&mode!=='probe')return
 const kickoff=fixture?Date.parse(fixture.at):Date.now()
 if(mode!=='probe')await wait(Math.max(0,kickoff+30*minute-Date.now()))
 const {chromium}=await import('playwright-core')
 const {readGames}=await import('./read-games.mjs')
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const context=await browser.newContext({timezoneId:'Europe/Minsk'})
  await context.route('**/*',route=>['image','media','font'].includes(route.request().resourceType())?route.abort():route.continue())
  const stop=Math.min(kickoff+200*minute,Date.now()+175*minute)
  let failures=0
  do{
   const start=Date.now()
   const page=await context.newPage()
   try{
    const games=await readGames(page)
    const now=Date.now()
    const preview=structuredClone(data)
    const result=mergeCalendar(preview,games,now)
    failures=0
    if(mode==='probe'){
     console.log('ALF check:',JSON.stringify(result))
     return
    }
    if(applyFinal(data,fixture,games,now)){
     await output('verified',JSON.stringify({fixture,games}))
     console.log('Final confirmed',fixture.at,fixture.opponent)
     return
    }
    if(result.scheduled.some(m=>clean(m.opponent)===clean(fixture.opponent)&&m.at!==fixture.at))return
   }catch(e){
    console.warn(e.message.slice(0,220))
    if(mode==='probe'||++failures>=5)throw e
   }finally{await page.close()}
   if(Date.now()>=stop)break
   await wait(Math.max(1000,start+minute*Math.max(1,failures)-Date.now()))
  }while(Date.now()<stop)
 }finally{await browser.close()}
}
if(process.argv[2]&&['plan','watch','probe','publish'].includes(process.argv[2]))await main(process.argv[2])

