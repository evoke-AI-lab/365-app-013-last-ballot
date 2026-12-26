import { rect, label, dot, paper } from '../ui.js'
import { txt, ic, fire } from './room.js'
import { decodeChoices, timesOf, findTwins, campusHref } from '../engines/shade-choices.js'
import { sceneNames } from '../engines/shade-plan.js'
import { outcomes, compare } from '../engines/budget.js'

const days = ['1 月 10 日', '6 月 21 日']
const zones = ['A', 'B', 'C']
const ink = '#1c3040'
const ink2 = '#586674'
const keys = 'ABCD'
const colors = ['#08705d', '#4944ad', '#ab365d', '#aa4a0c']
const light = ['#daf5eb', '#e4e2fb', '#fce5ed', '#ffead9']
let last = '',
  items,
  images
export function choices(o) {
  if (last !== o.shade.code) {
    last = o.shade.code
    items = decodeChoices(last)
    images = new Map()
  }
  return items
}
const info = (o) => {
  const p = choices(o)[0].plan
  return sceneNames[p.mode] + '　·　' + timesOf(p) + ' 兩次均受蔭才計一次'
}
export const phase = (o) => (o.shade.round === 1 ? '第一次 · 只看總數' : '第二次 · 看分區')
export function noteFor(o) {
  const rows = choices(o)
  const both = findTwins(rows)
  if (o.shade.round === 2) return '請比較兩次投票。哪一區在勝出的方案中仍然較少受惠？'
  return both.length
    ? `${both.map((i) => keys[i]).join('、')} 兩案的總數相同。看過分區後，你仍然會作出相同的決定嗎？`
    : '誰在兩天都未能受惠？你會調整排序嗎？'
}
export const rules = ['只計首選', '逐輪轉票', '兩兩對決']
const impact = (v) =>
  v.zones[0]
    .map((a, k) => (a + v.zones[1][k] === 0 ? zones[k] : ''))
    .filter(Boolean)
    .join('、')
const consequence = (v) => (impact(v) ? impact(v) + ' 區兩天均為 0。' : '三區都至少有一天有站位符合條件。')
export const description = (v, show) =>
  v.totals
    .map(
      (n, j) =>
        days[j] + '共 ' + n + ' 個' + (show ? '，A、B、C 區各有 ' + v.zones[j].join('、') + ' 個' : ''),
    )
    .join('。') + '。'
// Draw the same graphic on the A4 proposals and on the voting cards. The first
// round shows UNGROUPED totals and contains no hidden maps / zone names.
export function graph(v, show) {
  const c = paper(720, 458)
  rect(c, 0, 0, 720, 458, 0, '#132d3b')
  for (let j = 0; j < 2; j++) {
    const y = j * 231
    rect(c, 0, y, 720, 228, 0, j ? '#ffe6bd' : '#cdefe8')
    const fg = j ? '#82360b' : '#05594f',
      fill = j ? '#c6580f' : '#11766c'
    label(c, j ? '六月' : '一月', 109, y + 70, 40, fg, 'center', 800)
    label(c, v.totals[j], 109, y + 153, 99, fg, 'center', 840)
    rect(c, 211, y + 38, 3, 152, 0, j ? '#e9c59b' : '#a4d6cc')
    if (show) {
      for (let k = 0; k < 3; k++) {
        const x = 240 + k * 154
        rect(c, x, y + 21, 139, 186, 20, '#ffffffa8')
        label(c, zones[k], x + 33, y + 58, 37, fg, 'center', 790)
        label(c, v.zones[j][k], x + 97, y + 57, 52, fg, 'center', 840)
        for (let a = 0; a < 8; a++) {
          const cx = x + 24 + 30 * (a % 4),
            cy = y + 114 + 43 * Math.floor(a / 4)
          const hit = (v.masks[j] & (1 << (k * 8 + a))) !== 0
          dot(c, cx, cy, 12.4, hit ? fill : fg + '52')
          if (!hit) dot(c, cx, cy, 8.6, '#ffffff')
        }
      }
    } else {
      for (let a = 0; a < 24; a++) {
        const x = 268 + 56 * (a % 8),
          yy = y + 56 + 57 * Math.floor(a / 8)
        dot(c, x, yy, 20, a < v.totals[j] ? fill : fg + '3f')
        if (a >= v.totals[j]) dot(c, x, yy, 15, '#ffffffd9')
      }
    }
  }
  return c.canvas
}
export function graphic(o, i, open = false) {
  const v = choices(o)[i],
    show = open || o.shade.round === 2
  const id = i + ':' + show
  if (!images.has(id)) images.set(id, graph(v, show).toDataURL())
  return `<span class="vScene vCustom canGraph"><img alt="${description(v, show)}" src="${images.get(id)}"></span>`
}
function back(v) {
  if (!Boolean(process.env.NEXT_PUBLIC_BASE_PATH)) return ''
  return `<div class="canLinks">${days.map((d, j) => `<a href="${campusHref(v.plan, j)}" target="_blank" rel="noopener">${d} ${ic('ArrowUpRight', 15)}</a>`).join('')}</div>`
}
export function panelInfo(o, i, reveal = false) {
  const show = reveal || o.shade.round === 2
  const v = choices(o)[i]
  return `<div class="rProse"><section><h3>${info(o)}</h3><p>${description(v, show)}</p></section>${show ? `<aside>${consequence(v)}${back(v) ? '點按日期，在 010 核對操場模型。' : ''}</aside>${back(v)}` : '<aside>每列圓點只表示數量。揭曉時才會顯示各區的分布。</aside>'}</div>`
}
export function setupBoard(o) {
  const rows = choices(o)
  return `<div class="rBetween"><h3>${phase(o)}</h3>${fire('vpaper', '印製提案與選票', 'Printer', 'rSm')}</div>
 <div class="canTiles">${rows.map((v, i) => `<button class="canTile" data-do="vabout:${keys[i]}"><span style="color:${colors[i]}"><b>${keys[i]}　${o.v.titles[i]}</b>${ic('ArrowUpRight', 16)}</span>${graphic(o, i)}</button>`).join('')}</div>
 <p class="rDesc">${o.shade.round === 1 ? '圓點只代表總數。先請學生說出還希望知道哪些資料。' : '每區有八個站位。實心圓表示該站位兩次小息都有遮蔭。'}</p>
 <div class="canRule"><label for="canRule">本次點票方法</label><select class="rField" id="canRule" ${o.shade.round === 2 || o.v.orders.length || o.shade.locked ? 'disabled' : ''}>${rules.map((r, i) => `<option value="${i}" ${o.shade.rule === i ? 'selected' : ''}>${r}</option>`).join('')}</select></div>`
}
export const introduction = (o) =>
  info(o) +
  '。' +
  (o.shade.round === 1
    ? '兩座篷只能選一種配置。先決定點票方法，再開始收票。'
    : '看過分區後，在相同規則下重新投票。兩次選票分開計算。')
