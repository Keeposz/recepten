import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { before, beforeEach, test } from 'node:test'

import Database from 'better-sqlite3'

import { GET } from '@/app/api/logger/route'
import { db, schema } from '@/db'
import { addEntry, addOther, listEntries, listFoods, removeEntry, setAmount } from '@/lib/food-log'
import { runStartupTasks } from '@/lib/startup'

const TODAY = '2026-12-25'
let categoryId = 0
before(async () => {
  await runStartupTasks()
  const [category] = await db.select().from(schema.categories).limit(1)
  categoryId = category!.id
})
beforeEach(async () => {
  await db.delete(schema.foodEntries)
  await db.delete(schema.recipes)
  await db.insert(schema.recipes).values([
    { slug: 'chili', title: 'Chili', categoryId, proteinG: 40, carbsG: 50, fatG: 10 },
    { slug: 'zonder-macros', title: 'Zonder macros', categoryId },
  ])
})

const days = async (from: string) => (await GET(new Request(`http://localhost/api/logger?from=${from}`))).json()

test('een dag zonder invoer is leeg', async () => {
  assert.deepEqual(await listEntries(TODAY), [])
  assert.deepEqual(await days('2026-12-01'), [])
})

test('loggen is één portie, twee keer loggen telt op', async () => {
  await addEntry(TODAY, 'chili')
  await addEntry(TODAY, 'chili')
  assert.deepEqual((await listEntries(TODAY)).map((e) => [e.name, e.amount, e.unit]), [
    ['Chili', 1, 'portie'],
    ['Chili', 1, 'portie'],
  ])
  assert.deepEqual(await days(TODAY), [{ date: TODAY, proteinG: 80, carbsG: 100, fatG: 20, kcal: 900 }])
})

test('de hoeveelheid is achteraf aan te passen, ook in gram', async () => {
  await setAmount(TODAY, await addEntry(TODAY, 'chili'), 0.5)
  await setAmount(TODAY, await addEntry(TODAY, 'basis:rijst-wit'), 150)
  const [day] = await days(TODAY)
  assert.ok(Math.abs(day.proteinG - (20 + 6.7 * 1.5)) < 1e-9)
  assert.ok(Math.abs(day.carbsG - (25 + 79 * 1.5)) < 1e-9)
  assert.ok(Math.abs(day.fatG - (5 + 0.9 * 1.5)) < 1e-9)
})

test('een verwijderde regel telt niet meer mee', async () => {
  await removeEntry(TODAY, await addEntry(TODAY, 'chili'))
  assert.deepEqual(await days(TODAY), [])
})

test('wat je laatst at staat bovenaan, een recept zonder macros staat er niet in', async () => {
  await addEntry('2026-12-24', 'basis:sandwich')
  await addEntry(TODAY, 'chili')
  await addEntry(TODAY, 'chili')
  const keys = (await listFoods()).map((food) => food.key)
  assert.deepEqual(keys.slice(0, 2), ['chili', 'basis:sandwich'])
  assert.equal(new Set(keys).size, keys.length)
  assert.ok(!keys.includes('zonder-macros'))
})

test('wat gelogd is, verandert niet als het recept later wijzigt of verdwijnt', async () => {
  await addEntry('2026-12-24', 'chili')
  await db.update(schema.recipes).set({ proteinG: 1 })
  assert.equal((await days('2026-12-24'))[0].kcal, 450)
  await db.delete(schema.recipes)
  assert.equal((await days('2026-12-24'))[0].kcal, 450)
})

test('eten zonder recept telt mee met enkel kcal', async () => {
  await addEntry(TODAY, 'chili')
  const id = await addOther(TODAY, '  Frietje  ', 480)
  assert.deepEqual(await days(TODAY), [{ date: TODAY, proteinG: 40, carbsG: 50, fatG: 10, kcal: 930 }])
  await setAmount(TODAY, id, 0.5)
  assert.equal((await days(TODAY))[0].kcal, 690)
})

test('eten zonder recept is later met één tik te loggen, met de laatste kcal', async () => {
  await addOther('2026-12-24', 'frietje', 480)
  await addOther('2026-12-24', 'Frietje', 500)
  const [first, ...rest] = await listFoods()
  assert.deepEqual([first!.name, first!.kcal, first!.amount], ['Frietje', 500, 1])
  assert.ok(!rest.some((food) => food.name.toLowerCase() === 'frietje'))
  await addEntry(TODAY, first!.key)
  assert.equal((await days(TODAY))[0].kcal, 500)
})

test('eten zonder naam of met onmogelijke kcal wordt geweigerd', async () => {
  for (const kcal of [0, -5, NaN, 1e9]) await assert.rejects(addOther(TODAY, 'Frietje', kcal))
  await assert.rejects(addOther(TODAY, '   ', 480))
  assert.deepEqual(await listEntries(TODAY), [])
})

