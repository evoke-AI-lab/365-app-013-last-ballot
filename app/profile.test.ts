import {expect,it} from 'vitest'
const file='../lesson/profile.mjs',grammar='../lesson/grammar.mjs'

it('deals a single card from a counted deck with both ends available',async()=>{
 const {begin,playable,lineOf,cards}=await import(file)
 const starters=new Set<number>()
 for(const en of [false,true])for(let seed=1;seed<=96;seed++){
  const g=begin(seed,en,seed%2)
  const seen=new Set([...g.pile,...g.hands.flat().map((c:{id:number})=>c.id),lineOf(g)[0].id])
  expect(lineOf(g)).toHaveLength(1)
  expect(seen.size).toBe(cards.length)
  expect(g.pile.length).toBe(cards.length-11)
  expect(new Set(playable(g).map((p:{side:number})=>p.side))).toEqual(new Set([0,1]))
  starters.add(lineOf(g)[0].id)
 }
 expect(starters.size).toBeGreaterThan(30)
})

it('rejects a misplaced card intact and preserves all six original words in each language',async()=>{
 const {begin,step,lineOf,restore}=await import(file)
 const {complete,sentence}=await import(grammar)
 for(const en of [false,true]){
  const g=begin(30,en,0,false)
  const before=JSON.stringify(g)
  expect(step(g,7)).toBe(false)
  expect(JSON.stringify(g)).toBe(before)
  const moves=en?[8,1,2,1,3]:[8,1,1,1,1]
  for(const m of moves)expect(step(g,m)).toBe(true)
  const line=lineOf(g)
  expect(line).toHaveLength(6)
  expect(complete(line,en)).toBe(true)
  expect(sentence(line,en)).toBe(en?'This morning, the fox clumsily hugged a tree in a tree house.':'今天早上，小狐狸在樹屋裏笨拙地抱住了一棵樹。')
  expect(restore({seed:30,first:0,moves},en)).toEqual(g)
 }
})

it('draws one real card, turns another face up and passes exactly once, even with legal moves',async()=>{
 const {begin,step,lineOf,playable}=await import(file)
 const {kind}=await import(grammar)
 for(const en of [true,false]){
  const g=begin(105,en)
  expect(playable(g).length).toBeGreaterThan(0)
  for(let i=0;i<160;i++){
   const seat=g.turn,old=lineOf(g),hand=g.hands[seat].slice(),[one,two]=g.pile
   expect(step(g,0)).toBe(true)
   expect(g.hands[seat].slice(0,-1)).toEqual(hand)
   expect(g.hands[seat].at(-1).id).toBe(one)
   expect(lineOf(g)[0].id).toBe(two)
   expect(kind(lineOf(g)[0])).not.toBe('J')
   expect(g.lines.at(-2)).toEqual(old)
   expect(g.turn).toBe(1-seat)
   expect(g.turns).toBe(i+1)
  }
  expect(g.recycles).toBe(0)
  expect(g.packs).toBeGreaterThan(1)
  expect(g.lines).toHaveLength(161)
 }
})

it('allows a personal phrase once per seat and rejects old, forged and unfinished actions',async()=>{
 const {begin,step,valid,initial,restore}=await import(file)
 const g=begin(30,false,0,false)
 for(const phrase of ['','<script>','句號。','甲\n乙','甲'.repeat(15)])expect(step(g,[2,3,phrase])).toBe(false)
 expect(step(g,[2,3,'一架紙飛機'])).toBe(true)
 expect(step(g,0)).toBe(false)
 expect(step(g,8)).toBe(false)
 expect(step(g,6)).toBe(true)
 expect(step(g,[3,0,'戴眼鏡的小熊'])).toBe(true)
 expect(step(g,7)).toBe(true)
 expect(g.spent).toEqual([true,true])
 expect(step(g,[0,4,'明天'])).toBe(false)
 const data=initial()
 data.zh[0]={seed:30,first:0,moves:[-1]}
 expect(valid(data)).toBe(false)
 expect(()=>restore(data.zh[0],false)).toThrow()
 expect(valid({...initial(),rules:'old'})).toBe(false)
 expect(valid({...initial(),zh:[{seed:30,first:0,events:[]}]})).toBe(false)
})

it('allows a second clause only after a real first clause',async()=>{
 const {cards}=await import(file),{kind,complete,ends,sentence}=await import(grammar)
 const sample=(s:string)=>s.split('').map(x=>cards.find((c:unknown)=>kind(c)===x))
 for(const en of [false,true]){
  expect(ends(sample('S'),sample('J')[0],en)).toEqual([])
  expect(ends(sample('SVO'),sample('J')[0],en)).toEqual([1])
  expect(complete(sample('SVOJ'),en)).toBe(false)
  expect(complete(sample('SVOJSI'),en)).toBe(true)
  expect(sentence(sample('SVOJSI'),en)).toContain(en?', ':'，')
 }
})

