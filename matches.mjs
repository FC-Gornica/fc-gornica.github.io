import fs from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {url,mergeCalendar} from './calendar.mjs'
const file='site/club.json'
const data=JSON.parse(await fs.readFile(file,'utf8'))
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 for(let attempt=1;attempt<=2;attempt++){
  const page=await browser.newPage({timezoneId:'Europe/Minsk'})
  try{
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000})
   await page.locator('article.alfcal-game').filter({hasText:/Горница/i}).first().waitFor({state:'attached',timeout:20000})
   const games=await page.evaluate(()=>{
    const text=el=>(el?.innerText||'').trim().replace(/\s+/g,' ')
    const games=[]
    for(const day of document.querySelectorAll('section.alfcal-day')){
     const date=text(day).slice(0,75)
     for(const g of day.querySelectorAll('article.alfcal-game')){
      const line=text(g)
      if(!/Горница/i.test(line))continue
      const home=text(g.querySelector('.alfcal-team--home'))
      const away=text(g.querySelector('.alfcal-team--away'))
      const score=line.slice(line.indexOf(home)+home.length,line.lastIndexOf(away)).trim()
      const time=line.slice(0,line.indexOf(home)).match(/\d\d:\d\d/)?.[0]||''
      const venue=line.slice(line.lastIndexOf(away)+away.length).replace(/Отч[её]т.*$/i,'').trim()
      const final=g.classList.contains('alfcal-game--has-report')||/Отч[её]т|заверш[её]н/i.test(line)
      games.push({date,home,away,score,time,venue,final,status:g.className+' '+line})
     }
    }
    return games
   })
   console.log('ALF calendar source',JSON.stringify(games).slice(0,2500))
   const verified=mergeCalendar(data,games)
   console.log('ALF verified',JSON.stringify(verified))
   await fs.writeFile(file,JSON.stringify(data))
   break
  }catch(e){
   console.warn('Calendar attempt',attempt,e.message.slice(0,220))
   if(attempt===2)throw e
  }finally{await page.close()}
 }
}finally{await browser.close()}
