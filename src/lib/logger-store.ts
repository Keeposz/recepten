// De dag-logger: wat er op één dag gegeten is. De server bewaart dit per dag (zie lib/food-log.ts),
// zodat elk toestel dezelfde dag toont.

import { z } from 'zod'

import {
  BREAD,
  DEFAULT_DAY_TYPE,
  SANDWICH,
  SIDES,
  kcalOf,
  macrosFromGrams,
  scaleMacros,
  type BreadVariant,
  type Macros,
  type PastaVariant,
  type RiceVariant,
} from '@/lib/nutrition'

export const MEALS = [
  { id: 'ontbijt', label: 'Ontbijt' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'diner', label: 'Diner' },
  { id: 'snacks', label: 'Snacks' },
] as const

export type MealId = (typeof MEALS)[number]['id']

const amount = z.number().nonnegative().max(10_000)
const items = z.array(z.object({ recipeId: z.number().int(), portions: amount })).max(100)
const variant = <T extends string>(variants: Record<T, unknown>) => z.enum(Object.keys(variants) as [T, ...T[]])

export const logSchema = z.object({
  date: z.iso.date(),
  dayType: z.string().max(50),
  meals: z.object({ ontbijt: items, lunch: items, diner: items, snacks: items }),
  sides: z.object({
    riceRawG: amount,
    riceVariant: variant<RiceVariant>(SIDES.rice.variants),
    pastaRawG: amount,
    pastaVariant: variant<PastaVariant>(SIDES.pasta.variants),
    breadCount: amount,
    breadVariant: variant<BreadVariant>(BREAD.variants),
    sandwichCount: amount,
  }),
})
export type Log = z.infer<typeof logSchema>
/** Alleen wat er wijzigt, zodat twee toestellen elkaars invoer niet wissen. */
export type LogChange = { dayType?: string; meals?: Partial<Log['meals']>; sides?: Partial<Log['sides']> }

export function emptyLog(date: string): Log {
  return {
    date,
    dayType: DEFAULT_DAY_TYPE,
    meals: { ontbijt: [], lunch: [], diner: [], snacks: [] },
    sides: {
      riceRawG: 0,
      riceVariant: 'wit',
      pastaRawG: 0,
      pastaVariant: 'wit',
      breadCount: 0,
      breadVariant: 'bruin',
      sandwichCount: 0,
    },
  }
}

type RecipeMacros = { id: number } & { [K in keyof Macros]: number | null }

/** Alles van één dag samen. Een recept dat niet meer bestaat, telt niet mee. */
export function totalsOf({ meals, sides }: Log, recipes: RecipeMacros[]): Macros & { kcal: number } {
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const parts = [
    macrosFromGrams(SIDES.rice.variants[sides.riceVariant].per100g, sides.riceRawG),
    macrosFromGrams(SIDES.pasta.variants[sides.pastaVariant].per100g, sides.pastaRawG),
    scaleMacros(BREAD.variants[sides.breadVariant].per1, sides.breadCount),
    scaleMacros(SANDWICH.variants.sandwich.per1, sides.sandwichCount),
  ]
  for (const { recipeId, portions } of Object.values(meals).flat()) {
    const r = byId.get(recipeId)
    if (r) parts.push(scaleMacros({ proteinG: r.proteinG ?? 0, carbsG: r.carbsG ?? 0, fatG: r.fatG ?? 0 }, portions))
  }
  const sum = (key: keyof Macros) => parts.reduce((total, part) => total + part[key], 0)
  const macros = { proteinG: sum('proteinG'), carbsG: sum('carbsG'), fatG: sum('fatG') }
  return { ...macros, kcal: kcalOf(macros) }
}
