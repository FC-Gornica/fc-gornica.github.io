import assert from 'node:assert/strict'
import {kickoff,changes,apply} from './stats.mjs'
const at='2026-12-22T22:15:00+03:00',now=Date.parse(at)+65*60000
const table={rows:[['Горница',4,1,3]]},squad={players:[['Игрок','field',0,40]]}
const sports={table,fixtures:[],lastFinal:{at},revision:3}
const data={sports,squad,status:{}}
assert.equal(kickoff(sports,now),Date.parse(at))
assert.equal(kickoff(sports,now+18*3600000),undefined)
assert.equal(kickoff({fixtures:[{at}]},now),Date.parse(at))
assert.deepEqual(changes(data,table,squad),{})
const updated={rows:[['Горница',5,2,6]]}
const players={players:[['Игрок','field',1,80]]}
const patch=changes(data,undefined,players)
assert.ok(apply(data,changes(data,updated)))
assert.equal(data.squad,squad)
assert.ok(apply(data,patch))
assert.equal(data.sports.table,updated)
assert.equal(data.squad,players)
assert.equal(data.sports.revision,5)
assert.equal(apply(data,patch),false)
assert.deepEqual(changes(data,table,players),{})
assert.deepEqual(data.sports.lastFinal,{at})
console.log('Independent ALF updates OK')
