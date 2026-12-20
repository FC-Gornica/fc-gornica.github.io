const $=s=>document.querySelector(s)
function toggle(){ $('#menu').setAttribute('aria-expanded',$('#nav').classList.toggle('open')) }
$('#menu').onclick=toggle
$('#nav').onclick=()=>{if($('#nav').classList.contains('open'))toggle()}
function tabs(sel,fn){const buttons=[...document.querySelectorAll(sel)];buttons.forEach((b,i)=>b.onclick=()=>{buttons.forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b)});fn(i)});buttons[0].click()}
let slides=[14,16,13].map(n=>({src:'./'+n+'.jpg',alt:'Горница в матче против Маланки'})),slideIndex=0
function slide(i){
 slideIndex=i
 const image=$('.photo'),item=slides[i]
 image.onerror=()=>{image.onerror=null;image.src='./14.jpg';image.alt='Горница в матче против Маланки'}
 image.alt=item.alt
 image.src=item.src
}
let rotateTimer
function scheduleSlide(){
 clearInterval(rotateTimer)
 if(!document.hidden)rotateTimer=setInterval(()=>{
  const controls=document.querySelectorAll('.controls button')
  controls[(slideIndex+1)%controls.length].click()
 },10000)
}
tabs('.controls button',i=>{slide(i);scheduleSlide()})
document.addEventListener('visibilitychange',scheduleSlide)
let football={
  "fixtures": [
    {
      "at": "2026-12-22T22:15:00+03:00",
      "opponent": "Минск",
      "home": false,
      "venue": "Футбольный манеж (поле 3)",
      "url": "https://www.alfoot.net/tournaments/?func=showPlan&mode=1&p=244"
    }
  ],
  "results": [
    {
      "date": "2026-12-13",
      "opponent": "Маланка",
      "us": 3,
      "them": 2,
      "url": "https://t.me/fcgornica/2899",
      "kind": "alf"
    },
    {
      "date": "2026-12-04",
      "opponent": "Минрайтеплосеть",
      "us": 3,
      "them": 5,
      "url": "https://t.me/fcgornica/2850",
      "kind": "alf"
    },
    {
      "date": "2026-11-20",
      "opponent": "Маяк",
      "us": 2,
      "them": 3,
      "url": "https://t.me/fcgornica/2820",
      "kind": "alf"
    },
    {
      "date": "2026-12-13",
      "opponent": "Динамит",
      "us": 1,
      "them": 6,
      "url": "https://t.me/fcgornica/2897",
      "kind": "phygital"
    },
    {
      "date": "2026-12-13",
      "opponent": "MNK",
      "us": 0,
      "them": 6,
      "url": "https://t.me/fcgornica/2897",
      "kind": "phygital"
    }
  ],
  "table": {
    "date": "2026-12-20",
    "group": "Группа E",
    "url": "https://www.alfoot.net/tournaments/?func=showResultsRank&p=244",
    "rows": [
      [
        "Минрайтеплосеть",
        3,
        3,
        9
      ],
      [
        "Маяк",
        4,
        2,
        6
      ],
      [
        "Минск",
        3,
        1,
        3
      ],
      [
        "Горница",
        3,
        1,
        3
      ],
      [
        "Маланка",
        3,
        1,
        3
      ]
    ]
  }
}
let selected=0,revision=-1,active
const dateRu=(date,opts)=>new Date(date).toLocaleDateString('ru-RU',{timeZone:'Europe/Minsk',...opts})
function results(){
 const list=football.results.filter(x=>x.kind===(selected?'phygital':'alf'))
 $('#games').replaceChildren(...list.map(m=>{
  const link=element('a','','result'+(m.us>m.them?' won':''))
  link.href=m.url
  link.append(element('small',m.date.split('-').reverse().join('.')),'Горница',element('b',m.us+' : '+m.them),element('span',m.opponent))
  return link
 }))
}
tabs('.tab button',i=>{selected=i;results()})
function standings(){
 const t=football.table,link=element('a','На '+dateRu(t.date,{day:'numeric',month:'long',year:'numeric'}))
 link.href=t.url
 $('#table .meta').replaceChildren('АЛФ 8×8 · '+t.group,link)
 $('tbody').replaceChildren(...t.rows.map(([n,...stats],i)=>{
  const ours=/Горница/i.test(n),tr=element('tr','',ours?'us':'')
  tr.append(...[i+1,ours?'Горница':n,...stats].map(v=>element('td',String(v))))
  return tr
 }))
}
function next(){
 active=football.fixtures.filter(x=>Date.parse(x.at)>Date.now()).sort((a,b)=>a.at.localeCompare(b.at))[0]
 const label=$('#fixtureLabel'),teams=$('.teams'),info=$('#next small')
 const m=active
 $('.count').hidden=!m
 $('.cta').lastChild.textContent=m?'Ближайший матч':'Матчи клуба'
 label.textContent='Следующий матч · АЛФ 8×8'
 if(m)setCalendar(m)
 label.href=m?.url||'https://t.me/fcgornica'
 if(!m){
  $('#next h3').textContent='Дата уточняется'
  info.textContent='Ждём расписание от АЛФ'
  const news=element('a','Анонсы клуба в Telegram')
  news.href=label.href
  teams.replaceChildren(news)
  return
 }
 $('#next h3').textContent=dateRu(m.at,{day:'numeric',month:'long'})+' · '+m.at.slice(11,16)
 info.replaceChildren(m.venue,element('br'),'Время минское')
 const logo=element('img','','crest')
 logo.src='./0.jpg';logo.alt=''
 const other=m.opponent==='Минск'?[element('i')]:[]
 teams.replaceChildren(...(m.home?['Горница',logo]:[m.opponent,...other]),element('span','VS'),...(m.home?[...other,m.opponent]:[logo,'Горница']))
 tick()
}
function tick(){
 if(!active)return
 const s=Math.ceil((Date.parse(active.at)-Date.now())/1000)
 if(s<=0){next();return}
 const values=[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60]
 document.querySelectorAll('#clock strong').forEach((el,i)=>{
  const value=String(values[i]).padStart(2,'0')
  if(value!==el.textContent)el.textContent=value
 })
}
function displaySports(data){
 if(!data?.table||!Array.isArray(data.fixtures)||!Array.isArray(data.results)||(data.revision||0)<=revision)return
 football=data;revision=data.revision||0
 next();results();standings()
}
next();standings();setInterval(tick,1000)
let currentReport=202611,reportId=2843
const number=n=>new Intl.NumberFormat('ru-RU').format(n)
function element(tag,text,cls){
 const node=document.createElement(tag)
 if(cls)node.className=cls
 if(text)node.textContent=text
 return node
}
function displayReport(r){
 if(!r?.content||r.period<currentReport||r.id<reportId||!Number.isSafeInteger(r.id))return
 const target=$('#media .wrap')
 const head=element('div','','reportHead')
 const link=element('a','Отчёт клуба в Telegram')
 link.href='https://t.me/fcgornica/'+r.id
 head.append(element('h2',r.title),link)
 const panel=element('div','','report')
 if(r.rows){
  const sum=element('div','','sum')
  sum.append(element('strong','≈ '+number(r.rows.reduce((s,x)=>s+x.views,0))),'просмотров за '+r.month)
  const list=element('div','','breakdown')
  for(const item of r.rows){
   const cell=element('div')
   cell.append(element('b',item.name),element('strong','≈ '+number(item.views)),element('small',item.extra))
   list.append(cell)
  }
  panel.append(sum,list)
 }else panel.append(element('div',r.content,'original'))
 target.replaceChildren(head,panel)
 if(r.rows&&r.sport)target.append(element('p',r.sport,'sport'))
 currentReport=r.period;reportId=r.id
}
let editionTime=0
function showNews(news){
  if(news.checked<=editionTime||news.stories.length!==3)return
  const cards=news.stories.map((p,i)=>{
   const link=element('a'),img=element('img')
   link.href='https://t.me/fcgornica/'+p.id
   img.loading='lazy'
   img.alt=''
   img.onerror=()=>{img.onerror=null;img.src=['./12.jpg','./3.jpg','./13.jpg'][i]}
   img.src=p.src
   if(p.kind==='Видео')img.className='videoCover'
   link.append(img,element('small',dateRu(p.date,{day:'numeric',month:'long',year:'numeric'})+' · '+p.kind),element('h3',p.title))
   return link
  })
  $('.stories').replaceChildren(...cards)
  if(news.slides.length===3){slides=news.slides;slide(slideIndex)}
  editionTime=news.checked
}

