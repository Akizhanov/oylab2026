import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import worker from './worker.js'
const db=new DatabaseSync(':memory:')
const files=new Map()
const env={DB:{prepare(s){let args=[];return {bind(...a){args=a;return this},async first(){return db.prepare(s).get(...args)},async run(){return {meta:db.prepare(s).run(...args)}}}},async batch(arr){db.exec('BEGIN');try{let r=[];for(let s of arr)r.push(await s.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}},LIMIT:{limit:async()=>({success:true})},BUCKET:{put:(k,v)=>files.set(k,v),get:k=>({body:files.get(k)})}}
function browser(){
 let cookie=''
 return async (q,query='',file=false)=>{
 const body=new FormData();body.set('q',JSON.stringify(q||{}));if(file)body.set('file',new File(['abc'],'abc.txt'))
 const req=new Request('https://example.org/api'+query,{method:q?'POST':'GET',body:q?body:null,headers:{cookie,origin:'https://example.org','x-oylab':'1'}})
 const result=await worker.fetch(req,env)
 if(result.headers.get('set-cookie'))cookie=result.headers.get('set-cookie').split(';')[0]
 if(query.startsWith('?file'))return [result.status,await result.text()]
 return result.json()
 }
}
const dir=browser(),other=browser(),staff=browser(),parent=browser()
const first=await dir({op:'start',name:'One',school:'Test A'})
assert(first.credentials)
const second=await other({op:'start',name:'Two',school:'Test B'})
assert(second.credentials)
const added=await dir({op:'add',name:'Test',role:'Секретарь'})
assert(added.credentials,JSON.stringify(added))
const person=(await dir()).people[1]
assert((await staff({op:'login',...added.credentials})).ok)
assert.equal((await staff()).id,person.id)
assert.equal((await other()).people.length,1)
assert((await staff({op:'issue',id:person.id})).error)
const task={title:'Тексеру',who:person.id,a:'2099-01-01T10:00',b:'2099-01-01T11:00'}
assert((await dir({op:'tasks',rows:[task]},'',true)).ok)
const t=(await staff()).tasks[0]
assert.equal(t.title,task.title)
assert.equal((await other()).tasks.length,0)
const key='?file='+t.file.key
assert.deepEqual(await staff(null,key),[200,'abc'])
assert.equal((await other(null,key))[0],403)
assert((await dir({op:'slot',a:task.a,b:task.b})).ok)
const link='?parents='+(await dir()).code
const view=await parent(null,link)
assert.equal(view.tasks.length,0)
assert.equal(view.people.length,1)
assert.equal(view.people[0].login,undefined)
const book={op:'book',id:view.slots[0].id,name:'Test',phone:'000'}
assert((await parent(book,link)).ok)
assert((await parent(book,link)).error)
assert.equal((await parent(null,link)).slots.length,0)
assert.equal((await dir()).slots[0].phone,'000')
assert((await dir({op:'issue',id:person.id})).credentials)
assert((await staff()).locked)
assert((await staff({op:'login',...added.credentials})).error)
await dir({op:'logout'})
assert((await dir()).locked)
assert((await dir({op:'login',...first.credentials})).ok)
assert.equal((await dir()).school,'Test A')
console.log('PASS: two schools, logins, access, reset, tasks, file isolation, parent booking, logout')
import {stamp,day,free} from '../app/model.ts'
const today=day(stamp()),monday=day(today,-((new Date(today).getUTCDay()+6)%7))
const days=Array.from({length:7},(_,i)=>({date:day(monday,i),from:'10:00',to:'16:00',off:i===6}))
assert((await dir({op:'weekHours',days})).ok)
const current=(await dir()).people[0]
assert.equal(Object.keys(current.schedule).length,7)
assert.equal(current.schedule[monday].from,'10:00')
assert.equal(free(current,monday+'T09:30',monday+'T11:00'),false)
assert.equal(free(current,monday+'T10:00',monday+'T16:00'),true)
assert.equal(free(current,day(monday,7)+'T09:00',day(monday,7)+'T10:00'),true)
assert.equal(free(current,days[6].date+'T11:00',days[6].date+'T12:00'),false)
assert((await dir({op:'weekHours',days:days.slice(1)})).error)
assert((await dir({op:'tasks',rows:[{...task,who:'0',a:monday+'T08:00',b:monday+'T12:00'}]})).error)
assert.equal((await other()).people[0].schedule,undefined)
console.log('PASS weekly hours and isolation',monday,days[6].date)
const secretary=browser(),colleague=browser()
const sec=await dir({op:'add',name:'Secretary 2',role:'Секретарь'})
const col=await dir({op:'add',name:'Teacher',role:'Педагог-психолог'})
assert((await secretary({op:'login',...sec.credentials})).ok)
assert((await colleague({op:'login',...col.credentials})).ok)
const who=(await colleague()).id
assert((await colleague({op:'tasks',rows:[task]})).error)
assert((await secretary({op:'tasks',rows:[{...task,who}]})).ok)
const assigned=(await colleague()).tasks[0]
const finish={op:'done',id:assigned.id}
assert((await secretary({...finish,comment:'OK'})).error)
for(const comment of [undefined,'   ','x'.repeat(501)])assert((await colleague({...finish,comment})).error)
const before=Date.now()
assert((await colleague({...finish,comment:'  Отчёт отправлен  ',completedAt:'2000-01-01',completedBy:'0'})).ok)
assert((await dir({...finish,comment:'rewrite'})).error)
assert((await colleague({...finish,comment:'rewrite'})).error)
for(const viewer of [secretary,dir,colleague]){
 const saved=(await viewer()).tasks.find(x=>x.id===assigned.id)
 assert(saved.done&&Date.parse(saved.completedAt)>=before)
 assert.equal(saved.completedBy,who)
 assert.equal(saved.comment,'Отчёт отправлен')
 assert.equal(saved.a,assigned.a)
 assert.equal(saved.b,assigned.b)
}
assert.equal((await other()).tasks.length,0)
console.log('PASS: secretary delegation, required comment, timestamp, retained read-only completion')
