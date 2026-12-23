import { fault, election, validVote, keys, menu } from './ballots.js'
import { validShade, caseFields } from './shade-choices.js'
export const plans = [
  {
    title: menu[0],
    cost: 7200,
    benefit: '把天台變成可觀察昆蟲的香草園。',
    issue: '每星期須有同學輪值澆水，假期怎麼辦？',
    tag: '長期觀察',
    color: '#086c59',
    pale: '#d5f3e1',
  },
  {
    title: menu[1],
    cost: 4800,
    benefit: '舉辦四場露天電影放映會，每場 120 席。',
    issue: '下雨便要改期。不能在放學後留校的同學如何參與？',
    tag: '全校參與',
    color: '#434caa',
    pale: '#e6e5ff',
  },
  {
    title: menu[2],
    cost: 3900,
    benefit: '添置樂器及練習設備，讓同學在午息合奏。',
    issue: '鄰近課室需要安靜。如何安排時段和使用人數？',
    tag: '午間創作',
    color: '#a33959',
    pale: '#ffe0e9',
  },
  {
    title: menu[3],
    cost: 6400,
    benefit: '更新球場界線、籃網和籃球，開放午間練習。',
    issue: '球場亦是其他同學的活動空間。如何公平分配？',
    tag: '每天運動',
    color: '#aa4d08',
    pale: '#ffead2',
  },
]
function group(n, order) {
  return Array(n).fill(order)
}
// Three distinct strict winners on the very same set of complete rankings.
export const demo = [
  ...group(6, 'ACBD'),
  ...group(2, 'ACDB'),
  'ADCB',
  ...group(4, 'BCAD'),
  ...group(2, 'BCDA'),
  'BDCA',
  ...group(4, 'CBDA'),
  'CADB',
  ...group(2, 'DBCA'),
  'DBAC',
]
export const cycle = [...group(5, 'ABCD'), ...group(4, 'BCAD'), ...group(3, 'CABD')]
export const newRound = (source = 'demo') => ({
  v: {
    key: 'V08',
    n: 4,
    titles: [...menu],
    orders: source === 'demo' ? [...demo] : source === 'cycle' ? [...cycle] : [],
  },
  costs: plans.map((p) => p.cost),
  details: plans.map((p) => p.benefit),
  budget: 12000,
  source,
  receipts: [],
  selected: '',
  reason: '',
})
export const okText = (t, n, empty = true) =>
  typeof t === 'string' && [...t].length <= n && (empty || !!t.trim()) && !/[\p{Cc}<>]/u.test(t)
const cash = (n) => Number.isInteger(n) && n >= 1 && n <= 999999
const idOK = (t) => typeof t === 'string' && /^[0-9a-f]{24}$/.test(t)
export function validRound(o) {
  if (!(o && validVote(o.v))) return false
  const { v, costs, details, budget, source, receipts, selected, reason } = o
  return (
    (o.boxId === undefined || idOK(o.boxId)) &&
    (o.originalBudget === undefined || cash(o.originalBudget)) &&
    Array.isArray(costs) &&
    costs.length === v.n &&
    costs.every(cash) &&
    Array.isArray(details) &&
    details.length === v.n &&
    details.every((t) => okText(t, 58)) &&
    cash(budget) &&
    ['demo', 'class', 'cycle', 'legacy'].includes(source) &&
    Array.isArray(receipts) &&
    receipts.length <= v.orders.length &&
    receipts.every(idOK) &&
    new Set(receipts).size === receipts.length &&
    typeof selected === 'string' &&
    (!selected || (!fault(selected, v.n) && selected.length <= 2)) &&
    okText(reason, 180) &&
    validShade(o)
  )
}
export const recipe = (o) =>
  JSON.stringify([
    o.boxId,
    o.v.titles,
    o.costs,
    o.details,
    o.originalBudget ?? o.budget,
    ...(o.shade ? [o.shade.code, o.shade.rule, o.shade.round] : []),
  ])
export function ballotBox(o) {
  return {
    ...o,
    budget: o.originalBudget ?? o.budget,
    ...(o.shade ? { shade: { code: o.shade.code, rule: o.shade.rule, round: o.shade.round } } : {}),
    source: 'class',
    v: { ...o.v, key: 'V08', orders: [] },
    selected: '',
    reason: '',
    receipts: [],
  }
}
export const ballotValid = (z, o) =>
  !!(
    z &&
    idOK(z.receipt) &&
    z.recipe === recipe(o) &&
    typeof z.order === 'string' &&
    (!z.order || !fault(z.order, o.v.n))
  )