it('ends on the last legal card even on fragments and alternates the next starter after three saved games',async()=>{
 const {begin,step,playable,initial,nextRound,valid,lineOf,playCode}=await import(file)
 const {complete}=await import(grammar)
 const data=initial()
 data.zh[0].seed=105
 let wonOnFragment=false
 for(let i=0;i<8;i++){
  const round=data.zh[0]
  expect(round.first).toBe(i%2)
  const g=begin(round.seed,false,round.first),opened=lineOf(g)[0].id
  while(g.winner<0&&g.turns<200){
   const option=playable(g)[0],move=option?playCode(option.at,option.side):0
   round.moves.push(move)
   expect(step(g,move)).toBe(true)
  }
  expect(g.winner).toBeGreaterThanOrEqual(0)
  expect(g.hands[g.winner]).toHaveLength(0)
  expect(step(g,0)).toBe(false)
  wonOnFragment ||= !complete(lineOf(g),false)
  data.zh=nextRound(data.zh,true,false,i+6)
  expect(lineOf(begin(data.zh[0].seed,false,data.zh[0].first))[0].id).not.toBe(opened)
  expect(valid(data,1)).toBe(true)
  expect(data.zh.length).toBeLessThanOrEqual(3)
 }
 expect(wonOnFragment).toBe(true)
 expect(valid(data,0)).toBe(false)
 data.zh[0].first=data.zh[1].first
 expect(valid(data,1)).toBe(false)
})

it('undo, redo and file receipts cannot roll a hidden language or mode backwards',async()=>{
 const m='../lesson/history.mjs'
 const {gameNotebook}=await import(m),{initial,valid}=await import(file)
 let lang='zh'
 const project=gameNotebook({key:'sentence-switch',codes:['Solo','Duo'],initial,valid},()=>lang)
 for(const code of ['Solo','Duo']){
  const data=project.get(code)
  data.zh[0].moves.push(0)
  expect(project.set(code,data)).toBe(true)
 }
 const first=project.request()
 lang='en'
 expect(project.canUndo('Solo')).toBe(false)
 expect(project.undo('Solo')).toBe(false)
 const data=project.get('Solo')
 data.en[0].moves.push(0)
 expect(project.set('Solo',data)).toBe(true)
 expect(first.confirm()).toBe(false)
 expect(project.undo('Solo')).toBe(true)
 lang='zh'
 expect(project.undo('Duo')).toBe(true)
 expect(project.get('Solo').zh[0].moves).toHaveLength(1)
 expect(project.get('Duo').zh[0].moves).toHaveLength(0)
 lang='en'
 expect(project.redo('Solo')).toBe(true)
 expect(project.get('Solo').zh[0].moves).toHaveLength(1)
 expect(project.get('Solo').en[0].moves).toHaveLength(1)
 const second=project.request()
 expect(project.open(second.text,project.revision())).toBe(true)
 expect(project.dirty()).toBe(false)
 expect(project.canUndo('Solo')).toBe(false)
 lang='zh'
 expect(project.canRedo('Duo')).toBe(false)
})


it('places at either end of line one without moving or spending line two',async()=>{
 const {fresh,restore,step,chooseLine}=await import(file)
 const {sentence}=await import(grammar)
 for(const en of [true,false])for(const move of [4,7]){
  const record={...fresh(358,0,false),moves:[4,3,0]}
  const g=restore(record,en),untouched=structuredClone(g.lines[1]),before=structuredClone(g)
  expect(g.active).toBe(1)
  expect(chooseLine(g,0)).toBe(true)
  expect({...g,active:1}).toEqual(before)
  expect(step(g,[0,move])).toBe(true)
  expect(g.lines[1]).toEqual(untouched)
  expect(g.active).toBe(0)
  expect(g.turns).toBe(4)
  expect(sentence(g.lines[0],en)).toBe(move===4?
   (en?'The kitten found a lamp, and even the moon laughed.':'小貓找到了一盞燈，連月亮也笑了。'):
   (en?'Wearing a straw hat, the kitten found a lamp.':'戴着草帽的小貓找到了一盞燈。'))
  expect(restore({...record,moves:[4,3,0,[0,move]]},en)).toEqual(g)
  const two=structuredClone(g.lines)
  expect(step(g,0)).toBe(true)
  expect(g.active).toBe(2)
  expect(g.lines.slice(0,2)).toEqual(two)
 }
})

