import assert from 'node:assert/strict'
import {reminders,ring,signal,caption} from './reminders.mjs'
const task={who:'1',id:'a',title:'Отчёт',b:'2026-12-25T12:00'}
const tasks=[task,{...task,id:'b',done:true},{...task,id:'c',who:'2'}]
const list=t=>reminders(tasks,'1','2026-12-25T'+t)
const sounds=new Set(),desktop=new Set(),starts=[],messages=[]
const context={state:'suspended',currentTime:2,createOscillator(){return {frequency:{},connect(){},start(t){starts.push(t)},stop(){}}},createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}}
function poll(now){
 const items=list(now)
 signal(items,sounds,()=>ring(context))
 signal(items,desktop,fresh=>{messages.push(...fresh.map(x=>x.stage));return true})
 return items
}
assert.equal(poll('11:29').length,0)
assert.deepEqual(poll('11:30').map(x=>x.task.id),['a'])
assert.equal(sounds.size,0)
context.state='running'
for(const time of ['11:30','11:31','11:45','11:45','11:55','11:59','12:00','12:01'])poll(time)
assert.deepEqual(messages,[30,15,5,0])
assert.equal(sounds.size,4)
assert.equal(starts.length,8)
assert.equal(caption(list('11:59')[0].minutes,false),'До сдачи 1 мин')
assert.equal(caption(list('12:00')[0].minutes,false),'Срок сдачи наступил')
assert.equal(caption(list('12:01')[0].minutes,true),'Мерзімі өтті')
task.done=true
assert.equal(poll('12:02').length,0)
assert.equal(reminders(tasks,null,'2026-12-25T12:02').length,0)
console.log('PASS reminders: 4 stages, 8 audio pulses, 4 notification calls, audio retry, only assigned, completion and logout')
