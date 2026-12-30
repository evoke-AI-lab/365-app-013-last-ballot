// These letters describe the function of a whole word card, never an individual word.
// Every permitted fragment has at least one path to a complete clause.
export const parts='SPVOTMAICGRJF'
export const roles=[
 ['角色','Who'],['地點','Place'],['動作','Action'],['事物','What'],
 ['時間','Time'],['方式','How'],['描述','Detail'],['活動','Activity'],
 ['原因','Reason'],['目的','Purpose'],['後續','Ending'],['連接','Link'],['短句','Clause']
]
export const samples=[
 ['小狐狸','the fox'],['在月球上','on the moon'],['烤了','baked'],['一個蛋糕','a cake'],
 ['昨天','yesterday'],['小心地','carefully'],['戴着草帽的','wearing a straw hat'],['翻了個筋斗','did a cartwheel'],
 ['因為天黑了','because it was dark'],['為了找星星','to find a star'],['連月亮也笑了','and even the moon laughed'],['然後','and then'],['風箏飛走了','a kite flew away']
]
export const cues=[
 ['誰做了這件事？','Who did it?'],['在哪裏發生？','Where did it happen?'],['做了甚麼？後面還要接事物。','What did someone do to an object?'],
 ['動作涉及甚麼？記得用量詞。','What did the action involve? Use a, an or the.'],['甚麼時候發生？','When did it happen?'],
 ['怎樣做？試用「……地」。','How did they do it? Try an adverb.'],['角色有甚麼特徵？試用「……的」。','Describe the character using an -ing phrase.'],
 ['做了甚麼？試寫一個不需補上事物的動作。','Give a past action that needs no object.'],
 ['為甚麼？以「因為」開頭。','Start a reason with “because”.'],['有甚麼目的？以「為了」開頭。','Start a purpose with “to”.'],
 ['加一個有主語和動作的結局。','Add a clause beginning with “and” or “but”.'],['用哪個詞接續兩件事？','Link two events with “and then” or “but then”.'],['用一句短句說出誰做了甚麼。','Give a short event with a subject and a verb.']
]
export const kind=c=>parts[c.part]
export const say=(card,en)=>card.custom??card.words[+en]
export const signature=seq=>seq.map(kind).join('')

// The two languages generate their own families of sentences. A card cannot be
// dropped into a gap. Index only contiguous runs of real grammatical paths.
function language(en){
 const full=new Set(),prefix=new Set(['']),fragment=new Set()
 const add=s=>{
  if(new Set(s).size!==s.length)return
  if(s.includes('G')&&s.includes('C'))return
  if(s.includes('R')&&s.includes('C'))return
  full.add(s)
 }
 if(en){
  for(const head of ['','T','P','TP','C','G'])
  for(const attr of ['S','AS','SA'])
  for(const act of ['VO','I','MVO','MI','VOM','IM'])
  for(const tail of ['','P','T','PT','G','C','R','PG','PC','PR','TR','PTR','PTC','PTG'])
   add(head+attr+act+tail)
 }else{
  for(const head of ['','T','P','TP','C','G','TC','TG'])
  for(const attr of ['S','AS'])
  for(const mid of ['','T','P','G','TP','GP','TG','TGP'])
  for(const act of ['VO','I','MVO','MI'])
  for(const tail of ['','C','R'])
   add(head+attr+mid+act+tail)
 }
 for(const head of ['','T','P','C','G'])
 for(const tail of en?['','P','T','C','G','R']:['','C','R'])add(head+'F'+tail)
 for(const path of full)for(let end=1;end<=path.length;end++){
  prefix.add(path.slice(0,end))
  for(let start=0;start<end;start++)fragment.add(path.slice(start,end))
 }
 return {full,prefix,fragment}
}
export const grammar=[language(false),language(true)]
function analyse(key,en){
 const {full,prefix,fragment}=grammar[+en]
 if(!key.includes('J'))return {valid:fragment.has(key),full:full.has(key)}
 // A linking card opens a second clause only after a finished first one.
 const pair=key.split('J')
 if(pair.length!==2||!full.has(pair[0])||pair[0].endsWith('R'))return {valid:false,full:false}
 return {valid:prefix.has(pair[1]),full:full.has(pair[1])}
}
export const complete=(seq,en)=>analyse(signature(seq),en).full
export const legalText=(seq,en)=>analyse(signature(seq),en).valid
export const assemble=(seq,card,end)=>end===0?[card,...seq]:[...seq,card]
export function ends(seq,card,en){
 if(seq.some(c=>say(c,en).toLowerCase()===say(card,en).toLowerCase()))return []
 const key=signature(seq),next=kind(card)
 const front=analyse(next+key,en).valid,back=analyse(key+next,en).valid
 return front?(back?[0,1]:[0]):back?[1]:[]
}
const lowerWord=s=>s.replace(/^(The|A|An|To|On|When|In|With|And|But|Because|At|By|Under|Behind|Near|From)\b/u,x=>x.toLowerCase())
const capital=s=>s.slice(0,1).toUpperCase()+s.slice(1)
// Only punctuation and sentence-initial casing change. Every original card stays put.
export function tokens(seq,en){
 let seenWho=false,seenAction=false
 return seq.map((c,i)=>{
  const type=kind(c),prev=i?kind(seq[i-1]):'',next=seq[i+1]?kind(seq[i+1]):''
  let word=say(c,en)
  if(en)word=i?lowerWord(word):capital(word)
  const before=i&&(type==='J'||type==='R'||(!en&&type==='C'&&seenAction))?(en?', ':'，'):i&&en?' ':''
  const isIntro=!seenWho&&!seenAction&&next&&!['J','R'].includes(next)
  const split=isIntro&&(type==='T'||type==='P'||type==='C'||type==='G'||en&&type==='A'&&next==='S')
  if(type==='S')seenWho=true
  if('VIOF'.includes(type))seenAction=true
  if(type==='J'){seenWho=false;seenAction=false}
  return {card:c,word,before,after:split?(en?',':'，'):''}
 })
}
export function sentence(seq,en){
 if(!seq.length)return ''
 const result=tokens(seq,en).map(t=>t.before+t.word+t.after).join('')
 return result+(complete(seq,en)?(en?'.':'。'):'…')
}
export function suggest(seq,en,options=[]){
 const key=signature(seq).split('J').at(-1)
 const best=key.endsWith('V')?'O':key==='O'?'V':!/[SF]/.test(key)?'S':!/[VIF]/.test(key)?'I':'T'
 const order=Array.from(new Set(options.map(m=>m.card.part)))
 const part=order.includes(parts.indexOf(best))?parts.indexOf(best):order[0]
 if(part!==undefined)return en?'Look for a card marked '+roles[part][1]+'. Which end fits?':'試試「'+roles[part][0]+'」牌，應該接在哪一端？'
 return en?'No match. Draw one and turn up the next card.':'暫時無牌可接。抽一張入手，再翻一張開新句。'
}
