import {roles,stamp,free,change} from '../app/model.ts'
const enc=new TextEncoder()
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')
const digest=async x=>hex(await crypto.subtle.digest('SHA-256',enc.encode(x)))
async function hash(value,salt){
 const key=await crypto.subtle.importKey('raw',enc.encode(value),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:enc.encode(salt)},key,256))
}
function digits(n){
 let s=''
 while(s.length<n)for(const b of crypto.getRandomValues(new Uint8Array(16)))if(b<250)s+=b%10
 return s.slice(0,n)
}
const json=(x,cookie)=>Response.json(x,{headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...(cookie?{'Set-Cookie':cookie}:{})}})
const cookie=(token,age=28800)=>'__Host-oylab='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age
const locked={locked:true}
const fail=error=>json({error})
const setup=[
'CREATE TABLE IF NOT EXISTS schools(code TEXT PRIMARY KEY, data TEXT NOT NULL, rev INTEGER NOT NULL)',
'CREATE TABLE IF NOT EXISTS accounts(login TEXT PRIMARY KEY,school TEXT NOT NULL,person TEXT NOT NULL,salt TEXT NOT NULL,pass TEXT NOT NULL,tries INTEGER DEFAULT 0,blocked INTEGER DEFAULT 0,session TEXT,expires INTEGER DEFAULT 0,UNIQUE(school,person))',
'CREATE INDEX IF NOT EXISTS sessions ON accounts(session)'
]
let ready
async function handle(req,env){
 const url=new URL(req.url),post=req.method==='POST',db=env.DB
 if(url.pathname!=='/api')return env.ASSETS.fetch(req)
 if(post&&(req.headers.get('origin')!==url.origin||req.headers.get('x-oylab')!=='1'))return new Response(null,{status:403})
 if(!post&&req.method!=='GET')return new Response(null,{status:405})
 if(Number(req.headers.get('content-length'))>11534336)return fail('Максимальный размер файла 10 МБ')
 const sql=(s,...args)=>db.prepare(s).bind(...args)
 if(!ready)ready=db.batch(setup.map(s=>db.prepare(s))).catch(e=>{ready=null;throw e})
 await ready
 const form=post?await req.formData():null,q=post?JSON.parse(form.get('q')):{}
 const now=Date.now(),op=q.op
 if(['start','login','book'].includes(op)&&!(await env.LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'dev'})).success)return fail('Повторите через минуту')
 const token=(req.headers.get('cookie')||'').match(/(?:^|; *)__Host-oylab=([0-9a-f-]{36})/)?.[1]
 const account=token?await sql('SELECT login,school,person FROM accounts WHERE session=? AND expires>?',await digest(token),now).first():null
 if(op==='logout'){
 if(token)await sql('UPDATE accounts SET session=NULL WHERE session=?',await digest(token)).run()
 return json({ok:true},cookie('',0))
 }
 const deny=()=>fail('Проверьте логин и пароль')
 if(op==='login'){
 const login=String(q.login).replace(/\s/g,''),password=String(q.password).replace(/\s/g,'')
 if(!/^\d{8}$/.test(login)||!/^\d{10}$/.test(password))return deny()
 const row=await sql('SELECT * FROM accounts WHERE login=?',login).first()
 if(!row||row.blocked>now)return deny()
 if(await hash(password,row.salt)!==row.pass){
 await sql('UPDATE accounts SET blocked=CASE WHEN tries>=4 THEN ? ELSE blocked END,tries=(tries+1)%5 WHERE login=?',now+900000,login).run()
 return deny()
 }
 const raw=crypto.randomUUID()
 const ok=await sql('UPDATE accounts SET session=?,expires=?,tries=0,blocked=0 WHERE login=? AND pass=? AND blocked<=?',await digest(raw),now+28800000,login,row.pass,now).run()
 return ok.meta.changes?json({ok:true},cookie(raw)):deny()
 }
 async function issue(code,p,start=false){
 const login=p.login||digits(8),password=digits(10),salt=crypto.randomUUID(),raw=crypto.randomUUID()
 const statement=sql('INSERT INTO accounts(login,school,person,salt,pass,session,expires) VALUES(?,?,?,?,?,?,?) ON CONFLICT(school,person) DO UPDATE SET pass=excluded.pass,salt=excluded.salt,session=NULL,expires=0,tries=0,blocked=0',login,code,p.id,salt,await hash(password,salt),start?await digest(raw):null,start?now+28800000:0)
 p.login=login
 return {statement,raw,credentials:{login,password,name:p.name}}
 }
 if(op==='start'){
 if(account||!q.school?.trim()||!q.name?.trim()||q.school.length>180||q.name.length>150)return fail('Проверьте данные')
 const code=crypto.randomUUID(),p={id:'0',name:q.name.trim(),role:roles[0],from:'08:00',to:'18:00',blocks:[]}
 const grant=await issue(code,p,true)
 await db.batch([sql('INSERT INTO schools VALUES(?,?,0)',code,JSON.stringify({school:q.school.trim(),people:[p],slots:[],tasks:[]})),grant.statement])
 return json({credentials:grant.credentials},cookie(grant.raw))
 }
 const parent=url.searchParams.get('parents'),code=parent||account?.school,id=parent?null:account?.person
 if(!code)return post?deny():json(locked)
 const row=await sql('SELECT * FROM schools WHERE code=?',code).first()
 if(!row)return json(locked)
 const s=JSON.parse(row.data),boss=id==='0',me=s.people.find(p=>p.id===id)
 if(parent&&post&&op!=='book')return fail('Нет доступа')
 if(!parent&&!me)return json(locked)
 if(post){
 delete q.file
 const f=form.get('file')
 if(op==='issue'){
 const p=s.people.find(p=>p.id===q.id&&p.id!=='0')
 if(!boss||!p)return fail('Нет доступа')
 const grant=await issue(code,p)
 await grant.statement.run()
 return json({credentials:grant.credentials})
 }
 if(op==='add')q.email=crypto.randomUUID()
 if(f&&op==='tasks'&&me){
 if(f.size>10485760)return fail('Максимальный размер файла 10 МБ')
 q.file={name:f.name,key:code+'/'+crypto.randomUUID()}
 }
 if(op==='book'&&(typeof q.phone!=='string'||typeof q.name!=='string'||q.name.length>120||q.phone.length>40))return fail('Укажите имя и телефон')
 if(op==='tasks'&&(!Array.isArray(q.rows)||!q.rows.length||q.rows.length>500))return fail('Проверьте данные')
 try{change(s,id,q)}catch(e){return fail(e.message)}
 const grant=op==='add'?await issue(code,s.people.at(-1)):null
 const data=JSON.stringify(s)
 if(enc.encode(data).length>1800000)return fail('Достигнут лимит школы')
 if(q.file)await env.BUCKET.put(q.file.key,await f.arrayBuffer())
 const save=sql('UPDATE schools SET data=?,rev=rev+1 WHERE code=? AND rev=?',data,code,row.rev)
 if(grant){
 const guard=sql('INSERT INTO schools(code,data,rev) SELECT code,data,rev FROM schools WHERE code=? AND rev<>?',code,row.rev)
 // A stale revision triggers a duplicate primary key and rolls back the entire batch.
 await db.batch([guard,save,grant.statement])
 return json({credentials:grant.credentials})
 }
 const ok=await save.run()
 if(!ok.meta.changes){if(q.file)await env.BUCKET.delete(q.file.key);return fail('График изменился. Обновите страницу и повторите.')}
 return json({ok:true})
 }
 const tasks=me?s.tasks.filter(t=>boss||t.who===id||t.by===id):[]
 const key=url.searchParams.get('file')
 if(key){
 if(!tasks.some(t=>t.file?.key===key))return new Response(null,{status:403})
 const file=await env.BUCKET.get(key)
 if(!file)return new Response(null,{status:404})
 return new Response(file.body,{headers:{'Cache-Control':'private,no-store','Content-Type':'application/octet-stream','Content-Disposition':'attachment','X-Content-Type-Options':'nosniff'}})
 }
 const slots=s.slots.filter(x=>me||(!x.name&&x.a>stamp()&&free(s.people.find(p=>p.id===x.who),x.a,x.b))).map(x=>boss||x.who===id?x:{id:x.id,who:x.who,a:x.a,b:x.b,name:x.name?'Занято':''})
 const people=s.people.filter(p=>me||slots.some(x=>x.who===p.id)).map(({id,name,role,from,to,blocks,login,schedule})=>({id,name,role,schedule:me?schedule:undefined,from:me?from:'00:00',to:me?to:'23:59',blocks:me?blocks:[],login:boss?login:undefined}))
 return json({school:s.school,code,id,people,slots,tasks,manager:me?s.manager:null})
}
export default {async fetch(req,env){try{return await handle(req,env)}catch{return fail('Ошибка сохранения. Обновите страницу и повторите.')}}}
