import assert from 'node:assert/strict'
export const url='https://www.alfoot.net/tournaments/?func=showPlan&mode=1&p=244'
const months='января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ')
const clean=s=>s.replace(/^(ФК|FC)\s+/i,'').replace(/[«»"]/g,'').trim()
const key=m=>[m.date||m.at.slice(0,10),clean(m.opponent).toLowerCase()].join('|')
const day=now=>new Date(now+10800000).toISOString().slice(0,10)
export function preserve(data,original,now=Date.now()){
 const s=data.sports, old=original.sports
 const results=new Map(s.results.filter(m=>m.kind==='alf').map(m=>[key(m),m]))
 for(const m of old.results)if(m.kind==='alf'&&(!results.has(key(m))||m.url===url))results.set(key(m),m)
 s.results=[...s.results.filter(m=>m.kind!=='alf'),...results.values()]
 const known=old.fixtures.filter(m=>m.url===url&&Date.parse(m.at)>now&&!results.has(key(m)))
 s.fixtures=[...known,...s.fixtures.filter(m=>Date.parse(m.at)>now&&!results.has(key(m))&&!known.some(x=>x.opponent===m.opponent||x.at===m.at))]
 s.awaiting=[...(old.awaiting||[]),...old.fixtures].filter(m=>Date.parse(m.at)<=now&&now-Date.parse(m.at)<18*3600000&&results.get(key(m))?.url!==url)
 if(old.lastFinal)s.lastFinal=old.lastFinal
 data.matchesChecked=original.matchesChecked
 data.status.matches=false
}
export function mergeCalendar(data,games,now=Date.now()){
 const s=data.sports
 const past=new Map(s.results.filter(m=>m.kind==='alf').map(m=>[key(m),m]))
 const results=new Map(),future=new Map(),pending=new Set()
 const previous=s.fixtures
 const removed=new Set()
 for(const game of games){
  const home=clean(game.home)==='Горница'
  if(home===(clean(game.away)==='Горница'))continue
  const opponent=clean(home?game.away:game.home)
  assert.ok(opponent&&opponent.length<=90,'Missing opponent')
  const d=game.date.toLowerCase().match(/(\d{1,2})\s+([а-я]+)\s+(20\d\d)/)
  assert.ok(d&&months.includes(d[2]),'Invalid match date: '+game.date)
  const date=d[3]+'-'+String(months.indexOf(d[2])+1).padStart(2,'0')+'-'+d[1].padStart(2,'0')
  assert.equal(new Date(date).toISOString().slice(0,10),date)
  const id=key({date,opponent})
  if(/отмен[её]н|перенес[её]н|отложен|перенос|cancelled|postponed/i.test(game.status)){
   removed.add(id)
   continue
  }
  const score=game.score.match(/^(\d{1,2})\s*[:–-]\s*(\d{1,2})$/)
  if(score&&game.final&&date<=day(now)){
   const m={date,opponent,kind:'alf',us:+score[home?1:2],them:+score[home?2:1],url}
   results.set(id,m)
   past.set(id,m)
  }else if(!score&&date>=day(now)){
   const time=game.time.match(/(?:[01]\d|2[0-3]):[0-5]\d/)?.[0]
   if(!time){pending.add(id);continue}
   const at=date+'T'+time+':00+03:00'
   if(Date.parse(at)<=now)continue
   const old=previous.find(m=>key(m)===id)
   const venue=game.venue||old?.venue||'Место уточняется'
   future.set(id,{at,opponent,home,venue,url})
  }
 }
 const played=s.table.rows.find(r=>r[0]==='Горница')?.[1]||0
 assert.ok(results.size>=played&&results.size+future.size+removed.size+pending.size>0,'Incomplete calendar: '+results.size+' confirmed, '+played+' played')
 const extra=previous.filter(m=>m.url!==url&&Date.parse(m.at)>now&&!removed.has(key(m))&&!pending.has(key(m))&&!past.has(key(m))&&
   ![...future.values()].some(f=>f.at===m.at||clean(m.opponent)===f.opponent))
 s.fixtures=[...future.values(),...extra].sort((a,b)=>a.at.localeCompare(b.at))
 s.results=[...past.values(),...s.results.filter(m=>m.kind!=='alf')].sort((a,b)=>b.date.localeCompare(a.date))
 s.awaiting=[...(s.awaiting||[]),...previous].filter(m=>Date.parse(m.at)<=now&&now-Date.parse(m.at)<18*3600000&&!results.has(key(m))&&!removed.has(key(m)))
 s.revision=(s.revision||0)+1
 data.matchesChecked=new Date(now).toISOString()
 data.status.matches=true
 return {confirmed:[...results.values()],scheduled:[...future.values()]}
}

