import assert from 'node:assert/strict'
const clean=s=>s.replace(/^(ФК|FC)\s+[«"](.+)[»"]$/i,'$2').trim()
export function parseGroup(heading,matrix,previous){
 const match=heading.trim().match(/Лига\s+(\d+)\s*[·\-–]\s*Группа\s+([a-zа-яё\d]+)$/i)
 assert.ok(match,'Missing league group')
 const group='2-й этап · Лига '+match[1]+' · Группа '+match[2].toUpperCase()
 const [header,...body]=matrix
 assert.ok(header[1]?.toLowerCase()==='команда'&&header[2]==='И'&&header[3]==='В'&&header.at(-1)==='О')
 const rows=body.map((cells,i)=>{
  assert.equal(cells.length,header.length)
  assert.ok(cells[0].replace(/\.$/,'')===String(i+1)||(i>0&&/^[-–—]$/.test(cells[0])))
  const values=[cells[2],cells[3],cells.at(-1)]
  assert.ok(values.every(v=>/^\d+$/.test(v)))
  const [played,wins,points]=values.map(Number)
  assert.ok(wins<=played&&points<=3*played)
  return [clean(cells[1]),played,wins,points]
 })
 assert.ok(rows.length>=2&&new Set(rows.map(r=>r[0])).size===rows.length)
 const club=rows.find(r=>r[0]==='Горница')
 assert.ok(club)
 if(previous.group===group){
  assert.equal(rows.length,previous.rows.length)
  assert.ok(club[1]>=previous.rows.find(r=>r[0]==='Горница')[1])
 }else if(previous.stage===2)throw Error('Different second-stage group')
 return {stage:2,group,rows,places:body.map(r=>r[0].replace(/^[-–—]$/,"—"))}
}
export async function readTable(browser,previous,fast=false){
 for(const func of ['showResultsRank','showPlan&mode=1']){
  const url='https://www.alfoot.net/tournaments/?func='+func+'&p=244'
  const page=await browser.newPage()
  try{
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000})
   await page.locator('table').filter({hasText:/Горница/i}).first().waitFor({state:'attached',timeout:18000})
   const matrices=await page.evaluate(()=>{
    const text=document.body.innerText
    return Array.from(document.querySelectorAll('table')).filter(t=>/Горница/i.test(t.innerText))
     .map(t=>[text.split(t.innerText)[0].slice(-150),Array.from(t.rows,r=>Array.from(r.cells,c=>c.innerText.trim().replace(/\s+/g,' ')).filter(Boolean))])
   })
   for(const [heading,matrix] of matrices){
    try{
     const table={...parseGroup(heading,matrix,previous),url,date:new Date(Date.now()+10800000).toISOString().slice(0,10)}
     if(!fast||process.env.PROBE==='true')console.log('ALF standings',JSON.stringify(table))
     return table
    }catch(e){console.warn('Invalid group:',e.message)}
   }
  }catch(e){console.warn('ALF request:',e.message.slice(0,250))}
  finally{await page.close()}
 }
 throw Error('Не удалось подтвердить таблицу АЛФ. Сохранены предыдущие данные.')
}

export async function squadFromLeague(browser){
 const page=await browser.newPage()
 try{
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
  if(process.env.PROBE==='true'){
   console.log('ALF roster',JSON.stringify(data))
   console.log('ALF sections',await page.evaluate(()=>JSON.stringify([document.body.innerText.match(/.{0,30}(?:этап|заявке|голов|игроков).{0,55}/gi),Array.from(document.querySelectorAll('table caption'),e=>e.innerText)])))
  }
  const {count,goals,players}=data
  if(!count||count!==players.length||count>100||players.reduce((s,p)=>s+p[2],0)!==goals||
    players.some(([n])=>!/^[-\p{L}’' ]{3,70}$/u.test(n))||new Set(players.map(p=>p[0])).size!==count)throw Error('Incomplete squad')
  return {date:new Date(Date.now()+10800000).toISOString().slice(0,10),players}
 }finally{await page.close()}
}
