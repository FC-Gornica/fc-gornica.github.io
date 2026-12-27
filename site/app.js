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
  "fixtures": [],
  "results": [
    {
      "date": "2026-12-27",
      "opponent": "Фаворит-Нафтан",
      "kind": "alf",
      "us": 9,
      "them": 0,
      "url": "https://www.alfoot.net/tournaments/?func=showPlan&mode=1&p=244"
    },
    {
      "date": "2026-12-22",
      "opponent": "Минск",
      "kind": "alf",
      "us": 1,
      "them": 2,
      "url": "https://www.alfoot.net/tournaments/?func=showPlan&mode=1&p=244"
    },
    {
      "date": "2026-12-13",
      "opponent": "Маланка",
      "kind": "alf",
      "us": 3,
      "them": 2,
      "url": "https://www.alfoot.net/tournaments/?func=showPlan&mode=1&p=244"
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
    },
    {
      "date": "2026-12-04",
      "opponent": "Минрайтеплосеть",
      "kind": "alf",
      "us": 3,
      "them": 5,
      "url": "https://www.alfoot.net/tournaments/?func=showPlan&mode=1&p=244"
    },
    {
      "date": "2026-11-20",
      "opponent": "Маяк",
      "kind": "alf",
      "us": 2,
      "them": 3,
      "url": "https://www.alfoot.net/tournaments/?func=showPlan&mode=1&p=244"
    },
    {
      "date": "2026-11-15",
      "opponent": "МНК",
      "us": 0,
      "them": 4,
      "kind": "phygital"
    },
    {
      "date": "2026-11-15",
      "opponent": "Динамит",
      "us": 1,
      "them": 3,
      "kind": "phygital"
    }
  ],
  "table": {
    "stage": 2,
    "group": "2-й этап · Лига 3 · Группа C",
    "rows": [
      [
        "Горница",
        1,
        1,
        3
      ],
      [
        "Большевик",
        0,
        0,
        0
      ],
      [
        "Минские Волки",
        0,
        0,
        0
      ],
      [
        "ФК Хуажень",
        0,
        0,
        0
      ],
      [
        "Фаворит-Нафтан",
        1,
        0,
        0
      ]
    ],
    "url": "https://www.alfoot.net/tournaments/?func=showResultsRank&p=244",
    "date": "2026-12-27",
    "places": [
      "1",
      "2",
      "—",
      "—",
      "5"
    ]
  },
  "checked": 1798333285492,
  "ALFMinsk": 5973,
  "fcgornica": 2968,
  "channels": [
    true,
    true
  ],
  "league": true,
  "revision": 35,
  "reviewed": 1797770632218,
  "awaiting": [],
  "lastFinal": {
    "date": "2026-12-27",
    "opponent": "Фаворит-Нафтан",
    "kind": "alf",
    "us": 9,
    "them": 0,
    "url": "https://www.alfoot.net/tournaments/?func=showPlan&mode=1&p=244",
    "at": "2026-12-27T20:00:00+03:00"
  }
}
let selected=0,revision=-1,active
const dateRu=(date,opts)=>new Date(date).toLocaleDateString('ru-RU',{timeZone:'Europe/Minsk',...opts})
const expandedGames=[false,false]
const toggleGames=$('#allGames')
toggleGames.onclick=()=>{
 expandedGames[selected]=!expandedGames[selected]
 results()
}
function results(){
 const list=football.results.filter(x=>x.kind===(selected?'phygital':'alf'))
 list.sort((a,b)=>b.date.localeCompare(a.date))
 const expanded=expandedGames[selected]&&list.length>3
 toggleGames.hidden=list.length<=3
 toggleGames.setAttribute('aria-expanded',String(expanded))
 toggleGames.textContent=expanded?'Свернуть матчи':'Показать все матчи'
 const visible=expanded?list:list.slice(0,3)
 $('#games').replaceChildren(...visible.map(m=>{
  const link=element(m.url?'a':'div','','result'+(m.us>m.them?' won':''))
  if(m.url)link.href=m.url
  link.append(element('small',m.date.split('-').reverse().join('.')),element('span','Горница','home'),element('b',m.us+' : '+m.them),element('span',m.opponent==='MNK'?'МНК':m.opponent))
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
  tr.append(...[t.places?.[i]??i+1,ours?'Горница':n,...stats].map(v=>element('td',String(v))))
  return tr
 }))
}
function awaitingScore(){
 const now=Date.now()
 return [...football.fixtures,...(football.awaiting||[])].find(m=>{
  const age=now-Date.parse(m.at)
  return age>=0&&age<18*3600000&&!football.results.some(r=>r.kind==='alf'&&r.date===m.at.slice(0,10)&&r.opponent===m.opponent)
 })
}
function next(){
 active=football.fixtures.filter(x=>Date.parse(x.at)>Date.now()).sort((a,b)=>a.at.localeCompare(b.at))[0]
 const label=$('#fixtureLabel'),teams=$('.teams'),info=$('#next small')
 const waiting=awaitingScore()
 const m=active||waiting
 $('.count').hidden=!active
 $('.cta').lastChild.textContent=m?'Ближайший матч':'Матчи клуба'
 label.textContent=!active&&waiting?'Ждём результата · АЛФ 8×8':'Следующий матч · АЛФ 8×8'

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
const newsButton=$('#allNews'), archiveBox=$('#archiveBox'), archiveList=$('#archiveList'), monthSelect=$('#archiveMonth')
let latestIds=new Set([2939,2938,2936]), archiveItems=null, archiveVersion=-1
function displayArchive(){
 const selectedMonth=monthSelect.value||''
 const rows=archiveItems.filter(p=>!latestIds.has(p.id)&&p.date.startsWith(selectedMonth))
 archiveList.replaceChildren(...rows.map(p=>{
  const link=element('a')
  link.href='https://t.me/fcgornica/'+p.id
  const date=element('time',p.date.split('-').reverse().join('.'))
  date.dateTime=p.date
  link.append(date,element('span',p.title))
  return link
 }))
 archiveList.scrollTop=0
}
monthSelect.onchange=displayArchive
async function loadArchive(){
 if(archiveVersion===editionTime&&archiveItems){monthSelect.value='';displayArchive();return}
 archiveList.textContent='Загружаем новости…'
 monthSelect.disabled=true
 if(archiveList.getAttribute('aria-busy')==='true')return
 archiveList.setAttribute('aria-busy','true')
 try{
  const version=editionTime
  const response=await fetch('./press/news.json?from=20260901',{cache:'no-store',signal:AbortSignal.timeout(20000)})
  if(!response.ok)throw Error('HTTP '+response.status)
  const {items}=await response.json()
  archiveItems=items.filter(p=>p.date>='2026-09-01'&&Number.isSafeInteger(p.id)&&p.title&&/^\d{4}-\d{2}-\d{2}$/.test(p.date))
  const months=new Set(archiveItems.filter(p=>!latestIds.has(p.id)).map(p=>p.date.slice(0,7)))
  const option=element('option','Все месяцы')
  option.value=''
  monthSelect.replaceChildren(option,...Array.from(months,key=>{
   const opt=element('option',dateRu(key+'-01',{month:'long',year:'numeric'}))
   opt.value=key
   return opt
  }))
  monthSelect.value=''
  monthSelect.disabled=false
  displayArchive()
  archiveVersion=version
 }catch{
  const link=element('a','Открыть архив в Telegram')
  link.href='https://t.me/s/fcgornica'
  archiveList.replaceChildren(link)
 }finally{archiveList.setAttribute('aria-busy','false')}
}
newsButton.onclick=async()=>{
 const expand=archiveBox.hidden
 archiveBox.hidden=!expand
 newsButton.setAttribute('aria-expanded',String(expand))
 newsButton.textContent=expand?'Свернуть новости':'Показать все новости'
 if(expand)await loadArchive()
}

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
  latestIds=new Set(news.stories.map(p=>p.id))
  if(!archiveBox.hidden)loadArchive()
}

