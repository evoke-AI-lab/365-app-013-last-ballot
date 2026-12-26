import { $ } from '../ui.js'
import { panel, fire } from './room.js'
import { parsePaper, reconcile } from '../engines/budget.js'

export function paperEntry(keys, n, room, accept) {
  const d = panel(
    '輸入紙本選票',
    `<div class="rProse vPaperCheck">
  <p>按志願次序填代號，以空格分隔。白票填「-」。例如 <b>ACB×3 CA B -</b> 一共是六張票。相同排序可用 ×、x 或 * 合併。</p>
  <div class="vKeyRow">${keys}</div>
  <label class="vReviewChoice"><input type="checkbox" id="vReview">兩組分別核對同一疊紙票</label>
  <button type="button" hidden data-do="editFirst" class="rBtn rLink">重新輸入甲組紀錄</button>
  <label for="vBatch" id="vBatchLabel">填寫本批選票</label>
  <textarea id="vBatch" rows="4" aria-label="紙本選票" class="rField" maxlength="800" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="ACB×3 CA B -"></textarea>
  <output id="vStatus" aria-live="polite"></output>
  <div id="vDifferent" hidden></div>
 </div>`,
    fire('vaddBatch', '加入票箱', 'Vote', 'rMain', 'disabled'),
    'assemblyPanel',
  )
  const box = $('#vBatch', d),
    check = $('#vReview', d),
    add = $('[data-do=vaddBatch]', d),
    reset = $('[data-do=editFirst]', d),
    label = $('#vBatchLabel', d),
    status = $('#vStatus', d),
    different = $('#vDifferent', d)
  let first = null,
    raw = '',
    second = ''
  function caption() {
    label.textContent = first
      ? '乙組 · 輸入獨立點算的紀錄'
      : check.checked
        ? '甲組 · 輸入點算紀錄'
        : '填寫本批選票'
    const action = check.checked && !first ? '交給乙組覆核' : first ? '核對後加入一次' : '加入票箱'
    $('span', add).textContent = action
    add.setAttribute('aria-label', action)
    reset.hidden = !first
    check.closest('label').hidden = !!first
  }
  function current() {
    const { orders, invalid } = parsePaper(box.value, n)
    let problem = invalid.length
      ? '請檢查　' + invalid.slice(0, 5).join('、')
      : orders.length > room
        ? '超出上限。本局尚可加入 ' + room + ' 票。'
        : ''
    different.replaceChildren()
    different.hidden = true
    if (first && !problem && orders.length) {
      const changes = reconcile(first, orders)
      if (changes.length) {
        problem = '有 ' + changes.length + ' 種排序的票數不同。請按紙票重新核對。'
        const table = document.createElement('table'),
          head = table.createTHead().insertRow(),
          body = table.createTBody()
        for (const t of ['排序', '甲組', '乙組']) {
          const th = document.createElement('th')
          th.textContent = t
          head.append(th)
        }
        for (const { order, a, b } of changes) {
          const row = body.insertRow()
          for (const t of [order || '白票', a, b]) row.insertCell().textContent = t
        }
        different.append(table)
        different.hidden = false
      }
    }
    status.textContent =
      problem ||
      (!orders.length
        ? first
          ? '請自行點算，次序可以與甲組不同。'
          : '每張票內的代號不可重複。'
        : (first ? '兩組吻合。' : '') +
          '共 ' +
          orders.length +
          ' 張，當中有 ' +
          orders.filter((t) => !t).length +
          ' 張白票。')
    status.classList.toggle('vError', !!problem)
    add.disabled = !orders.length || !!problem
    return orders
  }
  box.oninput = current
  check.onchange = () => {
    caption()
    current()
  }
  add.onclick = () => {
    const result = current()
    if (add.disabled) return
    if (!first && check.checked) {
      first = result
      raw = box.value
      box.value = second
      second = ''
      caption()
      current()
      box.focus()
      return
    }
    d.close()
    add.disabled = true
    accept(result)
  }
  reset.onclick = () => {
    second = box.value
    box.value = raw
    raw = ''
    first = null
    caption()
    current()
    box.focus()
  }
  caption()
  current()
}
