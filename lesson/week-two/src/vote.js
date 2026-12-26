// icons: Vote Users NotebookPen Tickets ArrowUpDown Shuffle UserRoundPlus PenLine ScanSearch ListRestart Undo HandHeart
import {
  $,
  $$,
  btn,
  ico,
  sheet,
  board,
  tasks,
  shell,
  clamp,
  say,
  taskId,
  press,
  download,
  png,
  esc,
  reduce,
} from './ui.js'
import {
  election,
  startVote,
  cases,
  scene,
  keys,
  menu,
  fault,
  rank,
  resultLabel,
  validVote,
  roundCSV,
} from './engines/ballots.js'
import { alternate } from './labs/replay-vote.js'
import { council } from './engines/council.js'
import { shares, lanes } from './engines/ballots.js'
import { report, palette, badge } from './engines/ballot-art.js'
let v = startVote(taskId()),
  e,
  idx = 0,
  moved = 0,
  select = -1,
  guess = '',
  prev = null,
  base = null,
  current
let entry = '',
  editing = -1,
  passing = false
const tel = (i) => String(i + 1).padStart(2, '0')
const id2 = (k) => 'ABCD'.indexOf(k)
const ink = (k) => palette[id2(k)]?.[0] || '#6b726e'
const at = (k) => $('[data-act="' + k + '"]')
const theme = () => cases.find((x) => x[0] === v.key)
const body = `<div class="lead"><div><span id="vNo" class="kicker"></span><h2 id="titleVote"></h2></div>${btn('startClass', '自訂投票', 'Users')}</div>
<div class="work">
<div class="card" id="tally"><div class="tallyhead"><b id="turn"></b><span id="threshold"></span></div><div id="countGrid"></div><div id="classRoll" hidden></div><div id="rest" hidden></div><div id="moment" role="status"></div><div id="ticketClue" hidden></div>
<div class="shortpick"><div class="flex" id="summary"></div>${btn('flow', '轉票圖', 'Shuffle', 'small')}${btn('cast', '加一票', 'Plus', 'small')}${btn('reset', '重新點票', 'ListRestart', 'small')}</div>
</div>
<aside class="card side">
<div class="actionbox">
<div class="between"><h3 id="headVote"></h3><div class="pDots" id="steps"></div></div>
<div id="storyline" role="status"></div>
<div id="guess" class="btnrow"></div>
<div class="voteBtns">${btn('back', '上一步', 'ArrowLeft', 'square')}${btn('step', '轉一張', 'StepForward', '')}${btn('next', '下一輪', 'Play', 'primary')}${btn('experiment', '只改後續志願', 'GitBranch', 'primary', 'hidden')}</div>
</div>
<div id="compareBase"></div><div id="bill"></div>
<div id="hintBox"></div>
<div class="extras btnrow">${btn('revert', '恢復改票前', 'Undo2')}${btn('restore', '還原題目', 'RotateCcw')}</div>
</aside></div>
<p class="footnote">${ico('Info', 15)}課堂模擬中，每個號碼代表一張票。按選票查看排序。若有方案同票並列末位，點票會暫停，不會抽籤或自動判定勝負。</p>`
function restart() {
  select = -1
  guess = ''
  moved = idx = 0
  e = election(v.orders, v.n)
  draw()
}
function selectTask(id) {
  v = startVote(id)
  prev = null
  base = null
  restart()
  if (id === 'V08') classBox()
}
function changeVotes(update) {
  const modified = structuredClone(v)
  update(modified)
  if (!validVote(modified)) {
    say('最多 60 票。')
    return
  }
  if (!base) base = structuredClone(v)
  prev = structuredClone(v)
  v = modified
  restart()
}
function getPositions() {
  return new Map($$('.ticket').map((b) => [b.dataset.k, b.getBoundingClientRect()]))
}
function ticket(i, where, fixed = false) {
  const val = v.orders[i],
    tone = ink(where),
    orig = ink(e.rounds[0].where[i]),
    migrated = where !== e.rounds[0].where[i]
  const showSub = !fixed && innerWidth > 1100 && v.n === 3 && v.orders.length < 29
  return `<button aria-label="${i + 1} 號票，${rank(val)}，現時 ${resultLabel[where] || where}" data-act="track" data-k="${i}" class="ticket ${select === i ? 'active' : ''} ${migrated ? 'change' : ''}" style="--orig:${orig};--tone:${tone}"><span>${tel(i)}</span>${fixed ? `<b>${resultLabel[where] || where}</b>` : ''}${showSub ? '<sub>' + esc(val.split('').join('›')) + '</sub>' : ''}</button>`
}
function grid(animate) {
  const pos = animate && !reduce() ? getPositions() : new Map(),
    r = current,
    n = v.n
  const g = $('#countGrid')
  // Large classes keep a stable seat for each ticket across all rounds.
  // A letter marks its current destination and the top rule keeps the first choice.
  const fixed = v.orders.length >= 25
  const roll = $('#classRoll')
  $('#tally').classList.toggle('largeClass', fixed)
  roll.hidden = !fixed
  const peak = Math.max(1, ...e.rounds.flatMap((o) => Object.values(o.count)))
  const col = Math.min(5, Math.max(2, Math.ceil(Math.sqrt(peak))), innerWidth <= 640 ? (n === 4 ? 2 : 3) : 5)
  $('#tally').classList.toggle('n4', n === 4)
  g.style.setProperty('--n', n)
  const drawFor = (key) => r.where.map((k, i) => (k === key ? ticket(i, k) : '')).join('')
  g.innerHTML = keys(n)
    .map((key, j) => {
      const [color, bg, soft, dark] = palette[j],
        fallen = !r.live.includes(key)
      let stamp = fallen
        ? '已出局'
        : r.winner === key
          ? '過半當選'
          : moved && key === r.drop
            ? '轉票中'
            : r.lead.includes(key) && !moved
              ? '領先'
              : ''
      if (r.reason && !fallen) stamp = r.tail.includes(key) ? '同票' : ''
      if (v.orders.length === 0) stamp = ''
      return `<section class="${fallen ? 'fallen' : r.winner === key ? 'won' : ''}" style="--tone:${color};--bg:${bg};--cols:${col}">
<canvas aria-hidden="true"></canvas><div class="candidate"><b>${key}</b>${esc(v.titles[j])}</div>
<div class="count">${r.count[key]}<small>票</small></div><div class="stamp">${stamp}</div>${fixed ? '' : '<div class="tray">' + drawFor(key) + '</div>'}</section>`
    })
    .join('')
  $$('#countGrid canvas').forEach(
    (can, i) => council(can, i, v.titles[i] !== menu[i], palette[i][0]) || badge(can, i),
  )
  const rem = ['out', 'blank', 'invalid'].filter((k) => r.count[k])
  $('#rest').hidden = !rem.length
  $('#rest').innerHTML =
    '<span>' +
    rem.map((k) => resultLabel[k] + ' ' + r.count[k]).join(' · ') +
    '</span><div class="tickets" style="--cols:' +
    Math.max(1, r.count.out + r.count.blank + r.count.invalid) +
    '">' +
    rem.map(drawFor).join('') +
    '</div>'
  if (fixed) {
    $('#rest').hidden = true
    $('#rest').replaceChildren()
    const extra = rem.map((k) => resultLabel[k] + ' ' + r.count[k]).join(' · ')
    roll.innerHTML = `<div class="rollKey"><span>票號及本輪去向</span><span>${extra || '按選票查看志願'}</span></div><div class="rollNumbers">${r.where.map((where, i) => ticket(i, where, true)).join('')}</div>`
  } else roll.replaceChildren()
  if (pos.size)
    for (const b of $$('.ticket')) {
      const a = pos.get(b.dataset.k),
        z = b.getBoundingClientRect()
      if (!a || Math.abs(a.x - z.x) + Math.abs(a.y - z.y) < 3) continue
      const dx = a.x - z.x,
        dy = a.y - z.y,
        far = Math.abs(dx) > z.width * 1.5
      b.classList.add('moving')
      b.animate(
        [
          { transform: `translate(${dx}px,${dy}px)` },
          {
            transform: `translate(${dx * 0.55}px,${dy * 0.55 - (far ? 47 : 4)}px) rotate(${far ? 8 : 0}deg)`,
          },
          { transform: 'none' },
        ],
        { duration: far ? 650 : 240, easing: 'cubic-bezier(.18,.68,.35,1)' },
      ).onfinish = () => b.classList.remove('moving')
    }
}
function follow() {
  const r = current
  $$('.ticket').forEach((b) => {
    const active = +b.dataset.k === select
    b.classList.toggle('active', active)
    b.setAttribute('aria-pressed', String(active))
  })
  const clue = $('#ticketClue')
  const batch = e.rounds[idx + 1]?.moves.slice(moved) || []
  clue.hidden = !batch.length && select < 0
  $$('.ticket').forEach((b) => b.classList.toggle('nextInLine', batch[0]?.i === +b.dataset.k))
  if (select < 0 && batch.length) {
    const active = batch[0].i
    clue.innerHTML = `<div class="watchNow"><span>下一張</span><b>${tel(active)} 號</b><span>志願　${rank(v.orders[active])}</span></div>${btn('track', '追蹤', 'ScanSearch', 'small', `data-k="${active}"`)}`
  }
  if (select < 0 || select >= v.orders.length) {
    $('#moment').textContent = $('#storyline').textContent
    $('#bill').innerHTML = v.orders.length
      ? '<b>選一張票追蹤</b><p class="muted">先查看下一個志願，再逐輪追蹤這張票的去向。</p>'
      : btn('collect', '輪流投票', 'Vote', 'dark stretch')
    return
  }
  const k = r.where[select],
    order = v.orders[select],
    track = e.rounds.slice(0, idx + 1).map((z) => z.where[select])
  if (k !== track.at(-1)) track.push(k)
  const path = track.map((x) => resultLabel[x] || x).join(' → ')
  let info =
    k === 'blank'
      ? '白票不計入延續票。'
      : k === 'invalid'
        ? '選項重複或不存在，整張選票視作無效。'
        : k === 'out'
          ? '餘下的選項全部被淘汰，這張票已用盡。'
          : '目前計入 ' + k + '。' + (k === r.drop ? '轉票時，只看下一個尚未被淘汰的志願。' : '')
  $('#moment').textContent =
    tel(select) + ' 號票　·　志願 ' + rank(order) + '　　 去向 ' + path + '　 ' + info
  clue.innerHTML = `<div class="watchNow"><b>${tel(select)} 號</b><span>志願　${rank(order)}</span><span>去向　${path}</span></div>${btn('untrack', '結束追蹤', 'X', 'small square')}`
  $('#bill').innerHTML =
    `<div class="between"><small>${tel(select)} 號票　／　志願次序</small>${btn('edit', '修改這張票', 'Pencil', 'small')}</div><div class="pickpath">${rank(order)}</div><div id="trace">去向　${path}<br>${info}</div>`
}
function draw(animate = false) {
  if (!e) e = election(v.orders, v.n)
  const r = (current = scene(e, idx, moved)),
    next = e.rounds[idx + 1],
    done = !next,
    empty = !v.orders.length
  const [key, name, q] = theme()
  $('#vNo').textContent = key + '　/　' + name
  $('#titleVote').textContent = q
  $('#turn').textContent = '第 ' + (idx + 1) + ' 輪' + (moved ? '　正在轉票' : '')
  $('#threshold').textContent = empty
    ? '開始收票'
    : moved
      ? '已轉 ' + moved + ' / ' + next.moves.length + ' 張'
      : r.active
        ? '延續票 ' + r.active + '　過半須有 ' + r.need + ' 票'
        : '沒有延續票'
  grid(animate)
  compare()
  at('flow').hidden = empty || idx < 1
  $('#summary').textContent = empty
    ? '輪流投票，或直接加入選票。'
    : '共 ' + v.orders.length + ' 張　·　按選票追蹤'
  at('back').disabled = !(idx || moved)
  at('step').disabled = done
  at('next').disabled = done
  at('step').hidden = at('next').hidden = at('back').hidden = empty
  at('cast').disabled = v.orders.length === 60
  at('revert').hidden = !prev
  if (!prev) at('restore').classList.add('stretch')
  $('#headVote').textContent = empty
    ? '預備投票'
    : done
      ? r.winner
        ? r.winner + ' 過半當選'
        : '暫停點票'
      : moved
        ? '逐張追票'
        : '誰會反勝？'
  $('#steps').innerHTML = Array.from(
    { length: v.n - 1 },
    (_, i) => '<i class="' + (i <= idx ? 'filled' : '') + '"></i>',
  ).join('')
  const story = $('#storyline')
  if (empty) story.textContent = '每人按意願排列各個方案。收齊選票後，便可比較兩種點票方法。'
  else if (moved) {
    const move = next.moves[moved - 1]
    story.textContent =
      tel(move.i) +
      ' 號由 ' +
      move.from +
      (move.to === 'out' ? ' 轉出，沒有下一個有效志願。' : ' 轉往 ' + move.to + '。') +
      '所有選票轉移後，才判斷本輪有沒有方案過半。'
  } else if (done)
    story.textContent = r.winner
      ? r.count[r.winner] +
        ' / ' +
        r.active +
        ' 張延續票。' +
        (r.count.out ? '有 ' + r.count.out + ' 張票已用盡，不再計入分母。' : '超過延續票的一半。')
      : r.reason + '。請先討論同票規則，再試改票。'
  else
    story.textContent = `沒有方案過半。${r.drop} 得 ${r.count[r.drop]} 票，得票最少，先被淘汰。${idx ? '沿用餘下的志願。' : guess ? '你預測 ' + guess + ' 勝出，請點票驗證。' : '預測最後哪個方案勝出。'}`
  $('#guess').innerHTML =
    done || idx || moved
      ? ''
      : keys(v.n)
          .map((k) => btn('guess', k, '', '', `data-k="${k}" aria-pressed="${k === guess}"`))
          .join('')
  $('#guess').hidden = done || !!idx || !!moved
  at('step').hidden = empty || done || !next?.moves.length
  at('next').hidden = empty || done
  at('experiment').hidden = !done || !e.rounds[0].active
  $('#tally').classList.toggle('resultReady', done && !empty)
  follow()
  const who = (y) => y.winner || '未有結果'
  $('#hintBox').innerHTML = empty
    ? ''
    : `<div class="spot"><span>只計首選</span><b>${e.plural ? e.plural + ' 勝' : '未分勝負'}</b></div><div class="spot"><span>逐輪淘汰</span><b>${done ? who(e) : '點票中'}</b></div>${done && guess ? '<p class="muted">你預測 ' + guess + ' 勝。' + (guess === e.winner ? '預測正確。' : '找出令結果改變的選票。') + '</p>' : ''}${base && done ? '<p class="hint">改動前逐輪淘汰結果　' + who(election(base.orders, base.n)) + '</p>' : ''}${done && v.key === 'V01' && !base && v.orders[17] === 'CBA' ? btn('oneChange', '18 號第二志願改成 A？', 'Shuffle', 'dark') : ''}`
}
function advance(all) {
  let next = e.rounds[idx + 1]
  if (!next) return
  const n = next.moves.length
  moved = all ? n : moved + 1
  if (moved && (!all || select < 0)) select = next.moves[moved - 1]?.i ?? -1
  if (moved >= n) {
    idx++
    moved = 0
  }
  draw(true)
}
function back() {
  if (moved) moved--
  else if (idx > 0) {
    moved = Math.max(0, e.rounds[idx].moves.length - 1)
    idx--
  }
  draw(true)
}