it('considers every line when suggesting a play and when Pip chooses a card',async()=>{
 const {fresh,restore,step,ai,playable,allPlays}=await import(file)
 for(const en of [false,true]){
  const blocked=restore({...fresh(en?5:9,0,false),moves:[0,en?8:4]},en)
  expect(playable(blocked)).toHaveLength(0)
  expect(allPlays(blocked).length).toBeGreaterThan(0)
  const g=restore({...fresh(358,0,false),moves:[4,3,0]},en)
  const pick=ai(g)
  expect(pick).toEqual([0,7])
  expect(step(g,pick)).toBe(true)
  expect(g.lines[0]).toHaveLength(4)
  expect(g.lines[1]).toHaveLength(1)
 }
})

it('validates line references, pins a pending authored card, and preserves the selected row on reopen',async()=>{
 const {restore,step,chooseLine,initial,fresh,valid}=await import(file)
 const record={...fresh(358,0,false),moves:[4,3,0],focus:0},g=restore(record,false)
 expect(g.active).toBe(0)
 for(const bad of [[-1,7],[2,7],[1,0],[0,99],[false,4],[1,4],[1,3,'一盞燈',-1]]){
  const before=JSON.stringify(g)
  expect(step(g,bad)).toBe(false)
  expect(JSON.stringify(g)).toBe(before)
 }
 expect(step(g,[1,6,'披着斗篷的',0])).toBe(true)
 expect(chooseLine(g,1)).toBe(false)
 expect(step(g,[1,3])).toBe(false)
 expect(step(g,[0,3])).toBe(true)
 expect(g.lines[0][0].custom).toBe('披着斗篷的')
 const state=initial()
 state.zh=[record]
 expect(valid(state,1)).toBe(true)
 for(const bad of [{focus:2},{legacy:4},{moves:[[1,4]]},{legacy:1,moves:[[0,4]]}]){
  state.zh=[{...record,...bad}]
  expect(valid(state,1)).toBe(false)
 }
})

it('replays ends-2 numerics on the last line and reserves each restored card before continuing',async()=>{
 const {restore,upgrade,valid,step,cards}=await import(file)
 for(const en of [false,true]){
  const old={seed:358,first:0,moves:[4,3,0]}
  const v2={rules:'ends-2',zh:[old],en:[old]}
  expect(valid(v2,1)).toBe(true)
  const v3=upgrade(v2)
  expect(v3.en[0].legacy).toBe(3)
  expect(valid(v3,1)).toBe(true)
  const g=restore(v3.zh[0],en)
  expect(g.active).toBe(1)
  expect(g.used).toHaveLength(0)
  expect(step(g,[0,7])).toBe(true)
  const giant=restore({...old,moves:Array(160).fill(0)},en)
  const original=structuredClone(giant.lines)
  expect(step(giant,0)).toBe(true)
  expect(giant.lines.slice(0,-1)).toEqual(original)
  const counts:number[]=Array(cards.length).fill(0)
  for(const id of [...giant.pile,...giant.used])counts[id]++
  for(const c of [...giant.hands.flat(),...giant.lines.flat()])counts[c.id]++
  expect(counts.every(n=>n===giant.packs)).toBe(true)
 }
})

it('records row selection in the file without making it another turn to undo',async()=>{
 const history='../lesson/history.mjs'
 const {gameNotebook}=await import(history),{initial,valid,fresh}=await import(file)
 const book=gameNotebook({key:'sentence-switch',codes:['Solo','Duo'],initial,valid},()=>'zh')
 const data=book.get('Duo')
 data.zh=[{...fresh(358,0,false),moves:[4,3,0]}]
 expect(book.set('Duo',data)).toBe(true)
 data.zh[0].focus=0
 expect(book.set('Duo',data,true)).toBe(true)
 const selected=book.request().text
 expect(JSON.parse(selected).data.Duo.zh[0].focus).toBe(0)
 expect(book.undo('Duo')).toBe(true)
 expect(book.get('Duo').zh[0].moves).toHaveLength(0)
 expect(book.redo('Duo')).toBe(true)
 expect(book.get('Duo').zh[0].focus).toBe(0)
})

it('deals each seat a Link, one defence and both edges without taking cards from the board',async()=>{
 const {begin,skill,playable}=await import(file)
 for(const en of [false,true])for(let seed=1;seed<=110;seed++){
  const g=begin(seed,en,seed%2)
  for(const turn of [0,1]){
   expect(g.hands[turn].map(skill).sort()).toEqual(['','','','draw2','shield'])
   expect(new Set(playable({...g,turn}).map((o:{side:number})=>o.side))).toEqual(new Set([0,1]))
  }
 }
})