function tally(o) {
  const options = outcomes(o),
    chosen = options[o.shade.rule],
    before = o.shade.previous
  const mock = before ? { ...o, v: { ...o.v, orders: before } } : null
  const row = (p) => {
    const { key } = outcomes(p)[o.shade.rule],
      counts = compare(p).e.rounds[0]
    return {
      key,
      count: counts.count,
      n: counts.active,
      title: key ? '提案 ' + key : counts.active ? '未分勝負' : '無有效票',
    }
  }
  return { chosen, previous: mock && row(mock), current: row(o) }
}
function changeTable(o, previous, current) {
  if (!previous) return ''
  const keys2 = keys.slice(0, o.v.n).split('')
  const line = (t, x, cls) =>
    `<tr class="${cls}"><th>${t}</th><td>${x.n}</td>${keys2.map((k) => `<td>${x.count[k]}</td>`).join('')}<td>${x.key || '—'}</td></tr>`
  return `<div class="canChange rCard"><h3>揭曉前後，哪一項的首選票改變最多？</h3>
 <table><thead><tr><th>投票</th><th>有效</th>${keys2.map((k) => `<th>${k}</th>`).join('')}<th>勝方</th></tr></thead>
 <tbody>${line('總數', previous, 'round1')}${line('分區', current, 'round2')}</tbody></table><p class="rDesc">第一次 ${previous.count.blank} 張白票，第二次 ${current.count.blank} 張白票。${previous.n !== current.n ? '兩次有效票數不同，請核對參與人數。' : ''}表中列出首選票。勝方按「${rules[o.shade.rule]}」決定。兩次皆不記名，不能推斷哪位同學改了主意。</p></div>`
}
export function debateResults(o) {
  const { previous, current, chosen } = tally(o),
    rows = choices(o)
  const label = chosen.key ? '提案 ' + chosen.key + ' 勝出' : current.n ? '未分勝負' : '沒有有效票'
  const breakdown = outcomes(o)
    .map(({ name, key, amount }, i) =>
      fire('vdetail:' + i, name + '　' + (key || '—') + '　' + amount, 'ArrowUpRight', 'rSm'),
    )
    .join('')
  const round = o.shade.round
  return `<section class="canReveal rCard"><div class="rBetween"><div class="rMeta">010 × 013　／　${phase(o)}</div>${fire('vposter', '決議紀錄', 'Image', 'rSm')}</div>
 <h3>${chosen.name}　·　${label}</h3>
 <p>${noteFor(o)}</p>
 <div class="canReview">${rows.map((v, i) => `<article style="--tone:${colors[i]};--wash:${light[i]}" class="${keys[i] === chosen.key ? 'elected' : ''}"><button class="canExpand" aria-label="放大提案 ${keys[i]} 的分區圖" data-do="vabout:${keys[i]}"><b>${keys[i]}　${o.v.titles[i]}${keys[i] === chosen.key ? '　✓' : ''}${ic('Expand', 15)}</b>${graphic(o, i, true)}</button><span>${consequence(v)}</span>${back(v)}</article>`).join('')}</div>
 <p class="rDesc">${info(o)}。左、中、右分別是操場 A、B、C 區，每區八個站位。${Boolean(process.env.NEXT_PUBLIC_BASE_PATH) ? '按日期回到 010 核對。' : ''}</p>
 ${round === 1 && o.v.orders.length ? fire('vagain', '看過分區，再投一次', 'Vote', 'rBig rMain') : ''}
 </section>
 ${changeTable(o, previous, current)}
 <details class="canDetail rCard"><summary>核對三種點票方法</summary><div class="rButtons">${breakdown}</div></details>
 <div class="canWhy rCard"><label for="vReason">哪一區的需要仍未獲照顧？有甚麼改善方法？</label><textarea id="vReason" class="rField" maxlength="180" placeholder="輸入理由，連同結果下載。">${txt(o.reason)}</textarea>
 <div class="rButtons">${fire('vledger', '核對排序', 'Rows3') + fire('vtrace', '逐票追蹤', 'Vote') + fire('vposter', '下載決議紀錄', 'Image', 'rMain')}</div></div>`
}

