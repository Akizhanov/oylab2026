export function reminders(tasks,user,now){
 if(!user||!now)return []
 const current=Date.parse(now+'Z')
 return tasks.flatMap(t=>{
  if(t.done||t.who!==user)return []
  const minutes=Math.ceil((Date.parse(t.b+'Z')-current)/60000)
  if(!Number.isFinite(minutes)||minutes>4320)return []
  const date=t.b.slice(0,10)
  const thresholds=[0,5,15,30,60,180]
  if(t.a&&t.a.slice(0,10)<date)thresholds.push(1440,2880,4320)
  // Use the deadline's Astana calendar date, regardless of device timezone.
  const morning=(Date.parse(t.b+'Z')-Date.parse(date+'T09:00Z'))/60000
  if(morning>0)thresholds.push(morning)
  const stage=Math.min(...thresholds.filter(n=>minutes<=n))
  if(!Number.isFinite(stage))return []
  return [{task:t,minutes,stage,key:[user,t.id,t.b,stage].join('|')}]
 }).sort((a,b)=>Number(a.minutes<=0)-Number(b.minutes<=0)||a.minutes-b.minutes)
}
export function caption(minutes,kz){
 if(minutes<0)return kz?'Мерзімі өтті':'Срок истёк'
 if(minutes===0)return kz?'Тапсыру уақыты келді':'Срок сдачи наступил'
 if(minutes>=60){
  const days=Math.floor(minutes/1440),hours=Math.floor(minutes%1440/60),mins=minutes%60
  const parts=[]
  if(days)parts.push(days+(kz?' күн':days===1?' день':' дня'))
  if(hours)parts.push(hours+(kz?' сағ':' ч'))
  if(!days&&mins)parts.push(mins+' мин')
  return kz?parts.join(' ')+' қалды':'До сдачи '+parts.join(' ')
 }
 return kz?minutes+' мин қалды':'До сдачи '+minutes+' мин'
}
export function ring(context){
 if(context?.state!=='running')return false
 try{
  for(const delay of [0,.38]){
   const time=context.currentTime+delay
   const tone=context.createOscillator(),volume=context.createGain()
   tone.type='sine';tone.frequency.value=820
   volume.gain.setValueAtTime(.001,time)
   volume.gain.exponentialRampToValueAtTime(.14,time+.02)
   volume.gain.exponentialRampToValueAtTime(.001,time+.31)
   tone.connect(volume);volume.connect(context.destination)
   tone.start(time);tone.stop(time+.32)
  }
  return true
 }catch{return false}
}
export function signal(items,played,play){
 const fresh=items.filter(x=>!played.has(x.key))
 if(!fresh.length||!play(fresh))return
 for(const x of fresh)played.add(x.key)
}
