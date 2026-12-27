export const key='2026-12-27|Фаворит-Нафтан'
export const passes={manual:true,entries:[
 ['Дихтиевский',2],['Новиков Даниил',1],['Александров',1],
 ['Кузнецов Тимофей',1],['Базавов Владимир',1],['Ходорович Никита',1]
]}
const newPlayers=['Дихтиевский','Александров','Юров']
const previous={'Базавов Владимир':1,'Ходорович Никита':1,'Кузьмич Артур':4,'Чеславский Егор':1,'Борисевич Матвей':1}
const goals={'Базавов Владимир':2,'Новиков Даниил':2,'Виговский Никита':1,'Торманов Ян':1,'Дихтиевский':2,'Юров':1}
const total=rows=>rows.reduce((s,p)=>s+p[2],0)
export function corrected(raw,old){
 const players=structuredClone(raw.players)
 for(const name of newPlayers){
  const found=players.filter(p=>p[0].split(' ')[0]===name)
  if(found.length===1)found[0][0]=name
  else if(!found.length)players.push([name,'field',0,null])
  else throw Error('Ambiguous surname: '+name)
 }
 const count=total(players)
 // Save the league distribution at 17 goals so future goals count as deltas.
 const baseline=count===17?Object.fromEntries(players.map(([n,,g])=>[n,g])):old?.leagueAt17
 if(count>17&&!baseline){
  if(players.some(([n,,g])=>g<((previous[n]||0)+(goals[n]||0))))throw Error('Check ALF scoring after 27 December')
  return {...raw,players}
 }
 for(const p of players){
  const n=p[0]
  p[2]=(previous[n]||0)+(goals[n]||0)+(count>17?p[2]-(baseline[n]||0):0)
  if(p[2]<0)throw Error('ALF changed historical scoring')
 }
 if(total(players)!==Math.max(17,count))throw Error('Incomplete squad for corrected match')
 return {date:raw.date<'2026-12-27'?'2026-12-27':raw.date,players,...(baseline?{leagueAt17:baseline}:{})}
}
