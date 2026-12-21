import assert from 'node:assert/strict'
export async function readTable(browser,previous,fast=false){
const urls=['https://www.alfoot.net/tournaments/?func=showResultsRank&p=244','https://www.alfoot.net/tournaments/?func=showPlan&mode=1&p=244']

const clean=s=>s.replace(/^(ФК|FC)\s+/i,'').replace(/[«»"]/g,'').trim()
function parse(matrix){
 const rows=[]
 for(const cells of matrix){
  const pos=cells.findIndex(v=>/^\d+\.?$/.test(v))
  if(pos<0||pos>1||parseInt(cells[pos])!==rows.length+1)continue
  const name=clean(cells[pos+1]||'')
  const nums=cells.slice(pos+2)
  if(!name||!/[а-яёa-z]/i.test(name)||nums.length<3)continue
  const values=[nums[0],nums[1],nums.at(-1)]
  if(!values.every(v=>/^\d+$/.test(v)))continue
  const [played,wins,points]=values.map(Number)
  assert.ok(wins<=played&&points<=3*played)
  rows.push([name,played,wins,points])
 }
 assert.equal(rows.length,previous.rows.length)
 for(const [name] of previous.rows)assert.equal(rows.filter(r=>r[0]===name).length,1)
 return rows
}
let table
 for(const url of (fast?[urls[0]]:[...urls,urls[0]])){
  const page=await browser.newPage()
  try{
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000})
   await page.locator('table').filter({hasText:/Горница/i}).first().waitFor({state:'attached',timeout:18000})
   const matrices=await page.evaluate(()=>Array.from(document.querySelectorAll('table'))
    .filter(t=>/Горница/i.test(t.innerText)&&/Маланка/i.test(t.innerText))
    .map(t=>Array.from(t.rows,r=>Array.from(r.cells,c=>c.innerText.trim().replace(/\s+/g,' ')).filter(Boolean))))
   if(!fast)console.log('ALF source',url,JSON.stringify(matrices).slice(0,1200))
   for(const matrix of matrices){
    try{
     const rows=parse(matrix)
     table={group:previous.group,url,date:new Date(Date.now()+10800000).toISOString().slice(0,10),rows}
     break
    }catch(e){console.warn('Invalid group:',e.message)}
   }
   if(table)break
  }catch(e){console.warn('ALF request:',e.message.slice(0,250))}
  finally{await page.close()}
 }

if(!table)throw Error('Не удалось подтвердить таблицу АЛФ. Сохранены предыдущие данные.')
return table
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
  const {count,goals,players}=data
  if(!count||count!==players.length||count>100||players.reduce((s,p)=>s+p[2],0)!==goals||
    players.some(([n])=>!/^[-\p{L}’' ]{3,70}$/u.test(n))||new Set(players.map(p=>p[0])).size!==count)throw Error('Incomplete squad')
  return {date:new Date(Date.now()+10800000).toISOString().slice(0,10),players}
 }finally{await page.close()}
}