let roster={"date":"2026-12-20","players":[["Ходорович Никита","gk",1],["Татарицкий Вадим","gk",0],["Талько Даниил","gk",0],["Кузьмич Роман","field",0],["Менжакин Даниил","field",0],["Кравчук Всеволод","field",0],["Шукелойть Никита","field",0],["Шукелойть Владислав","field",0],["Боднарюк Иван","field",0],["Подгайский Антон","field",0],["Торманов Ян","field",0],["Бутяновский Руслан","field",0],["Базавов Владимир","field",1],["Петрашко Виталий","field",0],["Ярохович Борис","field",0],["Боровков Алексей","field",0],["Чеславский Егор","field",1],["Неведомский Глеб","field",0],["Прима Платон","field",0],["Странадкин Матвей","field",0],["Новиков Даниил","field",0],["Гаврилов Артём","field",0],["Матсита Идимбу Пати","field",0],["Ярмошук Алексей","field",0],["Басусаби Эбенга Джонатан","field",0],["Кузнецов Тимофей","field",0],["Виговский Никита","field",0],["Данильчук Владислав","field",0],["Борисевич Матвей","field",0],["Кузьмич Артур","field",4]]}, squadFilter=0
function updateSquad(data){
 if(!data?.players?.length||data.date<roster.date)return
 roster=data
 renderSquad()
}
function renderSquad(){
 const all=roster.players
 $('#squadCount').textContent=all.length
 $('#goalCount').textContent=all.reduce((total,x)=>total+x[2],0)
 $('#squadDate').textContent='АЛФ на '+roster.date.split('-').reverse().join('.')
 const rows=all.filter(([,role,g])=>[true,role==='gk',role==='field',g>0][squadFilter])
 rows.sort((a,b)=>b[2]-a[2]||a[0].localeCompare(b[0],'ru'))
 $('#players').replaceChildren(...rows.map(([name,role,g])=>{
  const li=element('li','',g?'scored':'')
  const tag=element('span',role==='gk'?'ВР':'ПЛ','role')
  tag.title=role==='gk'?'Вратарь':'Полевой игрок'
  tag.setAttribute('aria-label',tag.title)
  const score=element('strong',String(g))
  score.setAttribute('aria-label','Голов — '+g)
  li.append(tag,element('span',name),score)
  return li
 }))
}
tabs('.squad-filter button',i=>{squadFilter=i;renderSquad()})


