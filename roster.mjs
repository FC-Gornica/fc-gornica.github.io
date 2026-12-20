import fs from 'node:fs/promises'
import {chromium} from 'playwright-core'
async function squadFromLeague(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage()
  await page.goto('https://www.alfoot.net/tournaments.html?func=showPlayers&p=244&ttid=6555',{waitUntil:'domcontentloaded',timeout:30000})
  await page.waitForSelector('table caption',{state:'attached',timeout:25000})
  const data=await page.evaluate(()=>{
   const text=document.body.innerText
   if(!/Горница/.test(text))throw Error('wrong team')
   const count=Number(text.match(/В заявке сейчас\s+(\d+)/i)?.[1])
   const goals=Number(text.match(/(\d+)\s+Забитых голов/i)?.[1])
   const players=[]
   for(const table of document.querySelectorAll('table')){
    const title=table.caption?.innerText||''
    const role=/Вратари/i.test(title)?'gk':/Полевые/i.test(title)?'field':null
    if(!role)continue
    const header=Array.from(table.rows).find(r=>r.cells[2]?.innerText.trim()==='Голы')
    const minutesIndex=header?Array.from(header.cells).findIndex(c=>c.innerText.trim()==='Минуты'):-1
    if(minutesIndex<0)throw Error('Missing minutes column')
    for(const row of table.rows){
     const score=row.cells[2]?.innerText.trim()
     if(!/^\d+$/.test(score))continue
     const raw=row.cells[1].innerText.trim().split('\n')[0].trim()
     const name=raw.replace(/\s+[А-ЯЁа-яё-]+(?:вич|ич)$/u,'').trim()
     const minutes=row.cells[minutesIndex]?.innerText.trim()
     if(!/^\d+$/.test(minutes))throw Error('Invalid minutes')
     players.push([name,role,Number(score),Number(minutes)])
    }
   }
   return {count,goals,players}
  })
  const {count,goals,players}=data
  if(!count||count!==players.length||count>100||players.reduce((s,p)=>s+p[2],0)!==goals||
    players.some(([n])=>!/^[-\p{L}’' ]{3,70}$/u.test(n))||new Set(players.map(p=>p[0])).size!==count)throw Error('Incomplete squad')
  return {date:new Date(Date.now()+10800000).toISOString().slice(0,10),players}
 }finally{await browser.close()}
}

const data=JSON.parse(await fs.readFile('site/club.json','utf8'))
data.squad=await squadFromLeague()
console.log('ALF:',data.squad.date,data.squad.players.length,'players,',data.squad.players.reduce((sum,p)=>sum+p[2],0),'goals,',data.squad.players.reduce((sum,p)=>sum+p[3],0),'minutes')
await fs.writeFile('site/club.json',JSON.stringify(data))

