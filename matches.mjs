import {readGames} from './read-games.mjs'
import fs from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {mergeCalendar} from './calendar.mjs'
const file='site/club.json'
const data=JSON.parse(await fs.readFile(file,'utf8'))
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 for(let attempt=1;attempt<=2;attempt++){
  const page=await browser.newPage({timezoneId:'Europe/Minsk'})
  try{
   const games=await readGames(page)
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
