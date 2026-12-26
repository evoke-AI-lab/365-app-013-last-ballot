// icons: Split Shuffle LockKeyhole Repeat2 GitBranch
import {
  $,
  $$,
  btn,
  ico,
  sheet,
  press,
  esc,
  prepare,
  paper,
  label,
  rect,
  line,
  dot,
  png,
  download,
  reduce,
} from '../ui.js'
import { keys, lanes, resultLabel, rank } from '../engines/ballots.js'
import { palette } from '../engines/ballot-art.js'
import { explore, rerank, trial, verdict, explainChange, pathOf } from '../engines/recount.js'

const id = (k) => 'ABCD'.indexOf(k)
const fg = (k) => palette[id(k)]?.[0] || '#625d67'
const mark = (k) => resultLabel[k] || k
const tel = (n) => String(n + 1).padStart(2, '0')
const orderName = ['首選', '第二志願', '第三志願', '第四志願']
const chip = (k) => `<b class="rankChip" style="--ink:${fg(k)}">${mark(k)}</b>`
const sumUp = (r) => '延續票 ' + r.active + '　過半須有 ' + r.need + ' 票'
const dark = '#172c40',
  milk = '#fffef8'
const cbox = (c, col, first, w, x, y, small) => {
  const h = small ? 52 : 32
  rect(c, x - w / 2, y - h / 2, w, h, small ? 10 : 8, col)
  label(c, first, x, y + 1, small ? 35 : 19, '#fff', 'center', 730, w - 6)
}

// All ribbons have equal width and each retains its own ballot number.
// Stable lane order prevents a change of preference from shuffling other lanes.
export function branchImage(c, e, focus, small = false) {
  const cols = lanes(e),
    rounds = e.rounds.length,
    N = e.orders.length
  const x = (j) =>
    rounds === 1 ? 320 : small ? 152 + (336 * j) / (rounds - 1) : 103 + (434 * j) / (rounds - 1)
  const y0 = small ? 92 : 64,
    room = small ? 398 : 298
  const maxBlocks = Math.max(...cols.map((t) => t.segments.length))
  const gap = small ? 54 : Math.min(40, Math.max(34, (room - N * 2.5) / maxBlocks))
  const step = (room - gap * (maxBlocks - 1)) / N
  function center(col, a) {
    const list = cols[col].segments
    const k = list.findLastIndex((seg) => seg.first <= a)
    return y0 + step * (a + 0.5) + (k + (maxBlocks - list.length) * 0.5) * gap
  }
  rect(c, 0, 0, 640, small ? 580 : 430, 0, '#f3f6f8')
  for (let j = 0; j < rounds; j++) {
    label(c, '第 ' + (j + 1) + ' 輪', x(j), small ? 36 : 25, small ? 36 : 22, '#344c61', 'center', 650)
    const r = e.rounds[j]
    label(
      c,
      r.drop ? '淘汰 ' + r.drop : r.winner ? r.winner + ' 勝' : '暫停',
      x(j),
      small ? 545 : 403,
      small ? 38 : 20,
      r.drop ? fg(r.drop) : r.winner ? fg(r.winner) : dark,
      'center',
    )
  }
  function thread(k, selected) {
    const wh = e.rounds[0].where[k]
    const h = Math.min(16, Math.max(1.4, step * 0.78))
    c.save()
    c.lineCap = 'round'
    c.beginPath()
    for (const [j, col] of cols.entries()) {
      const y = center(j, col.slots[k])
      if (j === 0) c.moveTo(x(0), y)
      else {
        const xPrev = x(j - 1),
          xNow = x(j),
          prev = center(j - 1, cols[j - 1].slots[k])
        c.bezierCurveTo(xPrev + (xNow - xPrev) * 0.47, prev, xPrev + (xNow - xPrev) * 0.53, y, xNow, y)
      }
    }
    if (selected) {
      c.strokeStyle = milk
      c.lineWidth = Math.max(9, h + 7)
      c.stroke()
      c.strokeStyle = '#182d45'
      c.lineWidth = Math.max(6, h + 3.5)
      c.stroke()
      c.strokeStyle = '#ffbd36'
      c.lineWidth = Math.max(2, h - 1)
      c.stroke()
    } else {
      c.globalAlpha = 0.36
      c.strokeStyle = fg(wh)
      c.lineWidth = h
      c.stroke()
    }
    c.restore()
  }
  for (let k = 0; k < N; k++) if (k !== focus) thread(k, false)
  for (const [j, col] of cols.entries()) {
    const pos = x(j)
    for (const seg of col.segments) {
      const start = center(j, seg.first),
        end = center(j, seg.first + seg.n - 1)
      const y = (start + end) / 2
      rect(c, pos - 6, start - step * 0.4, 12, Math.max(4, end - start + step * 0.8), 4, fg(seg.key))
      const title = mark(seg.key) + ' ' + seg.n
      const w = small ? (id(seg.key) < 0 ? 135 : 110) : id(seg.key) < 0 ? 84 : 65
      const bx = j === 0 ? pos - (small ? 80 : 51) : pos + (small ? 80 : 51)
      if (j === 0 || j === rounds - 1) cbox(c, fg(seg.key), title, w, bx, y, small)
      else if (!small) cbox(c, fg(seg.key), title, w, pos - 48, y, small)
    }
  }
  thread(focus, true)
  cols.forEach((col, j) => {
    const y = center(j, col.slots[focus])
    dot(c, x(j), y, 10, '#1d3048')
    dot(c, x(j), y, 6.2, '#ffc840')
  })
}

