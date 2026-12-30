// One shared pile, many sentences and two legal edges per sentence. A saved round is a seeded deal
// followed by bounded, replayable actions. No markup, dealt hands or scores are trusted.
import {integer,exact} from './work.mjs'
import {cards} from './deck.mjs'
import {parts,kind,say,ends,complete,assemble,signature} from './grammar.mjs'
export {cards}
export const capacity=420
const pool=cards.map(c=>c.id)
const starters='SPVOIT'
const canOpen=id=>(starters+'F').includes(kind(cards[id]))
const next=n=>(Math.imul(n,1664525)+1013904223)>>>0
const randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]||1
function shuffle(a,seed){
 let n=seed
 for(let i=a.length-1;i>0;i--){
  n=next(n)
  const j=Math.floor(n/4294967296*(i+1));[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
const take=(list,test)=>{
 const k=list.findIndex(x=>test(cards[x]))
 return k<0?null:list.splice(k,1)[0]
}
// Challenge effects are tied to physical cards. Authored phrases have no powers.
export const shieldRoles='FR'
const reserveDefense=true
export function skill(card){
 if(!card||card.custom||!integer(card.id,0,cards.length-1))return ''
 const role=kind(card)
 return role==='J'?'draw2':shieldRoles.includes(role)?'shield':''
}
function challengeHand(stock,line,en,seed){
 const hand=[take(stock,c=>skill(c)==='draw2')]
 const ordinary=c=>kind(c)!=='J'&&(!reserveDefense||!skill(c))
 const fits=(card,side)=>ends(line,card,en).includes(side)
 if(reserveDefense){
  // Reserve the rare defensive role if it is the only way to cover one end.
  const needed=[0,1].find(side=>!stock.some(id=>ordinary(cards[id])&&fits(cards[id],side)))
  hand.push(take(stock,c=>skill(c)==='shield'&&(needed===undefined||fits(c,needed))))
 }
 for(const side of [0,1]){
  const match=c=>ordinary(c)&&fits(c,side)
  const choice=take(stock,c=>match(c)&&!fits(c,1-side))??take(stock,match)
  if(choice!==null)hand.push(choice)
  else if(!hand.some(id=>fits(cards[id],side)))throw Error('Missing edge')
 }
 while(hand.length<5)hand.push(take(stock,ordinary))
 if(hand.includes(null))throw Error('Missing challenge card')
 return shuffle(hand,seed)
}
const deals=new Map()
function deal(seed,en,powered=true){
 const key=seed+':'+Number(en)+':'+Number(powered)
 if(!deals.has(key)){
  const stock=shuffle(pool.slice(),seed)
  const first=take(stock,c=>starters.includes(kind(c)))
  const line=[cards[first]]
  let hand,rival
  if(powered){
   hand=challengeHand(stock,line,en,next(seed))
   rival=challengeHand(stock,line,en,next(next(seed)))
  }else{
   // Preserve the original shuffle and hand order for existing works.
   const edge=(side,only)=>take(stock,c=>{
    const choices=ends(line,c,en)
    return choices.includes(side)&&(!only||choices.length===1)
   })
   // The first two cards in the deal provide opposite moves, not a fixed first sentence.
   hand=shuffle([edge(0,true)??edge(0,false),edge(1,true)??edge(1,false),...stock.splice(0,3)],next(seed))
   if(hand.includes(null))throw Error('A starter must allow both edges')
   const opposite=take(stock,c=>ends(line,c,en).length>0)
   rival=shuffle([opposite,...stock.splice(0,4)],next(next(seed))) 
  }
  stock.unshift(first)
  if(deals.size>=64)deals.delete(deals.keys().next().value)
  deals.set(key,{hand,rival,stock})
 }
 const {hand,rival,stock}=deals.get(key)
 return {hands:[hand.map(id=>cards[id]),rival.map(id=>cards[id])],pile:stock.slice()}
}
export const fresh=(seed=randomSeed(),first=0,powered=true)=>({seed,first,moves:[],legacy:0,focus:null,powered})
export const initial=()=>({rules:'powers-4',zh:[fresh()],en:[fresh()]})
export function nextRound(stack,pair,en,seed=randomSeed()){
 const old=deal(stack[0].seed,en,stack[0].powered===true).pile[0]
 while(deal(seed,en).pile[0]===old)seed=next(seed)||1
 return [fresh(seed,pair?1-stack[0].first:0),...stack].slice(0,3)
}
const faceUp=(id,turn)=>({...cards[id],seat:-1,side:-1,turn})
export const lineOf=g=>g.lines[g.active]
export const handOf=g=>g.hands[g.turn].map((c,i)=>g.draft?.at===i?g.draft.card:c)
export function playable(g,index=g.active){
 if(g.winner>=0||!g.lines[index]||g.draft&&index!==g.active)return []
 const line=g.lines[index]
 return handOf(g).flatMap((card,at)=>g.draft&&g.draft.at!==at?[]:ends(line,card,g.en).map(side=>({card,at,side,index})))
}
// A row choice is a viewing preference, never an extra turn.
export function chooseLine(g,index){
 if(!integer(index,0,g.lines.length-1)||g.winner>=0||g.draft&&index!==g.active)return false
 g.active=index
 return true
}
export function allPlays(g){
 return g.lines.flatMap((_,i)=>playable(g,i))
}
// Prepare a real two-card draw. Reserve a starter for the next player if possible.
// Only a replaced hand card can return to stock. All visible cards stay on the table.
function prepare(g){
 if(g.pile.length<2||!g.pile.slice(1).some(id=>canOpen(id))){
  if(g.used.length){g.pile.push(...shuffle(g.used.splice(0),next(g.seed+g.turns)));g.recycles++}
  // When the table and hands hold the pack, mix in a fresh one.
  // Duplicates then stand for different physical copies of the same phrase.
  if(g.pile.length<2||!g.pile.slice(1).some(id=>canOpen(id))){
    g.pile.push(...shuffle(pool.slice(),next(g.seed+g.turns+173)));g.packs++
  }
 }
 const previous=lineOf(g)[0].id,incoming=g.hands[1-g.turn]
 const partner=id=>incoming.some(other=>ends([cards[id]],other,g.en).length)
 const pick=test=>g.pile.findIndex((id,i)=>i>0&&id!==g.pile[0]&&canOpen(id)&&test(id))
 let index=pick(id=>id!==previous&&partner(id))
 if(index<0)index=pick(id=>id!==previous)
 if(index<0)index=pick(()=>true)
 if(index<0){
  g.pile.push(...shuffle(pool.slice(),next(g.seed+g.turns+617)));g.packs++
  index=pick(id=>id!==previous)
 }
 if(index!==1)g.pile.splice(1,0,g.pile.splice(index,1)[0])
}
export function begin(seed,en,first=0,powered=true){
 const {hands,pile}=deal(seed,en,powered)
 if(first)hands.reverse()
 const opening=pile.shift()
 const g={seed,en,hands,pile,powered,shields:[false,false],bonus:[-1,-1],active:0,used:[],recycles:0,packs:1,turn:first,winner:-1,turns:0,lines:[[faceUp(opening,0)]],
  last:null,spent:[false,false],received:[-1,-1],draft:null}
 prepare(g)
 return g
}
export function clean(text,en){
 return typeof text==='string'&&text.trim()===text&&text.length>=1&&text.length<=(en?36:14)&&
  /[\p{L}\p{N}]/u.test(text)&&!/[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069<>]/u.test(text)&&
  !/^[。，！？,.!?:;；：]|[。，！？,.!?:;；：]$/u.test(text)
}
export function candidate(g,part,text){
 if(g.winner>=0||g.spent[g.turn]||!integer(part,0,parts.length-1)||!clean(text,g.en))return null
 const c={id:-1,art:-1,custom:text,part}
 return ends(lineOf(g),c,g.en).length?c:null
}
// A preview and a committed move use the same rule. A final legal card wins
// immediately, before drawing or spending a shield.
export function effectFor(g,card,side,index=g.active){
 const line=g.lines[index],symbol=skill(card)
 if(!g.powered||!symbol||g.winner>=0||!line||!ends(line,card,g.en).includes(side))return ''
 if(g.hands[g.turn].length===1)return 'win'
 if(symbol==='draw2'&&side===1&&complete(line,g.en))return g.shields[1-g.turn]?'blocked':'draw2'
 if(symbol==='shield'&&complete(assemble(line,card,side),g.en))return g.shields[g.turn]?'held':'shield'
 return ''
}
function applyEffect(g,effect,seat){
 if(!effect||effect==='win')return
 const opponent=1-seat
 g.last.effect=effect
 if(effect==='draw2'){
  // A prepared deck always contains at least two cards. Both enter the same
  // hand in deck order. No starter, additional turn or deferred debt is created.
  g.bonus[opponent]=g.hands[opponent].length
  g.hands[opponent].push(...g.pile.splice(0,2).map(id=>cards[id]))
 }else if(effect==='blocked')g.shields[opponent]=false
 else if(effect==='shield')g.shields[seat]=true
}
// 0 draws and flips. Compact codes target the current line on old single-line moves.
// A pair stores [line index, play]. An authored card stores its intended row as well.
export const playCode=(at,side,index)=>{
 const code=1+at*2+side
 return index===undefined?code:[index,code]
}
export function step(g,move,legacy=false){
 if(g.winner>=0)return false
 const seat=g.turn,h=g.hands[seat]
 let index=g.active
 if(Array.isArray(move)&&move.length===2){
  if(legacy||!integer(move[0],0,g.lines.length-1)||!integer(move[1],1,h.length*2))return false
  ;[index,move]=move
 }else if(Array.isArray(move)){
  if(g.draft||!(move.length===3||!legacy&&move.length===4)||!integer(move[0],0,h.length-1))return false
  const [at,part,phrase,row=g.active]=move
  if(!integer(row,0,g.lines.length-1))return false
  const card=candidate({...g,active:row},part,phrase)
  if(!card)return false
  g.active=row
  g.draft={at,card}
  return true
 }
 if(!integer(move,0,h.length*2))return false
 const line=g.lines[index]
 if(move===0){
  if(g.draft)return false
  const received=g.pile.shift(),up=g.pile.shift()
  h.push(cards[received])
  g.received[seat]=h.length-1
  // Old files kept previous lines as snapshots. Replay that stock order exactly
  // up to the end of the saved prefix, never for actions taken in this edition.
  if(legacy)for(const c of line)if(c.id>=0)g.used.push(c.id)
  g.lines.push([faceUp(up,g.turns+1)])
  g.active=g.lines.length-1
  g.last={seat,draw:true,up,index:g.active}
 }else{
  const at=Math.floor((move-1)/2),side=(move-1)%2
  if(g.draft&&(g.draft.at!==at||g.active!==index))return false
  const card=g.draft?.card||h[at]
  if(!ends(line,card,g.en).includes(side))return false
  const effect=effectFor(g,card,side,index)
  if(g.draft){g.used.push(h[at].id);g.spent[seat]=true}
  const placed={...card,seat,side,turn:g.turns+1}
  if(side)line.push(placed);else line.unshift(placed)
  h.splice(at,1)
  g.received[seat]=-1
  g.active=index
  g.last={seat,side,card:placed,index,draw:false}
  if(!h.length)g.winner=seat
  else applyEffect(g,effect,seat)
 }
 g.bonus[seat]=-1
 g.turns++
 g.draft=null
 if(g.winner<0){
  g.turn=1-seat
  // No cut for a shield or a blocked Link. An unblocked Link removes the
  // first two in order. Reserve another starter only if the new pair needs one.
  const effect=g.last.effect
  if(!effect||(effect==='draw2'&&(g.pile.length<2||g.pile[0]===g.pile[1]||!canOpen(g.pile[1]))))prepare(g)
 }
 return true
}
const oldShape=round=>exact(round,['seed','first','moves'])
const rowShape=round=>exact(round,['seed','first','moves','legacy','focus'])
const challengeShape=round=>exact(round,['seed','first','moves','legacy','focus','powered'])&&
 typeof round.powered==='boolean'&&(!round.powered||round.legacy===0)
// In very long old rounds a stored snapshot might show a card already recycled
// into a hand or the stock. Give each restored occurrence its own physical copy.
// Preserve the original hand order, next draw and every word on the table.
function reserveTable(g){
 const counts=pool.map(()=>0)
 for(const id of g.pile)counts[id]++
 for(const group of [...g.hands,...g.lines])for(const c of group)if(c.id>=0)counts[c.id]++
 g.packs=Math.max(g.packs,...counts)
 g.used=[]
 for(const id of pool)for(let n=counts[id];n<g.packs;n++)g.used.push(id)
}
export function restore(round,en){
 const old=oldShape(round)
 if(!old&&!rowShape(round)&&!challengeShape(round)||!integer(round.first,0,1)||
    !integer(round.seed,1,4294967295)||!Array.isArray(round.moves)||round.moves.length>capacity)throw Error('Invalid round')
 const prefix=old?round.moves.length:round.legacy
 if(!integer(prefix,0,round.moves.length))throw Error('Invalid prefix')
 const g=begin(round.seed,en,round.first,round.powered===true)
 for(let i=0;i<prefix;i++)if(!step(g,round.moves[i],true))throw Error('Invalid old move')
 if(prefix)reserveTable(g)
 for(let i=prefix;i<round.moves.length;i++)if(!step(g,round.moves[i]))throw Error('Invalid move')
 if(!old&&round.focus!==null&&!chooseLine(g,round.focus))throw Error('Invalid line')
 return g
}
export function upgrade(data){
 if(data.rules==='powers-4')return data
 const updated={rules:'powers-4'}
 for(const lang of ['zh','en'])updated[lang]=data[lang].map(round=>data.rules==='ends-2'?
  {...round,legacy:round.moves.length,focus:null,powered:false}:{...round,powered:false})
 return updated
}
export function valid(s,mode=0){
 if(!exact(s,['rules','zh','en'])||!['powers-4','rows-3','ends-2'].includes(s.rules))return false
 try{
  return [false,true].every(en=>{
   const stack=s[en?'en':'zh']
   return Array.isArray(stack)&&stack.length>=1&&stack.length<=3&&stack.every((round,i)=>{
    const shape=s.rules==='ends-2'?oldShape:s.rules==='rows-3'?rowShape:challengeShape
    if(!shape(round))return false
    const g=restore(round,en)
    return (i===0||g.winner>=0||round.moves.length>=capacity-4)&&(mode===0?round.first===0:i===0||round.first!==stack[i-1].first)
   })
  })
 }catch{return false}
}
export function ai(g){
 if(g.turn!==1||g.winner>=0)return null
 const options=allPlays(g)
 if(!options.length)return 0
 // Look at the whole public table, never the other hand. Prefer completing
 // something readable. Break close ties in favour of the current sentence.
 let best,top=-1
 for(const choice of options){
  const {card,at,side,index}=choice
  const line=assemble(g.lines[index],card,side),key=signature(line)
  const effect=effectFor(g,card,side,index)
  const bonus=effect==='draw2'?20:effect==='shield'?10:effect==='blocked'?-4:0
  const score=bonus+(complete(line,g.en)?14:0)+(kind(card)==='J'?13:0)+(key.includes('S')?4:0)+
   (key.endsWith('V')?3:0)+(g.active===index?1:0)+(next(g.seed+g.turns*573+at*755+side*1951)/4294967296)
  if(score>top){top=score;best=choice}
 }
 return playCode(best.at,best.side,g.lines.length>1?best.index:undefined)
}
