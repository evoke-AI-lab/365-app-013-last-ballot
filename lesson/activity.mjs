import { keeps, isKept, onKept, keptChanged } from './kept.mjs'
import { activity, workWords, dd365Lessons } from '../lib/i18n.ts'
import { entryLocale } from './room/boundary.mjs'
import { download } from './room/records.mjs'
import { readStep } from './room/model.mjs'
import { gameNotebook } from './history.mjs'
import { limit } from './work.mjs'
import { initial, valid } from './profile.mjs'
import { gameTable } from './play.mjs'

// Keep both languages and modes in one editable notebook. Only a teacher-selected
// mode travels in a classroom link. The desk handles saves, receipts and responses.
export function start() {
  const app = document.querySelector('#app')
  const head = app.querySelector('header')
  const surface = app.querySelector('#activity')
  const news = app.querySelector('#news')
  const stage = app.closest('[data-dd365-work]')
  const source = dd365Lessons.main
  const codes = activity.tasks.map(t=>t.code)
  const assigned = readStep(location.search)>=0
  let code = codes.includes(location.hash.slice(1)) ? location.hash.slice(1) : source.code
  let language = entryLocale==='en'?'en':'zh-HK'
  const chooser=document.createElement('input')
  chooser.type='file'
  chooser.hidden=true
  app.append(chooser)
  const label=key=>workWords[key][language]
  const announce=value=>{ news.textContent=value }
  const en=()=>language==='en'
  const current=()=>en()?'en':'zh'
  const project=gameNotebook({key:source.id,codes,initial,valid},current)
  for(const name of ['undo','redo','save','open','reset','guide']) {
    const b=document.createElement('button')
    b.type='button'
    b.dataset.w=name
    b.textContent=label(name==='guide'?'help':name)
    head.append(b)
  }
  // Read the same document as Open project, without issuing or cancelling a download receipt.
  let seen = project.revision()
  keeps('notebook', {
    data: () => JSON.parse(project.text()),
    read(value) {
      const text = JSON.stringify(value)
      project.read(text)
      return text
    },
    begun: () => project.revision() > 0,
    put(text) {
      if (!project.open(text, project.revision(), false)) throw Error('Project changed')
      draw()
    },
  })
  onKept(() => status())
  function status(confirm=null) {
    if (seen !== project.revision()) {
      seen = project.revision()
      keptChanged()
    }
    window.dispatchEvent(new CustomEvent('dd365:project',{
      cancelable:true, detail:{channel:'project',dirty:project.dirty()&&!isKept(),confirm},
    }))
    for(const [op,can] of [['undo',project.canUndo(code)],['redo',project.canRedo(code)]])
      head.querySelector('[data-w="'+op+'"]').disabled=!can
  }
  function commit(data,focusOnly=false) {
    const ok=project.set(code,data,focusOnly)
    if(ok)status()
    return ok
  }
  const game=gameTable({app,surface,mode:()=>code==='Duo',en,get:()=>project.get(code),assigned,
    choose:i=>select(codes[i]),commit,announce,download,evidence:text=>{
      window.dispatchEvent(new CustomEvent('dd365:add-evidence',{detail:{code,text}}))
    }})
  function draw() {
    app.dataset.exercise=code
    app.style.setProperty('--tone',activity.accent)
    stage.lang=language
    game.enter()
    status()
  }
  function route(next) {
    code=next
    history.replaceState(null,'','#'+code)
  }
  function select(next) {
    if(!assigned&&codes.includes(next)&&next!==code&&game.leaving()){route(next);draw()}
    else if(location.hash.slice(1)!==code)route(code)
  }
  function save() {
    const receipt=project.request()
    download(source.slug+'-'+code+'-'+current()+'.dd365',receipt.text,'application/octet-stream')
    status(()=>{
      if(!receipt.confirm()) return false
      status()
      announce(label('saved'))
      return true
    })
  }
  let ticket=0, picked=0
  chooser.addEventListener('change',async()=>{
    const file=chooser.files?.[0], rev=picked, token=++ticket
    chooser.value=''
    if(!file)return
    try {
      if(file.size>limit)throw Error('Too large')
      const content=await file.text()
      if(token!==ticket || rev!==project.revision())return alert(label('changes'))
      const packageInfo=JSON.parse(content)
      if(packageInfo?.format==='DD365-Work'&&packageInfo.key===source.id&&Array.isArray(packageInfo.data?.Solo?.zh?.[0]?.events)){
        alert(en()?'This is a four-slot game. Open the earlier 540965e5a5c6 version to continue it. This game is unchanged.':'這是舊版換詞牌局，請用舊版 540965e5a5c6 開啟。現有進度已保留。')
        return
      }
      project.read(content)
      if(project.dirty()&&!confirm(label('replace')))return
      if(!project.open(content,rev))return alert(label('changes'))
      // The file name is an optional navigation hint, never a source of game data.
      const hint=/^sentence-switch-(Solo|Duo)-(zh|en)\b/.exec(file.name)
      if(hint&&!assigned)route(hint[1])
      draw()
      announce(label('restored'))
      if(hint&&hint[2]!==current())alert(en()?'Both games are here. Choose 中文 in the menu for your Chinese game.':'兩種語言的牌局已開啟。請在選單按 EN 查看英文牌局。')
    }catch{alert(label('invalid'))}
  })
  app.addEventListener('click',event=>{
    const b=event.target.closest('button[data-w]')
    if(!b||b.disabled)return
    const action=b.dataset.w
    if(action==='save')return save()
    if(action==='open'){ticket++;picked=project.revision();chooser.click();return}
    if(action==='guide')return game.how()
    if(action==='reset'){
      const data=project.get(code),lang=current()
      if(!confirm(label('clearTask')))return
      data[lang]=initial()[lang]
      if(!project.set(code,data))return
    }else if(action==='undo'||action==='redo'){
      if(!project[action](code))return
    }else return
    draw()
  })
  window.addEventListener('hashchange',()=>select(location.hash.slice(1)))
  draw()
  return {
    head:'#app > header',nav:[],undo:'undo',redo:'redo',save:'save',open:'open',guide:'guide',reset:'reset',
    currentCode:()=>code,reading:game.reading,
    language(next) {
      language=next
      for(const b of head.querySelectorAll('[data-w]'))b.textContent=label(b.dataset.w==='guide'?'help':b.dataset.w)
      draw()
    },
  }
}
