import { shadow, inside, calendar, begin, validSolar } from './solar.js'
// All coordinates and heights in metres, positive y points down the plan.
// A thin free-standing rectangular awning only casts its translated roof,
// never the convex hull of the roof and its footprint (which would add walls).
export const roofH = 3.2
export const zones = [
  [
    [14, 13],
    [22, 21],
    [31, 12],
  ],
  [
    [14, 21],
    [22, 13],
    [30, 21],
  ],
  [
    [12, 10],
    [22, 25],
    [32, 16],
  ],
]
export const sceneNames = ['三個攤位', '閱讀日', '運動會']
export const spots = (mode) =>
  zones[mode].flatMap(([x, y], k) =>
    Array.from({ length: 8 }, (_, i) => ({ k, x: x - 1.5 + (i % 4), y: y - 0.6 + 1.2 * Math.floor(i / 4) })),
  )
export const size = (r) => (r.turn ? [4, 6] : [6, 4])
export function planStart() {
  const s = begin('S01')
  return {
    day: s.day,
    t: s.first,
    first: s.first,
    other: s.other,
    rotation: 0,
    high: 12,
    mode: 0,
    awnings: [
      { x: 16, y: 16, turn: false },
      { x: 26, y: 22, turn: false },
    ],
  }
}
export function legal(r, b) {
  if (
    !(
      r &&
      Number.isInteger(r.x * 2) &&
      Number.isInteger(r.y * 2) &&
      typeof r.x === 'number' &&
      typeof r.y === 'number' &&
      typeof r.turn === 'boolean'
    )
  )
    return false
  const [w, d] = size(r)
  if (r.x - w / 2 < 7.5 || r.x + w / 2 > 36.5 || r.y - d / 2 < 3.5 || r.y + d / 2 > 32.5) return false
  if (!b) return true
  const [bw, bd] = size(b)
  return Math.abs(r.x - b.x) >= (w + bw) / 2 || Math.abs(r.y - b.y) >= (d + bd) / 2
}
export function validPlan(s) {
  return !!(
    s &&
    typeof s === 'object' &&
    Number.isInteger(s.mode) &&
    zones[s.mode] &&
    Array.isArray(s.awnings) &&
    s.awnings.length === 2 &&
    s.awnings.every((r) => legal(r)) &&
    legal(...s.awnings) &&
    [s.day, s.t, s.first, s.other, s.rotation, s.high].every(Number.isInteger) &&
    s.first >= 480 &&
    s.other <= 1020 &&
    s.other > s.first &&
    validSolar({ ...begin('S01'), ...s }) &&
    s.t >= 480 &&
    s.t <= 1020 &&
    JSON.stringify(s).length < 1600
  )
}
export function project(r, sun) {
  const [width, depth] = size(r)
  return { x: r.x + sun.dx * roofH, y: r.y + sun.dy * roofH, w: width, d: depth }
}
export const within = (r, x, y) => Math.abs(r.x - x) <= r.w / 2 + 1e-8 && Math.abs(r.y - y) <= r.d / 2 + 1e-8
function count(mask) {
  let n = 0
  while (mask) {
    mask &= mask - 1
    n++
  }
  return n
}
function cover(people, fn) {
  let mask = 0
  for (let i = 0; i < people.length; i++) if (fn(people[i])) mask |= 1 << i
  return mask
}
function baseData(p, t, people) {
  const { sun, shapes } = shadow({ ...p, x: 22, y: 18 }, t)
  const mask = cover(people, (seat) => shapes.some((h) => inside(h, seat.x, seat.y)))
  return { t, sun, shapes, mask }
}
function cast(r, sun, people) {
  const shape = project(r, sun)
  return cover(people, (seat) => within(shape, seat.x, seat.y))
}
export function evaluate(p) {
  const samples = spots(p.mode)
  function at(t) {
    const q = baseData(p, t, samples)
    const awnings = p.awnings.map((r) => cast(r, q.sun, samples))
    const mask = q.mask | awnings[0] | awnings[1]
    return { ...q, base: q.mask, mask, awnings, n: count(mask) }
  }
  const a = at(p.first),
    b = at(p.other),
    now = p.t === p.first ? a : p.t === p.other ? b : at(p.t)
  const both = a.mask & b.mask
  const people = samples.map((seat, i) => ({
    ...seat,
    a: !!(a.mask & (1 << i)),
    b: !!(b.mask & (1 << i)),
    hit: !!(now.mask & (1 << i)),
    both: !!(both & (1 << i)),
  }))
  return {
    a,
    b,
    now,
    people,
    both,
    count: count(both),
    before: count(a.base & b.base),
    groups: zones[p.mode].map((_, k) => count(both & (255 << (k * 8)))),
  }
}
export function review(p) {
  const stats = Array.from({ length: 12 }, () => ({ n: 0, before: 0, sum: 0, peak: 0, worst: 24 }))
  for (const d of calendar) {
    const q = evaluate({ ...p, day: d.i, t: p.first }),
      m = stats[Number(d.date.slice(5, 7)) - 1]
    m.n++
    m.before += q.before
    m.sum += q.count
    m.peak = Math.max(m.peak, q.count)
    m.worst = Math.min(m.worst, q.count)
  }
  return stats.map((r) => ({ ...r, mean: r.sum / r.n, base: r.before / r.n }))
}
export function search(p, k) {
  const people = spots(p.mode),
    other = p.awnings[1 - k],
    r = p.awnings[k],
    a = baseData(p, p.first, people),
    b = baseData(p, p.other, people)
  const one = a.mask | cast(other, a.sun, people),
    two = b.mask | cast(other, b.sun, people)
  let best = -1,
    checked = 0,
    equal = 0,
    near = Infinity,
    result
  for (const turn of [false, true])
    for (let x = 9.5; x <= 34.5; x += 0.5)
      for (let y = 5.5; y <= 30.5; y += 0.5) {
        const v = { x, y, turn }
        if (!legal(v, other)) continue
        checked++
        const n = count((one | cast(v, a.sun, people)) & (two | cast(v, b.sun, people)))
        const distance = Math.hypot(x - r.x, y - r.y) + (turn === r.turn ? 0 : 0.001)
        if (n > best) {
          best = n
          equal = 0
          near = Infinity
        }
        if (n === best) {
          equal++
          if (distance < near) {
            near = distance
            result = v
          }
        }
      }
  return { best, result, checked, equal }
}

