import {url} from './calendar.mjs'
export async function readGames(page){
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000})
   await page.locator('article.alfcal-game').filter({hasText:/Горница/i}).first().waitFor({state:'attached',timeout:20000})
   const games=await page.evaluate(()=>{
    const text=el=>(el?.innerText||'').trim().replace(/\s+/g,' ')
    const games=[]
    for(const day of document.querySelectorAll('section.alfcal-day')){
     const date=text(day).slice(0,75)
     for(const g of day.querySelectorAll('article.alfcal-game')){
      const line=text(g)
      if(!/Горница/i.test(line))continue
      const home=text(g.querySelector('.alfcal-team--home'))
      const away=text(g.querySelector('.alfcal-team--away'))
      const score=line.slice(line.indexOf(home)+home.length,line.lastIndexOf(away)).trim()
      const time=line.slice(0,line.indexOf(home)).match(/\d\d:\d\d/)?.[0]||''
      const venue=line.slice(line.lastIndexOf(away)+away.length).replace(/Отч[её]т.*$/i,'').trim()
      const final=!/в игре|перерыв|ид[её]т матч|live|тайм/i.test(line)&&(g.classList.contains('alfcal-game--has-report')||/Отч[её]т|заверш[её]н/i.test(line))
      games.push({date,home,away,score,time,venue,final,status:g.className+' '+line})
     }
    }
    return games
   })
   return games
}
