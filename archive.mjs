import fs from 'node:fs/promises'
import {setTimeout as pause} from 'node:timers/promises'

const startDate='2026-09-01'
const file='site/press/news.json'
const news=JSON.parse(await fs.readFile('site/club.json','utf8')).news
const saved=await fs.readFile(file,'utf8').then(JSON.parse).catch(e=>{
 if(e.code!=='ENOENT')throw e
 return {items:[],before:null}
})
const items=new Map(saved.items.map(item=>[item.id,item]))
const last=saved.items[0]?.id||0
function plain(html){
 return html.replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'')
 .replace(/&#(\d{1,6});/g,(_,n)=>String.fromCodePoint(+n)).replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/&amp;/g,'&')
 .replace(/[ \t\u00a0\u202f]+/g,' ').replace(/\s*ФК «Горница» Минск\s*$/i,'').trim()
}
async function page(before){
 const url='https://t.me/s/fcgornica'+(before?'?before='+before:'')
 const response=await fetch(url,{signal:AbortSignal.timeout(14000)})
 if(!response.ok)throw Error('Telegram HTTP '+response.status)
 const posts=(await response.text()).split('data-post="fcgornica/').slice(1)
 const ids=[]
 let reachedStart=false
 for(const post of posts){
  const id=parseInt(post,10)
  if(!id||before&&id>=before)continue
  ids.push(id)
  const time=Date.parse(post.match(/datetime="([^"]+)"/)?.[1])
  if(!Number.isFinite(time)||post.includes('class="tgme_widget_message_forwarded_from'))continue
  const body=plain(post.match(/message_text js-message_text[^>]*>(.*?)<\/div>/s)?.[1]||'')
  const title=body.replace(/(?:\s*(?:TikTok|Instagram|YouTube|Telegram|ВКонтакте))+\s*$/i,'').trim()
   .replace(/^[^\p{L}\d«"]+/u,'').split(/\n|(?<=[!?])\s/)[0].trim()
  if(!title||/^итоги (?:месяца|января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)/i.test(title))continue
  const date=new Date(time+10800000).toISOString().slice(0,10)
  if(date<startDate){reachedStart=true;continue}
  items.set(id,{id,date,title:title.length>105?title.slice(0,104).replace(/\s+\S*$/,'')+'…':title})
 }
 if(!ids.length){
  if(before&&before<=20)return 0
  throw Error('Нет публикаций на странице '+before)
 }
 return reachedStart?0:Math.min(...ids)
}
let before=saved.before
try{
 let cursor=await page(0)
 if(before===null)before=cursor
 else while(cursor>last&&last){
  await pause(500)
  cursor=await page(cursor)
 }
 const limit=Number(process.argv[2]||180)
 for(let i=0;before>1&&i<limit;i++){
  await pause(550)
  before=await page(before)
  if(i%20===0)console.log('Архив',items.size,before)
 }
}catch(e){console.warn(e.message)}
for(const {id,date,title} of news.stories)items.set(id,{id,date,title})
for(const [id,p] of items){
 if(p.date<startDate||/^(?:Channel created|ФК «Горница» Минск pinned )/i.test(p.title))items.delete(id)
 else if(/^https:\/\/vm\.tiktok\.com\//i.test(p.title))p.title=p.title.replace(/^\S+\s*/,'')||'Видео клуба в TikTok'
}
const archive={before,items:[...items.values()].sort((a,b)=>b.id-a.id)}
await fs.writeFile(file,JSON.stringify(archive))
console.log('Новостей',items.size,'до',before,archive.items.at(-1)?.date)

