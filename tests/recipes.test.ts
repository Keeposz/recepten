import assert from 'node:assert/strict'
import { test } from 'node:test'

import { nutritionOf } from '@/lib/nutrition'
import { matcher } from '@/lib/search'

test('zoeken vindt alle woorden, los van volgorde, hoofdletters en accenten', () => {
  const matches = matcher('  EIEREN sandwich ')!
  assert.equal(matches('2 sandwiches + 2 gebakken eieren'), true)
  assert.equal(matches('Gebakken eieren'), false)
  assert.equal(matcher('creme')!('Crème brûlée'), true)
})

test('zonder zoekwoord is er niets te zoeken', () => {
  assert.equal(matcher('   '), null)
})

test('een recept zonder voedingswaarde toont niets, een lege macro telt als 0', () => {
  const empty = { proteinG: null, carbsG: null, fatG: null, kcal: null }
  assert.equal(nutritionOf(empty), null)
  assert.deepEqual(nutritionOf({ ...empty, kcal: 300 }), { proteinG: 0, carbsG: 0, fatG: 0, kcal: 300 })
  assert.deepEqual(nutritionOf({ ...empty, proteinG: 5 }), { proteinG: 5, carbsG: 0, fatG: 0, kcal: null })
})