it('uses the first two cards in order, passes once, then rewards an original Clause',async()=>{
 const {begin,step,restore,fresh,effectFor,ai}=await import(file)
 for(const en of [false,true])for(const starter of [0,1]){
  const g=begin(1,en,starter)
  expect(step(g,6)).toBe(true)
  if(!starter)expect(ai(g)).toEqual(6)
  const pile=g.pile.slice(),seat=g.turn
  expect(effectFor(g,g.hands[seat][2],1)).toBe('draw2')
  expect(step(g,5)).toBe(false)
  expect(g.pile).toEqual(pile)
  expect(step(g,6)).toBe(true)
  expect(g.pile).toEqual(pile.slice(2))
  expect(g.hands[starter].slice(-2).map((c:{id:number})=>c.id)).toEqual(pile.slice(0,2))
  expect(g.turn).toBe(starter)
  expect(g.lines).toHaveLength(1)
  expect(g.last.effect).toBe('draw2')
  expect(step(g,8)).toBe(true)
  expect(g.shields[starter]).toBe(true)
  expect(g.last.effect).toBe('shield')
  expect(restore({...fresh(1,starter),moves:[6,6,8]},en)).toEqual(g)
 }
})

it('blocks a Link exactly once and preserves the entire pile, or lets both earn one shield',async()=>{
 const {begin,step,effectFor}=await import(file)
 for(const en of [false,true]){
  const g=begin(10,en)
  expect(step(g,2)).toBe(true)
  expect(g.shields).toEqual([true,false])
  const copy=structuredClone(g),pile=g.pile.slice()
  expect(effectFor(g,g.hands[g.turn][3],1)).toBe('blocked')
  expect(step(g,8)).toBe(true)
  expect(g.last.effect).toBe('blocked')
  expect(g.shields).toEqual([false,false])
  expect(g.turn).toBe(0)
  expect(g.pile).toEqual(pile)
  expect(g.hands[0]).toHaveLength(4)
  expect(step(copy,2)).toBe(true)
  expect(copy.shields).toEqual([true,true])
  expect(copy.pile).toEqual(pile)
 }
})

it('gives no free powers to authored cards, flipped Clauses or Endings on fragments',async()=>{
 const {begin,step}=await import(file)
 for(const en of [false,true]){
  const g=begin(1,en)
  expect(step(g,6)).toBe(true)
  expect(step(g,[2,11,en?'and suddenly':'忽然'])).toBe(true)
  expect(step(g,6)).toBe(true)
  expect(g.last.effect).toBeUndefined()
  expect(g.hands[0]).toHaveLength(4)
  expect(step(g,[3,12,en?'a dog flew':'小狗飛走了'])).toBe(true)
  expect(step(g,8)).toBe(true)
  expect(g.shields).toEqual([false,false])
  const frag=begin(en?5:39,en)
  expect(step(frag,en?4:2)).toBe(true)
  expect(frag.shields).toEqual([false,false])
  const flip=begin(en?15:87,en)
  expect(step(flip,0)).toBe(true)
  expect(flip.shields).toEqual([false,false])
  expect(step(flip,[1,en?10:2])).toBe(true)
  expect(flip.bonus[0]).toBe(6)
  expect(flip.hands[0]).toHaveLength(8)
 }
})

it('wins before a Link can draw or spend a shield, and never stacks shields',async()=>{
 const {fresh,restore,step,effectFor}=await import(file)
 const g=restore({...fresh(4),moves:[[0,7],[0,1],[0,8],0,[1,2],[1,4],[1,4],0]},false)
 const original=structuredClone(g)
 expect(effectFor(g,g.hands[0][0],1,2)).toBe('win')
 expect(step(g,[2,2])).toBe(true)
 expect(g.winner).toBe(0)
 expect(g.last.effect).toBeUndefined()
 expect(g.hands[1]).toEqual(original.hands[1])
 expect(g.shields).toEqual(original.shields)
 expect(g.pile).toEqual(original.pile)
 const h=restore({...fresh(2),moves:[[0,2],[0,6],[0,2],[0,5],0,[1,1],[1,4],[1,2],[1,3],0]},true)
 const held=h.shields.slice()
 expect(step(h,[2,4])).toBe(true)
 expect(h.last.effect).toBe('held')
 expect(h.shields).toEqual(held)
})

it('keeps saved rows-3 on their original deal until a new round',async()=>{
 const {upgrade,restore,valid,nextRound}=await import(file)
 const row={seed:358,first:0,moves:[4,3,0],focus:1,legacy:0}
 const old={rules:'rows-3',zh:[row],en:[row]}
 const modern=upgrade(old)
 expect(valid(old,1)).toBe(true)
 expect(valid(modern,1)).toBe(true)
 expect(modern.zh[0].powered).toBe(false)
 expect(restore(modern.zh[0],false)).toEqual(restore(row,false))
 expect(nextRound(modern.zh,true,false,1)[0].powered).toBe(true)
 expect(valid({...modern,zh:[{...modern.zh[0],powered:true,legacy:1}]},1)).toBe(false)
})
