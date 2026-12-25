// @ts-nocheck
import {kk} from "./kk"
export async function word(file,people){
 const buf=await file.arrayBuffer(),v=new DataView(buf),u=i=>v.getUint16(i,true),l=i=>v.getUint32(i,true),str=(i,n)=>new TextDecoder().decode(new Uint8Array(buf,i,n))
 let i=buf.byteLength-22
 while(i>0&&l(i)!==0x06054b50)i--
 for(let j=l(i+16);j<i;j+=46+u(j+28)+u(j+30)+u(j+32)){
 if(str(j+46,u(j+28))!=='word/document.xml')continue
 let k=l(j+42),start=k+30+u(k+26)+u(k+28)
 if(l(j+24)>15000000)throw Error()
 const blob=new Blob([buf.slice(start,start+l(j+20))])
 const xml=new DOMParser().parseFromString(u(j+10)?await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():await blob.text(),'application/xml')
 const tags=(x,t)=>Array.from(x.getElementsByTagNameNS('*',t)),rows=tags(xml,'tr').map(r=>tags(r,'tc').map(c=>tags(c,'t').map(x=>x.textContent).join('').trim()))
 const h=rows.findIndex(r=>r.some(x=>/ответствен|жауапты/i.test(x)))
 if(h<0)throw Error()
 const idx=re=>rows[h].findIndex(x=>re.test(x)),a=idx(/ответствен|жауапты/i),b=idx(/срок|дат|мерзім|күні/i),c=idx(/тем|мероприят|задач|содержание|вопрос|іс[- ]?шара|тақыры|мазмұн|тапсырма/i)
 if(b<0||c<0)throw Error()
 return rows.slice(h+1).filter(r=>r[c]).map(r=>{
 let m=r[b]?.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/),d=m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):''
 const found=people.filter(p=>[p.role,kk[p.role]||p.role,...p.name.split(' ').filter(x=>x.length>3)].some(n=>(r[a]||'').toLowerCase().includes(n.toLowerCase())))
 return {title:r[c],raw:r[a]+' · '+r[b],who:found.length===1?found[0].id:'',a:d?d+'T09:00':'',b:d?d+'T17:00':''}
 })
 }throw Error()
}
