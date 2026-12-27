import {preserve} from './calendar.mjs'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const base='https://fcgornica-minsk.pages.dev'
const read=async path=>{
 const r=await fetch(base+path,{redirect:'error',signal:AbortSignal.timeout(30000),cache:'no-store'})
 assert.equal(r.status,200,path)
 return r
}
const original=JSON.parse(await fs.readFile('site/club.json','utf8'))
const data=await (await read('/club.json')).json()
assert.ok(Date.parse(data.updated)>=Date.parse(original.updated),'Older snapshot')
assert.ok(Array.isArray(data.sports.results)&&Array.isArray(data.sports.fixtures)&&data.sports.table.rows.length&&data.report.report.title)
assert.ok(data.news.slides.length===3&&data.news.stories.length===3)
for(const [opponent,us,them] of [['МНК',0,4],['Динамит',1,3]]){
 const same=x=>x.kind==='phygital'&&x.date==='2026-11-15'&&x.opponent.replace(/^MNK$/i,'МНК')===opponent
 const prior=data.sports.results.find(same)
 data.sports.results=data.sports.results.filter(x=>!same(x))
 data.sports.results.push({...prior,date:'2026-11-15',opponent,us,them,kind:'phygital'})
}
preserve(data,original)
data.sports.results.sort((a,b)=>b.date.localeCompare(a.date))
data.assists=original.assists||{}
data.squad=original.squad
if((original.sports.table.stage||1)>(data.sports.table.stage||1)||!data.status.table||original.sports.table.date>=data.sports.table.date){
 data.sports.table=original.sports.table
 data.tableChecked=original.tableChecked
 data.status.table=false
}
data.sports.revision=Math.max(original.sports.revision||0,data.sports.revision||0)+1
const keep=new Set()
for(const x of [...data.news.stories,...data.news.slides]){
 const path=x.src
 assert.match(path,/^\/(?:press\/\d+-\d+|\d+)\.jpg$/)
 x.src='.'+path
 if(!path.startsWith('/press/'))continue
 keep.add(path.slice(7))
 const local='site'+path
 if(await fs.stat(local).catch(()=>null))continue
 const img=Buffer.from(await (await read(path)).arrayBuffer())
 assert.ok(img.length>500&&img.length<=4000000&&img[0]===255&&img[1]===216)
 await fs.writeFile(local,img)
}
for(const name of await fs.readdir('site/press')){
 if(/^\d+-\d+\.jpg$/.test(name)&&!keep.has(name))await fs.unlink('site/press/'+name)
}
await fs.writeFile('site/club.json',JSON.stringify(data))
console.log('Обновлено',data.updated)

