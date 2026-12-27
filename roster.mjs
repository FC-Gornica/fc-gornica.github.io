import {corrected} from './club-match.mjs'
import fs from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {squadFromLeague} from './league-stats.mjs'
const data=JSON.parse(await fs.readFile('site/club.json','utf8'))
const browser=await chromium.launch({channel:'chrome',headless:true})
try{data.squad=corrected(await squadFromLeague(browser),data.squad)}finally{await browser.close()}
console.log('ALF:',data.squad.date,data.squad.players.length,'players,',data.squad.players.reduce((sum,p)=>sum+p[2],0),'goals,',data.squad.players.reduce((sum,p)=>sum+p[3],0),'minutes')
await fs.writeFile('site/club.json',JSON.stringify(data))

