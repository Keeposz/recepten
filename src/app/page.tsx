import Link from 'next/link'

import { FoodPhoto } from '@/components/food-photo'
import { RecipeGrid } from '@/components/recipe-card'
import { RecipeSearch } from '@/components/recipe-search'
import { listCategories, listRecipes } from '@/lib/queries'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const [categories, recipes] = await Promise.all([listCategories(), listRecipes()])

  return (
    <main className="mx-auto max-w-6xl px-6 py-6 sm:py-10">
      <RecipeSearch recipes={recipes}>
        <section className="mb-12">
          <h2 className="mb-4 font-display text-2xl uppercase tracking-tight sm:text-3xl">Categorieën</h2>
          <ul className="grid auto-rows-fr grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {categories.map((category) => {
              const own = recipes.filter((recipe) => recipe.categoryId === category.id)
              return (
                <li key={category.id}>
                  <Link
                    href={`/categorie/${category.slug}`}
                    className="flex h-full items-center border-2 border-foreground bg-card shadow-[4px_4px_0_0_var(--foreground)] transition-transform hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0_0_var(--foreground)]"
                  >
                    <span className="relative h-16 w-14 shrink-0 border-r-2 border-foreground bg-muted sm:h-20 sm:w-20">
                      <FoodPhoto
                        name={category.name}
                        imagePath={own.find((recipe) => recipe.imagePath)?.imagePath}
                        sizes="80px"
                        className="text-3xl"
                      />
                    </span>
                    <span className="min-w-0 px-2.5 sm:px-4">
                      <span className="block font-display text-lg leading-tight uppercase tracking-tight sm:text-2xl">
                        {category.name}
                      </span>
                      <span className="block text-xs text-muted-foreground tabular-nums">
                        {own.length} {own.length === 1 ? 'recept' : 'recepten'}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>

        {recipes.length > 0 && (
          <section>
            <h2 className="mb-4 font-display text-2xl uppercase tracking-tight sm:text-3xl">Recent</h2>
            <RecipeGrid recipes={recipes.slice(0, 8)} />
          </section>
        )}
      </RecipeSearch>
    </main>
  )
}