// Передачи по данным клуба за зимний чемпионат 8×8. Загрузка АЛФ их не меняет.
const originalAssists=new Map([
 ['Шукелойть Владислав',1],
 ['Татарицкий Вадим',1],
 ['Новиков Даниил',2],
 ['Боровков Алексей',1]
])
let clubAssists=new Map([["Шукелойть Владислав",1],["Татарицкий Вадим",1],["Боровков Алексей",1],["Дихтиевский Валентин",2],["Новиков Даниил",3],["Александров Артем",1],["Кузнецов Тимофей",1],["Базавов Владимир",1],["Ходорович Никита",1]]),assistVersion=''
function updateAssists(ledger){
 if(!ledger||JSON.stringify(ledger)===assistVersion)return
 const totals=new Map(originalAssists)
 for(const {entries} of Object.values(ledger)){
  for(const [name,count] of entries)totals.set(name,(totals.get(name)||0)+count)
 }
 clubAssists=totals
 assistVersion=JSON.stringify(ledger)
 renderSquad()
}
let roster={"date":"2026-12-27","players":[["Ходорович Никита","gk",1,160],["Татарицкий Вадим","gk",0,120],["Талько Даниил","gk",0,0],["Кузьмич Роман","field",0,40],["Кравчук Всеволод","field",0,120],["Шукелойть Никита","field",0,120],["Шукелойть Владислав","field",0,40],["Боднарюк Иван","field",0,160],["Торманов Ян","field",1,80],["Бутяновский Руслан","field",0,40],["Базавов Владимир","field",3,160],["Петрашко Виталий","field",0,0],["Боровков Алексей","field",0,120],["Чеславский Егор","field",1,40],["Неведомский Глеб","field",0,160],["Прима Платон","field",0,40],["Новиков Даниил","field",2,200],["Гаврилов Артём","field",0,40],["Матсита Идимбу Пати","field",0,80],["Басусаби Эбенга Джонатан","field",0,80],["Кузнецов Тимофей","field",0,160],["Виговский Никита","field",1,40],["Данильчук Владислав","field",0,120],["Борисевич Матвей","field",1,160],["Кузьмич Артур","field",4,160],["Фонку Тчимени Мичел Фернанд","field",0,40],["Александров Артем","field",0,40],["Капустин Константин","field",0,0],["Дихтиевский Валентин","field",2,40],["Ярмошук Алексей","field",0,120],["Юров Андрей","field",1,null]]}, squadFilter=0
function updateSquad(data){
 if(!data?.players?.length||data.date<roster.date||!data.players.every(p=>p[3]===null||Number.isInteger(p[3])))return
 if(data.date===roster.date&&JSON.stringify(data.players)===JSON.stringify(roster.players))return
 roster=data
 renderSquad()
}
function renderSquad(){
 const all=roster.players.map(([name,role,g,m])=>{
  const a=clubAssists.get(name)||0
  return {name,role,g,m,a,total:g+a}
 }).sort((x,y)=>y.total-x.total||x.name.localeCompare(y.name,'ru'))
 $('#squadCount').textContent=all.length
 $('#goalCount').textContent=all.reduce((s,p)=>s+p.g,0)
 $('#assistCount').textContent=all.reduce((s,p)=>s+p.a,0)
 $('#squadDate').textContent='Данные на '+roster.date.split('-').reverse().join('.')
 let rank=0
 $('#leaders').replaceChildren(...all.filter(p=>p.total>0).map((p,i)=>{
  if(!i||all[i-1].total!==p.total)rank=i+1
  const item=element('li')
  item.append(element('span',String(rank),'place'),element('span',p.name),element('small',p.g+' + '+p.a),element('strong',String(p.total)))
  return item
 }))
 const rows=all.filter(p=>[true,p.role==='gk',p.role==='field',p.g>0,p.a>0][squadFilter])
 if(squadFilter===3)rows.sort((x,y)=>y.g-x.g)
 if(squadFilter===4)rows.sort((x,y)=>y.a-x.a)
 $('#players').replaceChildren(...rows.map(p=>{
  const tr=element('tr')
  const tag=element('td',p.role==='gk'?'ВР':'ПЛ','role')
  tag.title=p.role==='gk'?'Вратарь':'Полевой игрок'
  tag.setAttribute('aria-label',tag.title)
  tr.append(tag,element('td',p.name),element('td',String(p.m??'—')),element('td',String(p.g)),element('td',String(p.a)),element('td',String(p.total),p.total?'point':''))
  return tr
 }))
}
tabs('.squad-filter button',i=>{squadFilter=i;renderSquad()})


