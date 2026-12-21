import fs from 'node:fs/promises'
import { chromium } from 'playwright-core'
import {readTable} from './league-stats.mjs'
const file='site/club.json'
const data=JSON.parse(await fs.readFile(file,'utf8'))
const previous=data.sports.table
const browser=await chromium.launch({channel:'chrome',headless:true})
let table
try{table=await readTable(browser,previous)}finally{await browser.close()}
data.sports.table=table
data.status.table=true
data.sports.league=true
data.sports.revision=(data.sports.revision||0)+1
data.tableChecked=new Date().toISOString()
await fs.writeFile(file,JSON.stringify(data))
console.log('ALF standings',JSON.stringify(table))