function reportImage(v, index, old, newer) {
  const c = paper(1600, 1090)
  rect(c, 0, 0, 1600, 1090, 0, '#f6f5ef')
  label(c, 'DD365  /  013    最後一票', 53, 53, 27, '#265375')
  label(c, '首選不變，誰會勝出？', 50, 125, 53, dark)
  label(c, tel(index) + ' 號票　·　其餘 ' + (v.orders.length - 1) + ' 張不變', 1544, 120, 31, dark, 'right')
  label(
    c,
    v.titles.map((t, i) => 'ABCD'[i] + '　' + t).join('　　　 '),
    55,
    200,
    26,
    '#4f6675',
    'left',
    600,
    1490,
  )
  const yy = 245
  for (const [j, data] of [old, newer].entries()) {
    const x = 50 + 765 * j,
      comp = verdict(data),
      dest = data.rounds.at(-1)
    const color = fg(data.winner)
    rect(c, x, yy, 735, 628, 23, '#fff')
    label(c, (j ? '試算' : '原來') + '　' + rank(data.orders[index]), x + 23, yy + 44, 29, dark)
    label(c, comp, x + 705, yy + 44, 33, color, 'right')
    c.save()
    c.translate(x + 24, yy + 83)
    c.scale(1.074, 1.074)
    branchImage(c, data, index)
    c.restore()
    label(c, '去向　' + pathOf(data, index), x + 23, yy + 586, 24, dark, 'left', 640, 310)
    label(c, sumUp(dest), x + 705, yy + 586, 24, color, 'right')
  }
  label(c, explainChange(old, newer, index), 53, 936, 30, dark, 'left', 650, 1490)
  label(
    c,
    '黃色線為所選選票。只改一張票的後續志願，逐輪重算。課堂模擬若遇並列末位會暫停點票。',
    53,
    1022,
    26,
    '#496074',
  )
  return c.canvas
}
function censusCSV(study) {
  const lines = ['票號,原來排序,試算排序,原來結果,試算結果,該票去向,最後一輪延續票,過半須有,結果狀態改變']
  for (const q of study.eligible)
    for (const alt of q.options) {
      const e = study.original
      lines.push(
        [
          q.id + 1,
          e.orders[q.id],
          alt.order,
          e.winner || '暫停',
          alt.decision === '停' ? '暫停' : alt.decision,
          alt.path,
          alt.active,
          Math.floor(alt.active / 2) + 1,
          alt.changed ? '是' : '否',
        ].join(','),
      )
    }
  download('最後一票-逐張試算.csv', '\ufeff' + lines.join('\r\n'), 'text/csv')
}