// Two fixed dates make the winter/summer question reproducible in every class.
// For each date precompute two 24-bit masks per legal roof including the fixed
// buildings. The cross-time intersection is calculated *after* the union of
// both roofs. A student can therefore move from A's shade to B's at recess 2.
export const trialDates = [9, 171]
export function winterSummer(p) {
  return trialDates.map((day) => evaluate({ ...p, day, t: p.first }).count)
}
function bits24(x) {
  x -= (x >>> 1) & 0x55555555
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333)
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24
}
export async function twoDates(p, pause = async () => true) {
  const people = spots(p.mode),
    rows = trialDates.flatMap((day) => [p.first, p.other].map((t) => baseData({ ...p, day }, t, people)))
  const pieces = []
  for (const turn of [false, true])
    for (let x = 9.5; x <= 34.5; x += 0.5)
      for (let y = 5.5; y <= 30.5; y += 0.5) {
        const roof = { x, y, turn }
        if (!legal(roof)) continue
        const [w, d] = size(roof)
        const [a, b, c, f] = rows.map((row) => row.mask | cast(roof, row.sun, people))
        const distance = (k) =>
          Math.hypot(p.awnings[k].x - x, p.awnings[k].y - y) + (p.awnings[k].turn === turn ? 0 : 0.001)
        pieces.push({ x, y, w, d, a, b, c, f, roof, da: distance(0), db: distance(1) })
      }
  let checked = 0
  const cells = Array(625)
  for (let i = 0; i < pieces.length; i++) {
    const first = pieces[i]
    if (i % 256 === 0 && (await pause(i / pieces.length)) === false) return null
    for (let j = 0; j < i; j++) {
      const next = pieces[j]
      if (
        Math.abs(first.x - next.x) * 2 < first.w + next.w &&
        Math.abs(first.y - next.y) * 2 < first.d + next.d
      )
        continue
      checked++
      const jan = bits24((first.a | next.a) & (first.b | next.b))
      const jun = bits24((first.c | next.c) & (first.f | next.f))
      const ix = jan * 25 + jun
      const slot = cells[ix] ?? (cells[ix] = { jan, jun, n: 0, distance: Infinity })
      slot.n++
      const straight = first.da + next.db,
        other = first.db + next.da
      if (Math.min(straight, other) < slot.distance) {
        slot.distance = Math.min(straight, other)
        slot.roofs = straight <= other ? [first.roof, next.roof] : [next.roof, first.roof]
      }
    }
  }
  const all = cells.filter(Boolean)
  let top = -1
  const best = []
  for (const v of all.slice().reverse())
    if (v.jun > top) {
      best.push(v)
      top = v.jun
    }
  const balanced = best.reduce((a, b) =>
    Math.min(a.jan, a.jun) > Math.min(b.jan, b.jun) ||
    (Math.min(a.jan, a.jun) === Math.min(b.jan, b.jun) && a.jan + a.jun >= b.jan + b.jun)
      ? a
      : b,
  )
  return { count: pieces.length, all, checked, best, balanced, twin: shifted(pieces, balanced) }
}

// 010 → 013. Find out whether the same totals on both dates can conceal a
// different allocation across the three queues. Reuse the precomputed masks
// to keep the extra search linear. Deliberately move just one canopy.
function shifted(pieces, base) {
  const start = base.roofs.map((r) => pieces.find((v) => r === v.roof))
  const masks = (a, b) => [(a.a | b.a) & (a.b | b.b), (a.c | b.c) & (a.f | b.f)]
  const distribution = ([a, b]) => [a, b].flatMap((v) => [0, 8, 16].map((n) => bits24((v >>> n) & 255)))
  const groups = distribution(masks(...start))
  let best,
    high = 0,
    move = Infinity
  for (const i of [0, 1]) {
    const r = start[i],
      fixed = start[1 - i]
    for (const q of pieces) {
      if (Math.abs(q.x - fixed.x) * 2 < q.w + fixed.w && Math.abs(q.y - fixed.y) * 2 < q.d + fixed.d) continue
      const m = masks(q, fixed)
      if (bits24(m[0]) !== base.jan || bits24(m[1]) !== base.jun) continue
      const d = distribution(m).reduce((s, v, j) => s + Math.abs(v - groups[j]), 0)
      if (!d) continue
      const distance = Math.hypot(q.x - r.x, q.y - r.y)
      if (d > high || (d === high && distance < move)) {
        const roofs = base.roofs.slice()
        roofs[i] = q.roof
        best = { roofs, jan: base.jan, jun: base.jun }
        high = d
        move = distance
      }
    }
  }
  return best
}
