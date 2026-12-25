// @ts-nocheck
import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '../chatgpt-auth'
import {roles,change,free,stamp} from '../model'
export const dynamic='force-dynamic'
const json=x=>Response.json(x,{headers:{'Cache-Control':'private, no-store'}})
async function derive(password,salt){
 const enc=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits'])
 return Array.from(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:enc.encode(salt)},key,256))).join('-')
}
function digits(n){
 let result=''
 while(result.length<n)for(const b of crypto.getRandomValues(new Uint8Array(16))){
 if(b<250)result+=String(b%10)
 }
 return result.slice(0,n)
}
async function issue(s,p){
 const login=p.access?.login||String(1000+s.people.indexOf(p))
 const password=digits(8),salt=crypto.randomUUID()
 p.access={login,salt,hash:await derive(password,salt),failures:0,until:0}
 return {name:p.name,login,password}
}
async function run(req){
 const user=await getChatGPTUser()
 if(!user)return req.method==='POST'?json({error:'Войдите в кабинет'}):json({locked:true,signed:false})
 const db=env.DB, row=await db.prepare('SELECT * FROM school WHERE id=1').first()
 const post=req.method==='POST'
 if(post&&(!user||req.headers.get('x-oylab')!=='1'))return json({error:'Войдите в аккаунт школы или родителя'})
 const form=post?await req.formData():null,q=post?JSON.parse(form.get('q')):{}
 if(!row){
 if(q.op==='start'&&user&&q.name.trim()&&q.school.trim()){
 await db.prepare('INSERT INTO school VALUES(1,?,0)').bind(JSON.stringify({school:q.school,people:[{name:q.name,role:roles[0],id:'0',activeUntil:Date.now()+28800000,key:user.userId,email:user.email.toLowerCase(),blocks:[],from:'08:00',to:'18:00'}],tasks:[],slots:[]})).run()
 return json({ok:true})}
 return json({empty:true})}
 const s=JSON.parse(row.data)
 const account=s.people.find(x=>x.key===user.userId)||s.people.find(x=>!x.key&&x.email===user.email.toLowerCase())
 const director=account?.id==='0'&&account.key===user.userId
 const now=Date.now()
 if(q.op==='login'){
 const deny={error:'Проверьте аккаунт, логин и пароль'}
 if(!director){
 const a=account?.access
 if(!a||a.blocked>now||q.login!==a.login||typeof q.password!=='string'||q.password.length>32)return json(deny)
 if(await derive(q.password.replace(/\s/g,''),a.salt)!==a.hash){
 if(++a.failures>=5){a.blocked=now+900000;a.failures=0}
 await save();return json(deny)
 }
 a.failures=0;a.blocked=0;account.key=user.userId
 }else if(!q.director)return json({error:'Выберите вход директора'})
 account.activeUntil=now+28800000
 await save();return json({ok:true})
 }
 if(q.op==='logout'){
 if(account){account.activeUntil=0;await save()}
 return json({ok:true})
 }
 const me=account?.key===user.userId&&account.activeUntil>now?account:null
 const isParent=new URL(req.url).searchParams.has('parents')
 if(!me&&new URL(req.url).searchParams.has('file'))return new Response(null,{status:403})
 if(!me&&!isParent&&q.op!=='book')return json({locked:true,signed:true,director,error:post?'Войдите в кабинет':undefined})
 if(!me&&post&&q.op!=='book')return json({error:'Нет доступа'})
 async function save(){
 const result=await db.prepare('UPDATE school SET data=?,rev=rev+1 WHERE id=1 AND rev=?').bind(JSON.stringify(s),row.rev).run()
 if(!result.meta.changes)throw Error('График изменился. Обновите страницу и повторите.')
 row.rev++
 }
 const id=me?.id,boss=id==='0'
 if(post){
 delete q.file
 const f=form.get('file')
 if(f&&me&&q.op==='tasks'){
 if(f.size>10485760)throw Error('Максимальный размер файла 10 МБ')
 q.file={key:crypto.randomUUID(),name:f.name}}
 if(q.op==='issue'){
 const p=s.people.find(x=>x.id===q.id&&x.id!=='0')
 if(!boss||!p)throw Error('Нет доступа')
 p.activeUntil=0
 const credentials=await issue(s,p)
 await save();return json({credentials})
 }
 change(s,id,q)
 if(q.op==='add'){
 const credentials=await issue(s,s.people.at(-1))
 await save();return json({credentials})
 }
 if(q.file)await env.BUCKET.put(q.file.key,await f.arrayBuffer())
 await save();return json({ok:true})
 }
 const tasks=me?s.tasks.filter(x=>boss||x.who===id||x.by===id):[]
 const key=new URL(req.url).searchParams.get('file')
 if(key){
 if(!tasks.some(t=>t.file?.key===key))return new Response(null,{status:403})
 const f=await env.BUCKET.get(key)
 return new Response(f.body,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':'attachment','Cache-Control':'no-store'}})}
 return json({id,school:s.school,manager:me?s.manager:null,people:s.people.filter(x=>me||(roles.slice(0,2).includes(x.role)&&s.slots.some(t=>t.who===x.id&&!t.name&&t.a>stamp()&&free(x,t.a,t.b)))).map(({id,name,role,from,to,blocks,access,email})=>({id,name,role,from:me?from:"00:00",to:me?to:"23:59",blocks:me?blocks:[],login:boss?access?.login:undefined,email:boss?email:undefined})),tasks,slots:s.slots.filter(x=>me||(!x.name&&x.a>stamp()&&free(s.people.find(p=>p.id===x.who),x.a,x.b))).map(x=>boss||x.who===id?x:{id:x.id,who:x.who,a:x.a,b:x.b,name:x.name?'Занято':''})})
}
export const GET=run
export async function POST(req){try{return await run(req)}catch(e){return json({error:e.message})}}