test('onzin wordt geweigerd en verandert niets', async () => {
  const id = await addEntry(TODAY, 'chili')
  for (const amount of [-5, 0, NaN, 1e9]) await assert.rejects(setAmount(TODAY, id, amount))
  await assert.rejects(addEntry(TODAY, 'bestaat-niet'))
  assert.equal((await days(TODAY))[0].kcal, 450)
})

test('een pagina die van gisteren openstaat, verandert gisteren niet', async () => {
  const id = await addEntry('2026-12-24', 'chili')
  await assert.rejects(setAmount(TODAY, id, 3))
  await assert.rejects(removeEntry(TODAY, id))
  assert.equal((await days('2026-12-24'))[0].kcal, 450)
})

test('wat al gelogd was, gaat mee met hetzelfde dagtotaal', () => {
  const old = new Database(':memory:')
  const run = (name: string) => old.exec(readFileSync(`drizzle/${name}.sql`, 'utf8'))
  for (const name of ['0000_glamorous_lord_tyger', '0001_lying_black_queen', '0002_food_log']) run(name)
  old.exec(`
    INSERT INTO category (id, slug, name) VALUES (1, 'lunch', 'Lunch');
    INSERT INTO recipe (id, slug, title, category_id, protein_g, carbs_g, fat_g) VALUES (7, 'chili', 'Chili', 1, 40, 50, 10);
  `)
  const log = (lunch: object[]) => JSON.stringify({ meals: { ontbijt: [], lunch, diner: [], snacks: [] } })
  const insert = old.prepare('INSERT INTO log_day VALUES (?, ?, ?, ?, ?)')
  insert.run('2026-12-23', log([{ recipeId: 7, portions: 2 }]), 80, 100, 20)
  insert.run('2026-12-24', log([{ recipeId: 7, portions: 1 }, { recipeId: 99, portions: 1 }]), 46.7, 129, 10.9)
  insert.run('2026-12-25', log([]), 0, 0, 0)
  run('0003_food_entry')

  assert.deepEqual(old.prepare('SELECT date, food, name, amount FROM food_entry ORDER BY id').raw().all(), [
    ['2026-12-23', 'chili', 'Chili', 2],
    ['2026-12-24', 'chili', 'Chili', 1],
    ['2026-12-24', 'basis:eerder', 'Eerder gelogd', 1],
  ])
  const totals = old
    .prepare('SELECT sum(protein_g * amount) p, sum(carbs_g * amount) c, sum(fat_g * amount) f FROM food_entry WHERE date = ?')
    .get('2026-12-24') as Record<string, number>
  assert.ok(Math.abs(totals.p - 46.7) < 1e-9 && Math.abs(totals.c - 129) < 1e-9 && Math.abs(totals.f - 10.9) < 1e-9)
  assert.equal(old.prepare('SELECT count(*) FROM log_day').pluck().get(), 3)
})

test('zelf ingevuld eten telt mee in de macro’s, ook als je het later opnieuw logt', async () => {
  const macros = { proteinG: 65, carbsG: 70, fatG: 73 }
  await addOther('2026-12-24', 'Tepanyaki', 1200, macros)
  const { key } = (await listFoods()).find((food) => food.name === 'Tepanyaki')!
  await addEntry(TODAY, key)
  assert.deepEqual(await days('2026-12-24'), [
    { date: '2026-12-24', ...macros, kcal: 1200 },
    { date: TODAY, ...macros, kcal: 1200 },
  ])
  await assert.rejects(addOther(TODAY, 'Fout', 100, { ...macros, fatG: -1 }))
  await assert.rejects(addOther(TODAY, 'Fout', 100, { ...macros, fatG: NaN }))
})

test('een recept met eigen kcal telt die, en staat na het loggen maar één keer in de lijst', async () => {
  await db.insert(schema.recipes).values({ slug: 'duvel', title: 'Duvel', categoryId, carbsG: 12, kcal: 211 })
  await addEntry(TODAY, 'duvel')
  assert.deepEqual(await days(TODAY), [{ date: TODAY, proteinG: 0, carbsG: 12, fatG: 0, kcal: 211 }])
  assert.deepEqual((await listFoods()).filter((food) => food.name === 'Duvel').map((food) => food.key), ['duvel'])
})

test('een recept met enkel kcal is ook te loggen', async () => {
  await db.insert(schema.recipes).values({ slug: 'jenever', title: 'Jenever', categoryId, kcal: 70 })
  await addEntry(TODAY, 'jenever')
  assert.equal((await days(TODAY))[0].kcal, 70)
})
