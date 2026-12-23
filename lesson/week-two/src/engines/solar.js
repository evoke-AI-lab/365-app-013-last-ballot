import srs from '../../art/hko-srs-2027.json' with { type: 'json' }
const D = Math.PI / 180,
  sd = (x) => Math.sin(D * x),
  cd = (x) => Math.cos(D * x)
const mins = (v) => +v.slice(0, 2) * 60 + +v.slice(-2)
export const hh = (v) =>
  String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(Math.round(v % 60)).padStart(2, '0')
export const calendar = srs.data.map(([date, rise, noon, set], i) => ({
  date,
  rise: mins(rise),
  noon: mins(noon),
  set: mins(set),
  i,
}))
// Apparent ecliptic longitude and obliquity, low-order solar terms.
// Use HKO's published local transit as H=0, so our classroom noon matches its minute.
export function declination(day, minute) {
  const T = (Date.UTC(2027, 0, 1 + day, 0, minute - 480) / 86400000 + 2440587.5 - 2451545) / 36525
  const L = 280.46646 + T * (36000.76983 + 0.0003032 * T),
    M = 357.52911 + T * (35999.05029 - 0.0001537 * T)
  const C =
    (1.914602 - T * (0.004817 + 0.000014 * T)) * sd(M) +
    (0.019993 - 0.000101 * T) * sd(2 * M) +
    0.000289 * sd(3 * M)
  const omega = 125.04 - 1934.136 * T,
    lambda = L + C - 0.00569 - 0.00478 * sd(omega)
  const ob =
    23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * cd(omega)
  return Math.asin(sd(ob) * sd(lambda)) / D
}
export function solar(day, minute, rotation = 0) {
  const lat = 22.3,
    dec = declination(day, minute),
    t = (minute - calendar[day].noon) / 4
  const east = -cd(dec) * sd(t),
    north = cd(lat) * sd(dec) - sd(lat) * cd(dec) * cd(t),
    up = sd(lat) * sd(dec) + cd(lat) * cd(dec) * cd(t)
  const alt = Math.asin(Math.min(1, Math.max(-1, up))) / D,
    az = (Math.atan2(east, north) / D + 360) % 360
  const dx = -(east * cd(rotation) - north * sd(rotation)) / up,
    dy = (north * cd(rotation) + east * sd(rotation)) / up
  return { day, minute, dx, dy, alt, az, up, dec, len: Math.hypot(dx, dy) }
}
export const scenarios = [
  ['S01', '小息時哪裏有遮蔭？', '10:00 和 11:30，站在哪裏兩次都有遮蔭？', 9, 600, 690, 30, 13, 'campus'],
  [
    'S02',
    '下午的陰影',
    '比較同一天上午和下午的陰影，哪個籃球架最先被陰影覆蓋？',
    79,
    540,
    960,
    10,
    17,
    'campus',
  ],
  ['S03', '近乎無影', '夏至當天中午 12:00，桿影是否最短？', 171, 720, 745, 21, 17, 'pole'],
  [
    'S04',
    '半年之差',
    '比較冬至和夏至日中天時的桿影。一米高的直桿，影長相差多少？',
    355,
    742,
    840,
    21,
    17,
    'pole',
  ],
  ['S05', '校舍加層', '將右方的翼樓加高六米，操場上哪些位置會多了遮蔭？', 265, 570, 630, 20, 12, 'campus'],
  ['S06', '轉動校舍', '校舍轉動 90° 後，同一點的遮蔭時段有甚麼改變？', 230, 535, 905, 31, 17, 'campus'],
  ['S07', '推算桿高', '2 月 2 日下午三時，影長 3.91 m。這根桿有多高？', 32, 900, 600, 21, 17, 'pole'],
  ['S08', '放學前後', '放學後，陰影在甚麼時間移至你選擇的位置？', 338, 900, 990, 29, 13, 'campus'],
]
export function begin(id) {
  const [key, , , day, t, other, x, y, view] = scenarios.find((q) => q[0] === id) || scenarios[0]
  return { key, day, t, other, first: t, x, y, view, high: 12, rotation: 0, pole: 1, top: false, both: false }
}
export function validSolar(s) {
  const num = (v, a, b, scale = 1) => Number.isInteger(v * scale) && Number.isFinite(v) && v >= a && v <= b
  return !!(
    s &&
    scenarios.some((r) => r[0] === s.key) &&
    num(s.day, 0, 364) &&
    [s.t, s.first, s.other].every((m) => num(m, 450, 1050)) &&
    s.first !== s.other &&
    num(s.x, 7.5, 36.5, 2) &&
    num(s.y, 3.5, 32.5, 2) &&
    ['campus', 'pole'].includes(s.view) &&
    num(s.pole, 0.5, 5, 2) &&
    num(s.rotation, 0, 355) &&
    num(s.high, 3, 21) &&
    (s.team === undefined || s.team === 0 || ([4, 6].includes(s.team) && s.view === 'campus')) &&
    typeof s.top === 'boolean' &&
    typeof s.both === 'boolean' &&
    (!s.both || s.view === 'campus')
  )
}
export function blocks(s) {
  return [
    { x: 1, y: 3, w: 6, d: 28, h: 18 },
    { x: 8, y: 0.4, w: 28, d: 2.6, h: 4 },
    { x: 37, y: 4, w: 6, d: 27, h: s.high },
  ]
}
const cross = (p, a, b) => (a[0] - p[0]) * (b[1] - p[1]) - (a[1] - p[1]) * (b[0] - p[0])
export function hull(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])
  function half(arr) {
    const out = []
    for (const pt of arr) {
      while (out.length >= 2 && cross(out.at(-2), out.at(-1), pt) <= 1e-9) out.pop()
      out.push(pt)
    }
    return out.slice(0, -1)
  }
  return [...half(p), ...half([...p].reverse())]
}
export function shade(block, sun) {
  const { x, y, w, d, h } = block
  const corners = [
    [x, y],
    [x + w, y],
    [x + w, y + d],
    [x, y + d],
  ]
  return hull([...corners, ...corners.map(([i, j]) => [i + h * sun.dx, j + h * sun.dy])])
}
export function inside(h, x, y) {
  return h.every((pt, i) => cross(pt, h[(i + 1) % h.length], [x, y]) >= -1e-7)
}
export function shadow(s, t = s.t) {
  const sun = solar(s.day, t, s.rotation),
    shapes = blocks(s).map((b) => shade(b, sun))
  return { sun, shapes, hit: shapes.some((h) => inside(h, s.x, s.y)) }
}
export function spans(s) {
  const a = []
  let last
  for (let m = 450; m <= 1050; m++) {
    const hit = shadow(s, m).hit
    if (hit !== last) {
      if (last) a.at(-1)[1] = m
      if (hit) a.push([m, 1050])
      last = hit
    }
  }
  return a.filter(([a, b]) => a < b)
}
export function poleTrace(s) {
  return Array.from({ length: 41 }, (_, i) => {
    const sun = solar(s.day, 450 + i * 15, s.rotation)
    return { x: 22 + sun.dx * s.pole, y: 17 + sun.dy * s.pole, sun }
  })
}
export function probe(x, y) {
  return {
    x: Math.min(36.5, Math.max(7.5, Math.round(2 * x) / 2)),
    y: Math.min(32.5, Math.max(3.5, Math.round(2 * y) / 2)),
  }
}
export const round1 = (v) => Math.round(v * 10) / 10

// Half ray from a point on the playground. Parameter u is height in metres.
// Intersect both horizontal slabs and the roof cap. This also locates the
// physical obstruction, which the 2D polygon union alone cannot tell us.
export function blocker(state, t = state.t) {
  const { dx, dy } = solar(state.day, t, state.rotation)
  let closest = null
  for (const [index, b] of blocks(state).entries()) {
    let lo = 0,
      hi = b.h
    for (const [q, dir, start, size] of [
      [state.x, -dx, b.x, b.w],
      [state.y, -dy, b.y, b.d],
    ]) {
      if (Math.abs(dir) < 1e-10) {
        if (q < start || q > start + size) hi = -1
        continue
      }
      const a = (start - q) / dir,
        e = (start + size - q) / dir
      lo = Math.max(lo, Math.min(a, e))
      hi = Math.min(hi, Math.max(a, e))
    }
    if (lo <= hi + 1e-8 && (!closest || lo < closest.h))
      closest = {
        index,
        name: ['左翼', '禮堂', '右翼'][index],
        x: state.x - lo * dx,
        y: state.y - lo * dy,
        h: lo,
      }
  }
  return closest
}
