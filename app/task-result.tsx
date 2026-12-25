'use client'
import {useState} from 'react'
import {CheckCircle2} from 'lucide-react'

export function TaskResult({task,canFinish,author,lang,busy,act}:{
 task:{id:string,done:boolean,completedAt?:string,comment?:string},
 canFinish:boolean,author?:string,lang:string,busy:boolean,
 act:(command:{op:string,id:string,comment:string})=>Promise<unknown>
}){
 const [note,setNote]=useState('')
 const kz=lang==='kk'
 if(task.done){
  const time=task.completedAt&&new Date(task.completedAt).toLocaleString(kz?'kk-KZ':'ru-RU',{
   timeZone:'Asia/Almaty',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  })
  return <div className="taskResult">
   <header><CheckCircle2/><b>{kz?'Орындалды':'Выполнено'}</b></header>
   {time?<p><time dateTime={task.completedAt}>{time}</time> · {kz?'Астана уақыты':'время Астаны'}</p>:<p>{kz?'Орындалған уақыт сақталмаған.':'Время выполнения не зафиксировано.'}</p>}
   {author&&<p>{kz?'Орындалғанын белгілеген':'Выполнение отметил(а)'} · {author}</p>}
   <b>{kz?'Түсініктеме':'Комментарий'}</b>
   <p className="note">{task.comment||(kz?'Түсініктеме сақталмаған.':'Комментарий не сохранён.')}</p>
  </div>
 }
 if(!canFinish)return null
 return <form className="finishTask" onSubmit={e=>{
  e.preventDefault()
  if(!busy&&note.trim())void act({op:'done',id:task.id,comment:note.trim()})
 }}>
  <label>{kz?'Орындалуы туралы түсініктеме (міндетті)':'Комментарий о выполнении (обязательно)'}
   <textarea rows={3} value={note} onChange={e=>setNote(e.target.value)} required maxLength={500}
    placeholder={kz?'Не істелгенін қысқаша жазыңыз':'Кратко напишите, что сделано'}/>
  </label>
  <small>{kz?'Сақтағаннан кейін тапсырма мен түсініктемені өзгерту мүмкін болмайды.':'После сохранения задачу и комментарий нельзя будет изменить.'}</small>
  <button className="primary" disabled={busy||!note.trim()}><CheckCircle2/>{kz?'Орындалды деп белгілеу':'Отметить выполненной'}</button>
 </form>
}