const feeds={squad:updateSquad,sports:displaySports,report:data=>displayReport(data.report),news:showNews}

function setCalendar(m){
 if(!m)return new Response('Матч пока не назначен',{status:404})
 const fmt=n=>new Date(n).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 const esc=s=>s.replace(/([\\;,])/g,'\\$1')
 const teams=m.home?'Горница — '+m.opponent:m.opponent+' — Горница'
 const body=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FC Gornica//ALF//RU','BEGIN:VEVENT','UID:'+fmt(m.at)+'@fcgornica','DTSTAMP:'+fmt(Date.now()),'DTSTART:'+fmt(m.at),'SUMMARY:'+esc(teams)+' (АЛФ 8×8)','LOCATION:'+esc(m.venue),'URL:'+m.url,'END:VEVENT','END:VCALENDAR',''].join('\r\n')
 
 const link=document.querySelector('.calendar')
 link.href='data:text/calendar;charset=utf-8,'+encodeURIComponent(body)
 link.download='match.ics'
}
const clubDay=()=>new Date(Date.now()-3600000).toISOString().slice(0,10)
let lastDay='',busy=false,timer,attempt=0
async function syncClub(){
 if(busy||navigator.onLine===false||lastDay===clubDay())return
 busy=true
 try{
  const r=await fetch('./club.json',{cache:'no-store',signal:AbortSignal.timeout(15000)})
  if(!r.ok)throw Error('HTTP '+r.status)
  const data=await r.json()
  for(const name of Object.keys(feeds))feeds[name](data[name])
  if(data.day===clubDay())lastDay=data.day
 }catch(e){console.warn('Сохранена предыдущая версия',e.message)}
 finally{
  busy=false
  if(lastDay!==clubDay()&&attempt<3)setTimeout(syncClub,[300000,600000,1200000][attempt++])
 }
}
function schedule(){
 clearTimeout(timer)
 const t=Date.parse(clubDay()+'T04:00:00+03:00')+86400000
 timer=setTimeout(()=>{attempt=0;syncClub();schedule()},Math.max(500,t-Date.now()+500))
}
syncClub();schedule()
window.addEventListener('online',syncClub)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncClub();schedule()}})