function writeEntry() {
  $('#vEntry').textContent = entry ? rank(entry) : '尚未選擇志願'
  $$('[data-act=chooseName]').forEach((b) => (b.disabled = entry.includes(b.dataset.k)))
  $('#vNew').disabled = !!fault(entry, v.n)
}
function cast(i = -1, pass = false) {
  if (i < 0 && v.orders.length >= 60) return say('已收齊 60 張票。')
  editing = i
  entry = v.orders[i] || ''
  passing = pass
  sheet(
    i < 0 ? '加一張票' : '改第 ' + (i + 1) + ' 張票',
    `<div class="ballotMenu"><p>先按最喜歡的方案，再依次選擇其他志願。無須選取全部方案。</p>
<div class="choices">${keys(v.n)
      .map(
        (k, j) =>
          `<button data-act="chooseName" data-k="${k}"><b class="cid" style="--tone:${ink(k)}">${k}</b><span>${esc(v.titles[j])}</span></button>`,
      )
      .join('')}</div>
<div class="between"><b class="entry" id="vEntry"></b>${btn('wipe', '重新選擇', 'RotateCcw', 'small')}</div>
${i < 0 && !pass ? `<label class="between">相同票數<input id="vTimes" type="number" min="1" max="${60 - v.orders.length}" value="1"></label>` : ''}
<p class="muted">${passing ? '這是課堂示範，請勿記錄姓名。' : '按「投白票」會清除本張選票的志願。'}</p><p role="alert" id="errBallot" class="warm"></p></div>`,
    (i >= 0 ? btn('remove', '刪除', 'Trash2', 'quiet') : '') +
      btn('blank', '投白票') +
      btn('saveEntry', i >= 0 ? '套用' : '投票', 'Check', 'primary', 'id="vNew"'),
  )
  writeEntry()
}
function classBox() {
  const d = sheet(
    '開一場課堂投票',
    `<div class="flow"><p>3 至 4 個方案，每個最多 6 個字。可共用一部裝置輪流投票，或按票數分批輸入。</p>
<div class="voteNames">${menu.map((t, i) => `<label class="line"><b class="cid" style="--tone:${palette[i][0]}">${'ABCD'[i]}</b><input aria-label="方案 ${'ABCD'[i]}" class="nameV flex" maxlength="6" value="${esc(v.titles[i] || '')}" placeholder="${i === 3 ? '留空用三個方案' : t}"></label>`).join('')}</div>
<p class="hint">開始新一輪會清除現有選票。最多 60 票，不收集姓名。完成後可查閱每張選票的排序，不適用於需要保密的正式投票。</p><p id="cError" class="warm" role="alert"></p></div>`,
    btn('fresh', '分批輸入', 'Plus') + btn('fresh', '輪流投票', 'Users', 'primary', 'data-k="pass"'),
  )
}
function passDevice() {
  const last = v.orders.length === 60
  sheet(
    '課堂投票',
    `<div class="bigQueue"><h2>已收 ${v.orders.length} 票</h2><p>${last ? '已達 60 票上限，可以點票。' : '請下一位同學準備好後才開始。'}</p>${last ? '' : btn('another', '下一位投票', 'Vote', 'primary')}</div>`,
    btn('_close', '完成點票', 'Check'),
  )
}
function commit(blank, b, d) {
  const n = +($('#vTimes')?.value ?? 1)
  if (!Number.isInteger(n) || n < 1 || n > 60 - v.orders.length + (editing >= 0 ? 1 : 0)) {
    $('#errBallot').textContent = '每場最多 60 票。請用正整數。'
    return
  }
  d.close()
  const order = blank ? '' : entry
  if (passing) {
    v.orders.push(order)
    restart()
    passDevice()
  } else if (v.key === 'V08' && editing < 0) {
    v.orders.push(...Array(n).fill(order))
    restart()
  } else {
    const at = editing < 0 ? v.orders.length : editing
    changeVotes((z) => z.orders.splice(at, editing < 0 ? 0 : 1, ...Array(n).fill(order)))
    select = at
    follow()
  }
}
shell({
  body,
  draw: restart,
  demo: [
    'V01',
    (actions) => {
      select = 17
      advance(true)
      actions.experiment('flip')
    },
  ],
  choices: () => tasks('點票實驗', cases, v.key, selectTask),
  project: () =>
    board(
      v.key,
      theme()[2],
      v.key === 'V08'
        ? '請使用教師的裝置輪流投票。'
        : '先預測哪個方案最後勝出，再選一張票追蹤。比較兩種點票方法，改一票後再試。',
      '題號只會開啟內置示例。自訂票組請另存工作檔。',
    ),
  actions: {
    flow: showFlow,
    guess(k) {
      guess = k
      draw()
    },
    step: () => advance(false),
    next: () => advance(true),
    back,
    track(k) {
      select = +k
      follow()
      // The inline receipt stays beside the ballot. Do not pull the voter down the page.
    },
    untrack() {
      select = -1
      follow()
    },
    experiment(mode) {
      alternate(
        v,
        select,
        (i, newOrder) => {
          changeVotes((z) => (z.orders[i] = newOrder))
          select = i
          follow()
          say('已回到第一輪。按「下一輪」查看試算，或按「恢復改票前」返回原票。')
        },
        mode === 'flip',
      )
    },
    reset: restart,
    cast: () => cast(),
    edit: () => cast(select),
    startClass: classBox,
    collect: passDevice,
    another(k, b, d) {
      d.close()
      cast(-1, true)
    },
    fresh(k, b, d) {
      const titles = $$('.nameV').map((x) => x.value.trim())
      if (!titles[3]) titles.pop()
      if (
        !validVote({ key: 'V08', orders: [], titles, n: titles.length }) ||
        new Set(titles).size !== titles.length
      ) {
        $('#cError').textContent = '首三個方案必須有名稱。名稱不可重複或包含尖括號。'
        return
      }
      d.close()
      v = { key: 'V08', n: titles.length, titles, orders: [] }
      base = prev = null
      restart()
      cast(-1, k === 'pass')
    },
    chooseName(k) {
      if (!entry.includes(k)) entry += k
      writeEntry()
    },
    wipe() {
      entry = ''
      writeEntry()
    },
    saveEntry(k, b, d) {
      commit(false, b, d)
    },
    blank(k, b, d) {
      commit(true, b, d)
    },
    remove(k, b, d) {
      d.close()
      changeVotes((z) => z.orders.splice(editing, 1))
    },
    revert() {
      v = prev
      prev = null
      if (JSON.stringify(v) === JSON.stringify(base)) base = null
      restart()
    },
    restore() {
      if (v.key === 'V08' && v.orders.length) {
        sheet(
          '清空自訂票？',
          '<p>本輪選票將會清除。如需保留，請先匯出工作檔。</p>',
          btn('_close', '保留') + btn('confirmReset', '清空', '', 'primary'),
        )
        return
      }
      selectTask(v.key)
    },
    confirmReset(k, b, d) {
      d.close()
      v.orders = []
      base = prev = null
      restart()
    },
    oneChange() {
      changeVotes((z) => (z.orders[17] = 'CAB'))
      select = 17
      follow()
      say('已把第 18 張選票的第二志願改為 A，請再試一輪。')
    },
  },
  save: () => ({ v, base, idx, moved, select, guess }),
  load: (w) => {
    if (!validVote(w.v) || (w.base && !validVote(w.base))) throw Error()
    const result = election(w.v.orders, w.v.n)
    if (
      !Number.isInteger(w.idx) ||
      !result.rounds[w.idx] ||
      !Number.isInteger(w.moved) ||
      w.moved < 0 ||
      (w.moved > 0 && w.moved >= (result.rounds[w.idx + 1]?.moves.length || 0)) ||
      !Number.isInteger(w.select) ||
      w.select < -1 ||
      w.select >= w.v.orders.length ||
      !['', ...keys(w.v.n)].includes(w.guess)
    )
      throw Error()
    v = w.v
    base = w.base
    prev = base
    idx = w.idx
    moved = w.moved
    select = w.select
    guess = w.guess
    e = result
    draw()
  },
  outputs: () => [
    v.orders.length && [
      '完整點票圖',
      'PNG · 包括所有輪次及結果',
      'Image',
      () => png('最後一票-' + v.key, report(v, e)),
    ],
    v.orders.length && [
      '逐張查票',
      'CSV · 志願、每輪去向及用盡紀錄',
      'FileDown',
      () => download('點票-' + v.key + '.csv', roundCSV(e), 'text/csv'),
    ],
  ],
  help: [
    [
      '只改後續志願',
      '點票完成或因同票而暫停後，按「只改後續志願」。保留一張有效票的首選，改變後面的志願。選擇已排在後面的方案，會對調兩個志願。選「不填」會移除該項及其後的志願。黃線就是所選選票。比較兩邊最後一輪的延續票數和過半門檻。',
    ],
    [
      '還有哪些可能？',
      '展開「查看全部」後，每張有效票均會分別列出可行的例子。三個方案各有四種改法，四個方案各有十五種。原來的排列已剔除，其餘每張票、每個首選及總票數均不變。試算留在獨立畫面，按「重播試算」才會帶回點票桌。',
    ],
    [
      '10 票足夠嗎？',
      '兩條比例棒以相同的票數作分子。虛線代表一半，超越虛線才算過半。上方以所有收到的選票為分母，下方只計算本輪仍有有效志願的選票。逐輪淘汰法採用後者。從第二輪起，可按「轉票圖」選擇票號追蹤。',
    ],
    [
      '同一批選票，兩種點票方法',
      '只計首選時，得票唯一最高的方案勝出。逐輪淘汰時，每人只計一票，計入尚未被淘汰而志願次序最高的方案。取得超過本輪延續票一半的方案勝出。',
    ],
    [
      '逐張追蹤',
      '如沒有方案過半，便淘汰唯一得票最少的方案。按「轉一張」逐張轉移，或按「下一輪」一次轉移所有選票。虛線代表已轉移的票，頂部色條標示第一志願。轉票期間不判定勝負。',
    ],
    [
      '例外',
      '沒有下一個有效志願的選票稱為「用盡」。白票、志願重複或含清單以外選項的票均不計算。兩個或以上方案同票並列末位時，系統會暫停，讓全班討論同票規則。本課堂示範採用單席簡化模型，參考 NYC Votes 對轉移票的解說。',
    ],
    [
      '全班點票',
      '收到 25 張或以上的選票後，系統會按票號排列全班票表。每張票頂部的色條保留首選的顏色，字母代表本輪去向。按選票可查看志願和各輪去向。',
    ],
    [
      '修改首選或刪票',
      '按選票，再選「修改這張票」。改票後，系統會從第一輪重新點票。自訂方案會改用字母標示。',
    ],
    [
      '使用範圍',
      '工作檔包含所有選票的志願排序和輸入次序。投票後可以逐張查閱，請勿收集真實姓名或敏感意見。本工具不適用於正式選舉。',
    ],
  ],
})

