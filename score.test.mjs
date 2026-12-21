import assert from 'node:assert/strict'
import {target,applyFinal} from './score.mjs'
import {url,mergeCalendar} from './calendar.mjs'
const fixture={opponent:'Минск',at:'2026-12-22T22:15:00+03:00',url}
const digital={date:'2026-11-15',opponent:'МНК',kind:'phygital',us:0,them:4}
const start=Date.parse(fixture.at)
const data={sports:{fixtures:[fixture],results:[digital],revision:10,table:{rows:[['Горница',0]]}},status:{}}
const game={date:'22 декабря 2026',home:'Минск',away:'ФК «Горница»',score:'1 : 2',time:'22:15',venue:'Манеж',status:'Отчёт',final:true}
assert.equal(target(data.sports,start-86400000),undefined)
assert.equal(target(data.sports,start-3600000),fixture)
assert.equal(applyFinal(data,fixture,[game],start-1),undefined)
const prior={...game,date:'10 декабря 2026',away:'Горница',home:'Маяк'}
const now=start+3600000
assert.equal(applyFinal(data,fixture,[prior,{...game,final:false}],now),undefined)
assert.equal(applyFinal(data,fixture,[prior,{...game,status:'Отменён'}],now),undefined)
const next=applyFinal(data,fixture,[prior,game],now)
assert.equal(next.sports.results[0].us,2)
assert.equal(next.sports.results[0].them,1)
assert.equal(next.sports.results.at(-1),next.sports.results.find(r=>r.kind==='phygital'))
assert.equal(next.sports.revision,11)
assert.equal(target(next.sports,now),undefined)
assert.equal(applyFinal(next,fixture,[prior,game],now),undefined)
const late=structuredClone(data)
mergeCalendar(late,[prior,{...game,score:'- : -',final:false}],now)
assert.deepEqual(target(late.sports,now),fixture)
assert.equal(applyFinal(late,fixture,[prior,{...game,score:'0 : 0'}],now+7200000).sports.results[0].us,0)
console.log('Final score checks passed')

