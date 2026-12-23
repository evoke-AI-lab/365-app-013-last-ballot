// Single-seat classroom model. Deliberately stop for tied last places.
export const menu = ['天台花園', '露天影院', '音樂角', '籃球場']
const group = (n, s) => Array(n).fill(s)
export const cases = [
  [
    'V01',
    '餘下的選票',
    '20 人投票，取得 10 票便算過半嗎？',
    3,
    [...group(6, 'ACB'), ...group(3, 'AB'), ...group(4, 'BA'), ...group(4, 'BC'), 'CBA', 'CB', 'C'],
  ],
  [
    'V02',
    '首位與末位',
    '首輪排名倒數第二，還有機會反勝嗎？',
    4,
    [...group(8, 'AD'), ...group(6, 'BC'), ...group(5, 'CB'), ...group(4, 'DCB')],
  ],
  [
    'V03',
    '空白票與重複排序',
    '兩張白票和一張志願排序重複的選票，會改變過半門檻嗎？',
    3,
    ['AB', 'ABC', 'AB', 'AC', 'B', 'BC', 'BC', 'CA', 'CBA', '', '', 'AA'],
  ],
  [
    'V04',
    '同票時怎樣處理？',
    '兩個方案同票並列末位，應根據甚麼決定淘汰哪一個？',
    3,
    [...group(5, 'ABC'), ...group(3, 'BCA'), ...group(3, 'CBA')],
  ],
  [
    'V05',
    '跳過第二志願',
    '一張選票可以轉移兩次嗎？哪一張會跳過第二志願？',
    4,
    [...group(7, 'AC'), ...group(7, 'BC'), ...group(4, 'CDB'), ...group(2, 'DCB')],
  ],
  [
    'V06',
    '何時停止點票？',
    '第一輪已有方案過半，還可以轉移得票最少的方案的選票嗎？',
    3,
    [...group(8, 'ABC'), ...group(4, 'BC'), ...group(3, 'CB')],
  ],
  [
    'V07',
    '不填第二志願',
    '如果所有人只填第一志願，兩種點票方法的結果會相同嗎？',
    3,
    [...group(9, 'A'), ...group(8, 'B'), ...group(3, 'C')],
  ],
  ['V08', '全班試投', '每人按喜好排列志願。獲最多第一志願的方案一定勝出嗎？', 3, []],
]
export const keys = (n) => 'ABCD'.slice(0, n).split('')
export function fault(order, n) {
  if (!order) return 'blank'
  return new Set(order).size !== order.length || [...order].some((k) => !keys(n).includes(k)) ? 'invalid' : ''
}
export function election(orders, n) {
  const ids = keys(n),
    valid = orders.map((o) => fault(o, n))
  let live = [...ids],
    winner = '',
    reason = ''
  const rounds = []
  while (live.length) {
    const where = orders.map((o, i) => valid[i] || [...o].find((v) => live.includes(v)) || 'out')
    const count = Object.fromEntries(
      [...ids, 'blank', 'invalid', 'out'].map((k) => [k, where.filter((v) => v === k).length]),
    )
    const active = live.reduce((s, k) => s + count[k], 0)
    const high = Math.max(...live.map((k) => count[k])),
      low = Math.min(...live.map((k) => count[k]))
    const lead = live.filter((k) => count[k] === high),
      tail = live.filter((k) => count[k] === low)
    let drop = ''
    if (!active) reason = '沒有有效選票'
    else if (high * 2 > active) winner = lead[0]
    else if (tail.length > 1)
      reason = tail.length === live.length ? '同票，未分勝負' : tail.join(' 和 ') + ' 同票並列末位，暫停點票'
    else drop = tail[0]
    const from = rounds.at(-1)
    const moves = from
      ? where.flatMap((to, i) => (to === from.where[i] ? [] : [{ i, to, from: from.where[i] }]))
      : []
    rounds.push({
      where,
      count,
      active,
      lead,
      tail,
      drop,
      moves,
      winner,
      reason,
      live,
      need: Math.floor(active / 2) + 1,
    })
    if (!drop) break
    live = live.filter((k) => k !== drop)
  }
  const first = rounds[0],
    plural = first.active && first.lead.length === 1 ? first.lead[0] : ''
  return { n, orders, rounds, winner, reason, plural }
}
export function startVote(id) {
  const [key, , , n, orders] = cases.find((a) => a[0] === id) || cases[0]
  return { key, n, titles: menu.slice(0, n), orders: orders.slice() }
}
export function validVote(p) {
  return !!(
    p &&
    cases.some((c) => c[0] === p.key) &&
    [3, 4].includes(p.n) &&
    Array.isArray(p.titles) &&
    p.titles.length === p.n &&
    p.titles.every(
      (t) =>
        typeof t === 'string' &&
        [...t].length > 0 &&
        [...t].length <= 6 &&
        !/[\u0000-\u001f\u007f<>]/.test(t),
    ) &&
    Array.isArray(p.orders) &&
    p.orders.length <= 60 &&
    p.orders.every((t) => typeof t === 'string' && /^[ABCD]{0,4}$/.test(t))
  )
}
// Every intermediary layout conserves all tokens. Never decide a winner until
// all transfers in this elimination have been dealt.
export function scene(e, i, moved = 0) {
  const from = e.rounds[i],
    next = e.rounds[i + 1]
  if (!moved || !next) return from
  if (moved >= next.moves.length) return next
  const where = from.where.slice(),
    count = { ...from.count }
  for (const { i, to, from } of next.moves.slice(0, moved)) {
    where[i] = to
    count[from]--
    count[to]++
  }
  return { ...from, where, count, winner: '', active: null, need: null }
}
export const rank = (t) => (t ? t.split('').join(' → ') : '白票')
export const resultLabel = { out: '用盡', blank: '白票', invalid: '無效' }
export function roundCSV(e) {
  return (
    '\ufeff票號,排序,' +
    e.rounds.map((_, i) => '第' + (i + 1) + '輪').join(',') +
    '\r\n' +
    e.orders
      .map((v, i) =>
        [i + 1, rank(v), ...e.rounds.map((r) => resultLabel[r.where[i]] || r.where[i])].join(','),
      )
      .join('\r\n')
  )
}

// Keep the numerator fixed across the two scales. An intermediate transfer is
// intentionally not a round, even when a leader appears to cross half way.
export function shares(round, total) {
  if (!Number.isInteger(round.active) || !round.active || !total || !round.lead.length) return null
  const key = round.lead[0],
    votes = round.count[key]
  function scale(den) {
    return { den, percent: (100 * votes) / den, over: votes * 2 > den, needed: Math.floor(den / 2) + 1 }
  }
  return { key, votes, all: scale(total), continuing: scale(round.active) }
}
// One lane per physical ballot, stable order within a destination. Connecting
// equal-height lanes conserves ballots across all the columns, including exclusions.
export function lanes(e, last = e.rounds.length - 1) {
  const groups = keys(e.n).concat('out', 'blank', 'invalid')
  return e.rounds.slice(0, last + 1).map((r) => {
    const slots = new Array(e.orders.length),
      segments = []
    let offset = 0
    for (const k of groups) {
      if (!r.count[k]) continue
      segments.push({ key: k, first: offset, n: r.count[k] })
      for (let i = 0; i < r.where.length; i++) if (r.where[i] === k) slots[i] = offset++
    }
    return { slots, segments }
  })
}
