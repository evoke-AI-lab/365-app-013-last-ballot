// A single softbox + miniature sets. Render only once and put the finished
// stills behind the votes. Counting, export and custom proposals all work without GL.
import * as T from 'three'
import { studio, studioLights, paint, rng, v3, fitCamera, ink } from './workshop.js'
import { paper, prepare } from '../ui.js'
const pick = rng(81224)
const tau = Math.PI * 2
const coral = '#ee592b',
  cream = '#fff3c9',
  wood = '#ab5430',
  dark = '#182943'
function garden(s, g) {
  const { box, ball, tube, rod, torus } = s
  box(g, '#835138', 0, 0.065, 0, 6.35, 0.39, 3.24, 0.18)
  for (let i = -4; i <= 4; i++) box(g, '#dc9652', 0, 0.283, i * 0.365, 6.22, 0.125, 0.353, 0.035)
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.445
    box(g, '#428274', x, 0.788, -1.16, 0.132, 1.16, 0.13, 0.048)
    ball(g, '#ffbc45', x, 1.38, -1.16, 0.105)
    if (i < 2)
      for (let j = 0; j < 2; j++)
        box(g, '#327160', x + 0.72, 0.74 + j * 0.39, -1.19, 1.44, 0.079, 0.069, 0.021)
  }
  const leaves = ['#307e3c', '#91b834', '#409b52', '#1b6e39', '#b5d542']
  for (let [x, z, h, r] of [
    [-1.81, -0.18, 2, 1],
    [-0.03, -0.37, 1.5, 0.86],
    [1.58, -0.42, 2.29, 0.99],
  ]) {
    tube(g, '#aa411a', x, 0.72, z, r * 0.46, 0.8, r * 0.72)
    tube(g, '#ed7336', x, 1.083, z, r * 0.79, 0.22, r * 0.82)
    tube(g, '#643923', x, 1.185, z, r * 0.674, 0.062)
    tube(g, wood, x, h * 0.46 + 0.5, z, 0.12, h * 0.83, 0.075)
    for (let j = 0; j < 12; j++) {
      const a = j * 2.3999,
        y = h - 0.1 + (j / 12) * 1.23,
        d = (0.49 + 0.24 * Math.cos(y * 3)) * r
      const x0 = x + Math.cos(a) * d,
        z0 = z + Math.sin(a) * d
      ball(g, leaves[j % 5], x0, y, z0, r * (0.45 + pick() * 0.16), 0.98, 0.9, 9)
      if (j % 2 === 1) {
        const f = ball(
          g,
          j % 3 ? '#ff8420' : '#ffca34',
          x0 + 0.12 * Math.cos(a),
          y - 0.176,
          z0 + 0.39,
          0.24,
          0.93,
        )
        f.rotation.z = pick()
        ball(
          g,
          '#38791d',
          f.position.x + 0.08,
          f.position.y + 0.214,
          f.position.z + 0.051,
          0.092,
          0.37,
          0.68,
        ).rotation.z = 0.6
      }
    }
  }
  box(g, '#b0371a', -0.64, 0.561, 1.04, 4.25, 0.56, 0.765, 0.115)
  box(g, '#f9652a', -0.64, 0.791, 1.04, 4.38, 0.19, 0.846, 0.047)
  box(g, '#75472c', -0.64, 0.873, 1.04, 4.21, 0.073, 0.68, 0.03)
  for (let j = 0; j < 13; j++) {
    let x = -2.61 + j * 0.324,
      z = 1 + 0.19 * Math.sin(j * 3.82)
    for (let i = -1; i <= 1; i++) {
      const q = ball(g, leaves[(j + 5 + i) % 5], x + i * 0.108, 1.056, z, 0.128, 1.98, 0.69, 9)
      q.rotation.z = -i * 0.74
      q.rotation.x = pick() - 0.5
    }
    if (j % 3 !== 0) {
      const f = ['#fff7c6', '#ff9962', '#e73763', '#f2c515'][j % 4]
      for (let i = 0; i < 5; i++)
        ball(
          g,
          f,
          x + 0.119 * Math.cos((i * tau) / 5),
          1.4 + 0.107 * Math.sin((i * tau) / 5),
          z,
          0.105,
          0.92,
          0.59,
          7,
        )
      ball(g, '#ffbf14', x, 1.4, z + 0.057, 0.09)
    }
  }
  tube(g, '#138994', 2.13, 0.792, 1.03, 0.416, 0.82, 0.36)
  torus(g, '#176365', 2.55, 0.84, 1, 0.33, 0.086)
  rod(g, '#4cb5af', v3(2, 0.63, 1), v3(1.47, 1.44, 1), 0.12)
  tube(g, '#167a84', 1.42, 1.478, 1, 0.14, 0.18, 0.248).rotation.z = 0.609
}
function cinema(s, g) {
  const { box, tube, ball, rod, pane } = s
  box(g, '#212b4d', 0, 0, 0, 6.54, 0.45, 3.72, 0.2)
  box(g, '#4a6380', 0, 0.21, 0, 6.4, 0.145, 3.61, 0.075)
  for (const x of [-2.68, 2.68]) box(g, dark, x, 1.91, -1.3, 0.195, 3.341, 0.231, 0.043)
  box(g, dark, 0, 2.221, -1.3, 5.98, 2.835, 0.225, 0.15)
  const sky = paint(512, 227, (c, w, h) => {
    let gr = c.createLinearGradient(0, 0, 0, h)
    ;['#60509c', '#f7878e', '#ffc369', '#eb662f'].forEach((col, i) => gr.addColorStop(i / 3, col))
    c.fillStyle = gr
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#fff3b9'
    c.beginPath()
    c.arc(285, 112, 64, 0, tau)
    c.fill()
    for (let [y, col] of [
      [147, '#99506c'],
      [187, '#573469'],
      [209, '#31275c'],
    ]) {
      c.fillStyle = col
      c.beginPath()
      c.moveTo(0, h)
      for (let x = 0; x < 550; x += 10)
        c.lineTo(x, y + Math.sin(x * 0.033 + y) * 22 - Math.cos(x * 0.015 - y) * 28 - 7 * pick())
      c.lineTo(w, h)
      c.fill()
    }
    c.fillStyle = '#fff4b6'
    for (let i = 0; i < 28; i++) c.fillRect(pick() * 512, pick() * 74, 2.6, 2.6)
    c.strokeStyle = '#472048'
    c.lineWidth = 3
    for (const [x, y] of [
      [154, 75],
      [186, 57],
      [208, 84],
    ]) {
      c.beginPath()
      c.moveTo(x - 14, y - 7)
      c.quadraticCurveTo(x - 5, y - 7, x, y)
      c.quadraticCurveTo(x + 5, y - 12, x + 14, y - 9)
      c.stroke()
    }
  })
  pane(g, sky.tex, 0, 2.218, -1.17, 5.644, 2.53)
  for (let i = 0; i < 2; i++)
    for (let j = -2; j <= 2; j++) {
      const x = j * 1.045,
        z = -0.39 + i * 1.275
      box(g, '#85283f', x, 0.551, z, 0.883, 0.45, 0.905, 0.15)
      box(g, '#f45138', x, 0.81, z, 0.905, 0.21, 0.787, 0.102)
      box(g, '#d13532', x, 0.901, z + 0.308, 0.937, 1.123, 0.312, 0.124).rotation.x = 0.113
      for (let a of [-1, 1]) box(g, '#662340', x + a * 0.45, 0.819, z, 0.137, 0.24, 0.851, 0.063)
    }
  const golden = ink('#ffdb6f')
  for (let i = 0; i <= 14; i++) {
    const x = -3.12 + (6.24 * i) / 14
    ball(g, golden, x, 3.47 + 0.36 * ((x * x) / 10), -1.1, 0.068)
    if (i)
      rod(
        g,
        dark,
        v3(x - 6.24 / 14, 3.47 + 0.036 * (x - 6.24 / 14) ** 2, -1.1),
        v3(x, 3.47 + 0.036 * x * x, -1.1),
        0.017,
      )
  }
}
function vinyl(s, g) {
  const { box, ball, tube, torus, rod } = s
  for (const a of [-1, 1]) for (const b of [-1, 1]) tube(g, dark, a * 2.8, 0.15, b * 1.66, 0.242, 0.321)
  box(g, '#83361d', 0, 0.44, 0, 6.59, 0.55, 4.45, 0.229)
  box(g, '#df5523', 0, 0.711, 0, 6.68, 0.662, 4.53, 0.225)
  box(g, '#ffa13c', 0, 0.978, 0, 6.538, 0.258, 4.43, 0.109)
  const metal = s.material('#bdc4d0', { roughness: 0.28, metalness: 0.53 })
  const x = -0.812
  tube(g, metal, x, 1.128, 0, 2.09, 0.269, 2.045, 72)
  tube(g, '#151526', x, 1.299, 0, 1.998, 0.123, 1.999, 80)
  for (let j = 0; j < 15; j++)
    torus(g, j % 3 ? '#2b3148' : '#414353', x, 1.366, 0, 0.743 + j * 0.084, 0.012, 84).rotation.x =
      Math.PI / 2
  for (let [r, col] of [
    [0.672, '#dc3c17'],
    [0.548, '#ffbd4d'],
    [0.276, '#e9591f'],
  ])
    tube(g, col, x, 1.398 - r * 0.025, 0, r, 0.027, r, 40)
  tube(g, metal, x, 1.47, 0, 0.097, 0.19)
  tube(g, dark, 2.33, 1.263, -1.31, 0.526, 0.431)
  tube(g, metal, 2.33, 1.527, -1.31, 0.325, 0.409)
  rod(g, metal, v3(2.33, 1.691, -1.31), v3(1.619, 1.713, 0.764), 0.091)
  rod(g, metal, v3(1.619, 1.713, 0.764), v3(0.721, 1.637, 1.162), 0.092)
  box(g, dark, 0.68, 1.613, 1.187, 0.667, 0.33, 0.48, 0.072).rotation.y = 0.436
  ball(g, coral, 0.455, 1.477, 1.289, 0.088)
  for (let a of [-1, 1]) {
    const k = a > 0 ? 2.64 : -2.81
    tube(g, metal, k, 1.255, 1.614, 0.268, 0.277)
    tube(g, dark, k, 1.399, 1.614, 0.181, 0.041)
    const m = s.group(g, k - 0.31, 2.14, -0.59)
    m.rotation.z = -a * 0.23
    for (const u of [-0.37, 0.37]) {
      ball(m, a > 0 ? '#de4113' : '#176a76', u, 0, 0, 0.29, 0.77, 0.619)
      tube(m, a > 0 ? '#de4113' : '#176a76', u + 0.194, 0.509, 0, 0.093, 1)
    }
    box(m, a > 0 ? '#de4113' : '#176a76', 0.19, 1, 0, 0.91, 0.232, 0.199, 0.056)
  }
}

