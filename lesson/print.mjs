import {tokens,complete} from './grammar.mjs'
import {explorer} from './art.mjs'
const navy='#192f50',ivory='#fffcf4',muted='#435b79',orange='#9a3e26'
const family='"Avenir Next", "Trebuchet MS", "PingFang TC", "Noto Sans CJK TC", system-ui, sans-serif'
function box(ctx,x,y,w,h,r,c){
 ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
}
function label(ctx,value,x,y,size,colour=navy,weight=660){
 ctx.fillStyle=colour;ctx.font=weight+' '+size+'px '+family;ctx.fillText(value,x,y)
}
export function rangeOf(g,page){
 const size=16,start=Math.floor(page/size)*size
 return {size,start,end:Math.min(start+size,g.lines.length)}
}
function lines(ctx,seq,en){
 const s=typeof Intl.Segmenter==='function'?new Intl.Segmenter(en?'en':'zh-HK',{granularity:en?'word':'grapheme'}):null
 const all=typeof Intl.Segmenter==='function'?new Intl.Segmenter(en?'en':'zh-HK',{granularity:'grapheme'}):null
 const result=[[]],mark=Math.max(...seq.map(c=>c.turn))
 let x=0
 ctx.font='720 27px '+family
 for(const [i,{before,word,after,card}] of tokens(seq,en).entries()){
  const value=before+word+after+(i===seq.length-1?(complete(seq,en)?(en?'.':'。'):'…'):'')
  const words=s?Array.from(s.segment(value),v=>v.segment):[...value]
  const parts=words.flatMap(w=>ctx.measureText(w).width<=774?[w]:all?Array.from(all.segment(w),v=>v.segment):[...w])
  for(const chunk of parts){
   const width=ctx.measureText(chunk).width
   if(x+width>774&&!/^[。，.,…]$/.test(chunk)){result.push([]);x=0}
   if(!chunk.trim()&&!x)continue
   result.at(-1).push({chunk,width,x,custom:!!card.custom,changed:card.turn===mark})
   x+=width
  }
 }
 return result
}
export async function exportBook(g,who,download,page){
 const en=g.en,range=rangeOf(g,page)
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const img=new Image()
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(explorer().replace('<svg ','<svg width="768" height="496" '))
 await img.decode()
 const entries=g.lines.slice(range.start,range.end).map(q=>({rows:lines(ctx,q,en),n:q.length,done:complete(q,en),writers:q.filter(c=>c.custom).map(c=>who(c.seat))}))
 const h=340+entries.reduce((v,e)=>v+81+e.rows.length*39,0)
 const scale=Math.min(1.5,7900/h,Math.sqrt(14500000/(1000*h)))
 canvas.width=Math.round(1000*scale);canvas.height=Math.round(h*scale)
 ctx.scale(scale,scale)
 ctx.fillStyle='#f4ecdc';ctx.fillRect(0,0,1000,h)
 box(ctx,30,30,940,205,25,'#203a67')
 for(let i=0;i<30;i++){ctx.fillStyle=i%3?'#6c83aa':'#ffd476';ctx.beginPath();ctx.arc(50+(i*643)%895,48+(i*47)%168,i%3+1,0,Math.PI*2);ctx.fill()}
 label(ctx,en?'SENTENCE SWITCH':'造句接龍',70,82,21,'#ffdf82',820)
 label(ctx,en?'My sentence journal':'我的句子簿',68,143,46,ivory,820)
 label(ctx,en?'Lines '+(range.start+1)+'–'+range.end+'   ·   '+g.turns+' turns':'第 '+(range.start+1)+' 至 '+range.end+' 句　·　共 '+g.turns+' 回合',70,195,23,'#e3f3ff')
 ctx.drawImage(img,625,41,302,195)
 let y=259
 for(const [j,e] of entries.entries()){
  const height=67+39*e.rows.length
  box(ctx,30,y,940,height,18,ivory)
  box(ctx,56,y+20,64,62,17,e.done?'#95e5c2':'#ffdc83')
  ctx.textAlign='center';label(ctx,String(range.start+j+1),88,y+61,26,navy,800);ctx.textAlign='left'
  const own=e.writers.length?(en?'   ·   Original words by ':'　·　自創詞組來自')+e.writers.join(en?' & ':'、'):''
  const status=e.done?(en?'Complete':'完整句'):(en?'To continue':'待續')
  label(ctx,status+'   ·   '+e.n+(en?e.n===1?' card':' cards':' 張牌')+own,144,y+36,20,e.done?'#116e57':muted,720)
  for(const [r,row] of e.rows.entries())for(const bit of row){
   const x=144+bit.x,base=y+78+39*r
   if(bit.custom)box(ctx,x,base+6,bit.width+1,4,1.4,'#dd8c30')
   label(ctx,bit.chunk,x,base,27,bit.changed?orange:navy,720)
  }
  y+=height+14
 }
 label(ctx,en?'Rust = last card    ·    Underline = your own words':'紅字是最後加上的牌，底線標示自創詞組。',48,h-36,22,muted)
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw Error('PNG unavailable')
 download((en?'Sentence-Switch':'造句接龍')+(g.lines.length>range.size?'-'+(range.start+1)+'-'+range.end:'')+'.png',blob,'image/png')
}
