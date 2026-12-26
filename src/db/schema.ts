import { sql } from 'drizzle-orm'
import { integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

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
    proteinG: real('protein_g'),
    carbsG: real('carbs_g'),
    fatG: real('fat_g'),
    // Leeg: berekend uit de macro's (zie lib/nutrition.ts), zodat ze niet uit sync raken.
    // Ingevuld: als die som niet klopt, zoals bij alcohol.
    kcal: real('kcal'),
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
 * Wat er gegeten is, één rij per keer. De macro's per eenheid worden mee bewaard, zodat een vorige
 * dag niet verandert als een recept later wijzigt of verdwijnt.
 */
export const foodEntries = sqliteTable('food_entry', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  date: text('date').notNull(),
  // Slug van een recept, een sleutel uit lib/foods.ts, 'vrij:' met de naam, of 'basis:eerder' voor wat uit log_day komt.
  food: text('food').notNull(),
  name: text('name').notNull(),
  unit: text('unit').notNull(),
  amount: real('amount').notNull(),
  proteinG: real('protein_g').notNull(),
  carbsG: real('carbs_g').notNull(),
  fatG: real('fat_g').notNull(),
  // Enkel als de kcal zelf ingevuld is. Niet ingevulde macro's staan dan op 0.
  kcal: real('kcal'),
})

/** Het vorige eetdagboek. Overgezet naar food_entry en enkel bewaard omdat er nog geen back-up is. */
export const logDays = sqliteTable('log_day', {
  date: text('date').primaryKey(),
  log: text('log').notNull(),
  proteinG: real('protein_g').notNull(),
  carbsG: real('carbs_g').notNull(),
  fatG: real('fat_g').notNull(),
})

/** Wat je zelf instelt, zoals je kcal-doel. */
export const settings = sqliteTable('setting', {
  key: text('key').primaryKey(),
  value: real('value').notNull(),
})

export type Category = typeof categories.$inferSelect
export type NewCategory = typeof categories.$inferInsert
export type Recipe = typeof recipes.$inferSelect
export type NewRecipe = typeof recipes.$inferInsert
export type Ingredient = typeof ingredients.$inferSelect
export type NewIngredient = typeof ingredients.$inferInsert
export type Step = typeof steps.$inferSelect
export type NewStep = typeof steps.$inferInsert
export type FoodEntry = typeof foodEntries.$inferSelect
