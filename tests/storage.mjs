// Test the real request handlers using local SQLite and files instead of cloud bindings.
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,writeFileSync,mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {stripTypeScriptTypes} from 'node:module'
const dir=mkdtempSync(join(tmpdir(),'oylab-'))
const dbFile=join(dir,'school.sqlite')
let db=new DatabaseSync(dbFile)
try{
 for(const f of readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+f,'utf8'))
 const env={DB:{prepare(sql){const st=db.prepare(sql);return{bind(...args){return{run(){return{meta:st.run(...args)}}}},first(){return st.get()}}}},
 BUCKET:{put(key,bytes){writeFileSync(join(dir,key),new Uint8Array(bytes))},get(key){return{body:readFileSync(join(dir,key))}}}}
 let userId='director'
 const model=stripTypeScriptTypes(readFileSync('app/model.ts','utf8'))
 const route=readFileSync('app/api/route.ts','utf8').replace(/^import .*$/gm,'')
 const load=()=>new Function('env','getChatGPTUser',(model+'\n'+route).replaceAll('export ','')+'\nreturn {GET,POST,roles}')(env,()=>userId&&({userId,email:userId+'@example.org'}))
 let handler=load()
 async function post(q,attach=false){
 const body=new FormData();body.set('q',JSON.stringify(q))
 if(attach)body.set('file',new File(['ҚАЗ / РУС'],'план.txt'))
 const res=await handler.POST(new Request('https://test.invalid/api',{method:'POST',headers:{'x-oylab':'1'},body}))
 const result=await res.json()
 if(result.credentials)return result.credentials
 assert.deepEqual(result,{ok:true})
 }
 const get=async()=>await (await handler.GET(new Request('https://test.invalid/api'))).json()
 const download=k=>handler.GET(new Request('https://test.invalid/api?file='+k))
 await post({op:'start',name:'Director',school:'Мектеп'})
 const credentials=await post({op:'add',role:handler.roles[2],name:'Staff',email:'staff@example.org'})
 const id=(await get()).people[1].id
 await post({op:'assign',id})
 await post({op:'slot',a:'2099-01-12T11:00',b:'2099-01-12T11:30'})
 const slot=(await get()).slots[0].id
 userId='parent'
 await post({op:'book',id:slot,name:'Visitor',phone:'000'})
 assert.equal((await get()).locked,true)
 await assert.rejects(post({op:'login',...credentials}))
 userId='staff'
 assert.equal((await get()).locked,true)
 await assert.rejects(post({op:'login',login:credentials.login,password:'invalid'}))
 await post({op:'login',...credentials})
 assert.equal((await get()).id,id)
 assert(!JSON.stringify(await get()).includes('hash'))
 await post({op:'hours',from:'10:00',to:'17:00'})
 await post({op:'block',title:'Курс',a:'2099-02-01T10:00',b:'2099-02-03T17:00'})
 await post({op:'tasks',rows:[{who:id,title:'Тексеру',a:'2099-01-10T10:00',b:'2099-01-10T12:00'}]},true)
 await post({op:'done',comment:'Готово',id:(await get()).tasks[0].id})
 userId='director'
 const previous=await get()
 db.close();db=new DatabaseSync(dbFile);handler=load()
 const s=await get()
 assert.deepEqual(s,previous)
 assert.equal(s.school,'Мектеп');assert.equal(s.manager,id)
 assert.equal(s.people[1].from,'10:00');assert.equal(s.people[1].blocks[0].title,'Курс')
 assert.equal(s.slots[0].phone,'000');assert.equal(s.tasks[0].done,true)
 assert.equal(s.tasks[0].title,'Тексеру')
 const key=s.tasks[0].file.key
 assert.equal(await (await download(key)).text(),'ҚАЗ / РУС')
 const replacement=await post({op:'issue',id})
 userId='staff'
 assert.equal((await get()).locked,true)
 await assert.rejects(post({op:'login',...credentials}))
 await post({op:'login',...replacement})
 await post({op:'logout'})
 assert.equal((await get()).locked,true)
 userId='parent'
 const guest=await (await handler.GET(new Request('https://test.invalid/api?parents=1'))).json()
 assert.equal(guest.tasks.length,0)
 assert.equal(guest.slots.length,0)
 userId=null
 assert.deepEqual(await get(),{locked:true,signed:false})
 userId='parent'
 assert.equal((await download(key)).status,403)
 console.log('PASS: persisted school, users, role, hours, absence, task, status, attachment, booking, access checks')
}finally{db.close();rmSync(dir,{recursive:true,force:true})}
