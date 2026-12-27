import fs from 'node:fs/promises'
import {url} from './calendar.mjs'

const first='2026-12-21' // Earlier assists are included in the club's initial totals.
const normal=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[«»"“”]/g,'').trim().replace(/\s+/g,' ')
const day=86400000
export function posts(html){
 const items=[]
 for(const part of html.split('data-post="fcgornica/').slice(1)){
  const id=parseInt(part,10)
  const time=Date.parse(part.match(/datetime="([^"]+)"/)?.[1])
  if(!id||!Number.isFinite(time))continue
  const body=part.includes('class="tgme_widget_message_forwarded_from')?'':part.match(/message_text js-message_text[^>]*>(.*?)<\/div>/s)?.[1]||''
  const text=body.replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'')
   .replace(/&#(\d{1,6});/g,(_,n)=>String.fromCodePoint(+n)).replace(/&nbsp;/g,' ').replace(/&mdash;/g,'—').replace(/&ndash;/g,'–').replace(/&amp;/g,'&')
  items.push({id,date:new Date(time+10800000).toISOString().slice(0,10),text})
 }
 return items
}
function parse(text,players){
 const lines=text.split(/\r?\n/).map(s=>s.match(/^[^\p{L}\d]*(?:голевые\s+)?передачи\s*[:—–-]\s*(.+)$/iu)).filter(Boolean)
 if(lines.length!==1)return
 const value=normal(lines[0][1]).replace(/[.!]+$/,'')
 if(/^(нет|0|без передач|—)$/.test(value))return []
 const names=new Map()
 for(const part of value.split(/[,;]/)){
  const [,who,count]=part.trim().match(/^(.+?)(?:\s*\((\d{1,2})\))?$/)||[]
  if(!who||count==='0')return
  const found=players.map(p=>p[0]).filter(n=>{
   const [surname,...given]=normal(n).split(' ')
   return normal(n)===who||[...given,surname].join(' ')===who
  })
  if(found.length!==1||!Number(count||1))return
  names.set(found[0],(names.get(found[0])||0)+Number(count||1))
 }
 return [...names].sort(([a],[b])=>a.localeCompare(b,'ru'))
}
export function collect(data,items){
 const ledger={...data.assists}
 for(const {date,text,id} of [...items].sort((a,b)=>a.id-b.id)){
  if(date<first||/фиджитал|phygital|\bUFL\b/i.test(text))continue
  const entries=parse(text,data.squad.players)
  if(!entries)continue
  const nearby=data.sports.results.filter(r=>r.date>=first&&[0,day].includes(Date.parse(date)-Date.parse(r.date)))
  const alf=nearby.filter(r=>r.kind==='alf'&&r.url===url)
  const body=normal(text)
  const scores=[...body.matchAll(/(?:^|[^\d])(\d{1,2})\s*:\s*(\d{1,2})(?!\d)/g)]
  const named=nearby.filter(r=>body.split('передачи')[0].split('фк горница минск')[0].includes(normal(r.opponent)))
  const options=alf.filter(r=>{
   if(named.length&&!named.includes(r))return false
   if(nearby.some(m=>m.kind!=='alf')&&!named.includes(r)&&!body.includes('алф'))return false
   return !scores.length||scores.some(([,a,b])=>(+a===r.us&&+b===r.them)||(+b===r.us&&+a===r.them))
  })
  if(options.length!==1)continue
  const match=options[0],key=match.date+'|'+match.opponent
  if(ledger[key]?.manual)continue
  if(entries.reduce((s,[,n])=>s+n,0)>match.us||ledger[key]?.id>id)continue
  if(Object.entries(ledger).some(([k,v])=>v.id===id&&k!==key))continue
  ledger[key]={id,entries}
 }
 return ledger
}
export async function checkTelegram(data,limit=1){
 const items=[]
 let before=0
 for(let i=0;i<limit;i++){
  const r=await fetch('https://t.me/s/fcgornica'+(before?'?before='+before:''),{signal:AbortSignal.timeout(14000)})
  if(!r.ok)throw Error('Telegram HTTP '+r.status)
  const batch=posts(await r.text())
  if(!batch.length)throw Error('Empty Telegram page')
  items.push(...batch)
  before=Math.min(...batch.map(p=>p.id))
  if(batch.some(p=>p.date<first||Date.now()-Date.parse(p.date)>8*day))break
 }
 console.log('Telegram checked:',items.length,'posts')
 return collect(data,items)
}
if(process.argv[2]==='daily'){
 const file='site/club.json'
 const data=JSON.parse(await fs.readFile(file,'utf8'))
 data.assists=await checkTelegram(data,5)
 await fs.writeFile(file,JSON.stringify(data))
}
