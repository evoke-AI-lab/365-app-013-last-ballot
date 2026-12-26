import { paper, rect, label, roundedClip, dot } from '../ui.js'
import { outcomes, plans, price, keyId, title, measure } from '../engines/budget.js'
import { keys } from '../engines/ballots.js'
const ink = '#222340',
  purple = '#5147b8',
  muted = '#626987',
  bg = '#f1f2fa'
function image(c, o, key, art, x, y, w, h, r = 18) {
  const i = keyId(key),
    p = plans[i]
  c.save()
  roundedClip(c, x, y, w, h, r)
  if (title(o, key) === p.title) {
    const a = art.width / 2,
      b = art.height / 2,
      scale = Math.max(w / (a - 6), h / (b - 6))
    const u = w / scale,
      v = h / scale
    c.drawImage(art, (i % 2) * a + (a - u) / 2, Math.floor(i / 2) * b + (b - v) / 2, u, v, x, y, w, h)
  } else {
    rect(c, x, y, w, h, r, p.color)
    label(c, key, x + w / 2, y + h / 2, 0.72 * h, p.pale, 'center', 810)
  }
  c.restore()
}
function inkLines(c, t, x, y, w, cols, size, rows = 5, col = ink) {
  // Treat a dollar amount as one unit even at a line break. Keep closing
  // punctuation with the preceding glyph, including at the final column.
  const parts = String(t).match(/\$?\d+(?:[,.]\d+)*%?|[A-Za-z]+|./gu) || []
  const weight = (word) => (/^[\x20-\x7e]+$/.test(word) ? word.length * 0.58 : 1)
  for (let i = 0; i < rows && parts.length; i++) {
    let remaining = cols,
      p = ''
    while (parts.length) {
      if (p && i < rows - 1 && weight(parts[0]) > remaining && !/^[。？！、，：；」）〉》]$/.test(parts[0]))
        break
      const word = parts.shift()
      remaining -= weight(word)
      p += word
    }
    label(c, p.trim(), x, y + i * size * 1.47, size, col, 'left', 560, w)
  }
}
export function proposalsPage(o, art) {
  const c = paper(1600, 2263)
  rect(c, 0, 0, 1600, 2263, 0, bg)
  label(c, 'DD365   /   013     最後一票', 76, 82, 30, purple)
  label(c, '班會提案     /     模擬預算 ' + price(o.budget), 1524, 82, 30, purple, 'right')
  label(c, '如果只能選一項，你會怎樣排列？', 76, 199, 65, ink)
  label(c, '先看每項的好處，再想想哪些同學可能無法參與。', 78, 293, 36, muted)
  for (const [i, k] of keys(o.v.n).entries()) {
    const p = plans[i],
      x = 76 + (i % 2) * 736,
      y = 370 + Math.floor(i / 2) * 820
    rect(c, x, y, 710, 789, 28, '#fff')
    image(c, o, k, art, x + 20, y + 20, 670, 395)
    label(c, k + '　' + title(o, k), x + 34, y + 483, 44, p.color, 'left', 800, 415)
    label(c, price(o.costs[i]), x + 675, y + 483, 38, ink, 'right')
    inkLines(c, o.details[i], x + 34, y + 561, 641, 21, 30, 3)
    const custom = title(o, k) !== p.title || o.details[i] !== p.benefit
    inkLines(c, custom ? '你會如何讓更多同學參與？' : p.issue, x + 34, y + 703, 641, 24, 26, 2, muted)
  }
  label(c, '如可選兩項，怎樣使用預算才能照顧更多同學的首兩個志願？', 76, 2088, 38, ink)
  label(c, '課堂模擬，金額以港元計算，並非工程報價。', 76, 2181, 28, muted)
  return c.canvas
}
export function tickets(o) {
  const c = paper(1600, 2263)
  rect(c, 0, 0, 1600, 2263, 0, '#fff')
  for (let i = 0; i < 10; i++) {
    const x = 30 + (i % 2) * 770,
      y = 32 + Math.floor(i / 2) * 440
    c.strokeStyle = '#91959c'
    c.lineWidth = 2
    c.setLineDash([12, 10])
    c.strokeRect(x, y, 770, 439)
    label(
      c,
      o.shade ? '遮蔭提案　／　第' + o.shade.round + '次投票' : '班會提案　／　排序選票',
      x + 39,
      y + 55,
      33,
      ink,
    )
    label(c, 'DD365  013', x + 725, y + 55, 22, muted, 'right')
    label(c, '按喜好依次填上代號，最喜愛的排在最前。', x + 39, y + 108, 26, ink)
    for (const [j, k] of keys(o.v.n).entries()) {
      label(
        c,
        k + '  ' + title(o, k),
        x + 39 + (j % 2) * 346,
        y + 163 + Math.floor(j / 2) * 45,
        28,
        ink,
        'left',
        650,
        330,
      )
      const bx = x + 42 + (682 / o.v.n) * j
      rect(c, bx, y + 262, 682 / o.v.n - 20, 83, 12, '#737987')
      rect(c, bx + 2, y + 264, 682 / o.v.n - 24, 79, 10, 'white')
      label(c, '第 ' + (j + 1) + ' 志願', bx + 4, y + 240, 22, muted)
    }
    label(c, '可只填部分志願。代號不得重複。無須寫姓名。', x + 39, y + 392, 25, ink)
  }
  return c.canvas
}
export function resolution(o, art) {
  const c = paper(1600, 1800)
  rect(c, 0, 0, 1600, 1800, 0, bg)
  label(
    c,
    'DD365   /   013    最後一票　　' +
      { demo: '模擬班別', class: '班會試投', legacy: '點票實驗', cycle: '循環示例' }[o.source],
    72,
    75,
    26,
    purple,
  )
  label(c, o.v.orders.length + ' 張選票', 1526, 75, 29, purple, 'right')
  label(c, '同一批選票，三種決定方法', 72, 185, 63, ink)
  outcomes(o).forEach(({ key, name, amount }, i) => {
    const x = 72 + 494 * i
    rect(c, x, 274, 468, 486, 26, 'white')
    if (key) image(c, o, key, art, x + 14, 288, 440, 243)
    else {
      rect(c, x + 14, 288, 440, 243, 18, bg)
      label(c, '？', x + 233, 404, 115, purple, 'center')
    }
    label(c, name, x + 30, 584, 28, purple)
    label(c, (key ? key + '  ' : '') + title(o, key), x + 30, 655, 48, ink, 'left', 770, 410)
    label(c, amount, x + 30, 716, 28, muted)
  })
  const m = measure(o)
  label(c, '我們的預算決定', 72, 864, 48, ink)
  label(c, '預算 ' + price(o.budget), 1524, 864, 36, ink, 'right')
  rect(c, 72, 925, 1456, 275, 30, 'white')
  label(
    c,
    [...o.selected].map((k) => title(o, k)).join(' ＋ ') || '尚未選擇組合',
    103,
    990,
    42,
    purple,
    'left',
    790,
    900,
  )
  label(
    c,
    m.left >= 0 ? '餘額 ' + price(m.left) : '超出 ' + price(-m.left),
    1492,
    990,
    34,
    m.left >= 0 ? ink : '#b53334',
    'right',
  )
  label(
    c,
    `${m.total} 張有效票中，${m.first} 張符合首選，另有 ${m.second} 張符合次選，${m.miss} 張未有配對。`,
    104,
    1060,
    30,
    ink,
  )
  const bar = 1360 / Math.max(m.total, 1)
  for (let i = 0; i < m.total; i++)
    rect(
      c,
      104 + i * bar,
      1111,
      bar - 3,
      42,
      5,
      i < m.first ? '#177659' : i < m.served ? '#c77b0e' : '#d1d3e1',
    )
  label(c, '選擇的原因和取捨', 72, 1300, 41, ink)
  inkLines(
    c,
    o.reason || '哪些同學的意願未被照顧？你會如何回應？',
    74,
    1381,
    1440,
    42,
    34,
    5,
    o.reason ? ink : muted,
  )
  label(c, '這是課堂模擬。每票只計一次，未填的志願不作推斷。', 74, 1719, 27, muted)
  return c.canvas
}
