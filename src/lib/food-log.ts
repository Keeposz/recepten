import 'server-only'

import { and, asc, desc, eq, gte, like, max, sql, type SQLWrapper } from 'drizzle-orm'
import { z } from 'zod'

import { db, schema } from '@/db/server'
import { BASICS, type Food } from '@/lib/foods'
import type { Macros } from '@/lib/nutrition'
import { listLoggableRecipes } from '@/lib/queries'

const entries = schema.foodEntries
const amountSchema = z.number().positive().max(10_000)
const nameSchema = z.string().trim().min(1).max(100)

const NO_MACROS: Macros = { proteinG: 0, carbsG: 0, fatG: 0 }
const gramsSchema = z.number().min(0).max(10_000)
const macrosSchema = z.object({ proteinG: gramsSchema, carbsG: gramsSchema, fatG: gramsSchema })

/** Zo begint de sleutel van zelf ingevuld eten. */
const OTHER = 'vrij:'

const otherFood = (name: string, kcal: number, { proteinG, carbsG, fatG }: Macros): Food => ({
  key: OTHER + name.toLowerCase(),
  name,
  unit: 'portie',
  amount: 1,
  proteinG,
  carbsG,
  fatG,
  kcal,
})

/** Alles wat je kan loggen, per sleutel. Van zelf ingevuld eten telt de laatste keer. */
async function allFoods(): Promise<Map<string, Food>> {
  const [recipes, others] = await Promise.all([
    listLoggableRecipes(),
    db.select().from(entries).where(like(entries.food, `${OTHER}%`)).orderBy(asc(entries.id)),
  ])
  const foods: Food[] = [
    ...recipes.map((recipe) => ({ ...recipe, unit: 'portie', amount: 1 })),
    ...BASICS,
    ...others.map((entry) => otherFood(entry.name, entry.kcal!, entry)),
  ]
  return new Map(foods.map((food) => [food.key, food]))
}

/** Alles wat je kan loggen, wat je laatst at eerst. */
export async function listFoods(): Promise<Food[]> {
  const [foods, eaten] = await Promise.all([
    allFoods(),
    db.select({ key: entries.food }).from(entries).groupBy(entries.food).orderBy(desc(max(entries.id))),
  ])
  const recent = eaten.flatMap(({ key }) => foods.get(key) ?? [])
  return [...new Set([...recent, ...foods.values()])]
}

export async function listEntries(date: string) {
  return db.select().from(entries).where(eq(entries.date, date)).orderBy(asc(entries.id))
}

export async function addEntry(date: string, key: string): Promise<number> {
  const food = (await allFoods()).get(key)
  if (!food) throw new Error('dit eten bestaat niet meer')
  return insertFood(date, food)
}

/** Zelf ingevuld eten. Zonder macro's telt enkel de kcal. */
export async function addOther(date: string, name: string, kcal: number, macros = NO_MACROS): Promise<number> {
  return insertFood(date, otherFood(nameSchema.parse(name), amountSchema.parse(kcal), macrosSchema.parse(macros)))
}

async function insertFood(date: string, { key, ...food }: Food): Promise<number> {
  const [entry] = await db.insert(entries).values({ ...food, date, food: key }).returning({ id: entries.id })
  return entry!.id
}

export async function setAmount(date: string, id: number, amount: number) {
  const { changes } = await db
    .update(entries)
    .set({ amount: amountSchema.parse(amount) })
    .where(and(eq(entries.id, id), eq(entries.date, date)))
  if (!changes) throw new Error('deze regel staat niet in deze dag')
}

export async function removeEntry(date: string, id: number) {
  const { changes } = await db.delete(entries).where(and(eq(entries.id, id), eq(entries.date, date)))
  if (!changes) throw new Error('deze regel staat niet in deze dag')
}

/** Het totaal per dag waarop iets gegeten is. */
export async function eatenSince(from: string) {
  const total = (value: SQLWrapper) => sql<number>`sum(${value} * ${entries.amount})`
  // Zelfde som als kcalOf in lib/nutrition.ts.
  const kcal = sql`coalesce(${entries.kcal}, ${entries.proteinG} * 4 + ${entries.carbsG} * 4 + ${entries.fatG} * 9)`
  return db
    .select({
      date: entries.date,
      proteinG: total(entries.proteinG),
      carbsG: total(entries.carbsG),
      fatG: total(entries.fatG),
      kcal: total(kcal),
    })
    .from(entries)
    .where(gte(entries.date, from))
    .groupBy(entries.date)
    .orderBy(asc(entries.date))
}
