import Link from 'next/link'

import { FoodPhoto } from '@/components/food-photo'

/** Vult de hoogte van de rij: met `auto-rows-fr` op de lijst zijn alle kaarten even groot. */
export function RecipeCard({
  recipe,
  label,
  description,
}: {
  recipe: { slug: string; title: string; imagePath: string | null }
  label?: string
  description?: string | null
}) {
  return (
    <li>
      <Link
        href={`/recept/${recipe.slug}`}
        className="block h-full overflow-hidden border-2 border-foreground bg-card shadow-[4px_4px_0_0_var(--foreground)] transition-transform hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0_0_var(--foreground)]"
      >
        <div className="relative aspect-[4/3] w-full border-b-2 border-foreground bg-muted">
          <FoodPhoto
            name={recipe.title}
            imagePath={recipe.imagePath}
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            className="text-5xl"
          />
        </div>
        <div className="p-4">
          {label && <p className="mb-1 font-display text-xs uppercase tracking-wider text-accent">{label}</p>}
          <p className="font-display text-xl uppercase leading-tight tracking-tight line-clamp-2">{recipe.title}</p>
          {description && <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{description}</p>}
        </div>
      </Link>
    </li>
  )
}
