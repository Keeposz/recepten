import 'server-only'

import { asc, desc, eq, isNotNull, or, sql } from 'drizzle-orm'

import { db, schema } from '@/db/server'

export async function listCategories() {
  return db.select().from(schema.categories).orderBy(asc(schema.categories.sortOrder))
}

const { id, slug, title, imagePath, categoryId, proteinG, carbsG, fatG, kcal } = schema.recipes
/** Wat een receptkaart toont. */
const cardFields = { id, slug, title, imagePath, categoryId, proteinG, carbsG, fatG, kcal }

/** Alle recepten, het laatst gewijzigde eerst. */
export async function listRecipes() {
  return db.select(cardFields).from(schema.recipes).orderBy(desc(schema.recipes.updatedAt))
}

export async function getCategoryBySlug(slug: string) {
  const [category] = await db
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.slug, slug))
    .limit(1)
  return category ?? null
}

export async function listRecipesByCategory(category: number) {
  return db.select(cardFields).from(schema.recipes).where(eq(categoryId, category)).orderBy(asc(title))
}

export async function getRecipeBySlug(slug: string) {
  const [recipe] = await db
    .select()
    .from(schema.recipes)
    .where(eq(schema.recipes.slug, slug))
    .limit(1)
  if (!recipe) return null

  const [category, ingredients, steps] = await Promise.all([
    db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.id, recipe.categoryId))
      .limit(1)
      .then((rows) => rows[0] ?? null),
    db
      .select()
      .from(schema.ingredients)
      .where(eq(schema.ingredients.recipeId, recipe.id))
      .orderBy(asc(schema.ingredients.position)),
    db
      .select()
      .from(schema.steps)
      .where(eq(schema.steps.recipeId, recipe.id))
      .orderBy(asc(schema.steps.position)),
  ])

  return { ...recipe, category, ingredients, steps }
}

/** Alle recepten met een ingevulde macro of kcal, per portie. Een lege macro telt als 0. */
export async function listLoggableRecipes() {
  const orZero = (column: typeof proteinG | typeof carbsG | typeof fatG) => sql<number>`coalesce(${column}, 0)`
  return db
    .select({
      key: slug,
      name: title,
      imagePath,
      proteinG: orZero(proteinG),
      carbsG: orZero(carbsG),
      fatG: orZero(fatG),
      kcal,
    })
    .from(schema.recipes)
    .where(or(isNotNull(proteinG), isNotNull(carbsG), isNotNull(fatG), isNotNull(kcal)))
    .orderBy(asc(title))
}

export async function slugExists(slug: string): Promise<boolean> {
  const [row] = await db
    .select({ id: schema.recipes.id })
    .from(schema.recipes)
    .where(eq(schema.recipes.slug, slug))
    .limit(1)
  return Boolean(row)
}
