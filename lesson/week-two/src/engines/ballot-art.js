import { paper, poly, dot, grad, rect, line, prepare, roundedClip, label } from '../ui.js'
export const palette = [
  ['#137768', '#e1f3e3', '#bedfbd', '#064438'],
  ['#355fc0', '#e3ecff', '#b1c8f4', '#243a84'],
  ['#b05113', '#ffedcf', '#fad095', '#773617'],
  ['#844e9d', '#f5e4ff', '#e8c0ff', '#59266c'],
]
export function badge(canvas, idx) {
  const c = prepare(canvas, 230, 116, 2)
  const [ink, bg, soft, dark] = palette[idx]
  c.save()
  for (let j = 0; j < 3; j++) {
    const x = j * 83 + 20,
      y = 46 + (j % 2) * 20
    dot(c, x, y, 22 + j * 3, soft)
  }
  for (let j = 0; j < 17; j++) {
    let x = (j * 71 + 12) % 220,
      y = 8 + ((j * 47) % 92)
    if (x > 57 && x < 177) continue
    let w = 2 + (j % 5)
    poly(
      c,
      [
        [x - w, y],
        [x - w * 0.2, y - w * 0.25],
        [x, y - w * 1.5],
        [x + w * 0.25, y - w * 0.25],
        [x + w, y],
        [x + w * 0.25, y + w * 0.2],
        [x, y + w * 1.5],
        [x - w * 0.25, y + w * 0.25],
      ],
      j % 2 ? ink : '#fff9de',
    )
  }
  c.beginPath()
  c.ellipse(115, 103, 86, 9, 0, 0, Math.PI * 2)
  c.fillStyle = soft
  c.fill()
  if (idx === 0) {
    for (let [x, y, dx, dy] of [
      [85, 84, -27, -24],
      [96, 84, 13, -46],
      [133, 85, -3, -59],
      [151, 85, 30, -35],
      [128, 85, 14, -30],
      [78, 85, -7, -54],
    ]) {
      line(
        c,
        [
          [x, y],
          [x + dx, y + dy],
        ],
        dark,
        3.5,
      )
      for (let k = 0; k < 2; k++) {
        let a = x + dx * (k ? 0.6 : 1),
          b = y + dy * (k ? 0.6 : 1)
        c.save()
        c.translate(a, b)
        c.rotate((k ? -1 : 1) * (x % 3 === 0 ? 1 : -1) * 0.8)
        c.fillStyle = k ? '#218d67' : '#6cac44'
        c.beginPath()
        c.moveTo(0, 8)
        c.bezierCurveTo(-18, 0, -9, -17, 0, -27)
        c.bezierCurveTo(10, -15, 19, 1, 0, 8)
        c.fill()
        line(
          c,
          [
            [0, 8],
            [0, -16],
          ],
          dark,
          1.5,
        )
        c.restore()
      }
    }
    dot(c, 77, 59, 9, '#f68a45')
    dot(c, 145, 47, 8, '#f06e48')
    dot(c, 99, 50, 7, '#fec14b')
    poly(
      c,
      [
        [54, 72],
        [177, 72],
        [168, 102],
        [63, 102],
      ],
      '#ce6439',
    )
    rect(c, 48, 68, 136, 12, 3, '#f5914a')
    for (let i = 0; i < 4; i++)
      line(
        c,
        [
          [76 + i * 26, 82],
          [78 + i * 25, 98],
        ],
        '#ec945e',
        3.6,
      )
  } else if (idx === 1) {
    rect(c, 44, 12, 142, 81, 6, '#162c51')
    rect(c, 51, 19, 128, 68, 3, grad(c, 19, 68, '#9982df', '#ffbd9d'))
    dot(c, 117, 48, 19, '#ffe394')
    poly(
      c,
      [
        [51, 86],
        [51, 62],
        [84, 42],
        [117, 70],
        [149, 51],
        [179, 66],
        [179, 86],
      ],
      '#584b9e',
    )
    poly(
      c,
      [
        [51, 86],
        [51, 74],
        [87, 61],
        [132, 79],
        [170, 59],
        [179, 69],
        [179, 86],
      ],
      '#393978',
    )
    poly(
      c,
      [
        [108, 36],
        [108, 64],
        [131, 50],
      ],
      '#fffce5',
    )
    for (let k = 0; k < 6; k++) {
      let x = k * 29 + 28
      rect(c, x, 81, 27, 20, 6, '#c7474a')
      rect(c, x + 3, 79, 21, 19, 6, '#fe7863')
      rect(c, x + 2, 97, 24, 6, 3, '#8a3145')
    }
  } else if (idx === 2) {
    c.translate(115, 56)
    c.rotate(-0.075)
    rect(c, -72, -39, 144, 92, 9, '#9a4523')
    rect(c, -72, -45, 144, 91, 9, '#ee8045')
    dot(c, -15, 0, 42, '#28344c')
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = '#687389'
      c.beginPath()
      c.arc(-15, 0, 20 + 5 * i, 0.08, Math.PI * 1.7)
      c.stroke()
    }
    dot(c, -15, 0, 15, '#ffc95e')
    dot(c, -15, 0, 4, '#304358')
    dot(c, 50, -27, 11, '#572b45')
    line(
      c,
      [
        [50, -27],
        [39, 14],
        [21, 22],
      ],
      '#fff5d5',
      6,
    )
    dot(c, 49, 28, 7, '#fff3d1')
    for (let k of [-1, 1]) {
      let x = k * 89
      line(
        c,
        [
          [x, 1],
          [x, -27],
          [x + 11, -24],
        ],
        ink,
        4,
      )
      c.beginPath()
      c.ellipse(x - 5, 1, 8, 6, -0.4, 0, Math.PI * 2)
      c.fillStyle = ink
      c.fill()
    }
  } else {
    rect(c, 61, 22, 110, 65, 4, '#fcfff8')
    rect(c, 85, 43, 61, 43, 0, '#a268bf')
    rect(c, 91, 48, 50, 34, 0, 'white')
    line(
      c,
      [
        [82, 64],
        [102, 103],
        [130, 103],
        [151, 64],
      ],
      '#516089',
      4,
    )
    dot(c, 117, 49, 29, '#ff8539')
    for (let i = -1; i <= 1; i++) {
      c.beginPath()
      c.ellipse(117, 49, i ? 14 : 29, 28, i * 0.9, 0, Math.PI * 2)
      c.lineWidth = 2
      c.strokeStyle = '#63372d'
      c.stroke()
    }
    rect(c, 74, 65, 82, 7, 4, '#d44831')
  }
  c.restore()
}
export function report(v, e) {
  const c = paper(1440, 400 + e.rounds.length * 245)
  rect(c, 0, 0, c.canvas.width, c.canvas.height, 0, '#f7f5ee')
  label(c, '最後一票     /     ' + v.key, 60, 60, 33, '#066b59')
  label(c, 'DD365　·　模擬選舉', 1380, 60, 27, '#486669', 'right')
  label(
    c,
    '首選最多   ' + (e.plural || '未分勝負') + '　　逐輪淘汰   ' + (e.winner || e.reason),
    60,
    153,
    51,
    '#122f37',
    'left',
    730,
    1320,
  )
  for (let k = 0; k < v.n; k++) {
    const x = 60 + k * 325
    rect(c, x, 223, 303, 64, 15, palette[k][1])
    label(c, 'ABCD'[k] + '　' + v.titles[k], x + 24, 255, 29, palette[k][0], 'left', 650, 260)
  }
  e.rounds.forEach((r, t) => {
    const y = 340 + t * 245
    label(c, '第 ' + (t + 1) + ' 輪', 65, y + 10, 34, '#284956')
    label(
      c,
      r.active +
        ' 張延續票　·　' +
        r.count.out +
        ' 張用盡　·　' +
        (r.winner ? r.winner + ' 過半' : r.reason || r.drop + ' 淘汰'),
      1375,
      y + 10,
      28,
      '#446467',
      'right',
    )
    let x = 60
    v.titles.forEach((name, j) => {
      const k = 'ABCD'[j],
        w = (1320 * r.count[k]) / e.orders.length
      if (w) {
        rect(c, x, y + 49, w, 75, 0, palette[j][0])
        if (w > 45) label(c, k + '  ' + r.count[k], x + w / 2, y + 87, 32, '#fffef7', 'center', 650, w - 8)
        x += w
      }
    })
    label(
      c,
      v.titles.map((name, j) => 'ABCD'[j] + '  ' + r.count['ABCD'[j]] + ' 票').join('　　 '),
      62,
      y + 170,
      28,
      '#1e4e50',
    )
  })
  label(
    c,
    '共 ' +
      v.orders.length +
      ' 張　·　白票 ' +
      e.rounds[0].count.blank +
      ' 張　·　無效 ' +
      e.rounds[0].count.invalid +
      ' 張　·　僅供課堂模擬',
    60,
    c.canvas.height - 50,
    25,
    '#456365',
  )
  return c.canvas
}
