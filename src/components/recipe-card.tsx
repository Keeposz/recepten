import Link from 'next/link'

import { FoodPhoto } from '@/components/food-photo'
import { MacroLine } from '@/components/macros'
import { kcalOf, nutritionOf, type Nutrition } from '@/lib/nutrition'

export type RecipeCardData = Nutrition & {
  id: number
  slug: string
  title: string
  imagePath: string | null
}

/** Met `auto-rows-fr` zijn alle kaarten even groot, ook als een naam over twee regels loopt. */
export function RecipeGrid({ recipes }: { recipes: RecipeCardData[] }) {
  return (
    <ul className="grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {recipes.map((recipe) => (
        <RecipeCard key={recipe.id} recipe={recipe} />
      ))}
    </ul>
  )
}

function RecipeCard({ recipe }: { recipe: RecipeCardData }) {
  const nutrition = nutritionOf(recipe)
  return (
    <li>
      <Link
        href={`/recept/${recipe.slug}`}
        className="flex h-full flex-col overflow-hidden border-2 border-foreground bg-card shadow-[4px_4px_0_0_var(--foreground)] transition-transform hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0_0_var(--foreground)]"
      >
        <span className="relative block aspect-[4/3] w-full border-b-2 border-foreground bg-muted">
          <FoodPhoto
            name={recipe.title}
            imagePath={recipe.imagePath}
            sizes="(min-width: 1024px) 270px, (min-width: 640px) 33vw, 50vw"
            className="text-5xl"
          />
        </span>
        <span className="flex flex-1 flex-col p-2.5 sm:p-3">
          <span className="line-clamp-2 leading-tight font-medium break-words">{recipe.title}</span>
          {nutrition && (
            <span className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-2">
              <span className="font-semibold tabular-nums">
                {Math.round(kcalOf(nutrition))} <span className="text-xs font-normal text-muted-foreground">kcal</span>
              </span>
              <MacroLine macros={nutrition} className="gap-1.5" />
            </span>
          )}
        </span>
      </Link>
    </li>
  )
}
