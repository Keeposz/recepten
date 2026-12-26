import assert from 'node:assert/strict'
import { test } from 'node:test'

import { nutritionOf } from '@/lib/nutrition'
import { scaleQuantity } from '@/lib/scale'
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

test('hoeveelheden rekenen mee met het aantal porties', () => {
  const doubled: Record<string, string> = {
    '40 g': '80 g',
    '1,5 kg': '3 kg',
    '16,7 g': '33,4 g',
    '1kg': '2kg',
    '1/2 tl': '1 tl',
    '1 1/2 el': '3 el',
    '2½ el': '5 el',
    '¼ tl': '0,5 tl',
    '2-3': '4-6',
    '1-1,2 kg': '2-2,4 kg',
    '4 of 5': '8 of 10',
    '± 15 g (2 el)': '± 30 g (4 el)',
    '1 g (½ tl)': '2 g (1 tl)',
    '4 schellen (~52 g)': '8 schellen (~104 g)',
    '1 reep (55 g)': '2 reep (110 g)',
    '2 x 400 g': '4 x 400 g',
    '1.000 g': '2000 g',
    '⅜ tl': '0,75 tl',
    '½ kip (~261 g eetbaar)': '1 kip (~522 g eetbaar)',
    'naar smaak': 'naar smaak',
  }
  for (const [quantity, expected] of Object.entries(doubled)) assert.equal(scaleQuantity(quantity, 2), expected)
  assert.equal(scaleQuantity('100 g', 1 / 3), '33,3 g')
  assert.equal(scaleQuantity('1/2 tl', 1), '1/2 tl')
})