export function alternate(v, selected, apply, example = false) {
  const study = explore(v),
    a = study.original
  if (!study.eligible.length) return
  const first = a.rounds.flatMap((t) => t.moves)[0]?.i
  let i = study.table[selected] ? selected : (first ?? study.eligible[0].id),
    order = a.orders[i],
    b = a
  if (example && study.table[i]?.example) order = rerank(order, 1, study.table[i].example.order[1], v.n)
  const flipped = study.influential.filter((r) => r.example.decision !== '停' && a.winner).length
  const flagged = study.influential.length
  const d = sheet(
    '只改後續志願，誰會勝出？',
    `<div class="variant">
 <div class="altbar"><label>票號 <select id="altTicket">${study.eligible.map((t) => `<option value="${t.id}">${tel(t.id)}　${rank(v.orders[t.id])}</option>`).join('')}</select></label>
 <span class="muted">首選固定，其餘 ${a.orders.length - 1} 張保持不變。</span></div>
 <div id="altChips"></div>
 <div class="twinCount">${['原來', '試算']
   .map(
     (
       name,
       j,
     ) => `<section class="variantPanel"><div class="variantHead"><b>${name}</b><strong></strong></div>
 <div class="altRoute"></div><canvas role="img"></canvas>
 <div class="altBottom"></div></section>`,
   )
   .join('')}</div>
 <div class="experimentText" id="altStory" role="status"></div>
 <details class="audit"><summary>查看全部 ${study.alternatives} 種單票改法</summary>
 <p>逐一保留每張有效票的首選，試遍其餘合法排列，包括只填首選。每次只改一張，略去原來的排列。白票和無效票保持原樣。</p>
 <div id="altCounts">${study.eligible.length} 張有效票中，${flagged} 張有機會改變結果。${a.winner ? '其中 ' + flipped + ' 張可令其他方案勝出。' : ''}</div>
 <p class="muted">按票號試看例子。藍色表示可改為另一方案勝出，杏色表示可在勝出和暫停之間改變，灰色表示勝負不變。</p>
 <div class="altMatrix">${study.table
   .map((row, k) => {
     const label = !row
       ? mark(a.rounds[0].where[k])
       : row.example
         ? row.example.decision === '停'
           ? '暫停'
           : row.example.decision + ' 勝'
         : '不變'
     const cls = row?.example ? (a.winner && row.example.decision !== '停' ? 'flip' : 'stop') : ''
     return `<button data-paper="${k}" class="${cls}" ${row ? '' : 'disabled'}><b>${tel(k)}</b><small>${label}</small></button>`
   })
   .join('')}</div>
 ${btn('allVotes', '下載全部試算 CSV', 'FileDown', 'small')}</details>
 <p class="altNote muted">黃線表示所選的票。暫停與勝出視為不同結果。每次都重新點票，試算不會直接改動原票。</p>
 </div>`,
    btn('altSave', '下載比較圖', 'Image') + btn('altUse', '重播試算', 'Play', 'primary'),
    'variantSheet',
  )
  const idd = (sel) => $(sel, d),
    reset = (idx) => {
      i = idx
      order = v.orders[i]
    }
  const sides = $$('.variantPanel', d)
  function render() {
    b = trial(v, i, order)
    idd('#altTicket').value = String(i)
    idd('#altChips').innerHTML =
      `<div class="hold">${ico('LockKeyhole', 15)} 首選 ${chip(order[0])}</div>` +
      keys(v.n)
        .slice(1)
        .map((_, j) => {
          const pos = j + 1
          if (pos > order.length) return ''
          return `<div class="altRank"><span>${orderName[pos]}</span>${keys(v.n)
            .filter((k) => !order.slice(0, pos).includes(k))
            .concat('')
            .map(
              (k) =>
                `<button data-option="${pos}-${k}" aria-label="${orderName[pos]}選擇${k ? esc(v.titles[id(k)]) : '不填'}" style="--ink:${k ? fg(k) : '#566578'}" aria-pressed="${order[pos] === k || (!k && !order[pos])}">${k || '不填'}</button>`,
            )
            .join('')}</div>`
        })
        .join('')
    $$('[data-option]', d).forEach(
      (t) =>
        (t.onclick = () => {
          const [pos, k] = t.dataset.option.split('-')
          order = rerank(order, +pos, k, v.n)
          render()
          idd('[data-option="' + t.dataset.option + '"]')?.focus({ preventScroll: true })
        }),
    )
    for (const [j, side] of sides.entries()) {
      const entry = j ? b : a,
        r = entry.rounds.at(-1)
      $('strong', side).textContent = verdict(entry)
      const chips = entry.orders[i].split('').map(chip).join(' <span>→</span> ')
      $('.altRoute', side).innerHTML = chips
      side.style.setProperty('--winner', fg(entry.winner))
      const can = $('canvas', side)
      const small = innerWidth <= 620
      branchImage(prepare(can, 640, small ? 580 : 430, 1.5), entry, i, small)
      can.setAttribute(
        'aria-label',
        entry.rounds
          .map(
            (r, l) =>
              '第 ' +
              (l + 1) +
              ' 輪 ' +
              keys(v.n)
                .map((k) => k + ' ' + r.count[k] + ' 票')
                .join('，') +
              '，票號 ' +
              tel(i) +
              ' 去向 ' +
              mark(r.where[i]),
          )
          .join('。'),
      )
      $('.altBottom', side).innerHTML = `<b>${tel(i)} 號　${pathOf(entry, i)}</b><span>${sumUp(r)}</span>`
    }
    idd('#altStory').textContent = explainChange(a, b, i)
    idd('[data-act=altUse]').disabled = idd('[data-act=altSave]').disabled = order === v.orders[i]
    $$('[data-paper]', d).forEach((b) => press(b, +b.dataset.paper === i))
  }
  const portrait = matchMedia('(max-width:620px)')
  portrait.onchange = render
  d.addEventListener('close', () => (portrait.onchange = null), { once: true })
  idd('#altTicket').onchange = (e) => {
    reset(+e.target.value)
    render()
  }
  idd('[data-act=allVotes]').onclick = () => censusCSV(study)
  idd('[data-act=altSave]').onclick = () =>
    png('最後一票-' + v.key + '-第' + tel(i) + '票-比較', reportImage(v, i, a, b))
  idd('[data-act=altUse]').onclick = () => {
    d.close()
    apply(i, order)
  }
  $$('[data-paper]', d).forEach(
    (t) =>
      (t.onclick = () => {
        reset(+t.dataset.paper)
        const q = study.table[i]
        if (q) order = (q.example || q.options[0]).order
        render()
        idd('.dBody').scrollTo({ top: 0, behavior: reduce() ? 'instant' : 'smooth' })
      }),
  )
  render()
}
