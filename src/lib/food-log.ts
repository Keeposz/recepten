import 'server-only'

import { asc, eq, gte } from 'drizzle-orm'

import { db, schema } from '@/db/server'
import { emptyLog, logSchema, totalsOf, type Log, type LogChange, type MealId } from '@/lib/logger-store'
import { kcalOf } from '@/lib/nutrition'
import { listRecipesForLogger } from '@/lib/queries'

export async function readLog(date: string): Promise<Log> {
  const [day] = await db.select().from(schema.logDays).where(eq(schema.logDays.date, date))
  return day?.log ?? emptyLog(date)
}

export async function changeLog(date: string, change: LogChange): Promise<Log> {
  const old = await readLog(date)
  const log = logSchema.parse({
    date,
    dayType: change.dayType ?? old.dayType,
    meals: { ...old.meals, ...change.meals },
    sides: { ...old.sides, ...change.sides },
  })
  const { proteinG, carbsG, fatG } = totalsOf(log, await listRecipesForLogger())
  const day = { log, proteinG, carbsG, fatG }
  await db
    .insert(schema.logDays)
    .values({ date, ...day })
    .onConflictDoUpdate({ target: schema.logDays.date, set: day })
  return log
}

export async function addToLog(date: string, mealId: MealId, recipeId: number) {
  const { meals } = await readLog(date)
  await changeLog(date, { meals: { [mealId]: [...meals[mealId], { recipeId, portions: 1 }] } })
}

/** Het totaal per dag waarop iets gegeten is. */
export async function eatenSince(from: string) {
  const { date, proteinG, carbsG, fatG } = schema.logDays
  const days = await db
    .select({ date, proteinG, carbsG, fatG })
    .from(schema.logDays)
    .where(gte(date, from))
    .orderBy(asc(date))
  return days.map((day) => ({ ...day, kcal: kcalOf(day) })).filter((day) => day.kcal > 0)
}
