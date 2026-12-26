import 'server-only'

import { notInArray, eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { join } from 'node:path'

import { db, schema } from '@/db'

// In de volgorde van de dag. De slug blijft Nederlands: daar hangen de recepten en links aan.
const DEFAULT_CATEGORIES = [
  { slug: 'ontbijt', name: 'Breakfast', sortOrder: 10 },
  { slug: 'lunch', name: 'Lunch', sortOrder: 20 },
  { slug: 'hoofdgerecht', name: 'Dinner', sortOrder: 30 },
  { slug: 'bijgerecht', name: 'Sides', sortOrder: 40 },
  { slug: 'mealpreps', name: 'Meal prep', sortOrder: 50 },
  { slug: 'snacks', name: 'Snacks', sortOrder: 60 },
  { slug: 'desserts', name: 'Desserts', sortOrder: 70 },
  { slug: 'drankjes', name: 'Drinks', sortOrder: 80 },
]

export async function runStartupTasks() {
  const migrationsFolder =
    process.env.MIGRATIONS_FOLDER ?? join(process.cwd(), 'drizzle')

  migrate(db, { migrationsFolder })
  console.log('[startup] DB migrations applied')

  for (const category of DEFAULT_CATEGORIES) {
    await db
      .insert(schema.categories)
      .values(category)
      .onConflictDoUpdate({
        target: schema.categories.slug,
        set: { name: category.name, sortOrder: category.sortOrder },
      })
  }

  const slugs = DEFAULT_CATEGORIES.map((c) => c.slug)
  const stale = await db
    .select()
    .from(schema.categories)
    .where(notInArray(schema.categories.slug, slugs))

  for (const cat of stale) {
    try {
      await db.delete(schema.categories).where(eq(schema.categories.id, cat.id))
    } catch {
      // Categorie kan recepten hebben die ernaar verwijzen — laat staan.
    }
  }

  console.log(
    `[startup] ${DEFAULT_CATEGORIES.length} categorieën geseed${stale.length ? `, ${stale.length} verwijderd` : ''}`,
  )
}