function court(s, g) {
  const { box, ball, tube, torus, rod } = s
  box(g, '#543660', 0, 0.103, 0, 6.57, 0.419, 3.97, 0.17)
  box(g, '#9371be', 0, 0.305, 0, 6.41, 0.123, 3.822, 0.052)
  for (const a of [-1, 1]) {
    box(g, cream, 0, 0.383, a * 1.707, 5.986, 0.019, 0.056)
    box(g, cream, a * 3, 0.383, 0, 0.056, 0.019, 3.479)
  }
  box(g, '#f28b54', -1.831, 0.396, 0, 2.284, 0.021, 1.736)
  torus(g, cream, -0.714, 0.431, 0, 0.859, 0.031, 40).rotation.x = Math.PI / 2
  torus(g, cream, -2.148, 0.435, 0, 1.516, 0.036, 48).rotation.x = Math.PI / 2
  box(g, '#493365', -2.233, 1.689, -0.618, 0.23, 2.861, 0.25, 0.1)
  const hoop = s.group(g, -2.233, 2.691, -0.589)
  hoop.rotation.y = 0.438
  box(hoop, cream, 0, 0.245, 0, 2.22, 1.621, 0.211, 0.161)
  for (const a of [-1, 1]) {
    box(hoop, coral, 0, 0.23 + a * 0.338, 0.13, 0.979, 0.075, 0.076)
    box(hoop, coral, a * 0.471, 0.233, 0.13, 0.071, 0.729, 0.073)
  }
  torus(hoop, coral, 0, -0.135, 0.625, 0.47, 0.067, 36).rotation.x = Math.PI / 2
  for (let i = 0; i < 12; i++) {
    let a = (i * tau) / 12,
      b = a + 0.51
    rod(
      hoop,
      cream,
      v3(0.47 * Math.cos(a), -0.167, 0.625 + 0.47 * Math.sin(a)),
      v3(0.366 * Math.cos(b), -0.79, 0.625 + 0.366 * Math.sin(b)),
      0.024,
    )
  }
  const q = s.group(g, 1.479, 1.644, 0.179)
  q.rotation.set(0.34, 0.71, -0.46)
  ball(q, '#f97423', 0, 0, 0, 1.203, 1, 1, 25)
  torus(q, dark, 0, 0, 0, 1.196, 0.043, 52)
  torus(q, dark, 0, 0, 0, 1.197, 0.044, 52).rotation.x = Math.PI / 2
  for (const a of [-1, 1]) torus(q, dark, 0, 0, a * 0.821, 0.873, 0.046, 50)
}
const cache = new Map()
let tried = false
function renderAll() {
  const width = 660,
    height = 332
  const s = studio(width, height, { shadows: true })
  if (!s) return
  const env = studioLights(s.scene, 0.82)
  try {
    const { key } = s.lights(0xfff6de, 0xb5bcc6, 1.65, 2.25)
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 })
    key.shadow.normalBias = 0.006
    key.shadow.bias = -0.000035
    key.shadow.camera.updateProjectionMatrix()
    const edge = new T.DirectionalLight(0xd3ecff, 2.3)
    edge.position.set(-7, 5, -6)
    s.scene.add(edge)
    const camera = new T.OrthographicCamera(-5, 5, 2.5, -2.5, 0.1, 100)
    const floor = s.put(
      new T.PlaneGeometry(26, 28),
      new T.ShadowMaterial({ opacity: 0.14 }),
      s.scene,
      0,
      -0.173,
      0,
    )
    floor.castShadow = false
    floor.rotation.x = -Math.PI / 2
    for (const [i, make] of [garden, cinema, vinyl, court].entries()) {
      const obj = s.group()
      make(s, obj)
      s.batch(obj)
      const [yaw, el] = [
        [-0.463, 0.425],
        [0.44, 0.442],
        [-0.29, 0.796],
        [0.57, 0.453],
      ][i]
      const bounds = new T.Box3().setFromObject(obj, true)
      const center = bounds.getCenter(v3())
      fitCamera(camera, center, yaw, el, 20)
      // Fit projected meshes in the frame, including raised signage and musical notes.
      let low = Infinity,
        high = -Infinity,
        l = Infinity,
        r = -Infinity
      obj.updateMatrixWorld()
      const v = v3(),
        m = new T.Matrix4(),
        m1 = new T.Matrix4()
      obj.traverse((o) => {
        if (!o.isMesh) return
        const attr = o.geometry.attributes.position
        for (let i = 0; i < (o.count || 1); i++) {
          if (o.isInstancedMesh) {
            o.getMatrixAt(i, m1)
            m.multiplyMatrices(o.matrixWorld, m1)
          } else m.copy(o.matrixWorld)
          m.premultiply(camera.matrixWorldInverse)
          for (let j = 0; j < attr.count; j++) {
            v.fromBufferAttribute(attr, j).applyMatrix4(m)
            low = Math.min(low, v.y)
            high = Math.max(high, v.y)
            l = Math.min(l, v.x)
            r = Math.max(r, v.x)
          }
        }
      })
      const h = Math.max(high - low, ((r - l) * height) / width) * 0.548,
        w = (h * width) / height,
        cy = (low + high) / 2 - h * 0.008,
        cx = (l + r) / 2
      Object.assign(camera, { top: cy + h, bottom: cy - h, left: cx - w, right: cx + w })
      camera.updateProjectionMatrix()
      const c = paper(width, height)
      if (s.frame(camera, c, width, height)) cache.set(i, c.canvas)
      obj.visible = false
    }
  } finally {
    s.dispose()
    env.dispose()
    s.renderer.forceContextLoss()
  }
}
export function council(canvas, i, custom, color) {
  if (custom) {
    const c = prepare(canvas, 240, 120, 2)
    c.translate(120, 62)
    c.shadowColor = '#1429472a'
    c.shadowBlur = 14
    c.shadowOffsetY = 7
    for (const a of [-1, 1, 0]) {
      c.save()
      c.translate(a * 41, Math.abs(a) * 6 - 3)
      c.rotate(a * 0.24)
      c.fillStyle = a ? '#fffef3' : color
      c.beginPath()
      c.roundRect(-43, -46, 86, 92, 10)
      c.fill()
      c.shadowColor = 'transparent'
      c.fillStyle = a ? color : '#fffef6'
      c.font = 'bold 58px sans-serif'
      c.textAlign = 'center'
      c.fillText('ABCD'[i], 0, 21)
      c.restore()
    }
    return true
  }
  if (!tried) {
    tried = true
    try {
      renderAll()
    } catch (e) {
      console.warn(e.message)
    }
  }
  if (cache.has(i)) {
    const c = prepare(canvas, 330, 166, 2)
    c.drawImage(cache.get(i), 0, 0, 330, 166)
    return true
  }
  return false
}
