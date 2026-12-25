import { sql } from 'drizzle-orm'
import { integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

import type { Log } from '@/lib/logger-store'

export const categories = sqliteTable('category', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
})

export const recipes = sqliteTable(
  'recipe',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    description: text('description'),
    servings: integer('servings'),
    prepMinutes: integer('prep_minutes'),
    cookMinutes: integer('cook_minutes'),
    // Voedingswaarde per portie. Nullable — niet elk recept heeft (al) macro's.
    // kcal wordt niet opgeslagen maar altijd berekend uit deze drie (zie lib/nutrition.ts),
    // zodat de calorieën nooit uit sync raken met de macro's.
    proteinG: real('protein_g'),
    carbsG: real('carbs_g'),
    fatG: real('fat_g'),
    imagePath: text('image_path'),
    notes: text('notes'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (table) => [uniqueIndex('recipe_slug_idx').on(table.slug)],
)

export const ingredients = sqliteTable('ingredient', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  recipeId: integer('recipe_id')
    .notNull()
    .references(() => recipes.id, { onDelete: 'cascade' }),
  position: integer('position').notNull(),
  quantity: text('quantity'),
  name: text('name').notNull(),
})

export const steps = sqliteTable('step', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  recipeId: integer('recipe_id')
    .notNull()
    .references(() => recipes.id, { onDelete: 'cascade' }),
  position: integer('position').notNull(),
  body: text('body').notNull(),
})

/**
 * Wat er per dag gegeten is. De macro's worden mee bewaard, zodat een vorige dag niet verandert
 * als een recept later wijzigt of verdwijnt.
 */
export const logDays = sqliteTable('log_day', {
  date: text('date').primaryKey(),
  log: text('log', { mode: 'json' }).$type<Log>().notNull(),
  proteinG: real('protein_g').notNull(),
  carbsG: real('carbs_g').notNull(),
  fatG: real('fat_g').notNull(),
})

export type Category = typeof categories.$inferSelect
export type NewCategory = typeof categories.$inferInsert
export type Recipe = typeof recipes.$inferSelect
export type NewRecipe = typeof recipes.$inferInsert
export type Ingredient = typeof ingredients.$inferSelect
export type NewIngredient = typeof ingredients.$inferInsert
export type Step = typeof steps.$inferSelect
export type NewStep = typeof steps.$inferInsert
