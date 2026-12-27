import assert from 'node:assert/strict'
import {corrected,passes,key} from './club-match.mjs'
import {changes,apply} from './stats.mjs'
import {collect} from './assists.mjs'
import {url} from './calendar.mjs'
const players=Object.entries({'Ходорович Никита':2,'Торманов Ян':2,'Базавов Владимир':2,'Чеславский Егор':1,'Новиков Даниил':2,'Виговский Никита':2,'Борисевич Матвей':1,'Кузьмич Артур':4,'Дихтиевский Валентин':0,'Александров Артем':0,'Ярохович Борис':0}).map(([name,g])=>[name,'field',g,40])
const raw={date:'2026-12-27',goals:17,players}
const squad=corrected(raw,{players:[['Юров Андрей','field',1,null]]})
const goals=(s,n)=>s.players.find(p=>p[0]===n)[2]
assert.equal(goals(squad,'Дихтиевский Валентин'),2)
assert.equal(goals(squad,'Юров Андрей'),1)
assert.equal(goals(squad,'Базавов Владимир'),3)
assert.equal(goals(squad,'Ходорович Никита'),1)
assert.ok(!squad.players.some(p=>p[0]==='Ярохович Борис'))
assert.deepEqual(corrected(raw,squad),squad)
const game={date:'2026-12-27',kind:'alf',opponent:'Фаворит-Нафтан',us:9,them:0,url}
const data={squad,sports:{results:[game],table:{stage:2,rows:[['Горница',1,1,3]]}},assists:{[key]:passes},status:{}}
assert.deepEqual(collect(data,[{date:game.date,text:'Передачи — нет',id:3000}]),data.assists)
const future=structuredClone(raw)
future.goals++
future.players[2][2]++
future.players[2][3]+=40
const next=corrected(future,squad)
const table={stage:2,rows:[['Горница',2,2,6]]}
assert.ok(apply(data,changes(data,table,next)))
assert.equal(goals(data.squad,'Базавов Владимир'),4)
assert.equal(data.squad.players.reduce((s,p)=>s+p[2],0),18)
assert.equal(data.sports.table.rows[0][3],6)
assert.deepEqual(data.assists[key],passes)
assert.deepEqual(changes(data,table,corrected(future,next)),{})
assert.throws(()=>corrected(raw,next))
console.log('Second-stage checks passed')
