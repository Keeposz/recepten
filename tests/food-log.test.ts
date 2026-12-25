import assert from 'node:assert/strict'
import { before, beforeEach, test } from 'node:test'

import { GET } from '@/app/api/logger/route'
import { db, schema } from '@/db'
import { addToLog, changeLog, readLog } from '@/lib/food-log'
import { loadToday, saveLog } from '@/lib/logger-actions'
import { emptyLog } from '@/lib/logger-store'
import { runStartupTasks } from '@/lib/startup'

let categoryId = 0
let chili = 0
before(async () => {
  await runStartupTasks()
  const [category] = await db.select().from(schema.categories).limit(1)
  categoryId = category!.id
})
beforeEach(async () => {
  await db.delete(schema.logDays)
  await db.delete(schema.recipes)
  const [recipe] = await db
    .insert(schema.recipes)
    .values({ slug: 'chili', title: 'Chili', categoryId, proteinG: 40, carbsG: 50, fatG: 10 })
    .returning()
  chili = recipe!.id
})

const days = async (from: string) => (await GET(new Request(`http://localhost/api/logger?from=${from}`))).json()

test('een dag zonder invoer is leeg', async () => {
  assert.deepEqual(await readLog('2026-12-25'), emptyLog('2026-12-25'))
  assert.deepEqual(await days('2026-12-01'), [])
})

test('wat gelogd is, blijft bewaard en telt op', async () => {
  await addToLog('2026-12-25', 'lunch', chili)
  await addToLog('2026-12-25', 'diner', chili)
  const log = await readLog('2026-12-25')
  assert.deepEqual(log.meals.lunch, [{ recipeId: chili, portions: 1 }])
  assert.deepEqual(await days('2026-12-25'), [
    { date: '2026-12-25', proteinG: 80, carbsG: 100, fatG: 20, kcal: 900 },
  ])
})

test('porties en droge rijst tellen mee', async () => {
  await changeLog('2026-12-25', { meals: { lunch: [{ recipeId: chili, portions: 0.5 }] }, sides: { riceRawG: 100 } })
  const [day] = await days('2026-12-25')
  assert.ok(Math.abs(day.proteinG - 26.7) < 1e-9)
  assert.ok(Math.abs(day.carbsG - 104) < 1e-9)
  assert.ok(Math.abs(day.fatG - 5.9) < 1e-9)
})

test('een nieuwe dag begint leeg en de vorige blijft staan', async () => {
  await addToLog('2026-12-24', 'lunch', chili)
  assert.deepEqual(await readLog('2026-12-25'), emptyLog('2026-12-25'))
  assert.equal((await days('2026-12-24')).length, 1)
  assert.equal((await days('2026-12-25')).length, 0)
})

test('een vorige dag verandert niet als het recept later wijzigt of verdwijnt', async () => {
  await addToLog('2026-12-24', 'lunch', chili)
  await db.update(schema.recipes).set({ proteinG: 1 })
  assert.equal((await days('2026-12-24'))[0].kcal, 450)
  await db.delete(schema.recipes)
  assert.equal((await days('2026-12-24'))[0].kcal, 450)
})

test('een leeggemaakte dag telt niet meer als gegeten', async () => {
  await addToLog('2026-12-25', 'lunch', chili)
  const { meals, sides } = emptyLog('2026-12-25')
  await changeLog('2026-12-25', { meals, sides })
  assert.deepEqual(await days('2026-12-25'), [])
})

test('onzin wordt geweigerd en verandert niets', async () => {
  await addToLog('2026-12-25', 'lunch', chili)
  await assert.rejects(changeLog('2026-12-25', { meals: { lunch: [{ recipeId: chili, portions: -5 }] } }))
  await assert.rejects(changeLog('gisteren', {}))
  assert.equal((await days('2026-12-25'))[0].kcal, 450)
})

test('twee toestellen wissen elkaars invoer niet', async () => {
  // De laptop toont nog een lege dag als de telefoon een lunch logt.
  await addToLog('2026-12-25', 'lunch', chili)
  const latest = await changeLog('2026-12-25', { sides: { breadCount: 2 } })
  assert.equal(latest.meals.lunch.length, 1)
  assert.equal(latest.sides.breadCount, 2)
  assert.deepEqual(await readLog('2026-12-25'), latest)
})

test('een pagina die van gisteren openstaat, verandert gisteren niet', async () => {
  const { date } = await loadToday()
  await saveLog(date, { sides: { breadCount: 1 } })
  await assert.rejects(saveLog('2020-01-01', { sides: { breadCount: 1 } }))
  assert.equal((await days('2000-01-01')).length, 1)
})
