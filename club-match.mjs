export const key='2026-12-27|Фаворит-Нафтан'
export const passes={manual:true,entries:[
 ['Дихтиевский Валентин',2],['Новиков Даниил',1],['Александров Артем',1],
 ['Кузнецов Тимофей',1],['Базавов Владимир',1],['Ходорович Никита',1]
]}
const newPlayers=['Дихтиевский Валентин','Александров Артем','Юров Андрей']
const previous={'Базавов Владимир':1,'Ходорович Никита':1,'Кузьмич Артур':4,'Чеславский Егор':1,'Борисевич Матвей':1}
const goals={'Базавов Владимир':2,'Новиков Даниил':2,'Виговский Никита':1,'Торманов Ян':1,'Дихтиевский Валентин':2,'Юров Андрей':1}
const excluded=new Set(['Ярохович Борис','Странадкин Матвей','Подгайский Антон','Менжакин Даниил'])
export const activePlayers=rows=>rows.filter(([name])=>!excluded.has(name))
// Club-confirmed totals through 27 December. ALF listed 17 team goals
// but only 16 assigned to scorers. Keep both distributions separate.
const clubGoals=name=>(previous[name]||0)+(goals[name]||0)
export function corrected(raw,old){
 const players=structuredClone(raw.players)
 for(const name of newPlayers){
  const found=players.filter(p=>p[0].split(' ')[0]===name.split(' ')[0])
  if(found.length===1)found[0][0]=name
  else if(found.length>1)throw Error('Ambiguous surname: '+name)
 }
 const names=new Set(players.map(p=>p[0]))
 const before=old?.leagueAt17||{}
 if(!Number.isInteger(raw.goals)||raw.goals<(old?.leagueGoals??17))throw Error('Stale ALF squad')
 // Capture corrections to the raw ledger while no subsequent goals have been scored.
 const baseline=raw.goals===17?{...before,...Object.fromEntries(players.map(([n,,g])=>[n,g]))}:before
 if(!Object.keys(baseline).length)throw Error('Missing second-stage reference')
 for(const [name,role,,minutes] of old?.players||[]){
  if(!names.has(name))players.push([name,role,baseline[name]||0,minutes])
 }
 const rows=activePlayers(players)
 const saved=new Map(old?.players.map(p=>[p[0],p[2]])||[])
 const extra=rows.map(([n,,g])=>Math.max(0,g-(baseline[n]||0)))
 const budget=raw.goals-17
 const disputed=extra.reduce((s,n)=>s+n,0)>budget
 for(const [i,p] of rows.entries()){
  const name=p[0]
  p[2]=disputed||!names.has(name)?saved.get(name)??clubGoals(name):clubGoals(name)+extra[i]
 }
 if(disputed)console.warn('ALF corrections exceed new team goals. Retaining last confirmed scorers.')
 if(rows.reduce((s,p)=>s+p[2],0)>raw.goals)throw Error('Unconfirmed ALF totals')
 return {date:raw.date,players:rows,leagueAt17:baseline,leagueGoals:raw.goals}
}
