import 'server-only'

import { and, asc, desc, eq, gte, max, sql } from 'drizzle-orm'
import { z } from 'zod'

import { db, schema } from '@/db/server'
import { BASICS, type Food } from '@/lib/foods'
import { kcalOf } from '@/lib/nutrition'
import { listRecipesWithMacros } from '@/lib/queries'

const entries = schema.foodEntries
const amountSchema = z.number().positive().max(10_000)

/** Alles wat je kan loggen, per sleutel. */
async function allFoods(): Promise<Map<string, Food>> {
  const recipes = (await listRecipesWithMacros()).map((recipe) => ({ ...recipe, unit: 'portie', amount: 1 }))
  return new Map([...recipes, ...BASICS].map((food) => [food.key, food]))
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
  const { name, unit, amount, proteinG, carbsG, fatG } = food
  const [entry] = await db
    .insert(entries)
    .values({ date, food: key, name, unit, amount, proteinG, carbsG, fatG })
    .returning({ id: entries.id })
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
  const total = (column: typeof entries.proteinG | typeof entries.carbsG | typeof entries.fatG) =>
    sql<number>`sum(${column} * ${entries.amount})`
  const days = await db
    .select({
      date: entries.date,
      proteinG: total(entries.proteinG),
      carbsG: total(entries.carbsG),
      fatG: total(entries.fatG),
    })
    .from(entries)
    .where(gte(entries.date, from))
    .groupBy(entries.date)
    .orderBy(asc(entries.date))
  return days.map((day) => ({ ...day, kcal: kcalOf(day) }))
}
