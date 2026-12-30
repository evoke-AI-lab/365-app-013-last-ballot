import { it, expect } from 'vitest'
import { dd365Lessons } from '@/lib/i18n'
import { manifest } from '@/lib/config'
import slot from '../lesson/release.json'

it('keeps the registered DD365 route separate from the project and classroom response identity', async () => {
  const route = 'last-ballot'
  const work = 'sentence-switch'
  const lesson = dd365Lessons.main
  expect(manifest.slug).toBe(route)
  expect(slot).toMatchObject({ day: '013', key: route, slug: route })
  expect(lesson).toMatchObject({ id: work, slug: route, code: slot.preset })
  const load = (name: string) => import('../lesson/' + name + '.mjs')
  const { notebook } = await load('work')
  const { initial, valid } = await load('profile')
  const codes = Object.keys(lesson.choices)
  const make = (key: string) => notebook({ key, codes, initial, valid })
  const fromPreview = make(work).request().text
  const current = make(lesson.id)
  expect(current.open(fromPreview, current.revision())).toBe(true)
  expect(make(work).read(current.request().text)).toEqual(current.read(fromPreview))
  expect(() => make(route).read(fromPreview)).toThrow()
  const { pressUrl, card, classTask, readCard } = await load('room/model')
  const url = pressUrl('https://school.example/?private=1', '/' + route, lesson, 0)
  expect(url).toBe('https://school.example/' + route + '?ddstep=1#' + slot.preset)
  const answers = ['第一步', 'My observation', '']
  const saved = card({ ...lesson, id: work }, answers, classTask(lesson, 0))
  expect(readCard(lesson, saved, { withActivity: true }).answers).toEqual(answers)
  expect(() => readCard({ ...lesson, id: 'other' }, saved)).toThrow()
})