function compare() {
  const el = $('#compareBase'),
    data = shares(current, v.orders.length)
  el.hidden = !data
  if (!data) {
    el.innerHTML = ''
    return
  }
  const { key, all, continuing, votes } = data
  const name = current.lead.length > 1 ? current.lead.join('、') + ' 各' : key + ' 有'
  const meter = (title, d) =>
    `<div class="meter"><span>${title}</span><i aria-hidden="true"><em style="width:${d.percent}%"></em></i><strong>${votes} / ${d.den}</strong><b>${d.percent.toFixed(1).replace(/\.0$/, '')}%</b></div>`
  el.style.setProperty('--leader', ink(key))
  el.innerHTML =
    `<div class="between"><b>${name} ${votes} 票</b><small>虛線代表一半</small></div>` +
    meter('全部', all) +
    meter('延續票', continuing)
}
function showFlow() {
  const columns = lanes(e, idx)
  const d = sheet(
    '轉票圖',
    `<div class="flowStrip"><label>票號 <select id="lookVote">${v.orders.map((o, i) => `<option value="${i}">${tel(i)}　${rank(o)}</option>`).join('')}</select></label><b id="via"></b></div><svg id="ribbons" role="img" aria-label="各輪選票去向"></svg><p id="explainFlow"></p><p class="muted">每條線代表一張票，線條粗幼相同。圖中只顯示已完成點票的輪次。白票、無效票和已用盡的選票仍保留在圖上。</p>`,
    btn('focusBill', '返回這張選票', 'ScanSearch', 'dark'),
    'flowPanel',
  )
  const choose = $('#lookVote', d),
    canvas = $('#ribbons', d)
  choose.value = String(select >= 0 ? select : (e.rounds[idx].moves.at(-1)?.i ?? 0))
  function update() {
    const n = v.orders.length,
      which = +choose.value,
      w = innerWidth <= 520 ? 350 : 718,
      h = Math.max(272, n * 7.8 + 144),
      margin = 40
    const dx = (w - margin * 2) / (columns.length - 1),
      x = (j) => margin + j * dx
    const maxGroups = Math.max(...columns.map((c) => c.segments.length)),
      free = (h - 78) * 0.32
    const step = (h - 78 - free) / n
    const y = (a, j) => {
      const groups = columns[j].segments
      const section = groups.findLastIndex((s) => a >= s.first)
      const gap = free / Math.max(maxGroups - 1, 1)
      return 46 + step * (a + 0.5) + (section + (maxGroups - groups.length) * 0.5) * gap
    }
    const route = e.rounds.slice(0, idx + 1).map((r) => r.where[which])
    $('#via', d).textContent = route.map((a) => resultLabel[a] || a).join(' → ')
    $('#explainFlow', d).textContent =
      tel(which) +
      ' 號' +
      (route.at(-1) === 'out'
        ? '票沒有下一個有效志願，因此不再計入延續票。'
        : route.at(-1) === 'invalid'
          ? '是無效票。'
          : route.at(-1) === 'blank'
            ? '是白票。'
            : '票在第 ' + (idx + 1) + ' 輪計入 ' + route.at(-1) + '。')
    canvas.setAttribute('viewBox', `0 0 ${w} ${h}`)
    let out = ''
    for (let i of v.orders
      .map((_, i) => i)
      .filter((i) => i !== which)
      .concat(which)) {
      const active = i === which
      const path = columns
        .map(({ slots }, j) => {
          const u = x(j),
            b = y(slots[i], j)
          if (!j) return `M${u} ${b}`
          const t = y(columns[j - 1].slots[i], j - 1)
          return `C${u - dx * 0.5} ${t} ${u - dx * 0.5} ${b} ${u} ${b}`
        })
        .join(' ')
      out += `<path d="${path}" stroke="${ink(e.rounds[0].where[i])}" stroke-opacity="${active ? 1 : 0.239}" stroke-width="${Math.max(active ? 3.4 : 2, step * 0.82)}" fill="none" data-vote="${i}"><title>${tel(i)} 號</title></path>`
    }
    columns.forEach(({ slots, segments }, j) => {
      const u = x(j),
        font = w <= 350 ? 11.5 : 14
      out += `<text x="${u}" y="25" font-size="${font + 2}">第 ${j + 1} 輪</text>`
      let prev = 30
      const pos = segments.map((a) => y(a.first + (a.n - 1) / 2, j))
      for (let i = 0; i < pos.length; i++) {
        pos[i] = Math.max(pos[i], prev + 22)
        prev = pos[i]
      }
      for (let i = pos.length - 1; i >= 0; i--) pos[i] = Math.min(pos[i], (pos[i + 1] ?? h + 4) - 22)
      segments.forEach(({ key, first, n }, i) => {
        const t = pos[i],
          color = ink(key),
          ww = resultLabel[key] ? 65 : 51
        out += `<rect x="${u - 5}" y="${y(first, j) - step * 0.48}" width="10" height="${step * (n - 0.04)}" fill="${color}" rx="3"/><rect x="${u - ww / 2}" y="${t - 10}" width="${ww}" height="20" rx="6" fill="${color}"/><text x="${u}" y="${t + font * 0.34}" fill="white" font-size="${font}">${resultLabel[key] || key} ${n}</text>`
      })
      out += `<circle cx="${u + (j ? 24 : -24)}" cy="${y(slots[which], j)}" r="4" fill="#ffc049" stroke="#192839" stroke-width="1.5" pointer-events="none"/>`
    })
    canvas.innerHTML = out
  }
  choose.onchange = update
  canvas.onclick = (ev) => {
    const k = ev.target.closest('path')?.dataset.vote
    if (k != null) {
      choose.value = k
      update()
    }
  }
  $('[data-act="focusBill"]', d).onclick = () => {
    select = +choose.value
    d.close()
    follow()
    $('.ticket.active')?.focus()
  }
  update()
}

const pocket = matchMedia('(max-width:640px)')
function arrangeCount() {
  const controls = $('.voteBtns')
  if (pocket.matches) $('#ticketClue').after(controls)
  else $('.actionbox').append(controls)
}
arrangeCount()
pocket.onchange = arrangeCount
import { openAssembly } from './labs/assembly.js'
openAssembly()
