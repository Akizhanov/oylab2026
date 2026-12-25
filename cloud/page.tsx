// @ts-nocheck
'use client'
import {reminders,caption,ring,signal} from './reminders.mjs'
import {TaskResult} from '../app/task-result'
import {canAssign} from '../app/model'
import {useEffect,useState,useRef} from 'react'
import {LayoutDashboard,CalendarDays,Users,FileUp,Clock3,CalendarCheck,Bell,Plus,ChevronLeft,ChevronRight,ChevronsUpDown,ClipboardList,CheckCircle2,CircleDashed,AlarmClock,Paperclip,X,Menu,School,BookOpenCheck,Settings2,UserRound,Volume2,Table2} from 'lucide-react'
import {day,stamp,roles,free,hoursOn} from '../app/model'

import {word} from '../app/word'

import {kk} from '../app/kk'
Object.assign(kk,{
 'Проверьте логин и пароль':'Логин мен құпиясөзді тексеріңіз',
 'Повторите через минуту':'Бір минуттан кейін қайталаңыз',
 'Проверьте данные':'Деректерді тексеріңіз',
 'Достигнут лимит школы':'Мектептің сақтау шегіне жеттіңіз',
 'Ошибка сохранения. Обновите страницу и повторите.':'Сақтау қатесі. Бетті жаңартып, қайта көріңіз.'
})
const week=d=>day(d,-(new Date(d).getUTCDay()+6)%7)
const nav=['Циклограмма','Календарь','Сводная таблица','Сотрудники','План ВШК','Личный приём','Мой график']
const icons=[LayoutDashboard,CalendarDays,Table2,Users,FileUp,CalendarCheck,Clock3]
const labels=['Всего задач','В работе','Выполнено','Просрочено']
const short=['Пн','Вт','Ср','Чт','Пт','Сб','Вс']
const status=t=>t.done?2:t.b<=stamp()?3:1
const initial=n=>n.split(' ').map(x=>x[0]).slice(0,2).join('')
async function api(q?,file?){
 const f=new FormData();f.set('q',JSON.stringify(q||{}));if(file?.size)f.set('file',file)
 const r=await fetch(location.hash.startsWith('#parents/')?'/api?parents='+encodeURIComponent(location.hash.slice(9)):'/api',q?{method:'POST',headers:{'x-oylab':'1'},body:f}:{cache:'no-store'})
 if(!r.ok)throw Error('Не удалось подключиться к школе')
 const x=await r.json();if(x.error)throw Error(x.error);return x
}
function WeekHours({me,today,lang,busy,act,tasks,slots,open,setDate}){
 const kz=lang==='kk',first=week(today),last=day(first,6)
 const [days,setDays]=useState(()=>Array.from({length:7},(_,i)=>{
 const date=day(first,i)
 return {date,...hoursOn(me,date)}
 }))
 const [saved,save]=useState(false)
 const names=kz?['Дүйсенбі','Сейсенбі','Сәрсенбі','Бейсенбі','Жұма','Сенбі','Жексенбі']:['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье']
 const format=d=>new Date(d+'T12:00').toLocaleDateString(kz?'kk-KZ':'ru-RU',{day:'numeric',month:'long'})
 function patch(i,values){save(false);setDays(old=>old.map((v,j)=>j===i?{...v,...values}:v))}
 return <section className="weekHours">
 <h2>{kz?'Осы апта':'Текущая неделя'} · {format(first)} – {format(last)}</h2>
 <p>{kz?'Астана уақыты. Өзгерістер тек осы аптаға қолданылады.':'Время Астаны. Изменения действуют только на эту неделю.'}</p>
 <form onSubmit={async e=>{e.preventDefault();save(false);if(await act({op:'weekHours',days}))save(true)}}>
 <fieldset disabled={busy}>
 {days.map(({date,from,to,off},i)=>{
 const onDay=x=>x.a<day(date,1)+'T00:00'&&x.b>date+'T00:00'
 const appointments=slots.filter(x=>x.who===me.id&&onDay(x))
 const blocks=me.blocks.filter(onDay)
 const count=tasks.filter(t=>t.who===me.id&&!t.done&&onDay(t)).length
 const time=x=>(x.a.startsWith(date)?x.a.slice(11):'00:00')+'–'+(x.b.startsWith(date)?x.b.slice(11):'24:00')
 return <div key={date} className={'workday '+(date===today?'currentDay':'')}>
 <div><b>{names[i]}</b><small>{format(date)}{date===today&&(kz?' · Бүгін':' · Сегодня')}</small></div>
 <label className="offday"><input type="checkbox" checked={!!off} onChange={e=>patch(i,{off:e.target.checked})}/>{kz?'Демалыс':'Выходной'}</label>
 <div className="times">{['from','to'].map((k,j)=><label key={k}>{j?(kz?'Аяқталуы':'До'):(kz?'Басталуы':'С')}<input type="time" required disabled={off} value={j?to:from} onChange={e=>patch(i,{[k]:e.target.value})}/></label>)}</div>
 <button type="button" className="soft" onClick={()=>{setDate(date);open('Период недоступности')}}><Plus/>{kz?'Үзіліс':'Недоступность'}</button>
 {(!!count||blocks.length>0||appointments.length>0)&&<div className="dayDetails">
 {count>0&&<small>{kz?'Аяқталмаған тапсырмалар':'Незавершённые задачи'} · {count}</small>}
 {appointments.map(x=><small key={x.id}>{kz?'Қабылдау':'Приём'} · {time(x)} · {x.name||(kz?'Бос':'Свободно')}</small>)}
 {blocks.map(x=><small key={x.id}>{time(x)} · {x.title||(kz?'Қолжетімсіз':'Недоступен')} <button type="button" onClick={()=>act({op:'remove',id:x.id})}>{kz?'Алып тастау':'Убрать'}</button></small>)}
 </div>}
 </div>})}
 <header><button className="primary">{kz?'Апта кестесін сақтау':'Сохранить график на неделю'}</button>{saved&&<span role="status">{kz?'Сақталды':'Сохранено'}</span>}</header>
 </fieldset></form>
 <small>{kz?'Бұрынғы тапсырмалар мен қабылдау жазбалары сақталады.':'Ранее назначенные задачи и записи на приём сохраняются.'}</small>
 </section>
}

