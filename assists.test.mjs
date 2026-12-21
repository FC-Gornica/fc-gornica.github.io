import assert from 'node:assert/strict'
import {posts,collect} from './assists.mjs'
import {apply} from './stats.mjs'
import {url} from './calendar.mjs'
const game={date:'2026-12-22',kind:'alf',opponent:'Минск',us:3,them:1,url}
const data={sports:{results:[game]},squad:{players:[['Новиков Даниил'],['Татарицкий Вадим'],['Шукелойть Никита'],['Шукелойть Владислав']]}}
const items=posts('<div data-post="fcgornica/3000"><div class="tgme_widget_message_text js-message_text">Победа 3:1<br/><b>Передачи — Даниил Новиков, Вадим Татарицкий</b><br/>ФК «Горница» Минск</div><time datetime="2026-12-22T21:15:00+00:00">')
const key=game.date+'|Минск'
assert.equal(items[0].date,'2026-12-23')
const value=collect(data,items)
assert.deepEqual(value[key].entries,[['Новиков Даниил',1],['Татарицкий Вадим',1]])
assert.ok(apply(data,{assists:{before:{},value}}))
assert.deepEqual(collect(data,items),value)
const check=text=>collect(data,[{...items[0],text}])
assert.deepEqual(check('Передачи: Даниил Новиков (2)')[key].entries,[['Новиков Даниил',2]])
assert.deepEqual(check('Передачи — нет')[key].entries,[])
for(const t of ['Шукелойть','Даниил Новиков (4)','Другой Игрок','Даниил Новиков, неизвестный'])assert.deepEqual(check('Передачи — '+t),value)
assert.deepEqual(check('Фиджитал\nПередачи — Даниил Новиков'),value)
assert.deepEqual(check('Победа 5:1\nПередачи — Даниил Новиков'),value)
assert.deepEqual(collect({...data,assists:{},sports:{results:[]}},items),{})
assert.deepEqual(collect({...data,assists:{},sports:{results:[game,{...game,kind:'phygital',opponent:'МНК'}]}},items),{})
console.log('Telegram assists OK')