const feeds={assists:updateAssists,squad:updateSquad,sports:displaySports,report:data=>displayReport(data.report),news:showNews}

const teamPanel=$('#teamPanel')
$('#openTeam').onclick=()=>{
 teamPanel.showModal()
 teamPanel.scrollTop=0
}
$('#closeTeam').onclick=()=>teamPanel.close()
teamPanel.onclick=e=>{
 if(e.target===teamPanel&&e.clientX<teamPanel.getBoundingClientRect().left)teamPanel.close()
}
const clubDay=()=>new Date(Date.now()-3600000).toISOString().slice(0,10)
let lastDay='',busy=false,timer,attempt=0
function recentMatchAge(){
 const now=Date.now()
 const ages=[...football.fixtures,...(football.awaiting||[]),football.lastFinal]
  .map(f=>now-Date.parse(f?.at)).filter(age=>age>=0&&age<18*3600000)
 return ages.length?Math.min(...ages):0
}
let lastScorePoll=0
async function syncClub(){
 const age=recentMatchAge()
 const scorePoll=age>=30*60000&&Date.now()-lastScorePoll>=(age<4*3600000?25000:270000)
 if(busy||navigator.onLine===false||document.hidden||(!scorePoll&&lastDay===clubDay()))return
 if(scorePoll)lastScorePoll=Date.now()
 busy=true
 try{
  const r=await fetch(scorePoll?'./club.json?score='+Math.floor(Date.now()/30000):'./club.json',{cache:'no-store',signal:AbortSignal.timeout(15000)})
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
setInterval(()=>{if(recentMatchAge()&&!document.hidden)syncClub()},30000)
syncClub();schedule()
window.addEventListener('online',syncClub)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncClub();schedule()}})

