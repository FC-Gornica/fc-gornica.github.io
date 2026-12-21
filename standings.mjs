import fs from 'node:fs/promises'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const file='site/club.json'
const data=JSON.parse(await fs.readFile(file,'utf8'))
const previous=data.sports.table
const urls=['https://www.alfoot.net/tournaments/?func=showResultsRank&p=244','https://www.alfoot.net/tournaments/?func=showPlan&mode=1&p=244']
const browser=await chromium.launch({channel:'chrome',headless:true})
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
try{
 for(const url of [...urls,urls[0]]){
  const page=await browser.newPage()
  try{
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000})
   await page.locator('table').filter({hasText:/Горница/i}).first().waitFor({state:'attached',timeout:18000})
   const matrices=await page.evaluate(()=>Array.from(document.querySelectorAll('table'))
    .filter(t=>/Горница/i.test(t.innerText)&&/Маланка/i.test(t.innerText))
    .map(t=>Array.from(t.rows,r=>Array.from(r.cells,c=>c.innerText.trim().replace(/\s+/g,' ')).filter(Boolean))))
   console.log('ALF source',url,JSON.stringify(matrices).slice(0,1200))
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
}finally{await browser.close()}
if(!table)throw Error('Не удалось подтвердить таблицу АЛФ. Сохранены предыдущие данные.')
data.sports.table=table
data.status.table=true
data.sports.league=true
data.sports.revision=(data.sports.revision||0)+1
data.tableChecked=new Date().toISOString()
await fs.writeFile(file,JSON.stringify(data))
console.log('ALF standings',JSON.stringify(table))
