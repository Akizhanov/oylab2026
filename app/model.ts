// @ts-nocheck
export const roles=['Директор','Заместитель директора','Секретарь','Делопроизводитель','Главный бухгалтер','Социальный педагог','Педагог-психолог']
export const stamp=()=>new Date(Date.now()+18000000).toISOString().slice(0,16)
export const day=(d,n=0)=>new Date(Date.parse(d.slice(0,10))+86400000*n).toISOString().slice(0,10)
export const overlaps=(a,b,c,d)=>a<d&&c<b
export function hoursOn(p,date){
 return p.schedule?.[date]||{from:p.from,to:p.to,off:false}
}
export function free(p,a,b){
 const start=hoursOn(p,a.slice(0,10)),end=hoursOn(p,b.slice(0,10))
 return !start.off&&!end.off&&a.slice(11)>=start.from&&a.slice(11)<start.to&&b.slice(11)>end.from&&b.slice(11)<=end.to&&!p.blocks.some(x=>overlaps(a,b,x.a,x.b))
}
export function canAssign(s,p){
 return !!p&&(p.id==='0'||p.id===s.manager||p.role===roles[2])
}
export function change(s,id,q){
 const p=s.people.find(x=>x.id===id),boss=id==='0',find=i=>s.people.find(x=>x.id===i)
 function check(ok,msg='Нет доступа'){if(!ok)throw Error(msg)}
  function range({a,b}){check([a,b].every(x=>/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(x)&&isFinite(Date.parse(x)))&&a<b,'Проверьте дату и время')}
 const uid=()=>crypto.randomUUID()
 if(q.op==='book'){
 const x=s.slots.find(x=>x.id===q.id)
 check(x&&!x.name&&x.a>stamp()&&free(find(x.who),x.a,x.b),'Время недоступно')
 check(q.name.trim()&&q.phone.trim(),'Укажите имя и телефон')
 Object.assign(x,{name:q.name,phone:q.phone});return}
 check(p)
 switch(q.op){
 case 'add':
 check(boss&&roles.slice(1).includes(q.role))
 check(q.role!==roles[1]||s.people.filter(x=>x.role===roles[1]).length<11,'Уже 11 заместителей')
 check(q.name.trim()&&q.email&&!s.people.some(x=>x.email===q.email.toLowerCase()),'Проверьте имя и почту')
 s.people.push({name:q.name.trim(),role:q.role,email:q.email.toLowerCase(),id:uid(),blocks:[],from:'08:00',to:'18:00'});break
 case 'assign':check(boss&&roles.slice(2,4).includes(find(q.id)?.role));s.manager=q.id;break
 case 'weekHours':{
 const now=stamp(),first=day(now,-((new Date(day(now)).getUTCDay()+6)%7))
 check(Array.isArray(q.days)&&q.days.length===7,'Проверьте часы')
 const schedule={...p.schedule}
 const valid=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)
 q.days.forEach(({date,from,to,off},i)=>{
 check(date===day(first,i)&&typeof off==='boolean'&&valid(from)&&valid(to)&&from<to,'Проверьте часы')
 schedule[date]={from,to,off}
 })
 p.schedule=schedule
 break}
 case 'hours':check(q.from<q.to,'Проверьте часы');Object.assign(p,{from:q.from,to:q.to});break
 case 'block':range(q);p.blocks.push({a:q.a,b:q.b,title:q.title,id:uid()});break
 case 'remove':p.blocks=p.blocks.filter(x=>x.id!==q.id);break
 case 'slot':range(q);check(roles.slice(0,2).includes(p.role)&&q.a>stamp()&&q.a.slice(0,10)===q.b.slice(0,10)&&free(p,q.a,q.b)&&!s.tasks.some(x=>!x.done&&x.a.slice(0,10)===x.b.slice(0,10)&&x.who===id&&overlaps(q.a,q.b,x.a,x.b))&&!s.slots.some(x=>x.who===id&&overlaps(q.a,q.b,x.a,x.b)),'Выберите свободное время в будущем');s.slots.push({id:uid(),who:id,a:q.a,b:q.b});break
 case 'done':{
 const t=s.tasks.find(x=>x.id===q.id)
 check(t&&(boss||t.who===id))
 check(!t.done,'Задача уже выполнена')
 const comment=typeof q.comment==='string'?q.comment.trim():''
 check(comment.length>0&&comment.length<=500,'Добавьте комментарий до 500 символов')
 Object.assign(t,{done:true,comment,completedBy:id,completedAt:new Date().toISOString()})
 break
 }
 case 'tasks':
 for(const t of q.rows){
 range(t);check(t.title.trim(),'Укажите задачу')
 const u=find(t.who);check(u&&(canAssign(s,p)||id===t.who))
 check(free(u,t.a,t.b)&&(t.a.slice(0,10)!==t.b.slice(0,10)||!s.slots.some(x=>x.who===u.id&&overlaps(t.a,t.b,x.a,x.b))),u.name+' недоступен в выбранное время. Проверьте график.')
 s.tasks.push({id:uid(),title:t.title,a:t.a,b:t.b,who:t.who,by:id,file:q.file||null,done:false})
 }break
 default:check(false)
 }
}
