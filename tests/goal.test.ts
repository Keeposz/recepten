import assert from 'node:assert/strict'
import { before, test } from 'node:test'

import { getKcalGoal, setKcalGoal } from '@/lib/goal'
import { runStartupTasks } from '@/lib/startup'
import { lastDays, pastDay, today } from '@/lib/today'

before(runStartupTasks)

test('het doel is in te vullen, te wijzigen en weer leeg te maken', async () => {
  assert.equal(await getKcalGoal(), null)
  await setKcalGoal(2000)
  await setKcalGoal(2100)
  assert.equal(await getKcalGoal(), 2100)
  for (const goal of [0, -5, NaN, 1e9]) await assert.rejects(setKcalGoal(goal))
  assert.equal(await getKcalGoal(), 2100)
  await setKcalGoal(null)
  assert.equal(await getKcalGoal(), null)
})

test('enkel een bestaande dag voor vandaag is een vorige dag', () => {
  const week = lastDays(7)
  assert.equal(week.length, 7)
  assert.equal(week[6], today())
  assert.equal(pastDay(week[0]), week[0])
  for (const value of [today(), '2999-01-01', '2026-02-30', 'gisteren', '', undefined, ['2026-01-01']])
    assert.equal(pastDay(value), undefined)
})
