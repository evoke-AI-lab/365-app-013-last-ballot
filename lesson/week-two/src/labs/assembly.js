import {
  phase,
  graphic,
  panelInfo,
  setupBoard,
  introduction,
  debateResults,
  meetingPage,
} from './canopy-debate.js'
import { paperEntry } from './paper-entry.js'
// icons: CircleDollarSign WalletCards Coins Milestone TicketCheck Scale Rows3 ArrowLeftRight ChevronRight Dices MessagesSquare BadgeCheck FolderInput
import { $, $$, say, png, reduce, download, files } from '../ui.js'
import { mount, ic, fire, txt, chip, panel, range, dataFile, unpack, readFile, loadImg, lim } from './room.js'
import { keys, menu, rank, roundCSV, fault } from '../engines/ballots.js'
import {
  canopyMeeting,
  secondMeeting,
  newRound,
  plans,
  recipe,
  validRound,
  okText,
  ballotBox,
  ballotValid,
  collect,
  groupCount,
  compare,
  outcomes,
  measure,
  proposals,
  keyId,
  title,
  price,
} from '../engines/budget.js'
import { resolution, proposalsPage, tickets } from './assembly-print.js'
import sheetArt from '../../art/proposals.webp'
const caseType = 'dd365-meeting-4',
  ballotType = 'dd365-preference-4'
const number = (k) => keyId(k) + 1
const palette = (k) => plans[keyId(k)]
const color = (k) =>
  '--va:' +
  palette(k).color +
  ';--vp:' +
  palette(k).pale +
  ';--vx:' +
  (keyId(k) % 2) * 100 +
  '%;--vy:' +
  Math.floor(keyId(k) / 2) * 100 +
  '%'
const tag = (k) => `<i class="vKey" style="${color(k)}">${k}</i>`
const caps = (s) => [...s].map(tag).join('') || '白票'
const token = () =>
  [...crypto.getRandomValues(new Uint8Array(12))].map((i) => i.toString(16).padStart(2, '0')).join('')
