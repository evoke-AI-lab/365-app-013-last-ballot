// 010 ↔ 013. Only campus geometry and two test times cross the link.
// Never accept computed totals, text, votes, names or a destination from a URL.
import { evaluate, validPlan, trialDates, planStart } from './shade-plan.js'
import { hh } from './solar.js'
const digits = (xs) => xs.join('-')
const siteCode = (p) => digits([p.mode, p.first, p.other, p.rotation, p.high])
const roofCode = (pair) => digits(pair.flatMap((r) => [2 * r.x, 2 * r.y, +r.turn]))
const planCode = (ps) => [siteCode(ps[0]), ...ps.map((p) => roofCode(p.awnings))].join('.')
function parse(code, min, max) {
  if (typeof code !== 'string' || code.length > 124 || !/^\d+(?:[-.]\d+)+$/.test(code)) return null
  const [site, ...pairs] = code.split('.')
  if (pairs.length < min || pairs.length > max) return null
  const [mode, first, other, rotation, high] = site.split('-').map(Number)
  const plans = pairs.map((s) => {
    const raw = s.split('-').map(Number)
    const awnings = [0, 3].map((i) => ({ x: raw[i] / 2, y: raw[i + 1] / 2, turn: raw[i + 2] === 1 }))
    return { ...planStart(), mode, first, other, t: first, rotation, high, awnings }
  })
  return plans.every(validPlan) && planCode(plans) === code ? plans : null
}
export const campusHref = (p, j = 0) => '/yard-shadows#pitch-' + j + '-' + planCode([p])
export function campusFrom(hash) {
  const m = /^#pitch-([01])-(.+)$/.exec(hash)
  if (!m) return null
  const plans = parse(m[2], 1, 1)
  return plans ? { ...plans[0], day: trialDates[+m[1]] } : null
}
const describe = (plan) => {
  const days = trialDates.map((day) => evaluate({ ...plan, day, t: plan.first }))
  return {
    plan,
    totals: days.map((d) => d.count),
    zones: days.map((d) => d.groups),
    masks: days.map((d) => d.both),
  }
}
const token = (v) => v.zones.flat().join(',')
const equal = (v, b) => v.totals.every((n, i) => n === b.totals[i])
export function findTwins(items) {
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++) {
      if (equal(items[i], items[j]) && token(items[i]) !== token(items[j])) return [i, j]
    }
  return []
}
export function shortlist(p, set) {
  const plan = (v) => describe({ ...p, awnings: v.roofs })
  const mid = plan(set.balanced)
  const items = [],
    seen = new Set()
  function add(v) {
    if (!v || items.length === 4 || seen.has(token(v))) return
    items.push(v)
    seen.add(token(v))
  }
  // The submitted layout is always A. Do not manufacture a distractor.
  add(describe(p))
  add(mid)
  if (!findTwins(items).length && set.twin) add(plan(set.twin))
  const ends = [plan(set.best[0]), plan(set.best.at(-1))]
  const separation = (v) =>
    Math.min(...items.map((a) => Math.abs(a.totals[0] - v.totals[0]) + Math.abs(a.totals[1] - v.totals[1])))
  ends.sort((a, b) => separation(b) - separation(a)).forEach(add)
  for (const v of set.best) add(plan(v))
  if (items.length < 3)
    for (const v of set.all.slice().sort((a, b) => b.jan + b.jun - a.jan - a.jun)) {
      add(plan(v))
      if (items.length === 3) break
    }
  return items.length < 3 ? '' : planCode(items.map((v) => v.plan))
}
export function decodeChoices(code) {
  const ps = parse(code, 3, 4)
  if (!ps) return null
  const items = ps.map(describe)
  if (new Set(items.map(token)).size !== items.length) return null
  return items
}
export const proposalNames = (n) => Array.from({ length: n }, (_, i) => '配置' + '一二三四'[i])
export const briefs = (items) =>
  items.map(({ totals: [j, u] }) => `1 月 10 日有 ${j} 個站位，6 月 21 日有 ${u} 個站位。`)
export const timesOf = (p) => hh(p.first) + ' 及 ' + hh(p.other)
export function caseFields(code) {
  const items = decodeChoices(code)
  if (!items) return null
  // In this activity "cost" is measured in canopies, not money.
  return {
    n: items.length,
    titles: proposalNames(items.length),
    details: briefs(items),
    budget: 2,
    costs: items.map(() => 2),
  }
}
export function validShade(o) {
  if (o.shade === undefined) return true
  const s = o.shade
  if (
    !s ||
    (s.locked !== undefined && typeof s.locked !== 'boolean') ||
    o.source !== 'class' ||
    ![0, 1, 2].includes(s.rule) ||
    ![1, 2].includes(s.round) ||
    o.originalBudget !== undefined ||
    o.selected ||
    o.v.key !== 'V08'
  )
    return false
  const expected = caseFields(s.code)
  if (!expected || o.v.n !== expected.n || o.budget !== expected.budget) return false
  for (const [a, b] of [
    [o.v.titles, expected.titles],
    [o.costs, expected.costs],
    [o.details, expected.details],
  ])
    if (JSON.stringify(a) !== JSON.stringify(b)) return false
  if (
    s.previous !== undefined &&
    (!Array.isArray(s.previous) ||
      s.round !== 2 ||
      s.previous.length < 1 ||
      s.previous.length > 60 ||
      !s.previous.every((t) => typeof t === 'string' && /^[ABCD]{0,4}$/.test(t)))
  )
    return false
  return true
}