export function collect(o, rows) {
  let duplicate = 0,
    invalid = 0,
    over = 0,
    accepted = 0
  const t = structuredClone(o)
  for (const x of rows) {
    if (!ballotValid(x, t)) {
      invalid++
      continue
    }
    if (t.receipts.includes(x.receipt)) {
      duplicate++
      continue
    }
    if (t.v.orders.length >= 60) {
      over++
      continue
    }
    t.v.orders.push(x.order)
    t.receipts.push(x.receipt)
    accepted++
  }
  return { duplicate, invalid, over, accepted, t }
}
export function parsePaper(raw, n) {
  const a = raw
    .normalize('NFKC')
    .toUpperCase()
    .trim()
    .split(/[\s,，、;；]+/u)
    .filter(Boolean)
  const orders = [],
    invalid = []
  for (const part of a) {
    const pieces = /^([A-D]{1,4}|-)(?:[×X*]([1-9]\d?))?$/.exec(part)
    if (!pieces || Number(pieces[2]) > 60 || (pieces[1] !== '-' && fault(pieces[1], n))) {
      invalid.push(part)
      orders.push(part)
      continue
    }
    orders.push(...Array(+(pieces[2] || 1)).fill(pieces[1] === '-' ? '' : pieces[1]))
  }
  return { orders, invalid }
}
export function groupCount(list) {
  const map = new Map()
  for (const order of list) map.set(order, (map.get(order) || 0) + 1)
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
}
// Compare complete preferences, not totals or the order of the paper slips.
export function reconcile(a, b) {
  const first = new Map(groupCount(a)),
    second = new Map(groupCount(b))
  return [...new Set([...first.keys(), ...second.keys()])]
    .sort()
    .map((order) => ({
      order,
      a: first.get(order) || 0,
      b: second.get(order) || 0,
    }))
    .filter((r) => r.a !== r.b)
}
// A listed proposal beats any unlisted one. When neither is listed, the
// ballot is neutral for this particular duel. Invalid and blank votes are excluded.
export function compare(o) {
  const { orders, n } = o.v,
    list = keys(n),
    e = election(orders, n),
    valid = orders.filter((v) => !fault(v, n))
  const wins = Object.fromEntries(list.map((k) => [k, 0])),
    pairs = []
  for (const [i, a] of list.entries())
    for (const b of list.slice(i + 1)) {
      const side = valid.map((s) => [...s].find((k) => k === a || k === b) || '-')
      const l = side.filter((k) => k === a).length,
        r = side.filter((k) => k === b).length
      const winner = l === r ? '' : l > r ? a : b
      if (winner) wins[winner]++
      pairs.push({ a, b, l, r, winner, skip: valid.length - l - r, side })
    }
  const best = list.find((k) => wins[k] === n - 1) || ''
  const better = (a, b) => pairs.find((p) => p.winner === a && (p.a === b || p.b === b))
  let loop = null
  for (const a of list)
    for (const b of list)
      for (const c of list) {
        if (!loop && a !== b && a !== c && b !== c && better(a, b) && better(b, c) && better(c, a))
          loop = [a, b, c, a]
      }
  return { e, valid, wins, pairs, best, loop }
}
export function measure(o, selected = o.selected) {
  const { valid } = compare(o),
    spend = [...selected].reduce((s, k) => s + o.costs[k.charCodeAt(0) - 65], 0)
  const cells = valid.map((t) => (selected.includes(t[0]) ? 1 : t[1] && selected.includes(t[1]) ? 2 : 0))
  const first = cells.filter((x) => x === 1).length,
    second = cells.filter((x) => x === 2).length,
    total = valid.length
  return {
    spend,
    left: o.budget - spend,
    cells,
    first,
    second,
    total,
    served: first + second,
    miss: total - first - second,
    selected,
  }
}
export function proposals(o) {
  const a = keys(o.v.n)
  return a
    .flatMap((k, i) => [k, ...a.slice(i + 1).map((t) => k + t)])
    .map((k) => measure(o, k))
    .filter((m) => m.left >= 0)
    .sort((a, b) => b.served - a.served || b.first - a.first || a.spend - b.spend)
}
export const keyId = (k) => k.charCodeAt(0) - 65
export const title = (o, k) => (k ? o.v.titles[keyId(k)] : '未分勝負')
export const price = (n) => '$' + Number(n).toLocaleString('en-US')
export function outcomes(o) {
  const { e, wins, best, loop } = compare(o),
    last = e.rounds.at(-1),
    first = e.rounds[0]
  return [
    {
      name: '只計首選',
      key: e.plural,
      amount: first.active ? first.count[first.lead[0]] + ' / ' + first.active + ' 票' : '沒有有效票',
      text: !first.active ? '請先投票。' : e.plural ? '第一志願最多便勝出。' : '最高票數相同，沒有單一勝方。',
    },
    {
      name: '逐輪轉票',
      key: e.winner,
      amount: last.active ? last.count[last.lead[0]] + ' / ' + last.active + ' 票' : '沒有有效票',
      text: e.reason || '只計仍有去向的票，過半便勝出。',
    },
    {
      name: '兩兩對決',
      key: best,
      amount: best ? wins[best] + ' 場全勝' : loop ? '出現循環' : '沒有全勝者',
      text: best
        ? '每次只比較兩項，逐一擊敗所有對手。'
        : loop
          ? '連環互勝，沒有全勝者。'
          : '有人打和或各有勝負。',
    },
  ]
}
export function canopyMeeting(code, rule = 0) {
  const props = caseFields(code)
  if (!props || ![0, 1, 2].includes(rule)) return null
  const { n, titles, details, budget, costs } = props
  return {
    ...newRound('class'),
    v: { key: 'V08', n, titles, orders: [] },
    costs,
    budget,
    details,
    shade: { code, round: 1, rule },
  }
}
export function secondMeeting(o) {
  if (o.shade?.round !== 1 || !o.v.orders.length) return null
  const next = canopyMeeting(o.shade.code, o.shade.rule)
  next.shade.round = 2
  next.shade.previous = o.v.orders.slice()
  return next
}