function mix(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
}
const intro = [
  [
    '先決定規則',
    '展示四個提案，分組為不同同學爭取資源。投票前先說明規則，避免看到結果才選對自己有利的方法。所有金額均為課堂假設。',
  ],
  [
    '收集一班的選票',
    '「全班投票」可讓學生在同一部裝置輪流排列，也可下載紙本選票後整批輸入。其他裝置可讀取提案檔、自行下載回票，由教師一次匯入。相同檔案只收一次，不會核實投票者身分。只宜作課堂演練。',
  ],
  [
    '同一批選票有幾個答案？',
    '先用 24 票示例猜測首選最多的一項，再揭曉三種決定方法。選擇其中一張結果卡便可查證。若學生認為逐對比較最公平，可改試 12 票循環示例。',
  ],
  [
    '加入真實取捨',
    '最多支持兩項，亦要符合模擬預算。先照顧最多人的首兩個志願，再嘗試以較低成本達到相同結果。也可優先考慮首選。記下取捨及未被照顧的需要。',
  ],
  [
    '從 010 到 013',
    '在操場的冬夏挑戰中驗證估計，再送到 013。提案 A 是送出時的配置。第一次只看兩天總數，點票後揭曉站位。請同一班用相同規則再投一次。兩次都可用紙本、輪流投票或分組回票。先前的票不會加入第二次。數字只用於教學。',
  ],
  [
    '資料及界限',
    '白票和重複排序不計入有效票。兩項均未填的票在該次對決中不表態。末位同票時不隨意淘汰。「逐票追蹤」可追查每張票的去向。本頁沒有伺服器、帳戶或正式選舉保障，工作檔包含選票。',
  ],
]
export function openAssembly() {
  mount({ name: '校園提案會', lab: '逐票追蹤', icon: 'Vote', notes: intro }, (api) => {
    const special =
      Boolean(process.env.NEXT_PUBLIC_BASE_PATH) && location.hash.startsWith('#shade-')
    const incoming = special && canopyMeeting(location.hash.slice(7))
    if (special && !incoming) say('無法讀取遮蔭方案，已返回班會示例。')
    let o = incoming || newRound(),
      page = incoming ? 'classroom' : 'floor',
      order = '',
      saved = null,
      sent = null,
      stamp = '',
      art,
      guess = '',
      beforeLab = null
    const ready = loadImg(sheetArt).then((i) => (art = i))
    const list = () => keys(o.v.n),
      count = () => o.v.orders.length,
      real = () => o.source === 'class' || o.source === 'legacy'
    api.host.style.setProperty('--proposals', "url('" + sheetArt + "')")
    const face = (k) =>
      o.shade && k
        ? graphic(o, keyId(k), page === 'results')
        : k && title(o, k) === palette(k).title
          ? `<span class="vScene" style="${color(k)}"></span>`
          : `<span class="vScene vCustom" style="${k ? color(k) : ''}">${k || '？'}</span>`
    const h = (text, desc, side = '', meta = '校園提案會') =>
      `<div class="rTopline"><div><div class="rMeta">${ic('Vote', 16)} ${txt(meta)}</div><h2>${txt(text)}</h2><p>${txt(desc)}</p></div>${side}</div>`
    const titleK = (k) => txt(title(o, k))
    const amount = (k) => (o.shade ? '兩座篷' : price(o.costs[keyId(k)]))
    const caption = () =>
      o.shade
        ? phase(o)
        : { demo: '模擬班別', class: '班會試投', cycle: '循環示例', legacy: '點票實驗' }[o.source]
    function go(v, top = true) {
      page = v
      render()
      if (top) window.scrollTo(0, 0)
    }
    function render() {
      api.main.classList.toggle('passingBallot', ['queue', 'curtain'].includes(page))
      api.host.innerHTML = { floor, queue: floor, curtain, results, fund, classroom, collector: floor }[
        page
      ]()
      const method = $('#canRule', api.host)
      if (method)
        method.onchange = () => {
          if (!method.disabled) o.shade.rule = +method.value
        }
      if (page === 'fund' || (page === 'results' && o.shade && $('#vReason', api.host))) {
        const text = $('#vReason')
        text.oninput = () => (o.reason = text.value.replace(/[\p{Cc}<>]/gu, ''))
      }
    }
    function display(k, compact = false) {
      const i = keyId(k),
        p = plans[i],
        pos = order.indexOf(k)
      const stock = p.title === title(o, k) && p.benefit === o.details[i]
      return `<article class="vCampaign ${o.shade ? 'canCampaign' : ''}" style="${color(k)}">
 <button class="vRank" data-do="vrank:${k}" aria-pressed="${pos >= 0}" aria-label="${k} ${titleK(k)}${pos < 0 ? '，加入志願' : '，第 ' + (pos + 1) + ' 志願，按下移除'}">
 ${face(k)}<span class="vLetter">${k}</span><span class="vPick">${pos >= 0 ? '第 ' + (pos + 1) + ' 志願' : ic('Plus', 21)}</span>
 <span class="vCopy"><span class="vCap"><b>${titleK(k)}</b><small>${amount(k)}</small></span><span class="vBenefit">${txt(o.details[i])}</span></span></button>
 <button class="vRead" data-do="vread:${k}">${ic('MessagesSquare', 16)} ${o.shade ? '放大比較' : stock ? p.tag : '想一想'} ${ic('ChevronRight', 16)}</button></article>`
    }
    function strip() {
      const selected = [...order].map(
        (k, i) =>
          `<button class="vChoice" data-do="vrank:${k}" style="${color(k)}" aria-label="移除第 ${i + 1} 志願 ${titleK(k)}"><i>${i + 1}</i><b>${k}</b><small>${titleK(k)}</small>${ic('X', 13)}</button>`,
      )
      return `<div class="vTicket"><div class="vSort">${[
        ...selected,
        ...list()
          .slice(order.length)
          .map((_, j) => `<span>${order.length + j + 1}</span>`),
      ].join('')}</div>
 ${order ? fire('vclear', '重排', 'RotateCcw', 'rLink') : ''}
 ${page === 'floor' ? (order ? fire('vsample', '加入試算', 'Plus', 'rMain rBig') : fire('vshow', '揭曉 ' + count() + ' 票', 'ArrowRight', 'rMain rBig')) : fire('vsubmit', order ? '確認選擇' : '投白票', 'Vote', 'rMain rBig')}</div>`
    }
    function floor() {
      const sim = page === 'floor',
        file = page === 'collector'
      return (
        h(
          o.shade
            ? phase(o)
            : sim
              ? '如果只能選一項，你會怎樣排列？'
              : file
                ? '把你的排序交給老師'
                : '請按喜好排列志願',
          o.shade
            ? '請按喜好排列配置，可只選部分。' +
                (o.shade.round === 1 ? '圓點只代表總數。' : '左、中、右分別是 A、B、C 區。')
            : sim
              ? '先點選最喜歡的提案。可只選部分，也可以直接看示例結果。'
              : '先選最喜歡的提案。再次點按可移除。可只選部分。',
          sim
            ? fire('vhost', '全班投票', 'UsersRound', 'rBig')
            : fire(file ? 'vhome' : 'vbox', file ? '取消' : '交還教師', 'ArrowLeft', 'rSm'),
          sim
            ? caption() + '　／　' + count() + ' 票'
            : file
              ? '個人回票　／　不記名'
              : '輪流投票　／　已收 ' + count() + ' 票',
        ) +
        `<div class="vGrid cols${o.v.n}">${list()
          .map((k) => display(k))
          .join(
            '',
          )}</div>${strip()}${sim ? `<div class="vBelow"><span>${ic('Coins', 18)}模擬預算　<b>${price(o.budget)}</b>　<span>第二回合最多可選兩項</span></span><div>${order ? fire('vshow', '只看示例', 'Eye', 'rLink') : ''}${fire('vnewSim', '其他示例', 'Shuffle', 'rLink')}</div></div>` : `<div class="vBelow"><span>${ic('EyeOff', 17)}課堂模擬，無須填寫姓名。${file ? '下載後由你自行交回。' : '請勿將投票畫面投影。'}</span></div>`}`
      )
    }
    function read(k, just = false) {
      const i = keyId(k),
        p = plans[i],
        stock = p.title === title(o, k) && p.benefit === o.details[i]
      const d = panel(
        k + '　' + title(o, k),
        `<div class="vBigImage">${face(k)}</div>
 ${
   o.shade
     ? panelInfo(o, i, page === 'results')
     : `<div class="rProse"><section><h3>${amount(k)}　／　${price(o.budget)} 預算</h3><p>${txt(o.details[i])}</p></section>
 <aside>${stock ? p.issue : '哪些同學會受惠？哪些需要仍未獲照顧？'}</aside></div>`
 }`,
        just
          ? ''
          : fire(
              'vrank:' + k,
              order.includes(k) ? '移除這個志願' : '列作第 ' + (order.length + 1) + ' 志願',
              'Check',
              'rMain',
            ),
        'assemblyPanel',
      )
      d.style.setProperty('--proposals', "url('" + sheetArt + "')")
    }
    function results() {
      const a = outcomes(o),
        pub = compare(o),
        first = pub.e.rounds[0],
        n = first.active
      if (o.shade) {
        const title = o.shade.round === 1 ? '揭曉兩天的分區結果' : '知道分區後，選擇有改變嗎？'
        return (
          h(
            title,
            `共 ${count()} 張選票，${n} 張有效、${first.count.blank} 張白票、${first.count.invalid} 張無效。`,
            fire('vback', '返回提案', 'ArrowLeft'),
            caption() + '　／　點票結果',
          ) + debateResults(o)
        )
      }
      const same = new Set(a.map((v) => v.key).filter(Boolean)).size
      const name = !n
        ? '沒有有效票'
        : same === 3
          ? '同一班，三個不同的結果。'
          : same > 1
            ? '點票方法改變了結果。'
            : a.every((v) => v.key)
              ? '三種方法得出相同結果。'
              : '一定能選出一個贏家嗎？'
      return (
        h(
          name,
          `${count()} 張選票中有 ${n} 張有效、${first.count.blank} 張白票及 ${first.count.invalid} 張無效票。點按結果查看計算。`,
          fire('vback', '返回提案', 'ArrowLeft'),
          caption() + '　／　點票結果',
        ) +
        `<section class="vWinRow">${a
          .map(
            (
              { name, key, amount, text },
              i,
            ) => `<button class="vWin" data-do="vdetail:${i}" style="--di:${i};${key ? color(key) : '--va:#525477;--vp:#e5e6f9'}">
 <span class="vMethod"><i>0${i + 1}</i>${name}${ic('ArrowUpRight', 19)}</span>${face(key)}
 <span class="vWinTitle">${key ? tag(key) : ''}${titleK(key)}<small>${amount}</small></span><span class="vRule">${txt(text)}</span></button>`,
          )
          .join('')}</section>
 <div class="vAudit rCard"><div><h3>${n ? '如果可以同時支持兩項呢？' : '重新檢視選票'}</h3><p class="rDesc">${n ? '在 ' + price(o.budget) + ' 以內，盡量讓每位同學的首兩個志願至少有一個入選。' : '可查看白票及無效票的分別，或返回試投。'}</p></div><div class="rButtons">${fire('vledger', '核對排序', 'Rows3') + fire('vtrace', '逐票追蹤', 'Vote') + (n ? fire('vfund', '分配預算', 'WalletCards', 'rMain rBig') : '')}</div></div>
 <div class="vBelow"><span>${guess ? '已加入你的試算票　' + rank(guess) : '不同規則反映不同取捨。請在正式試投前選定規則。'}</span>${!real() ? fire('vnewSim', '另一次模擬', 'Shuffle', 'rLink') : fire('vposter', '決議紀錄', 'Image', 'rLink')}</div>`
      )
    }
    function detail(i) {
      const { e, pairs, best, loop, valid } = compare(o)
      const round = (
        r,
        num,
      ) => `<section class="vRound"><h3>${i ? '第 ' + (num + 1) + ' 輪　／　過半需要 ' + r.need + ' 票' : '各項首選票數'}</h3>
 ${r.live.map((k) => `<div class="vBar" style="${color(k)}">${tag(k)}<b>${titleK(k)}</b><span><i style="width:${(100 * r.count[k]) / Math.max(1, r.active)}%"></i></span><strong>${r.count[k]}</strong></div>`).join('')}
 <p class="rDesc">${i ? (r.drop ? '淘汰 ' + titleK(r.drop) + '，按下一志願轉票。' : txt(r.reason) || (r.winner ? titleK(r.winner) + ' 過半。' : '')) + ' 已用盡 ' + r.count.out + ' 票。' : '只看每張有效票的第一志願。'}</p></section>`
      const rows =
        i < 2
          ? (i ? e.rounds : [e.rounds[0]]).map(round).join('')
          : `<p class="rDesc">每張有效票只比較兩項的先後。只填一項，該項優先。兩項都未填，在這一場不表態。點選一場可逐組查票。</p>
 <div class="vDuelGrid">${pairs
   .map(
     ({ a, b, l, r, skip, winner }, j) => `<button data-do="vduel:${j}" class="vDuel">
 <span>${tag(a)} ${titleK(a)} <b>${l}　∶　${r}</b> ${titleK(b)} ${tag(b)}</span><span><i style="flex:${l};background:${palette(a).color}"></i><i style="flex:${skip};background:#c4c5cf"></i><i style="flex:${r};background:${palette(b).color}"></i></span>
 <small>${winner ? titleK(winner) + ' 勝' : '平手'} · ${skip} 票不表態</small></button>`,
   )
   .join('')}</div>
 <div class="vNotice">${best ? titleK(best) + ' 在每一場對決均勝出。' : loop ? loop.map(title.bind(null, o)).map(txt).join(' 勝 ') + '，形成循環。' : '沒有單一提案勝出所有對決。'}</div>`
      panel(
        outcomes(o)[i].name,
        rows,
        i === 1 ? fire('vtrace', '查看轉票動畫', 'Vote', 'rMain') : fire('vledger', '核對所有排序', 'Rows3'),
        'assemblyPanel',
      )
    }
    function ledger(i) {
      const { valid, pairs } = compare(o),
        pair = pairs[i]
      const bills = pair ? groupCount(valid) : groupCount(o.v.orders)
      const info = pair ? '只看 ' + pair.a + ' 和 ' + pair.b + ' 的先後' : '合併相同排序，不顯示投票先後。'
      panel(
        pair ? '對決查票' : '核對排序',
        `<div class="rProse"><p>${info}</p><div class="vRows">${bills
          .map(([q, n]) => {
            const choice = pair && [...q].find((c) => c === pair.a || c === pair.b)
            return `<div><span>${caps(q)}</span>${pair ? (choice ? tag(choice) + ' 優先' : '不表態') : q && fault(q, o.v.n) ? '<em>無效</em>' : ''}<b>× ${n}</b></div>`
          })
          .join('')}</div></div>`,
        pair ? fire('vdetail:2', '其他對決', 'ArrowLeft') : fire('vcsv', '下載點票表', 'FileDown'),
        'assemblyPanel',
      )
    }

    function fund() {
      const m = measure(o),
        a = m.left < 0,
        per = Math.min(100, (m.spend / o.budget) * 100)
      const cells = [...m.cells].sort((x, y) => (x || 3) - (y || 3))
      return (
        h(
          '有限的資源，可以照顧多少人？',
          '自由組合一至兩項提案。每張有效票只計一次，先計首選，再計次選。',
          fire('vshow', '三種結果', 'ArrowLeft'),
          caption() + '　／　預算會議',
        ) +
        `<div class="vBudget">
 <div class="vPlan">${list()
   .map(
     (k) =>
       `<button class="vBuy" data-do="vbuy:${k}" style="${color(k)}" aria-pressed="${o.selected.includes(k)}">${face(k)}<span class="vLetter">${k}</span><span class="vPick">${ic(o.selected.includes(k) ? 'Check' : 'Plus', 20)}</span><span class="vCap"><b>${titleK(k)}</b><small>${amount(k)}</small></span></button>`,
   )
   .join('')}</div>
 <div class="rCard vAccount"><div class="rBetween"><b>已用 ${price(m.spend)}</b>${fire('vlimit', '預算 ' + price(o.budget), 'Pencil', 'rSm')}</div>
 <div class="vAmount ${a ? 'vOver' : ''}"><i style="width:${per}%"></i></div>
 <strong class="${a ? 'vOver' : ''}">${a ? '超出預算 ' + price(-m.left) : '尚餘 ' + price(m.left)}</strong>
 <div class="vServed"><b>${m.served}</b><span>／ ${m.total} 人<br>符合首兩個志願</span></div>
 <div class="vSeats" aria-hidden="true">${cells.map((v, i) => `<i class="seat${v}" style="--di:${Math.min(24, i)}">${v || '–'}</i>`).join('')}</div>
 <div class="vLegend">${['首選 ' + m.first, '次選 ' + m.second, '未配對 ' + m.miss].map((text, i) => `<span><i class="seat${[1, 2, 0][i]}"></i>${text}</span>`).join('')}</div>
 <div class="rButtons">${fire('vmissed', '未配對的票', 'Eye', 'rSm') + fire('voptions', '比較所有組合', 'Scale', 'rSm')}</div>
 </div></div>
 <div class="vClosing rCard"><label for="vReason">我們的決定<small>誰未能受惠？如何改善？</small></label><textarea class="rField" rows="2" id="vReason" maxlength="180" placeholder="我們選擇……，因為……。為了照顧……，可以……。">${txt(o.reason)}</textarea>${fire('vposter', '決議紀錄', 'Image', 'rMain', !o.selected || a ? 'disabled' : '')}</div>`
      )
    }
    function missed() {
      const m = measure(o),
        left = compare(o).valid.filter((_, i) => !m.cells[i])
      panel(
        '哪些意願未被照顧？',
        `<div class="rProse"><p>只查看每張選票最前面的兩項。沒有填寫的志願不作推斷。</p><div class="vRows">${
          groupCount(left)
            .map(([s, n]) => `<div><span>${caps(s.slice(0, 2))}</span><b>× ${n}</b></div>`)
            .join('') || '每一張有效票的首兩個志願中，都有最少一項入選。'
        }</div><aside>即使全班都獲配對，有多少人得到了首選？還有甚麼需要無法從選票中看出來？</aside></div>`,
        '',
        'assemblyPanel',
      )
    }
    function alternatives() {
      const all = proposals(o)
      panel(
        '預算內的選擇',
        `<p class="rDesc">先按配對人數，再按首選人數排列。點選一行試用。金額較高不一定能照顧更多人的意願。</p><div class="vAlternatives"><div><span>組合</span><span>金額</span><span>配對</span><span>首選</span></div>${all.map((r) => `<button data-do="vtry:${r.selected}"><span>${caps(r.selected)}</span><b>${price(r.spend)}</b><b>${r.served}</b><b>${r.first}</b></button>`).join('') || '<p>目前預算不足以支持任何一項。</p>'}</div>`,
        fire('vlimit', '調整模擬預算', 'Coins'),
        'assemblyPanel',
      )
    }
    function budget() {
      panel(
        '改變預算再試一次',
        `<div class="rProse"><p>香港元，限 1 至 999,999 的整數。只改變模擬預算，保留原有排序。</p><input class="rField" id="vLimit" aria-label="模擬預算" type="number" min="1" max="999999" value="${o.budget}"><p>${real() ? '這會成為本次預算會議的假設，不會影響收票時的原始預算。' : '試把 12,000 元改為 10,500 元。'}</p><p class="vErr"></p></div>`,
        fire('vapplyLimit', '套用', 'Check', 'rMain'),
        'assemblyPanel',
      )
    }
    function classroom() {
      return (
        h(
          o.shade ? '操場上的兩座篷，誰能受惠？' : '全班投票',
          o.shade ? introduction(o) : '請先說明點票規則，再開始收票。收票期間不顯示排名。',
          fire('vhome', '返回示例', 'ArrowLeft'),
          o.shade ? '010 × 013　／　全班投票' : '班會試投　／　教師',
        ) +
        `<div class="vRoom"><div class="rCard vSet">
 ${
   o.shade
     ? setupBoard(o)
     : `<div class="rBetween"><h3>本次提案</h3>${fire('vsetup', '設定新一局', 'Settings2', 'rSm')}</div>
 ${list()
   .map(
     (k) =>
       `<button class="vMini" data-do="vabout:${k}">${face(k)}${tag(k)}<b>${titleK(k)}</b><small>${amount(k)}</small></button>`,
   )
   .join('')}
 <div class="rBetween"><b>模擬預算　${price(o.budget)}</b>${fire('vpaper', '提案圖及選票', 'Printer', 'rSm')}</div>`
 }
 </div><div class="rCard vCollect"><div class="vBigN"><b>${count()}</b><span>／ 60<br>已收選票</span></div>
 ${fire('vpass', '在本機輪流投票', 'UsersRound', 'rMain rBig', count() >= 60 ? 'disabled' : '')}
 <div class="rGroup">${fire('vbatch', '輸入紙本票', 'Keyboard', '', count() >= 60 ? 'disabled' : '') + fire('vdist', '分組回票', 'FolderInput')}</div>
 <div class="rGroup">${fire('vsave', '儲存本局', 'Save') + fire('vcount', '結束並點票', 'Vote', '', !count() ? 'disabled' : '')}</div>
 <p class="rFoot">${ic('EyeOff', 17)}只作課堂模擬。無須輸入姓名，工作檔含排序資料。重新整理前請自行儲存。</p>
 </div></div>`
      )
    }
    function curtain() {
      return `<div class="vCurtain rCard"><span class="vSealed">${ic('TicketCheck', 58)}</span><h2>已收第 ${count()} 張選票</h2><p>選擇已隱藏。請交給下一位同學。</p>${count() < 60 ? fire('vpass', '下一位同學', 'ArrowRight', 'rMain rBig') : '已達本局上限。'}${fire('vbox', '交還教師', 'UserRound', 'rLink')}</div>`
    }
    function setup() {
      const d = panel(
        '設定一場新投票',
        `<p class="rDesc">可沿用示例，亦可填寫自己的提案。新一局會另開票箱。本機只保留一局，請先儲存需要的資料。</p>
 <div class="vSetupHead"><label>提案數目<select id="vSize" class="rField" aria-label="提案數目"><option value="4">四項</option><option value="3">三項</option></select></label><label>模擬預算（港元）<input id="vMoney" class="rField" type="number" min="1" max="999999" value="${o.budget}"></label></div>
 <div class="vSetup">${plans.map((p, i) => `<div class="vFields">${tag('ABCD'[i])}<input class="vLabel rField" aria-label="提案 ${i + 1}" maxlength="6" value="${txt(o.v.titles[i] || p.title)}"><input class="vCost rField" type="number" aria-label="金額 ${i + 1}" min="1" max="999999" value="${o.costs[i] || p.cost}"><input class="vBrief rField" maxlength="58" aria-label="簡介 ${i + 1}" value="${txt(o.details[i] ?? p.benefit)}"></div>`).join('')}</div>
 <small>名稱須不同，最多六字。請填寫港元整數及簡介。自訂提案會用字母代替插圖。</small><p class="vErr" role="status"></p>`,
        fire('vsave', '儲存原有票箱', 'Save', 'rSm') +
          fire('vfresh', count() ? '重設並開始' : '建立票箱', 'Vote', 'rMain'),
        'assemblyPanel',
      )
      const size = $('#vSize', d)
      size.onchange = () => ($$('.vFields', d)[3].hidden = size.value === '3')
      size.value = o.v.n
      size.onchange()
      $$('.vLabel', d).forEach(
        (e, i) =>
          (e.onchange = () => {
            const z = $$('.vBrief', d)[i]
            if (e.value !== plans[i].title && z.value === plans[i].benefit) z.value = ''
          }),
      )
    }
    function loadSetup(d) {
      const n = +$('#vSize').value,
        pick = (sel) =>
          $$(sel, d)
            .slice(0, n)
            .map((z) => z.value.trim())
      const fresh = newRound('class')
      fresh.v.n = n
      fresh.v.titles = pick('.vLabel')
      fresh.costs = pick('.vCost').map(Number)
      fresh.budget = +$('#vMoney').value
      fresh.details = pick('.vBrief')
      if (
        !validRound(fresh) ||
        fresh.v.titles.some((t) => !okText(t, 6, false)) ||
        new Set(fresh.v.titles).size !== n ||
        fresh.details.some((d) => !d)
      ) {
        $('.vErr', d).textContent =
          '請填寫不同的提案名稱和內容，金額及預算須為 1 至 999,999 的整數。請勿使用尖括號。'
        return
      }
      if (count() && $('#vStartCheck', d) === null) {
        $('.vErr', d).innerHTML =
          `<label><input type="checkbox" id="vStartCheck"> 確認另開票箱，並移除已收集的 ${count()} 票。</label>`
        $('.vErr', d).scrollIntoView({ block: 'nearest' })
        return
      }
      if ($('#vStartCheck', d) && !$('#vStartCheck', d).checked) return
      d.close()
      o = fresh
      o.boxId = token()
      guess = order = ''
      go('classroom')
    }
    function batch() {
      const box = o
      paperEntry(
        list()
          .map((k) => tag(k) + ' ' + titleK(k))
          .join(' '),
        o.v.n,
        60 - count(),
        (orders) => {
          if (box !== o || !orders.length || count() + orders.length > 60) return
          o.v.orders.push(...orders)
          mix(o.v.orders)
          render()
          say('已加入 ' + orders.length + ' 張選票。')
        },
      )
    }
    function handIn() {
      if (page === 'collector') {
        if (!stamp) stamp = token()
        const data = { receipt: stamp, recipe: recipe(o), order }
        dataFile(ballotType, data, 'DD365-013-回票-' + stamp.slice(-6))
        say('回票已下載。請自行交給教師。')
        return
      }
      if (count() >= 60) return
      o.v.orders.push(order)
      mix(o.v.orders)
      order = ''
      go('curtain')
    }

    function distribution() {
      ensureID()
      panel(
        '分組回票',
        `<div class="rProse">
 <section><h3>1　教師派發提案</h3><p>把提案檔和本網頁交給各組。每局有獨立代碼，提案檔不包含已收的票。</p>${fire('vissue', '下載本局提案檔', 'Download')}</section>
 <section><h3>2　學生排列</h3><p>學生開啟網頁，在「作品」選「開啟教師提案檔」。完成排序後下載回票檔，透過校內方式交回。每次開啟提案檔可交一票。</p></section>
 <section><h3>3　教師收集</h3><p>可同時選取多份回票。重複檔案、其他局和格式錯誤的票會略過。請教師核對應收數目。</p>${fire('vpool', '匯入回票', 'FolderInput', 'rMain')}</section>
 <aside>課堂模擬。只會核對檔案和票箱代碼，不會核實身分，也無法防止重新開啟提案再投票。請勿用於正式選舉。</aside><output id="vImport" role="status"></output></div>`,
        '',
        'assemblyPanel',
      )
    }
    function merge(d) {
      const el = document.createElement('input')
      el.type = 'file'
      el.accept = '.json,application/json'
      el.multiple = true
      const forRound = o
      el.onchange = async () => {
        const list = [...el.files]
        if (!list.length || !d.open) return
        if (list.length > 150) {
          $('#vImport', d).textContent = '每次最多匯入 150 份檔案。'
          return
        }
        const rows = await Promise.all(
          list.map((f) => unpack(f, ballotType, (x) => ballotValid(x, forRound), 12000).catch(() => null)),
        )
        if (!d.open || o !== forRound) return
        const { t, accepted, duplicate, invalid, over } = collect(o, rows)
        mix(t.v.orders)
        o = t
        render()
        $('#vImport', d).textContent =
          `已收 ${accepted} 票，重複 ${duplicate}，其他局或格式錯誤 ${invalid}，超出上限 ${over}。共 ${count()} 票。`
        $('#vImport', d).scrollIntoView({ block: 'nearest' })
      }
      el.click()
    }
    function ensureID() {
      o.boxId ||= token()
    }
    const restoreBudget = () => {
      if (o.originalBudget) {
        o.budget = o.originalBudget
        delete o.originalBudget
      }
    }
    function newDemo(source) {
      if (o.source === 'class' || (o.source === 'legacy' && !saved)) saved = o
      o = newRound(source)
      order = guess = ''
      go('floor')
    }
    function host() {
      if (!real() || (o.source === 'legacy' && saved)) o = saved || newRound('class')
      saved = null
      order = guess = ''
      restoreBudget()
      ensureID()
      go('classroom')
    }
    function back() {
      if (real()) host()
      else {
        if (guess) o.v.orders.pop()
        order = guess
        guess = ''
        restoreBudget()
        o.selected = ''
        o.reason = ''
        go('floor')
      }
    }
    function setupSample() {
      panel(
        '選擇示例',
        `<div class="rStack">${fire('vswitch:demo', '24 票　同一班的三個答案', 'Scale') + fire('vswitch:cycle', '12 票　甲勝乙，乙勝丙，丙又勝甲？', 'Repeat') + fire('vhost', saved ? '回到已保存的班會' : '用自己班的提案和選票', 'UsersRound')}</div>`,
      )
    }
    function submit(k, b, d) {
      panel(
        order ? '交出這張選票？' : '確認投白票？',
        `<div class="rProse"><div class="vFinalOrder">${order ? [...order].map((k) => `<b>${tag(k)} ${titleK(k)}</b>`).join(ic('ArrowRight', 14)) : '沒有填寫任何志願。白票不會計入有效票。'}</div>
 <p>${page === 'collector' ? '同一次開啟只會產生一個回票代碼。如重複下載，請只交最後一份。' : '送出後便會隱藏這張選票，下一位同學看不到你的排序。'}</p></div>`,
        fire('@close', '再想一想', 'ArrowLeft') +
          fire('vcast', page === 'collector' ? '下載回票檔' : '投入票箱', 'Vote', 'rMain'),
        'assemblyPanel',
      )
    }
    function exportWork() {
      ensureID()
      dataFile(caseType, o, 'DD365-013-班會-' + o.boxId.slice(-6))
    }
    function useClass(next) {
      o = next
      order = guess = ''
      saved = null
      if (!real()) o.source = 'legacy'
      ensureID()
      go(count() ? 'results' : 'classroom')
    }
    function upload() {
      readFile(caseType, validRound, (x) => {
        if ((real() && count()) || saved?.v.orders.length) {
          sent = x
          panel(
            '開啟另一局？',
            '<p>目前的票箱會被取代。請先儲存需要的資料。</p>',
            fire('@close', '取消') + fire('vreplace', '開啟工作檔', 'Check', 'rMain'),
          )
          return
        }
        useClass(x)
      })
    }
    function personal() {
      readFile(
        'dd365-classroom-4',
        (p) => validRound(p) && !!p.boxId && p.source === 'class' && !p.v.orders.length && !p.receipts.length,
        (x) => {
          sent = { o, page, order, guess }
          o = x
          order = guess = stamp = ''
          go('collector')
        },
      )
    }
    function returnHome() {
      if (page === 'collector' && sent) {
        o = sent.o
        order = sent.order
        guess = sent.guess
        const view = sent.page
        sent = null
        go(view)
      } else newDemo('demo')
    }
    function issue() {
      ensureID()
      if (o.shade) {
        o.shade.locked = true
        render()
      }
      dataFile('dd365-classroom-4', ballotBox(o), 'DD365-013-提案-' + o.boxId.slice(-6))
    }
    function saveSheet() {
      if (o.shade && page === 'classroom') {
        o.shade.locked = true
        render()
      }
      png(o.shade ? 'DD365-013-紙本選票-' + o.shade.round : 'DD365-013-紙本選票', tickets(o))
    }
    async function proposalArt() {
      await ready
      if (o.shade && page === 'classroom') {
        o.shade.locked = true
        render()
      }
      png(
        o.shade ? 'DD365-013-遮蔭提案-' + o.shade.round : 'DD365-013-校園提案',
        o.shade ? meetingPage(o) : proposalsPage(o, art),
      )
    }
    function csv() {
      download('DD365-013-點票表.csv', roundCSV(compare(o).e), 'text/csv')
    }
    async function poster() {
      if (measure(o).left < 0) {
        say('請先選擇符合預算的組合。')
        return
      }
      await ready
      const can = o.shade ? meetingPage(o, true) : resolution(o, art)
      const d = panel(
        '班會決議紀錄',
        '<div id="vPrint"></div>',
        fire('vprint', '下載圖像', 'Download', 'rMain'),
        'assemblyPanel',
      )
      $('#vPrint', d).append(can)
    }
    function paper() {
      panel(
        '課堂印刷',
        `<div class="rProse">${fire('vplans', '課堂展示用的提案圖', 'Image') + fire('vslips', '一頁十張選票', 'Printer')}<p>下載 PNG 後可按 A4 直向比例列印。沿虛線剪開選票，毋須填寫姓名。</p></div>`,
      )
    }
    function exports() {
      if (page === 'collector') return [['我的回票', '核對排序後下載', 'TicketCheck', submit]]
      return [
        ['開啟教師提案檔', '學生個別排序並下載回票', 'Vote', personal],
        ['校園提案圖', o.shade ? 'A4 比例 · ' + phase(o) : 'A4 比例 · 各項提案及預算', 'Image', proposalArt],
        ['紙本選票', 'A4 比例 · 一頁十張', 'Printer', saveSheet],
        count() &&
          (!o.shade || page === 'results') && [
            '班會決議圖',
            o.shade ? 'PNG · 分區數據、點票及決議' : 'PNG · 三種規則、組合及理由',
            'Scale',
            poster,
          ],
        ['儲存本局', 'JSON · 包含排序及提案', 'Save', exportWork],
        ['開啟班會工作檔', '載入已儲存的提案和選票', 'FolderOpen', upload],
        count() && ['下載點票表', 'CSV · 所有選票和轉票結果', 'FileDown', csv],
      ]
    }
    const actions = {
      vrank(k, b, d) {
        d?.close()
        order = order.includes(k) ? order.replace(k, '') : order + k
        render()
        $('[data-do="vrank:' + k + '"]', api.host)?.focus({ preventScroll: true })
      },
      vread: (k) => read(k, false),
      vabout: (k) => read(k, true),
      vclear() {
        order = ''
        render()
      },
      vshow() {
        go('results')
      },
      vsample() {
        if (!guess && order) {
          guess = order
          o.v.orders.push(order)
          order = ''
        }
        go('results')
      },
      vback: back,
      vhome: returnHome,
      vbox: host,
      vhost(k, b, d) {
        d?.close()
        host()
      },
      vnewSim: setupSample,
      vswitch(k, b, d) {
        d.close()
        newDemo(k)
      },
      vdetail(k, b, d) {
        d?.close()
        detail(+k)
      },
      vtrace(k, b, d) {
        d?.close()
        api.lab()
      },
      vduel(k, b, d) {
        d.close()
        ledger(+k)
      },
      vledger(k, b, d) {
        d?.close()
        ledger()
      },
      vfund() {
        go('fund')
      },
      vbuy(k) {
        if (o.selected.includes(k)) o.selected = o.selected.replace(k, '')
        else if (o.selected.length === 2) {
          say('最多兩項，請先取消其中一項。')
          return
        } else o.selected += k
        render()
        $('[data-do="vbuy:' + k + '"]').focus({ preventScroll: true })
      },
      vlimit(k, b, d) {
        d?.close()
        budget()
      },
      vapplyLimit(k, b, d) {
        const v = +$('#vLimit', d).value
        if (!Number.isInteger(v) || v < 1 || v > 999999) {
          $('.vErr', d).textContent = '請輸入 1 至 999,999 的整數。'
          return
        }
        o.originalBudget ??= o.budget
        o.budget = v
        d.close()
        render()
      },
      vmissed: missed,
      voptions: alternatives,
      vtry(k, b, d) {
        o.selected = k
        d.close()
        render()
      },
      vpass() {
        if (count() < 60) {
          order = ''
          go('queue')
        }
      },
      vsubmit: submit,
      vcast(k, b, d) {
        d.close()
        handIn()
      },
      vagain() {
        if (!o.shade || !count()) return
        panel(
          '保留第一次結果，重新收票？',
          `<div class="rProse"><p>保留首次選票和點票方法。新票箱會顯示三區分布，第一次的回票不會混入。若使用分組回票，請重新派發提案檔。${o.reason ? '請先下載第一次的決議紀錄，以保留已寫下的理由。' : ''}</p></div>`,
          fire('@close', '返回', 'ArrowLeft') + fire('vsecond', '開始第二次投票', 'Vote', 'rMain'),
        )
      },
      vsecond(k, b, d) {
        const next = secondMeeting(o)
        if (!next) return
        d.close()
        o = next
        host()
      },
      vbatch: batch,
      vcount() {
        go('results')
      },
      vsetup: setup,
      vfresh(k, b, d) {
        loadSetup(d)
      },
      vdist: distribution,
      vpool(k, b, d) {
        merge(d)
      },
      vissue: issue,
      vsave: exportWork,
      vreplace(k, b, d) {
        d.close()
        useClass(sent)
        sent = null
      },
      vpaper: paper,
      vplans: proposalArt,
      vslips: saveSheet,
      vposter: poster,
      vprint(k, b, d) {
        png('DD365-013-決議紀錄', $('canvas', d))
      },
      vcsv: csv,
    }

    return {
      actions,
      files: exports,
      enter() {
        if (beforeLab !== null || (!beforeLab && location.hash && /^#V\d/.test(location.hash))) {
          const v = api.read().v
          if (beforeLab !== JSON.stringify(v)) {
            const original = o

            const same = v.titles.join('|') === original.v.titles.join('|')
            if (same && original.shade) {
              o = { ...original, v: { ...v, key: 'V08' }, receipts: [], boxId: token() }
            } else
              o = {
                ...newRound('legacy'),
                v,
                costs: v.titles.map((t, i) => (same && !original.shade ? original.costs[i] : plans[i].cost)),
                details: v.titles.map((t, i) =>
                  same
                    ? original.details[i]
                    : t === menu[i]
                      ? plans[i].benefit
                      : '請同學說明這個提案的需要。',
                ),
                budget: same ? original.budget : 12000,
              }
            restoreBudget()
            order = guess = ''
            page = count() ? 'results' : 'classroom'
          }
          beforeLab = null
        }
        if (o.shade) ensureID()
        render()
      },
      send() {
        beforeLab = JSON.stringify(o.v)
        api.write({ v: o.v, base: null, idx: 0, moved: 0, select: -1, guess: '' })
      },
    }
  })
}
