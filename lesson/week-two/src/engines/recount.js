// A trial varies *only* one valid ballot's suffix. All other papers, all first
// choices and the total number of papers are invariant. No tie breaker is added.
import { election, keys, fault, resultLabel } from './ballots.js'

export function arrangements(first, n) {
  if (!keys(n).includes(first)) return []
  const options = []
  function append(s) {
    options.push(s)
    for (const k of keys(n)) if (!s.includes(k)) append(s + k)
  }
  append(first)
  return options
}
export function rerank(order, position, key, n) {
  if (
    !order ||
    fault(order, n) ||
    !Number.isInteger(position) ||
    position < 1 ||
    position > order.length ||
    position >= n
  )
    return order
  if (key === '') return order.slice(0, position)
  if (!keys(n).includes(key) || order.slice(0, position).includes(key)) return order
  const next = [...order],
    old = order.indexOf(key)
  if (old > position) next[old] = next[position]
  next[position] = key
  return next.join('')
}
export function trial(v, i, order) {
  if (
    !Number.isInteger(i) ||
    i < 0 ||
    i >= v.orders.length ||
    fault(v.orders[i], v.n) ||
    fault(order, v.n) ||
    v.orders[i][0] !== order[0]
  )
    return null
  const changed = v.orders.slice()
  changed[i] = order
  return election(changed, v.n)
}
export function outcomeCode(e) {
  return e.winner || '停'
}
export function pathOf(result, index) {
  return result.rounds.map((r) => resultLabel[r.where[index]] || r.where[index]).join(' → ')
}
export function verdict(e) {
  const last = e.rounds.at(-1)
  return e.winner
    ? e.winner + ' 勝　' + last.count[e.winner] + ' / ' + last.active
    : last.active
      ? '同票暫停'
      : '沒有延續票'
}
export function explore(v) {
  const original = election(v.orders, v.n)
  const table = v.orders.map((order, i) => {
    if (fault(order, v.n)) return null
    const options = arrangements(order[0], v.n).map((o) => {
      const res = o === order ? original : trial(v, i, o)
      const last = res.rounds.at(-1)
      return {
        order: o,
        decision: outcomeCode(res),
        count: last.count,
        active: last.active,
        path: pathOf(res, i),
        changed: outcomeCode(res) !== outcomeCode(original),
      }
    })
    const alternatives = options.filter((s) => s.order !== order)
    // Prefer a change of winner to a stopped count as the next example.
    const example =
      alternatives.find((s) => s.changed && s.decision !== '停') || alternatives.find((s) => s.changed)
    return { id: i, options: alternatives, example }
  })
  const eligible = table.filter(Boolean),
    influential = eligible.filter((o) => o.example)
  return {
    table,
    original,
    eligible,
    influential,
    alternatives: eligible.reduce((a, t) => a + t.options.length, 0),
  }
}
export function explainChange(a, b, i) {
  if (a.orders[i] === b.orders[i]) return '選擇另一個志願，觀察這張票的去向，以及過半門檻有沒有改變。'
  const x = a.rounds.at(-1),
    y = b.rounds.at(-1)
  const where = x.where[i],
    next = y.where[i]
  if (a.rounds.length === 1 && b.rounds.length === 1) {
    return a.reason
      ? '首輪同票，暫停點票。修改後面的志願無法解決首輪同票。'
      : '首輪已經過半，沒有轉票。後面的志願不會在這次點票中使用。'
  }
  const r = a.rounds.findIndex((row, j) => b.rounds[j] && row.where[i] !== b.rounds[j].where[i])
  if (r < 0) return '這張票每輪的去向都相同。沒有輪到這次改動的志願，所以結果不變。'
  const first = '第 ' + (r + 1) + ' 輪開始不同。'
  const key = (q) => resultLabel[q] || q
  const path = '這張票最後由「' + key(where) + '」改為「' + key(next) + '」。'
  const threshold =
    x.active === y.active
      ? '兩次最後一輪均有 ' + y.active + ' 張延續票。'
      : '最後一輪延續票由 ' +
        x.active +
        ' 張變成 ' +
        y.active +
        ' 張，過半門檻由 ' +
        x.need +
        ' 票變成 ' +
        y.need +
        ' 票。'
  const why = where !== next ? path : '這張票最後的去向相同，但中途的點票次序不同。'
  return first + why + threshold + (y.reason ? y.reason + '。' : '')
}
