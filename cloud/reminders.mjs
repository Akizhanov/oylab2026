export function reminders(tasks,user,now){
 if(!user||!now)return []
 const current=Date.parse(now+'Z')
 return tasks.flatMap(t=>{
  if(t.done||t.who!==user)return []
  const minutes=Math.ceil((Date.parse(t.b+'Z')-current)/60000)
  if(!Number.isFinite(minutes)||minutes>30)return []
  const stage=minutes<=0?0:minutes<=5?5:minutes<=15?15:30
  return [{task:t,minutes,stage,key:[user,t.id,t.b,stage].join('|')}]
 }).sort((a,b)=>Number(a.minutes<=0)-Number(b.minutes<=0)||a.minutes-b.minutes)
}
export function caption(minutes,kz){
 if(minutes<0)return kz?'Мерзімі өтті':'Срок истёк'
 if(minutes===0)return kz?'Тапсыру уақыты келді':'Срок сдачи наступил'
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
