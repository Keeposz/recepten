import 'server-only'

import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { db, schema } from '@/db/server'

const KEY = 'kcal-doel'
const goalSchema = z.number().int().min(500).max(10_000).nullable()

/** Hoeveel kcal je per dag wil eten, null zolang er niets ingevuld is. */
export async function getKcalGoal(): Promise<number | null> {
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, KEY))
  return row?.value ?? null
}

export async function setKcalGoal(goal: number | null) {
  const value = goalSchema.parse(goal)
  if (value === null) await db.delete(schema.settings).where(eq(schema.settings.key, KEY))
  else await db.insert(schema.settings).values({ key: KEY, value }).onConflictDoUpdate({ target: schema.settings.key, set: { value } })
}