export function meetingPage(o, result = false) {
  const rows = choices(o)
  const c = paper(1600, 2263)
  rect(c, 0, 0, 1600, 2263, 0, '#f5f6f9')
  const { previous, current, chosen } = tally(o)
  const full = result || o.shade.round === 2
  const medium = '#4941a0'
  label(c, 'DD365    /    010 × 013　　操場遮蔭班會', 72, 83, 31, medium)
  label(c, phase(o), 1528, 83, 30, medium, 'right')
  label(
    c,
    result ? `${chosen.name}　／　${current.title}${current.key ? '勝出' : ''}` : '兩座篷，怎樣分配才公平？',
    72,
    189,
    66,
    ink,
  )
  label(c, info(o) + '。每區有八個站位。', 74, 288, 33, ink2)
  rows.forEach((v, i) => {
    const x = 72 + (i % 2) * 741,
      y = 350 + Math.floor(i / 2) * 591
    const elected = result && chosen.key === keys[i]
    rect(c, x, y, 715, 564, 25, elected ? colors[i] : '#ffffff')
    label(c, keys[i] + '　' + o.v.titles[i], x + 30, y + 60, 41, elected ? 'white' : colors[i])
    if (result)
      label(c, `首選 ${current.count[keys[i]]} 票`, x + 685, y + 60, 32, elected ? 'white' : ink2, 'right')
    const chart = graph(v, full)
    c.drawImage(chart, x + 35, y + 110, 644, 410)
  })
  let pos = 1585
  if (!result) {
    label(c, rules[o.shade.rule] + '　／　每人一票', 72, pos, 48, medium)
    label(
      c,
      full
        ? '圓點表示左、中、右三區的實際站位。看過分布後，你會改變次序嗎？'
        : '圓點只表示受蔭總數。數目相同時，你希望知道甚麼？',
      72,
      pos + 96,
      34,
      ink,
    )
    label(c, '按喜好寫上提案代號。可只填部分志願，代號不可重複，毋須寫姓名。', 72, pos + 161, 34, ink)
    for (let i = 0; i < rows.length; i++) {
      const left = 72 + (i * 1466) / rows.length
      label(c, `第 ${i + 1} 志願`, left, pos + 264, 30, ink2)
      rect(c, left, pos + 303, 1466 / rows.length - 22, 143, 18, '#d9dfe7')
      rect(c, left + 3, pos + 306, 1466 / rows.length - 28, 137, 15, '#ffffff')
    }
  } else {
    if (previous) {
      label(
        c,
        `第一次　${previous.n} 張有效票　　${previous.title}　　第二次　${current.n} 張有效票　　${current.title}`,
        72,
        pos,
        38,
        medium,
      )
      const dif = rows
        .map((_, i) => keys[i] + '　  ' + previous.count[keys[i]] + ' → ' + current.count[keys[i]])
        .join('　　 ')
      label(c, '首選票數　　' + dif, 72, pos + 80, 34, ink)
      label(
        c,
        '兩次票箱獨立，不記名。' + (previous.n !== current.n ? '兩次有效票數不同。' : ''),
        72,
        pos + 139,
        28,
        ink2,
      )
    } else {
      label(
        c,
        `共 ${o.v.orders.length} 票，${current.n} 張有效。各案只用兩座篷，選出一案。`,
        72,
        pos,
        37,
        medium,
      )
      label(c, noteFor(o), 72, pos + 88, 34, ink)
    }
    label(c, '分區的需要和我們的取捨', 72, pos + 223, 41, ink)
    const words = Array.from(o.reason || '看看 A、B、C 三區。哪一區受惠最少？我們有甚麼改善方法？')
    for (let i = 0; i < 5 && words.length; i++) {
      label(c, words.splice(0, 38).join(''), 74, pos + 301 + i * 48, 34, ink, 'left', 560, 1450)
    }
  }
  label(
    c,
    '香港　／　2027 年　　1 月 10 日與 6 月 21 日　　教學模型，只比較兩天，不代表全年。',
    74,
    2182,
    28,
    ink2,
  )
  return c.canvas
}
