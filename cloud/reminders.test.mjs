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
assert.equal(poll('08:59').length,0)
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
const weekTask={id:'w',who:'1',a:'2026-12-28T09:00',b:'2027-01-03T17:00'}
const stages=[],used=new Set()
function tick(date){
 const items=reminders([weekTask],'1',date)
 signal(items,used,fresh=>{stages.push(fresh[0].stage);return true})
 return items
}
assert.equal(tick('2026-12-31T16:59').length,0)
for(const date of ['2026-12-31','2027-01-01','2027-01-02']){
 tick(date+'T17:00');tick(date+'T17:01')
}
for(const time of ['08:59','09:00','09:01','14:00','16:00','16:30','16:45','16:55','17:00','17:01'])tick('2027-01-03T'+time)
assert.deepEqual(stages,[4320,2880,1440,480,180,60,30,15,5,0])
assert.equal(caption(4320,false),'До сдачи 3 дня')
assert.equal(caption(1440,true),'1 күн қалды')
assert.equal(reminders([{...weekTask,a:'2027-01-03T09:00'}],'1','2027-01-02T17:00').length,0)
const noon={...weekTask,b:'2027-01-03T12:00'}
assert.deepEqual(reminders([noon],'1','2027-01-03T09:00').map(x=>x.stage),[180])
assert.deepEqual(reminders([weekTask],'1','2027-01-03T16:57').map(x=>x.stage),[5])
assert.deepEqual(reminders([{...weekTask,b:'2027-01-03T08:00'}],'1','2027-01-03T09:00').map(x=>x.stage),[0])
console.log('PASS: weekly reminders across year boundary, morning, merged times, skipped intervals')