export default function Page(){
 const [credentials,C]=useState(null)
 const [lang,setLang]=useState('ru')
 useEffect(()=>{try{if(localStorage.getItem('oy-language')==='kk')setLang('kk')}catch{}},[])
 useEffect(()=>{document.documentElement.lang=lang;document.title='OYLAB · '+(lang==='kk'?'Мектеп циклограммасы':'Циклограмма школы')},[lang])
 const tr=x=>lang==='kk'?(kk[x]??x?.replace(' недоступен в выбранное время. Проверьте график.',' таңдалған уақытта бос емес. Кестені тексеріңіз.')):x
 const toggle=<div className="language">{['kk','ru'].map(k=><button type="button" key={k} lang={k} aria-pressed={lang===k} onClick={()=>{setLang(k);try{localStorage.setItem('oy-language',k)}catch{}}}>{k==='kk'?'ҚАЗ':'РУС'}</button>)}</div>
 const fmt=(d,opt={day:'numeric',month:'long'})=>new Date(d.slice(0,10)+'T12:00').toLocaleDateString(lang==='kk'?'kk-KZ':'ru',opt)
const month=d=>fmt(d,{month:'long',year:'numeric'}).replace(' г.','')

 const [s,S]=useState(null),[page,P]=useState(0),[modal,M]=useState(''),[date,D]=useState(''),[filter,F]=useState(0),[who,W]=useState(''),[err,E]=useState(''),[rows,R]=useState([]),[menu,U]=useState(false),[now,N]=useState(''),[parent,H]=useState(false),[busy,B]=useState(false),[period,L]=useState(0)
 const [mode,setMode]=useState('waiting'),[permission,setPermission]=useState('default')
 const audio=useRef(null),played=useRef(new Set()),notified=useRef(new Set())
 const kz=lang==='kk'
 const active=s?.id&&!parent&&!s.locked
 const due=reminders(s?.tasks||[],active?s.id:null,now)
 const summary=due.map(({task,minutes})=>caption(minutes,kz)+' · '+task.title+' · '+task.b.replace('T',' ')).join('\n')
 function enableAudio(test=false){
  try{
   let c=audio.current
   if(!c||c.state==='closed'){
    const Audio=window.AudioContext||window.webkitAudioContext
    c=audio.current=new Audio()
    c.onstatechange=()=>setMode(m=>m==='muted'?m:c.state==='running'?'on':'waiting')
   }
   const ready=()=>{setMode(c.state==='running'?'on':'waiting');if(test)ring(c)}
   if(c.state==='running')ready()
   else c.resume().then(ready).catch(()=>setMode('waiting'))
  }catch{setMode('unavailable')}
 }
 useEffect(()=>{
  if(mode!=='waiting')return
  const unlock=()=>enableAudio()
  window.addEventListener('click',unlock,true)
  window.addEventListener('keydown',unlock,true)
  return()=>{window.removeEventListener('click',unlock,true);window.removeEventListener('keydown',unlock,true)}
 },[mode])
 useEffect(()=>{
  const sync=()=>{
   N(stamp())
   setPermission('Notification' in window?Notification.permission:'unavailable')
   if(document.visibilityState==='visible'&&active)refresh()
  }
  setPermission('Notification' in window?Notification.permission:'unavailable')
  document.addEventListener('visibilitychange',sync)
  window.addEventListener('focus',sync)
  return()=>{document.removeEventListener('visibilitychange',sync);window.removeEventListener('focus',sync)}
 },[active])
 useEffect(()=>{
  const title='OYLAB · '+(kz?'Мектеп циклограммасы':'Циклограмма школы')
  document.title=due.length?'🔔 '+due.length+' · '+caption(due[0].minutes,kz)+' · OYLAB':title
  if(!active){played.current.clear();notified.current.clear();return}
  if(mode==='on')signal(due,played.current,()=>ring(audio.current))
  if(permission==='granted')signal(due,notified.current,fresh=>{
   try{
    const notice=new Notification('OYLAB · '+caption(fresh[0].minutes,kz),{
     body:fresh.map(x=>x.task.title+' · '+x.task.b.replace('T',' ')).join('\n'),
     tag:'oylab-'+fresh[0].key,requireInteraction:true,silent:mode!=='waiting'&&mode!=='unavailable'
    })
    notice.onclick=()=>{window.focus();open('Уведомления');notice.close()}
    return true
   }catch{setPermission('unavailable');return false}
  })
 },[now,s,mode,permission,parent,lang])

 const today=now.slice(0,10)
 async function refresh(){
 try{let data=await api();S(data);if(data.locked){C(null);M('');P(0);R([]);U(false);F(0);W('');H(location.hash.startsWith('#parents/'))}else if(!data.empty&&!data.id)H(true)}catch(e){E(e.message)}
 }
 useEffect(()=>{D(day(stamp()));N(stamp());H(location.hash.startsWith('#parents/'));refresh();let t=setInterval(()=>N(stamp()),10000);return()=>clearInterval(t)},[])
 useEffect(()=>{if(!s||s.empty||s.locked)return;let i=setInterval(refresh,30000);return()=>clearInterval(i)},[s?.locked,s?.empty,!!s])
 if(!s)return <main>{tr(err||'Загрузка OYLAB…')}</main>
 if(s.locked)return <main className="welcome"><section>
 <header><strong><i><BookOpenCheck/></i>OYLAB</strong><span/>{toggle}</header>
 <h1>{tr('Вход в OYLAB')}</h1><small>{kz?'Тапсырма ескертулері · 3 күннен 5 минутқа дейін':'Напоминания о задачах · от 3 дней до 5 минут'}</small>
 {modal==='Создать школу'?<form onSubmit={submit}>
 <input type="hidden" name="op" value="start"/>
 <label>{tr('Название школы')}<input required name="school" maxLength={180}/></label>
 <label>{tr('ФИО директора')}<input required name="name" maxLength={150}/></label>
 <p>{lang==='kk'?'Директордың логині мен құпиясөзі бір рет көрсетіледі.':'Сохраните логин и пароль директора. Они появятся один раз.'}</p>
 <button disabled={busy} className="primary">{tr("Создать школу")}</button>
 <button type="button" onClick={()=>open('')}>{tr('Назад')}</button></form>:<>
 <form onSubmit={submit}>
 <input name="op" type="hidden" value="login"/>
 <label>{tr('Логин')}<input required inputMode="numeric" autoComplete="username" name="login" maxLength={12} placeholder="0000 0000"/></label>
 <label>{tr('Пароль')}<input required inputMode="numeric" type="password" name="password" autoComplete="current-password" maxLength={20}/></label>
 <button disabled={busy} className="primary">{tr('Войти в кабинет')}</button>
 <small>{tr('Забыли пароль? Попросите директора выдать новый.')}</small></form>
 <button className="soft" onClick={()=>open('Создать школу')}><Plus/>{tr('Создать школу')}</button></>}
 {err&&<p role="alert">{tr(err)}</p>}</section></main>
 const {people,tasks,slots,id}=s,person=i=>people.find(p=>p.id===i),me=person(id),boss=id==='0',send=boss||id===s.manager
 function open(x){if(x!=='Данные для входа')C(null);E('');M(x);U(false)}
 function go(i){P(i);F(0);W('');open('')}
 async function act(q,file?){
 if(busy)return;B(true);E('')
 try{const result=await api(q,file)
 if(q.op==='logout'){location.replace('/');return}
 await refresh()
 if(result.credentials){C(result.credentials);open('Данные для входа');return}
 if(q.op==='login'){H(false);go(0);return}
 if(q.op==='done'){F(0);open('Задача '+q.id);return true}
 if(q.op==='start')go(0);if(q.op==='tasks'){R([]);go(boss?2:0)}
 open(q.op==='book'?'Запись подтверждена':'');return true
 }catch(e){E(e.message)}finally{B(false)}
 }
 const on=(t,d)=>t.a.slice(0,10)<=d&&t.b.slice(0,10)>=d
 const list=tasks.filter(t=>(page===2||on(t,date))&&(!who||t.who===who)).sort((x,y)=>x.b.localeCompare(y.b))
 const visible=list.filter(t=>!filter||status(t)===filter)

 const options=people.map(p=><option key={p.id} value={p.id}>{p.name} · {tr(p.role)}</option>)
 const avatar=p=><span className={'avatar c'+(people.indexOf(p)%4)}>{initial(p.name)}</span>
 function move(n){let d=new Date(date.slice(0,7)+'-01');d.setUTCMonth(d.getUTCMonth()+n);D(day(d.toISOString()))}
 function calendar(big=false){return <section className={'cal '+(big?'big':'')}><header><b>{month(date)}</b><span/><button onClick={()=>move(-1)}><ChevronLeft/></button><button onClick={()=>move(1)}><ChevronRight/></button></header><div className="grid">{short.map(x=><small key={x}>{tr(x)}</small>)}{Array.from({length:42},(_,i)=>{let d=day(week(date.slice(0,7)+'-01'),i),ts=tasks.filter(t=>on(t,d));return <button key={d} className={(d===date?'active':d===today?'today':d.slice(0,7)!==date.slice(0,7)?'muted':'')+(ts.length?' dot':'')} onClick={()=>{D(d);F(0);if(big)go(0)}}>{+d.slice(-2)}{big&&ts.length>0&&<small>{ts.length} {tr("зад.")}{ts.some(t=>t.done)&&<span className="doneCount"> ✓ {ts.filter(t=>t.done).length}</span>}</small>}</button>})}</div></section>}
 const schedule=people.filter(p=>roles.slice(0,2).includes(p.role)).map(p=><section key={p.id}><header>{avatar(p)}<div><b>{p.name}</b><small>{tr(p.role)}</small></div></header>{!slots.some(x=>x.who===p.id&&x.a>now&&!x.name&&free(p,x.a,x.b))&&<p>{tr("Нет свободных окон")}</p>}{slots.filter(x=>x.who===p.id&&x.a>now&&(!parent&&(boss||id===p.id)||!x.name&&free(p,x.a,x.b))).sort((a,b)=>a.a.localeCompare(b.a)).map(x=><p key={x.id}><button disabled={!!x.name||!free(p,x.a,x.b)} className="soft" onClick={()=>open('Запись '+x.id)}>{fmt(x.a)} · {x.a.slice(11)}–{x.b.slice(11)}</button> {x.phone?x.name:tr(x.name)} {x.phone}</p>)}</section>)
 const range=<><label>{tr("Начало")}<input type="datetime-local" name="a" required defaultValue={date+'T09:00'}/></label><label>{tr("Окончание")}<input type="datetime-local" name="b" required defaultValue={date+'T17:00'}/></label></>
 const logo=<strong><i><BookOpenCheck/></i>OYLAB</strong>
 function submit(e){
 e.preventDefault();let q=Object.fromEntries(new FormData(e.target)),file=q.file;delete q.file
 if(modal==='Новая задача'){
 const ids=q.who==='all'?people.map(p=>p.id):[q.who]
 act({op:'tasks',rows:ids.map(who=>({...q,who}))},file)
 }else if(modal.startsWith('Запись '))act({...q,op:'book',id:modal.slice(7)})
 else act(q)
 }
 return <>{parent?<main className="parent"><header>{logo}<span/>{toggle}</header><h1>{tr("Запись на личный приём")}</h1><p>{s.school} {tr("· Время Астаны")} </p>{!schedule.length&&<p>{tr('Нет свободных окон')}</p>}{schedule}{!me&&<a className="entry" href="/" onClick={e=>{e.preventDefault();location.hash="";location.reload()}}>{tr('Войти в кабинет')}</a>}{me&&<button onClick={()=>location.replace('/')}>{tr("Мой кабинет")}</button>}</main>:<>
 <aside className={menu?'show':''}>{logo}<small>{tr("РАБОЧЕЕ ПРОСТРАНСТВО")}</small>{nav.map((x,i)=>{let Icon=icons[i];return (boss||![2,3].includes(i))&&(send||i!==4)?<button className={page===i?'selected':''} key={x} onClick={()=>go(i)}><Icon/>{tr(x)}</button>:null})}<div style={{flex:1}}/><button onClick={()=>{location.hash='parents/'+s.code;location.reload()}}><UserRound/>{tr("Для родителей")}</button><button onClick={()=>open('Мой кабинет')}>{avatar(me)}<div>{me.name}<small>{tr(me.role)}</small></div><ChevronsUpDown/></button></aside>
 {menu&&<div className="shade" onClick={()=>U(false)}/>}
 <main><header className="top"><button className="mobile" onClick={()=>U(true)}><Menu/></button><School/>{s.school}<span/>{toggle}<button className="exit" onClick={()=>act({op:'logout'})}>{tr('Выйти')}</button><button aria-label={tr("Уведомления")} className={due.length?"bell urgentBell":"bell"} onClick={()=>open('Уведомления')}><Bell/>{due.length>0&&<i>{due.length}</i>}</button></header>
 <article>
 {due.length>0&&<div role="alert" className={'deadline '+(due[0].stage<=5?'critical':'')} title={summary}>
 <button className="deadlineTask" onClick={()=>open('Задача '+due[0].task.id)}><Bell/><div><b>{caption(due[0].minutes,kz)} · {fmt(due[0].task.b)}, {due[0].task.b.slice(11)}</b><span>{due[0].task.title}</span></div></button>
 {due.length>1&&<button onClick={()=>open('Уведомления')}>{kz?'Барлығы':'Все'} ({due.length})</button>}
 {mode!=='on'&&<button onClick={()=>enableAudio(true)}><Volume2/>{kz?'Дыбысты қосу':'Включить звук'}</button>}
 </div>}
 <header><div><h1>{tr(nav[page])}</h1><small>{tr(me.role)} · {+today.slice(0,4)-(+today.slice(5,7)<9)}–{+today.slice(0,4)+(+today.slice(5,7)>=9)} {tr("учебный год")}</small></div><span/><button className="primary" onClick={()=>{L(0);open('Новая задача')}}><Plus/>{tr("Новая задача")}</button></header>
 {[0,2].includes(page)&&<>
 <div className="stats">{labels.map((l,i)=>{const Icon=[ClipboardList,CircleDashed,CheckCircle2,AlarmClock][i];return <button key={l} className={'stat c'+i+(filter===i&&i?' picked':'')} onClick={()=>F(i===filter?0:i)}><i><Icon/></i><div><small>{tr(l)}</small><b>{i?list.filter(t=>status(t)===i).length:list.length}</b></div></button>})}</div>
 <div className={page===0?'layout':''}><div>{page===0&&<section className="strip"><header><button onClick={()=>D(day(date,-7))}><ChevronLeft/></button><b>{fmt(week(date))} – {fmt(day(week(date),6))}</b><button onClick={()=>D(day(date,7))}><ChevronRight/></button><span/><button className="soft" onClick={()=>D(today)}>{tr("Сегодня")}</button></header><div className="grid">{short.map((x,i)=>{let d=day(week(date),i);return <button key={x} className={date===d?'active':''} onClick={()=>{D(d);F(0)}}>{tr(x)}<b>{+d.slice(-2)}</b></button>})}</div></section>}
 <section><header><h2>{page===2?tr('Все задачи'):tr('Задачи на ')+fmt(date)}</h2><span/><select aria-label={tr("Исполнитель")} value={who} onChange={e=>W(e.target.value)}><option value="">{tr("Все сотрудники")}</option>{options}</select></header>
 <div className="scroll"><table><thead><tr><th>{tr("Задача")}</th><th>{tr("Ответственный")}</th><th>{tr("Срок")}</th><th>{tr("Статус")}</th></tr></thead><tbody>{visible.map(t=><tr key={t.id} onClick={()=>open('Задача '+t.id)}><td><button className="taskTitle">{t.title}</button> {t.file&&<Paperclip size={14}/>}</td><td><header>{avatar(person(t.who))}{person(t.who).name}</header></td><td>{(page===2||!t.b.startsWith(date))&&<small>{fmt(t.b)}</small>}{t.b.slice(11)}</td><td><em className={'c'+status(t)}>{tr(labels[status(t)])}</em></td></tr>)}</tbody></table></div>{!visible.length&&<p>{tr("Задач по выбранным условиям нет")}</p>}</section></div>
 {page===0&&<div>{calendar()}<section><header><h2>{tr("Личный приём")}</h2><span/><button onClick={()=>go(5)}><ChevronRight/></button></header>{slots.filter(x=>x.a>now&&x.who===id).slice(0,3).map(x=><header className="visit" key={x.id}><i><CalendarCheck/></i><div>{fmt(x.a)}, {x.a.slice(11)}<small>{x.name||tr('Свободное время')}</small></div></header>)}<button className="soft" onClick={()=>go(5)}>{tr("График приёма")}</button></section></div>}</div></>}
 {page===1&&calendar(true)}
 {page===3&&<section><button className="soft" onClick={()=>open('Добавить сотрудника')}><Plus/>{tr("Добавить сотрудника")}</button><p>{tr("Заместителей директора ·")} {people.filter(p=>p.role===roles[1]).length} {tr("из 11. Добавьте минимум двух.")}</p>{people.map(p=><header className="line" key={p.id}>{avatar(p)}<div>{p.name}<small>{tr(p.role)} · {tr('Сегодня')} · {hoursOn(p,today).off?(lang==='kk'?'Демалыс':'Выходной'):hoursOn(p,today).from+'–'+hoursOn(p,today).to}</small>{p.blocks.map(b=><small key={b.id}>{b.a.replace('T',' ')} – {b.b.replace('T',' ')}</small>)}</div><span/>{p.id!=='0'&&<div>{p.login&&<small>{tr('Логин')} · {p.login}</small>}<button className="soft" disabled={busy} onClick={()=>{if(!p.login||confirm(tr('Заменить пароль и завершить вход сотрудника?')))act({op:'issue',id:p.id})}}>{tr(p.login?'Новый пароль':'Выдать доступ')}</button></div>}{p.id===s.manager?tr('Ответственный'):roles.slice(2,4).includes(p.role)&&<button className="soft" onClick={()=>act({op:'assign',id:p.id})}>{tr("Назначить ответственным")}</button>}</header>)}</section>}
 {page===4&&<section><h2>{tr("Импорт плана ВШК")}</h2><p>{tr("Таблица Word (.docx) с колонками «Мероприятие», «Ответственный», «Срок» (ДД.ММ.ГГГГ). Проверьте распознанные строки и время перед назначением.")}</p><input lang={lang} type="file" accept=".docx" onChange={async e=>{E('');R([]);try{const r=await word(e.target.files[0],people);if(!r.length)throw Error();R(r)}catch{E('Не удалось прочитать таблицу. Проверьте формат и заголовки.')}}}/>{rows.map((r,i)=><div className="import" key={i}><small>{r.raw}</small>{['title','who','a','b'].map(k=>{const props={value:r[k],onChange:e=>R(rows.map(x=>x===r?{...x,[k]:e.target.value}:x))};return k==='who'?<select key={k} {...props}><option value="">{tr("Выберите сотрудника")}</option>{options}</select>:<input key={k} type={k==='title'?'text':'datetime-local'} {...props}/>})}<button onClick={()=>R(rows.filter(x=>x!==r))}>{tr("Убрать")}</button></div>)}{!!rows.length&&<button className="primary" disabled={rows.some(x=>!x.who||!x.a||!x.b)} onClick={()=>act({op:'tasks',rows})}>{tr("Назначить задачи (")}{rows.length})</button>}</section>}
 {page===5&&<>{roles.slice(0,2).includes(me.role)&&<button className="primary" onClick={()=>open('Открыть время приёма')}>{tr("Добавить время приёма")}</button>}<p>{tr("Ссылка для родителей ·")} {location.origin}/#parents/{s.code}</p>{schedule}</>}
 {page===6&&<><WeekHours key={me.id+week(today)} me={me} today={today} busy={busy} lang={lang} act={act} tasks={tasks} slots={slots} open={open} setDate={D}/>
 {me.blocks.some(b=>b.b.slice(0,10)<week(today)||b.a.slice(0,10)>day(week(today),6))&&<section><h2>{lang==='kk'?'Басқа кезеңдер':'Другие периоды недоступности'}</h2>{me.blocks.filter(b=>b.b.slice(0,10)<week(today)||b.a.slice(0,10)>day(week(today),6)).map(x=><p key={x.id}>{x.title} · {x.a.replace('T',' ')} – {x.b.replace('T',' ')}<button onClick={()=>act({op:'remove',id:x.id})}><X/></button></p>)}</section>}</>}
 </article></main></>}
 {modal&&<div className="shade"><section className="dialog"><header><h2>{tr(modal.startsWith('Задача ')?'Карточка задачи':modal.startsWith('Запись ')&&modal!=='Запись подтверждена'?'Запись на приём':modal)}</h2><span/><button onClick={()=>open('')}><X/></button></header>
 {modal==='Данные для входа'&&credentials?<><p>{credentials.name}</p><div className="codes">{tr('Логин')} <b>{credentials.login}</b>{tr('Пароль')} <b>{credentials.password.slice(0,5)} {credentials.password.slice(5)}</b></div>
 <p>{tr('Пароль показывается один раз. Передайте его сотруднику лично.')}</p>
 <button className="primary" onClick={()=>open('')}>{tr('Готово')}</button></>:modal==='Мой кабинет'?<><p>{me.name} · {tr(me.role)}</p><button onClick={()=>go(6)}>{tr("Мой график")}</button><button onClick={()=>act({op:'logout'})}>{tr('Выйти')}</button></>:modal==='Уведомления'?<div className="noticeSettings">
 <h3>{kz?'Менің тапсырмаларым':'Мои задачи'}</h3>
 <p>{kz?'Бірнеше күндік тапсырмалар үшін 3, 2 және 1 күн бұрын ескертеміз. Тапсыратын күні Астана уақытымен 09:00-де, мерзімге 3 және 1 сағат, 30, 15 және 5 минут қалғанда және тапсыру уақытында хабарлаймыз.':'Для многодневных задач напомним за 3, 2 и 1 день. В день сдачи — в 09:00 по Астане, если срок ещё не прошёл, за 3 часа, за час, за 30, 15 и 5 минут и в момент сдачи.'}</p>
 <button className="soft" onClick={()=>enableAudio(true)}><Volume2/>{mode==='on'?(kz?'Дыбысты тексеру':'Проверить звук'):(kz?'Дыбысты қосу':'Включить звук')}</button>
 {mode==='on'&&<button onClick={()=>setMode('muted')}>{kz?'Дыбысты өшіру':'Выключить звук'}</button>}
 {mode==='unavailable'&&<p>{kz?'Бұл браузерде дыбыс қолжетімсіз':'Браузер не поддерживает звук'}</p>}
 {permission==='default'?<button className="soft" onClick={async()=>{try{setPermission(await Notification.requestPermission())}catch{setPermission('unavailable')}}}><Bell/>{kz?'Жүйелік хабарламаларды қосу':'Включить системные уведомления'}</button>:<p>{permission==='granted'?(kz?'Жүйелік хабарламалар қосылды':'Системные уведомления включены'):permission==='denied'?(kz?'Браузер баптауларында хабарламаларға рұқсат беріңіз.':'Разрешите уведомления для сайта в настройках браузера.'):(kz?'Жүйелік хабарламалар қолжетімсіз':'Системные уведомления недоступны')}</p>}
 <small>{kz?'OYLAB бетін ашық ұстаңыз. Фондық режимде ескерту кешігуі мүмкін.':'Оставьте OYLAB открытым. В фоновой вкладке возможны задержки.'}</small>
 {due.length===0&&<p>{kz?'Шұғыл тапсырма жоқ':'Срочных задач нет'}</p>}
 {due.map(({task:t,minutes})=><button className="noticeRow" key={t.id} onClick={()=>open('Задача '+t.id)}><b>{caption(minutes,kz)}</b>{t.title}<small>{fmt(t.b)} · {t.b.slice(11)}</small></button>)}
</div>:modal.startsWith('Задача ')?tasks.filter(t=>t.id===modal.slice(7)).map(t=><div key={t.id}><h3>{t.title}</h3><p>{tr("От кого ·")} {person(t.by).name}</p><p>{tr("Исполнитель ·")} {person(t.who).name}</p><p>{t.a.replace('T',' ')} — {t.b.replace('T',' ')}</p>{t.file&&<p><a href={t.file.url||'/api?file='+t.file.key} download={t.file.name}>{t.file.name}</a></p>}<TaskResult task={t} author={person(t.completedBy)?.name} canFinish={boss||id===t.who} lang={lang} busy={busy} act={act}/></div>):modal==='Запись подтверждена'?<p>{tr("Время приёма забронировано.")}</p>:<form onSubmit={submit}>
 {modal==='Новая задача'?<><label>{tr("Задача")}<textarea name="title" required placeholder={tr("Что нужно сделать?")}/></label><label>{tr("Исполнитель")}<select name="who" defaultValue={id}>{canAssign(s,me)?<><option value="all">{tr("Все сотрудники")}</option>{options}</>:<option value={id}>{me.name}</option>}</select></label><div className="buttons">{['День','Неделя','Учебный год'].map((x,i)=><button type="button" key={x} className={period===i?'soft':''} onClick={()=>L(i)}>{tr(x)}</button>)}</div>
 {(()=>{let year=+date.slice(0,4)-(+date.slice(5,7)<9);return <div key={period}><label>{tr("Начало")}<input required name="a" type="datetime-local" defaultValue={(period===2?year+'-09-01':date)+'T09:00'}/></label><label>{tr("Срок сдачи")}<input required name="b" type="datetime-local" defaultValue={(period===2?(year+1)+'-08-31':day(date,period*6))+'T17:00'}/></label></div>})()}<label>{tr("Прикрепить файл до 10 МБ")}<input lang={lang} type="file" name="file"/></label></>:modal==='Добавить сотрудника'?<><input name="op" type="hidden" value="add"/><input name="name" required placeholder={tr("ФИО")}/><p>{tr("Логин и пароль будут созданы автоматически.")}</p><select name="role">{roles.slice(1).map(x=><option key={x} value={x}>{tr(x)}</option>)}</select></>:modal.startsWith('Запись ')?<>{slots.filter(x=>x.id===modal.slice(7)).map(x=><p key={x.id}>{person(x.who).name} · {fmt(x.a)} {x.a.slice(11)}</p>)}<input name="name" required placeholder={tr("Ваше имя")}/><input name="phone" type="tel" required placeholder={tr("Телефон")}/></>:<><input name="op" type="hidden" value={modal==='Период недоступности'?'block':'slot'}/>{modal==='Период недоступности'&&<input name="title" placeholder={tr("Причина, например курсы")}/>}{range}</>}
 <button className="primary" disabled={busy}>{tr(modal==='Новая задача'?'Создать задачу':modal.startsWith('Запись ')?'Записаться':'Сохранить')}</button></form>}</section></div>}
 {err&&<button className="toast" onClick={()=>{E('')}}>{tr(err)}<X/></button>}</>
}

import {createRoot} from 'react-dom/client'
createRoot(document.getElementById('root')!).render(<Page/>)
