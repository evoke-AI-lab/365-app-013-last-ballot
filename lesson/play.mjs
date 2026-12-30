import {restore,step,playable,handOf,lineOf,playCode,nextRound,ai,candidate,capacity,chooseLine,skill,effectFor} from './profile.mjs'
import {roles,parts,cues,samples,say,kind,ends,complete,tokens,sentence,assemble,suggest} from './grammar.mjs'
import {illustration,icon,deckArt,robot,explorer} from './art.mjs'
import {text as esc} from './room/model.mjs'
import {exportBook,rangeOf} from './print.mjs'
const btn=(key,body,cls='',attrs='')=>'<button type="button" data-g="'+key+'" class="'+cls+'" '+attrs+'>'+body+'</button>'
const at=n=>'data-at="'+n+'"'
const tint=k=>'s'+[0,3,1,2,3,2,0,1,2,3,2,1,0][k]
const latest=line=>line.reduce((a,b)=>a.turn>b.turn?a:b)
const before=line=>line.filter(c=>c.turn!==latest(line).turn)
const inactive=value=>value?' disabled':''
const safePair=(line,en)=>{
 const prev=before(line),after=sentence(line,en),pair=(prev.length?sentence(prev,en)+' → ':'')+after
 if(pair.length<=240)return pair
 if(after.length<=240)return after
 // Keep the exported work intact. The classroom response accepts 240 UTF-16 units.
 const pieces=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(en?'en':'zh-HK').segment(after),v=>v.segment):[...after]
 let short=''
 for(const part of pieces){if(short.length+part.length>239)break;short+=part}
 return short+'…'
}
export function gameTable(context){
 const {surface,app,mode,en,get,commit,choose,assigned,announce,download,evidence}=context
 const t=(zh,english)=>en()?english:zh,lang=()=>en()?'en':'zh'
 const $=s=>app.querySelector(s)
 const stack=()=>get()[lang()],current=()=>stack()[0],state=()=>restore(current(),en())
 const who=i=>mode()?(i?t('二號玩家','Player 2'):t('一號玩家','Player 1')):(i?t('阿咕','Pip'):t('你','You'))
 const role=k=>roles[k][+en()]
 const sideName=k=>k?t('後面','back'):t('前面','front')
 const handText=n=>t(n+' 張',n+(n===1?' card':' cards'))
 const focus=(sel,preventScroll=false)=>$(sel)?.focus({preventScroll})
 const pane=document.createElement('dialog')
 pane.className='ss-dialog'
 pane.setAttribute('aria-labelledby','ss-title')
 app.append(pane)
 let selection=-1,warning='',guide=false,pass=false,thinking=false,anim=false,clock,custom=null,journal=0,page=0
 const eligible=new Set(),otherRows=new Map()
 const lineName=i=>t('第 '+(i+1)+' 句','Line '+(i+1))
 const live=g=>!pass&&g.winner<0&&(mode()||g.turn===0)
 const full=line=>complete(line,en())
 const status=line=>full(line)?t('完整句','Complete'):t('待續','To continue')
 const read=line=>sentence(line,en())
 function format(line,mark=-1){
  const english=en(),items=tokens(line,english),end=full(line)?t('。','.'):'…'
  return items.map(({word,before,after,card},i)=>{
   const last=i===items.length-1
   const text='<span class="'+(card.turn===mark?'focus-word':'')+'">'+esc(word)+'</span>'
   if(english)return esc(before)+text+esc(after)+(last?end:'')
   // Chinese punctuation belongs to the preceding phrase, even at a line break.
   const punctuation=after+(last?end:items[i+1].before)
   return '<span class="zh-phrase">'+text+esc(punctuation)+'</span>'
  }).join('')
 }
 function modal(title,content,kind=''){
  pane.className='ss-dialog '+kind
  pane.innerHTML='<div class="ss-cap"><h2 id="ss-title">'+esc(title)+'</h2>'+btn('close',icon('x'),'smallbtn','aria-label="'+t('關閉','Close')+'"')+'</div><div class="ss-details">'+content+'</div>'
  if(!pane.open)pane.showModal()
  pane.scrollTop=0
 }
 function leaving(){
  return !custom||custom.original===custom.value||confirm(t('放棄尚未製成手牌的修改？','Discard the changes to this unfinished card?'))
 }
 function close(){custom=null;pane.close();pane.replaceChildren()}
 function cancel(){if(leaving())close()}
 pane.addEventListener('cancel',e=>{e.preventDefault();cancel()})
 pane.addEventListener('click',e=>{
  if(e.target!==pane)return
  const r=pane.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cancel()
 })
 window.addEventListener('beforeunload',e=>{if(custom&&custom.value!==custom.original){e.preventDefault();e.returnValue=true}})
 function clear(){
  clearTimeout(clock);thinking=false;guide=false;warning='';selection=-1;anim=false
  announce('');close()
 }
 function enter(){
  clear()
  const g=state()
  pass=mode()&&g.winner<0
  selection=g.draft?.at??-1
  render()
 }
 function saveMoves(moves,restart=false,focus=null){
  const copy=get(),rounds=copy[lang()]
  if(restart)copy[lang()]=nextRound(rounds,mode(),en())
  else{
   const round=rounds[0]
   // Cancelling or editing a draft imported from ends-2 removes that legacy
   // record too. Only the unchanged prefix may use the original deck rules.
   const max=Math.min(moves.length,round.legacy)
   let kept=0
   while(kept<max&&JSON.stringify(moves[kept])===JSON.stringify(round.moves[kept]))kept++
   round.legacy=kept
   round.focus=focus
   round.moves=moves
  }
  if(!commit(copy)){feedback(t('未能記錄這一步，原有牌局仍在。','Your previous move is safe. Please try again.'));return false}
  return true
 }
 function move(code){
  const g=state()
  if(!step(g,code)||!saveMoves([...current().moves,code]))return
  warning='';selection=-1;anim=true
  pass=mode()&&g.winner<0
  announce('')
  render(g.winner>=0?'restart':pass?'show':g.turn===1?'bot':playable(g).length?'pick':'draw')
  if(surface.getBoundingClientRect().top<-50)surface.scrollIntoView({block:'start',behavior:'instant'})
 }
 function smallTag(line){
  return '<span class="stamp '+(full(line)?'ok':'')+'">'+icon(full(line)?'tick':'pen')+status(line)+'</span>'
 }
 function utilities(g){
  const pair=mode()
  const options=assigned?'<strong class="bound">'+icon(pair?'pair':'robot')+(pair?t('雙人輪流','Two players'):t('對戰阿咕','Play Pip'))+'</strong>':
   '<div class="switcher">'+[0,1].map(i=>btn('mode',icon(i?'pair':'robot')+(i?t('雙人輪流','Two players'):t('對戰阿咕','Play Pip')),'',at(i)+' aria-pressed="'+(i===+pair)+'"')).join('')+'</div>'
  return '<div class="utility">'+options+'<div class="g-tools">'+btn('rules',icon('questions')+'<span>'+t('玩法','How to play')+'</span>','compact help','aria-label="'+t('玩法','How to play')+'"')+
   btn('book',icon('book')+t('句子簿','Journal')+' <span class="total">'+g.lines.length+'</span>','compact')+'</div></div>'
 }
 function face(i){return mode()?'<span class="face '+(i?'coral':'jade')+'">'+(i+1)+'</span>':robot()}
 function deck(g,disable){
  return btn('draw','<span class="pack">'+deckArt()+'<strong class="deck-count">'+g.pile.length+'</strong></span>'+
   '<span class="draw-words"><b>'+t('抽一張入手','Draw one')+'</b><small>'+t('另翻一張開新句','Flip a new starter')+'</small></span>'+icon('again'),
   'draw-stack'+(anim&&g.last?.draw?' toss':''),'aria-label="'+t('牌堆餘下 '+g.pile.length+' 張。抽一張入手，再翻另一張開始新句，然後交給下一位。',g.pile.length+' cards left. Draw one card, flip a different card to start a new sentence and pass the turn.')+'"'+inactive(disable))
 }
 function strip(line){
  const newCard=latest(line)
  return '<div class="card-strip '+(line.length===1?'opening':line.length>4?'extended':'')+'" aria-label="'+t('桌上的詞組','Cards on the table')+'">'+line.map(c=>
   '<div class="table-card '+tint(c.part)+(c===newCard?' recent':'')+(c===newCard&&anim?' arriving':'')+'" data-part="'+c.part+'" data-side="'+c.side+'">'+
    '<span class="label">'+icon(c.part)+role(c.part)+'</span>'+illustration(c)+'<b>'+(c.custom?'<span class="penned">'+icon('pen')+'</span>':'')+esc(say(c,en()))+'</b></div>').join('')+'</div>'
 }
 function mapTable(g,locked){
  eligible.clear()
  otherRows.clear()
  if(locked||g.lines.length<2||g.draft)return
  for(let i=0;i<g.lines.length;i++){
   const options=playable(g,i)
   if(options.length)eligible.add(i)
   if(i!==g.active)for(const move of options)if(!otherRows.has(move.at))otherRows.set(move.at,i)
  }
 }
 function selectRow(index,pick=-1){
  const g=state()
  if(!live(g)||index===g.active)return false
  if(g.draft)return feedback(t('先放好自創牌，或取消改寫才換句。','Play your own card or cancel it before switching lines.'))
  if(!chooseLine(g,index))return false
  const data=get()
  data[lang()][0].focus=index
  if(!commit(data,true))return false
  warning='';selection=pick;anim=false
  render(pick<0?'row':'pick',pick<0?index:pick)
  announce(lineName(index)+' · '+read(lineOf(g)))
  if($('.row-list').getBoundingClientRect().top<0)$('.row-list').scrollIntoView({block:'center'})
  return true
 }
 function tableRows(g,locked){
  if(g.lines.length===1)return ''
  const label=t('桌上的句子','Lines on the table')
  const justDrew=!locked&&!g.draft&&g.last?.draw&&g.last.index===g.active
  const prompt=locked?t('桌上的句子','Lines on the table'):g.draft?t('先放好自創牌','Place your own card'):
   justDrew?t(who(g.last.seat)+'抽了 1 張，任選一句接',who(g.last.seat)+' drew 1 · Pick any line'):
   t('點選一句，再接頭尾','Pick a line, then choose an end')
  const rows=g.lines.map((line,i)=>{
   const active=i===g.active,canPlay=eligible.has(i)
   const tag=active?t('本句','Here'):canPlay?t('可接','Play'):''
   const marker=active?icon('tick'):canPlay?icon('pen'):''
   const body='<span class="row-num">'+(i+1)+'</span><span class="row-text">'+format(line,active?latest(line).turn:-1)+'</span>'+
    '<span class="row-label">'+marker+tag+'</span>'
   const desc=lineName(i)+' · '+read(line)+' · '+status(line)+(tag?' · '+tag:'')
   return btn('row',body,'table-row'+(active?' selected':'')+(canPlay?' available':''),at(i)+' aria-pressed="'+active+'" aria-label="'+esc(desc)+'"'+inactive(locked))
  }).join('')
  return '<div class="rows-head"><span'+(justDrew?' class="row-message" role="status"':'')+'>'+prompt+'</span><span class="rows-more" hidden>↕ '+t('上下捲動','Scroll for more')+'</span></div>'+
   '<div class="row-list" role="group" aria-label="'+label+'">'+rows+'</div>'
 }
 function badge(type){
  return type==='draw2'?'<span class="power-mark spark" aria-hidden="true">+2</span>':
   '<span class="power-mark shield" aria-hidden="true">'+icon('shield')+'</span>'
 }
 function powerStatus(g){
  if(!g.powered)return '<div class="classic-rule">'+t('舊牌局保留原有規則。新一局才有 +2 和護盾。','Original rules for this saved round. Start a new round for +2 and shields.')+'</div>'
  if(!g.shields.some(Boolean))return ''
  return '<div class="shield-strip">'+g.shields.map((held,i)=>held?
   '<span class="shield-owner" data-seat="'+i+'">'+icon('shield')+t(who(i)+'持盾',who(i)+(who(i)==='You'?' have':' has')+' a shield')+'</span>':'').join('')+'</div>'
 }
 function describeSkill(type){
  return type==='draw2'?t('接在完整句後，對手抽兩張。','Play after a complete sentence to make your opponent draw two.'):
   t('接出完整句，獲一面護盾。','Make a complete sentence to earn a shield.')
 }
 function previewPower(g,c){
  const ability=skill(c)
  if(!g.powered||!ability)return ''
  const effects=ends(lineOf(g),c,en()).map(side=>effectFor(g,c,side))
  const term=esc(say(c,en())),rival=who(1-g.turn)
  if(effects.includes('win'))return t('接好最後一張就勝出，毋須再抽牌或用盾。','Your last legal card wins before any +2 or shield effect.')
  let copy='',preview=effects.find(Boolean)
  if(preview==='draw2')copy=t('「'+term+'」接在完整句後，'+rival+'抽 2 張。','After a full sentence, “'+term+'” makes '+rival+' draw 2 cards.')
  else if(preview==='blocked')copy=t(rival+'的護盾會擋下 +2，手牌數目不變。',rival+'’s shield will block +2. No cards drawn.')
  else if(preview==='held')copy=t('你已有一面護盾，這張牌不會增加護盾。','You already have a shield. You can only keep one.')
  else if(preview==='shield')copy=t('接出完整句，便可獲得一面護盾。','Make a full sentence to earn a shield.')
  else copy=t('這樣接仍是片段，未能獲得護盾。','This leaves a fragment. No shield this time.')
  return '<span class="power-preview" data-preview="'+(preview||'fragment')+'">'+badge(ability)+copy+'</span>'
 }
 function powerReport(g){
  const last=g.last,actor=who(last.seat),target=who(1-last.seat),effect=last.effect
  const term=esc(say(last.card,en()))
  let copy=''
  if(effect==='draw2')copy=t('「'+term+'」令'+target+'抽 2 張，仍輪到'+target+'。',target+' drew 2 for “'+term+'” and '+(target==='You'?'play':'plays')+' next.')
  else if(effect==='blocked')copy=t(target+'用掉護盾，擋下 +2。不用抽牌，輪到'+target+'。',target+' used a shield to block +2. No draw. '+(target==='You'?'Your turn.':target+' plays next.'))
  else if(effect==='shield')copy=t(actor+'用「'+term+'」接出完整句，獲得護盾。',actor+' completed the line with “'+term+'” and earned a shield.')
  else if(effect==='held')copy=t(actor+'已有護盾，仍保留一面。',actor+(actor==='You'?' keep':' keeps')+' one shield. Shields do not stack.')
  return '<div class="move-receipt power-report '+effect+'" role="status" data-effect="'+effect+'">'+badge(effect==='draw2'?'draw2':'shield')+'<span>'+copy+'</span></div>'
 }
 function board(g,locked){
  const line=lineOf(g),latestCard=latest(line),opening=line.length===1,multi=g.lines.length>1
  const other=mode()?1-g.turn:1
  const opponent='<div class="stats">'+face(other)+'<strong>'+who(other)+'</strong><span class="backs"><i></i><i></i><i></i></span><span>'+handText(g.hands[other].length)+'</span></div>'
  const state='<span class="line-id">'+lineName(g.active)+'</span>'+smallTag(line)
  const head='<div class="skycap"><div class="round-info">'+opponent+'<div class="current-line">'+state+'</div></div>'+deck(g,locked||!!g.draft)+'</div>'
  const edge=side=>btn('place',icon(side?'arrow':'back')+'<span>'+(side?t('放在後面','Add to back'):t('放在前面','Add to front'))+'</span>','edge '+(side?'tail':'lead')+(selection>=0&&!locked?' aim':''),at(side)+inactive(locked))
  const entry='<div class="chain-zone">'+edge(0)+'<div class="chain">'+(opening&&!multi?'<div class="mascot">'+explorer()+'</div>':'')+strip(line)+'</div>'+edge(1)+'</div>'
  const readout='<h1 class="readable'+(opening||multi?' sr-only':'')+'" aria-live="polite">'+format(line,latestCard.turn)+'</h1>'
  return '<section class="sky'+(opening?' is-first':'')+(multi?' multi':'')+'">'+head+powerStatus(g)+tableRows(g,locked)+entry+readout+'</section>'
 }
 function handCard(g,c,i){
  const match=ends(lineOf(g),c,en()).length>0&&(!g.draft||g.draft.at===i)
  const chosen=i===selection,other=!match&&otherRows.has(i)
  const label=c.custom?t('自創','My words'):g.draft?t('稍候','Wait'):match?t('可接','Play'):other?lineName(otherRows.get(i)):t('暫不可接','Wait')
  const bonus=g.bonus[g.turn]>=0&&i>=g.bonus[g.turn]&&!c.custom
  const fresh=(g.bonus[g.turn]>=0?bonus:g.received[g.turn]===i)&&!c.custom
  const power=g.powered?skill(c):''
  const mark=power?badge(power):icon(c.part)
  return btn('pick','<span class="handcard-top">'+mark+'<span>'+role(c.part)+'</span>'+(fresh?'<em>'+t('新','New')+'</em>':'')+'</span>'+
   '<span class="art-frame">'+illustration(c)+'</span><strong>'+esc(say(c,en()))+'</strong>'+
   '<span class="match-tag">'+icon(match?'tick':other?'arrow':'lock')+label+'</span>',
   'wordcard '+tint(c.part)+' '+(match?'can':other?'elsewhere':'dim')+(chosen?' chosen':'')+(c.custom?' special':'')+(bonus?' received':'')+(power?' challenge':''),
   at(i)+' data-power="'+power+'" data-part="'+c.part+'" aria-pressed="'+chosen+'" aria-label="'+esc(say(c,en()))+' · '+role(c.part)+' · '+label+(power?' · '+describeSkill(power):'')+'"')
 }
 function instruction(g){
  const options=playable(g),line=lineOf(g),c=handOf(g)[selection]
  if(warning)return esc(warning)
  if(c){
   const preview=previewPower(g,c)
   if(preview)return preview
   if(g.powered&&c.custom&&'FRJ'.includes(kind(c)))return t('自創牌只用來接句，沒有 +2 或護盾。','A card you write can extend the line but cannot activate +2 or a shield.')
   if(guide)return esc(cues[c.part][+en()])+' '+t('選前面或後面。','Choose an end.')
   return t('「'+esc(say(c,false))+'」放在前面還是後面？','Where should “'+esc(say(c,true))+'” go?')
  }
  if(!options.length&&otherRows.size){
   const [at,i]=otherRows.entries().next().value
   const term=esc(say(handOf(g)[at],en()))
   return t('這句暫時接不上。試把「'+term+'」接到'+lineName(i)+'。','Try “'+term+'” on line '+(i+1)+'. Nothing fits this line.')
  }
  if(!options.length||guide)return esc(suggest(line,en(),options))
  if(g.powered&&g.turns){
   const choices=new Set(options.map(o=>effectFor(g,o.card,o.side)))
   if(choices.has('draw2')&&choices.has('shield'))return t('選「連接」讓對手抽 2 張，或接出完整句取得護盾。','Choose a Link for +2 or finish a line to earn a shield.')
   if(choices.has('blocked'))return t('對手持盾，可以擋下 +2。你打算怎樣接？','A shield can block your +2. What will you play?')
   if(choices.has('draw2'))return t('完整句後可接「連接」牌，讓對手抽 2 張。','Add a Link after a full sentence to make your opponent draw 2.')
   if(choices.has('shield'))return t('用盾牌圖案的牌接成完整句，可得護盾。','Finish the line with a shield card.')
  }
  if(!g.turns)return t('選一張亮起的牌，再接到句子前面或後面。','Pick a bright card. Add it to either end.')
  if(full(line))return t('句子已完整，還可以加甚麼？','A full sentence! What can you add?')
  return esc(suggest(line,en(),options))
 }
 function player(g){
  const buttons='<div class="turn-buttons">'+(g.draft?btn('erase',icon('x')+t('取消','Cancel'),'compact'):'')+
   (!g.spent[g.turn]?btn('write',icon('pen')+t(g.draft?'修改':'自創',g.draft?'Edit':'Create')+(!g.draft?'<span class="total">1</span>':''),'compact writer'):'')+'</div>'
  const caption='<div class="turn"><strong>'+t('輪到'+who(g.turn),mode()?who(g.turn)+'’s turn':'Your turn')+'</strong><span class="count">'+handText(g.hands[g.turn].length)+'</span></div>'
  const hint='<div class="hint '+(warning?'incorrect':selection>=0?'ask':'')+'" role="status">'+instruction(g)+'</div>'
  const hand=handOf(g)
  return '<section class="player"><div class="turn-bar">'+caption+hint+buttons+'</div>'+
   '<div class="my-cards'+(hand.length>5?' many':'')+'" aria-label="'+t('手牌','Your hand')+'">'+hand.map((c,i)=>handCard(g,c,i)).join('')+'</div></section>'
 }
 function panel(g){
  const over=g.winner>=0,long=current().moves.length>=capacity-3&&!g.draft
  if(over||long){
   const title=over?t(who(g.winner)+'出完手牌，勝出！',who(g.winner)+' won the round!'):t('這局已寫滿整本句子簿','Your journal is full')
   const caption=over?(full(lineOf(g))?t('挑一句讀給同伴聽。哪個詞令你最意外？','Read a line to a friend. Which phrase surprised you?'):t('試和同伴把這一句說完。','Try finishing this line together.')):t('先保留句子簿，再開新局。','Keep your journal and start another round.')
   return '<section class="switch-panel complete">'+icon(over?'crown':'book')+'<div><h2>'+title+'</h2><p>'+caption+'</p></div><div class="button-line">'+
    btn('book',icon('book')+t('回顧','Review'),'compact')+btn('png',icon('down')+'PNG','compact')+btn('restart',icon('again')+t('再玩一局','Play again'),'primary')+'</div></section>'
  }
  if(pass){
   return '<section class="switch-panel pass-panel">'+face(g.turn)+'<div><h2>'+t('請交給'+who(g.turn),'Pass to '+who(g.turn))+'</h2><p>'+
    (g.turns?t('先讀出桌上的詞，交接時手牌會收起。','Read the line aloud. Hands stay hidden as you pass.'):t('拿到裝置後，才打開牌面。','Show your hand once you have the device.'))+'</p></div>'+
    btn('show',icon('lock')+t('查看我的手牌','Show my hand'),'primary')+'</section>'
  }
  if(!mode()&&g.turn===1){
   const title=g.last?.draw?t('阿咕可以接哪一句？','Which line can Pip extend?'):full(lineOf(g))?t('讀出你造的句子','Read your sentence'):t('接下來還可以寫甚麼？','What could come next?')
   return '<section class="switch-panel bot-turn">'+robot()+'<div><h2>'+title+'</h2><p>'+t('說說為甚麼要這樣接。','Explain how these words fit together.')+'</p></div>'+
    btn('bot',(thinking?t('阿咕正在想……','Pip is thinking…'):t('讓阿咕接牌','Let Pip play'))+icon('arrow'),'primary',inactive(thinking))+'</section>'
  }
  return player(g)
 }
 function lastMove(g){
  const last=g.last
  if(last?.effect)return powerReport(g)
  if(!last||g.active!==last.index||last.draw&&live(g)||(!last.draw&&!(!mode()&&last.seat===1)))return ''
  const chip=last.draw?t(who(last.seat)+'抽了 1 張，另翻「'+say(g.lines[last.index][0],false)+'」開新句。',who(last.seat)+' drew one and flipped “'+say(g.lines[last.index][0],true)+'” to start a new line.'):
    t('阿咕把「'+say(last.card,false)+'」接在'+lineName(last.index)+sideName(last.side)+'。','Pip added “'+say(last.card,true)+'” at the '+sideName(last.side)+' of line '+(last.index+1)+'.')
  return '<div class="move-receipt" role="status">'+icon(last.draw?'stack':last.side?'arrow':'back')+esc(chip)+'</div>'
 }
 function render(target='',n=-1){
  const g=state(),locked=!live(g)||current().moves.length>=capacity-3&&!g.draft
  const scroll=$('.row-list')?.scrollTop??0
  mapTable(g,locked)
  const phase=pass&&!g.turns?0:locked?3:selection>=0?2:1
  const title=phase===0?t('先打開手牌','Show your hand'):phase===1?t('讀手牌','Read the cards'):phase===2?t('選一端接上','Choose an end'):t('說說改動','Explain your move')
  const ribbon=guide?'<div class="walk" role="status"><b>'+(phase?phase+' / 3　':'')+title+'</b>'+btn('endGuide',t('結束導賞','End guide'),'compact')+'</div>':''
  surface.innerHTML='<div class="ss-game'+(g.powered?' with-powers':'')+(g.last?.effect?' after-power':'')+'">'+utilities(g)+board(g,locked)+lastMove(g)+ribbon+panel(g)+'</div>'
  const list=$('.row-list')
  if(list){
   const row=list.querySelector('.selected')
   const clipped=list.scrollHeight>list.clientHeight+2
   $('.rows-more').hidden=!clipped
   if(clipped){
    list.scrollTop=scroll
    const start=row.offsetTop,end=start+row.offsetHeight
    if(start<list.scrollTop||end>list.scrollTop+list.clientHeight){
     list.scrollTop=row.offsetHeight>=list.clientHeight?start:Math.max(0,end-list.clientHeight)
    }
   }
  }
  anim=false
  if(target)focus('[data-g="'+target+'"]'+(n>=0?'[data-at="'+n+'"]':''),true)
 }
 function feedback(text){
  warning=text
  const hint=$('.hint')
  if(hint){hint.classList.add('incorrect');hint.textContent=text}
  announce(text)
 }
 function pick(i){
  const g=state(),card=handOf(g)[i]
  if(!card||!live(g))return
  if(g.draft&&g.draft.at!==i)return feedback(t('先放好自創牌，或按「取消」。','Place your own card or choose Cancel.'))
  if(!ends(lineOf(g),card,en()).length){
   if(otherRows.has(i))return selectRow(otherRows.get(i),i)
   const term=say(card,en())
   if(g.powered&&skill(card)==='draw2'){
    const linked=lineOf(g).some(c=>'JR'.includes(kind(c)))
    if(linked)return feedback(t('這句已有「連接」或「後續」。試把「'+term+'」留給另一句。','This line already has a Link or Ending. Save “'+term+'” for another line.'))
    return feedback(t('「'+term+'」只可接在完整句後，先把句子說完。','“'+term+'” must follow a full sentence. Try finishing the line first.'))
   }
   if(g.powered&&skill(card)==='shield')return feedback(t('「'+term+'」暫時接不上。用它接出完整句才可獲盾。','“'+term+'” does not fit here. Use it to complete a line for a shield.'))
   return feedback(t('「'+term+'」現在兩端都接不上。','“'+term+'” does not fit either end. ')+(otherRows.size&&!playable(g).length?t('請試試'+lineName(otherRows.values().next().value)+'。','Try line '+(otherRows.values().next().value+1)+'.'):suggest(lineOf(g),en(),playable(g))))
  }
  warning=''
  selection=selection===i&&!g.draft?-1:i
  render('pick',i)
  if(selection>=0&&$('.lead').getBoundingClientRect().top<12)$('.lead').scrollIntoView({block:'center'})
 }
 function place(side){
  const g=state(),line=lineOf(g)
  if(!live(g))return
  if(selection<0)return feedback(t('先讀一張亮起的手牌，再選一端。','Choose a bright card before picking an end.'))
  const card=handOf(g)[selection],choices=ends(line,card,en())
  if(!choices.includes(side)){
   const right=choices[0],phrase=say(card,en())
   const anchor=say(right?line.at(-1):line[0],en())
   feedback(t('「'+phrase+'」是'+role(card.part)+'牌，試接在「'+anchor+'」'+sideName(right)+'。','“'+phrase+'” is marked '+role(card.part)+'. Try it '+(right?'after':'before')+' “'+anchor+'”.'))
   $('[data-g=place][data-at="'+side+'"]')?.classList.add('wiggle')
   return
  }
  move(playCode(selection,side,g.lines.length>1?g.active:undefined))
 }
 function drawCard(){
  const g=state()
  if(!live(g)||g.draft)return
  move(0)
 }
 function bot(){
  const g=state()
  if(mode()||g.turn!==1||thinking||g.winner>=0)return
  guide=false;thinking=true;render()
  clock=setTimeout(()=>{
   thinking=false
   const code=ai(g)
   if(code!==null)move(code)
  },matchMedia('(prefers-reduced-motion: reduce)').matches?20:450)
 }
 function writer(){
  const g=state(),line=lineOf(g)
  if(!live(g)||g.spent[g.turn])return
  const i=g.draft?.at??(selection>=0?selection:Math.max(0,g.hands[g.turn].findIndex(c=>!ends(line,c,en()).length)))
  const allowed=roles.map((_,k)=>k).filter(k=>ends(line,{part:k,custom:'•'+k},en()).length)
  if(!allowed.length)return feedback(t('這句已寫滿。可改選別句或抽一張開新句。','This line is full. Choose another line or draw and flip.'))
  const part=g.draft?.card.part??(allowed.includes(g.hands[g.turn][i].part)?g.hands[g.turn][i].part:allowed[0])
  const phrase=g.draft?.card.custom||''
  custom={part,at:i,value:phrase,original:phrase,side:-1}
  modal(t('自創一張牌','Write your own card'),
   '<p class="sub">'+(g.powered?t('每局一次。自創牌沒有 +2 或護盾，改寫後原有效果會消失。','Once per round. A rewrite removes any +2 or shield effect.'):t('每人每局一次。選擇要改寫的牌和詞組類別。','Once per round. Choose a card and a type of phrase.'))+'</p>'+
   '<label class="replace">'+t('改寫','Rewrite')+'<select id="give-up">'+g.hands[g.turn].map((c,j)=>'<option value="'+j+'" '+(j===i?'selected':'')+'>'+esc(say(c,en()))+'</option>').join('')+'</select></label>'+
   '<div class="part-options">'+allowed.map(k=>btn('part',icon(k)+role(k),'',at(k))).join('')+'</div>'+
   '<label for="phrase" id="writer-label"></label><input id="phrase" type="text" autocomplete="off" maxlength="'+(en()?36:14)+'" value="'+esc(phrase)+'">'+
   '<p id="phrase-info" class="sub"></p><div class="try-ends"></div><div class="preview-phrase" aria-live="polite"></div>'+
   '<div class="button-line">'+btn('close',t('取消','Cancel'),'compact')+btn('make',t('製成手牌','Make my card')+icon('arrow'),'primary')+'</div>','compose')
  updateWriter();focus('#phrase')
 }
 function updateWriter(){
  const g=state(),line=lineOf(g),k=custom.part,v=custom.value.trim()
  for(const b of pane.querySelectorAll('[data-g=part]'))b.setAttribute('aria-pressed',String(+b.dataset.at===k))
  $('#writer-label').textContent=cues[k][+en()]
  $('#phrase').placeholder=t('例如「'+samples[k][0]+'」','Try “'+samples[k][1]+'”')
  const card=candidate(g,k,v),preview={part:k,custom:v||'___',turn:-2}
  const choices=ends(line,{part:k,custom:'•'+k},en())
  if(!choices.includes(custom.side))custom.side=choices[0]
  $('[data-g=make]').disabled=!card
  $('.try-ends').innerHTML=choices.map(n=>btn('try',t('預覽接在'+sideName(n),'Preview '+sideName(n)),'compact',at(n)+' aria-pressed="'+(n===custom.side)+'"')).join('')
  $('.preview-phrase').innerHTML=format(assemble(line,preview,custom.side),-2)
  $('#phrase-info').textContent=v&&!card?t('請用不同的詞組，不用句末標點或尖括號。','Use a new phrase with no final punctuation or angle brackets.'):t('請勿填寫個人資料。試讀預覽，看看意思是否通順。','Keep personal details out. Read your preview aloud.')
 }
 function make(){
  const g=state(),phrase=custom.value.trim()
  if(!candidate(g,custom.part,phrase))return
  const moves=current().moves.slice()
  if(g.draft)moves.pop()
  const authored=[custom.at,custom.part,phrase]
  if(g.lines.length>1)authored.push(g.active)
  if(!saveMoves([...moves,authored]))return
  selection=custom.at;close();warning='';render('pick',selection)
 }
 function erase(){
  const g=state()
  if(!g.draft||!saveMoves(current().moves.slice(0,-1),false,g.lines.length>1?g.active:null))return
  selection=-1;warning='';render('write')
 }
 function how(){
  const g=state(),line=lineOf(g)
  const example=t('小兔 → 小兔烤了 → 小兔烤了一個蛋糕。','The rabbit → The rabbit baked → The rabbit baked a cake.')
  const extended=t('昨天，小兔烤了一個蛋糕，連月亮也笑了。','Yesterday, the rabbit baked a cake and even the moon laughed.')
  modal(t('先出完手牌便勝出！','Empty your hand to win!'),
   '<div class="lesson-card">'+explorer()+'<div><p>'+example+'</p><b>'+extended+'</b></div></div>'+
   (g.powered?'<section class="lesson-powers"><p>'+badge('draw2')+'<span>'+t('將「連接」接在完整句後，對手便抽兩張，然後如常出牌。這兩張都入手，不開新句。','Add a Link after a complete sentence. Your opponent takes two cards, then plays as usual. No new line.')+'</span></p>'+
    '<p>'+badge('shield')+'<span>'+t('用「短句」或「後續」接出完整句，獲一面護盾。最多一面，自動擋下下一次 +2 後消失。','Finish a sentence with a Clause or Ending card to earn one shield. Keep just one. It blocks the next +2, then disappears.')+'</span></p>'+
    '<small>'+t('每人起手各有一張 +2 和一張盾牌圖案的牌。已有「連接」或「後續」的句子不能再加「連接」。自創、翻牌和打出最後一張均不會觸發效果。','You each start with one +2 and one shield card. A line with a Link or Ending cannot take another Link. Rewrites and flipped cards have no powers. Your last card wins immediately.')+'</small></section>':powerStatus(g))+
   '<ol class="rules"><li>'+t('從牌堆翻一張。輪到你時，選一張手牌，放在整句的最前或最後。顏色只幫助認詞。','One card starts the line. On your turn, add one card to the very front or back. Colours are only a reading aid.')+'</li>'+
   '<li>'+t('試讀新句。「待續」表示還可補詞，「完整句」也可再加細節。最後一張接得通便勝出。','Read your line. Fragments can grow, and complete sentences can still take details. Your last legal card wins, even on a fragment.')+'</li>'+
   '<li>'+t('也可以按牌堆。抽一張入手，另翻一張開新句，然後換人。每句都留在桌上。點選任何一句繼續接，換句不耗回合。','Or tap the deck. Take one card, turn up a different card and pass the turn. Every line stays on the table. Choose any one to extend for free.')+'</li>'+
   '<li>'+t('每人可自創一張。雙人輪流先出。不同語言和模式各保留最近三局，離頁前請從「檔案」儲存。','Write one card each. Two players alternate starts. Each language and mode keeps three rounds. Save in Files before leaving.')+'</li></ol>'+
   (g.winner<0?btn('walk',t('跟着試一手','Try a turn')+icon('arrow'),'primary wide'):btn('book',t('選一句讀給同伴聽','Read a line to a partner'),'primary wide')))
 }
 function openBook(index=0,k=null){
  const rounds=stack(),g=restore(rounds[index],en())
  journal=index;page=k??g.active
  const line=g.lines[page],prev=before(line),focusCard=latest(line)
  const pages=g.lines.map((q,j)=>btn('page','<span class="counter">'+(j+1)+'</span><span>'+format(q,latest(q).turn)+'</span>'+smallTag(q)+(q.some(c=>c.custom)?icon('pen'):''),'line-page',at(j)+' aria-pressed="'+(j===page)+'"')).join('')
  const own=line.filter(c=>c.custom).map(c=>'<p class="personal">'+icon('pen')+who(c.seat)+t('自創「',' wrote “')+esc(say(c,en()))+t('」','”')+'</p>').join('')
  const action=focusCard.seat<0?t('牌堆翻出','From the deck'):t(who(focusCard.seat)+'接在'+sideName(focusCard.side),who(focusCard.seat)+' added at the '+sideName(focusCard.side))
  const range=rangeOf(g,page)
  const prompt=full(line)?t('哪個詞令畫面最有趣？讀出來，說說你的理由。','Which detail did you like best? Read it aloud and say why.'):t('這句還欠甚麼？試跟同伴接下去。','What is missing? Take turns finishing the line aloud.')
  const add=assigned&&index===0?btn('evidence',t('把這一句加入回答','Add this line to my answer'),'compact wide'):''
  modal(t('我的句子簿','My sentence journal'),
   (rounds.length>1?'<div class="rounds">'+rounds.map((v,i)=>btn('archive',i?t('前 '+i+' 局',i===1?'Previous':'Two back'):t('本局','Current'),'compact',at(i)+' aria-pressed="'+(i===index)+'"')).join('')+'</div>':'')+
   '<div class="lesson-card">'+illustration(focusCard)+'<div>'+(prev.length?'<p>'+format(prev)+'</p>':'')+'<b>'+format(line,focusCard.turn)+'</b></div></div>'+
   '<div class="caption">'+smallTag(line)+'<span>'+action+' · '+handText(line.length)+'</span></div>'+own+'<p class="sub">'+prompt+'</p>'+
   '<div class="entries">'+pages+'</div>'+add+'<div class="button-line">'+btn('close',t('返回','Back'),'compact')+
   btn('png',icon('down')+(g.lines.length>range.size?t('第 '+(range.start+1)+'–'+range.end+' 句 PNG','Lines '+(range.start+1)+'–'+range.end+' PNG'):t('句子簿 PNG','Save journal PNG')),'primary')+'</div>','book-view')
  $('[data-g=page][aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 }
 async function saveImage(button){
  const g=restore(stack()[pane.open?journal:0],en())
  if(!pane.open&&g.lines.length>rangeOf(g,0).size){openBook();return}
  button.disabled=true
  try{await exportBook(g,who,download,pane.open?page:g.active);announce(t('請查看下載的句子簿。','Check Downloads for your journal.'))}
  catch(e){console.error(e);announce(t('請再試一次。','Please try again.'))}
  finally{button.disabled=false}
 }
 function dispatch(key,k,b){
  switch(key){
   case 'mode':if(!assigned&&k!==+mode())choose(k);break
   case 'close':cancel();break
   case 'row':selectRow(k);break
   case 'pick':pick(k);break
   case 'place':place(k);break
   case 'draw':drawCard();break
   case 'show':if(state().turns)guide=false;pass=false;render('pick',Math.max(0,selection));break
   case 'bot':bot();break
   case 'write':writer();break
   case 'part':custom.part=k;updateWriter();focus('#phrase');break
   case 'try':custom.side=k;updateWriter();break
   case 'make':make();break
   case 'erase':erase();break
   case 'book':openBook();break
   case 'archive':openBook(k);break
   case 'page':openBook(journal,k);break
   case 'evidence':{
    const line=state().lines[page],summary=safePair(line,en())
    close();evidence(summary)
    break
   }
   case 'png':saveImage(b);break
   case 'restart':if(saveMoves([],true))enter();break
   case 'rules':how();break
   case 'walk':close();guide=true;warning='';render();$('.walk')?.scrollIntoView({block:'nearest'});break
   case 'endGuide':guide=false;render();break
  }
 }
 app.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-g]')
  if(b&&!b.disabled)dispatch(b.dataset.g,+b.dataset.at,b)
 })
 app.addEventListener('input',e=>{
  if(e.target.id==='phrase'&&custom){custom.value=e.target.value;updateWriter()}
  if(e.target.id==='give-up'&&custom)custom.at=+e.target.value
 })
 app.addEventListener('keydown',e=>{
  if(e.isComposing||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
  if(pane.open){
   if(e.target.id==='phrase'&&e.key==='Enter'&&!$('[data-g=make]').disabled){e.preventDefault();make()}
   return
  }
  if(e.key==='Escape'&&selection>=0&&!state().draft){selection=-1;warning='';render();return}
  const key=e.target.closest?.('[data-g]')?.dataset.g
  if(key==='row'&&['ArrowUp','ArrowDown','Home','End'].includes(e.key)){
   const rows=[...surface.querySelectorAll('[data-g=row]')],i=rows.indexOf(e.target)
   const n=e.key==='Home'?0:e.key==='End'?rows.length-1:Math.max(0,Math.min(rows.length-1,i+(e.key==='ArrowDown'?1:-1)))
   e.preventDefault();rows[n].focus();return
  }
  if(key==='pick'&&(e.key==='ArrowUp'||e.key==='Enter'&&selection>=0&&+e.target.dataset.at===selection)){
   e.preventDefault();focus('[data-g=place]');return
  }
  if((key==='pick'||key==='place')&&['ArrowLeft','ArrowRight'].includes(e.key)){
   const list=[...surface.querySelectorAll('[data-g="'+key+'"]')]
   const i=list.indexOf(e.target)
   e.preventDefault();list[(i+(e.key==='ArrowRight'?1:-1)+list.length)%list.length].focus()
  }
 })
 return {enter,how,clear,leaving,reading:()=>safePair(lineOf(state()),en())}
}
