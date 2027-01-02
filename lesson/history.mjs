import {upgrade} from './profile.mjs'
import {notebook} from './work.mjs'

// The template's notebook still handles validation, revisions, receipts and files.
// Undo snapshots contain only the current mode's current language. An undo in the
// English game can never restore a Chinese hand, or return to another mode.
export function gameNotebook(settings,language) {
 const book=notebook(settings), histories=new Map()
 function track(code){
  const id=code+'-'+language()
  if(!histories.has(id))histories.set(id,{undo:[],redo:[]})
  return histories.get(id)
 }
 function set(code,value,focusOnly=false) {
  const active=track(code),lang=language(),data=book.get(code),before=data[lang]
  data[lang]=value[lang]
  if(!book.set(code,data))return false
  if(focusOnly)return true
  active.undo.push(before)
  if(active.undo.length>60)active.undo.shift()
  active.redo.length=0
  return true
 }
 function move(code,dir) {
  const current=track(code),from=current[dir],to=current[dir==='undo'?'redo':'undo']
  if(!from.length)return false
  const data=book.get(code),lang=language(),old=data[lang]
  data[lang]=from.at(-1)
  if(!book.set(code,data))return false
  from.pop()
  to.push(old)
  return true
 }
 function open(content,expected,fromFile=true) {
  const data=book.read(content)
  if(Object.values(data).some(v=>v.rules!=='powers-4')){
   const old=JSON.parse(content)
   for(const code of settings.codes)old.data[code]=upgrade(data[code])
   content=JSON.stringify(old)
  }
  if(!book.open(content,expected,fromFile))return false
  histories.clear()
  return true
 }
 return {...book,set,open,canUndo:code=>track(code).undo.length>0,canRedo:code=>track(code).redo.length>0,
  undo:code=>move(code,'undo'),redo:code=>move(code,'redo')}
}
