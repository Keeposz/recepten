'use client'

import { useState, type ReactNode } from 'react'

import { RecipeGrid, type RecipeCardData } from '@/components/recipe-card'
import { SearchInput } from '@/components/search-input'
import { matcher } from '@/lib/search'

/** De zoekbalk bovenaan. Zolang je zoekt, staan de resultaten in de plaats van de rest van de pagina. */
export function RecipeSearch({ recipes, children }: { recipes: RecipeCardData[]; children: ReactNode }) {
  const [search, setSearch] = useState('')
  const matches = matcher(search)
  const found = matches && recipes.filter((recipe) => matches(recipe.title))

  return (
    <>
      <section className="relative mb-10 overflow-hidden border-2 border-foreground bg-accent p-5 text-accent-foreground sm:p-8">
        <span
          aria-hidden="true"
          className="absolute -top-10 -right-4 font-display text-[14rem] leading-none tracking-tighter text-accent-foreground/15 select-none"
        >
          MJ
        </span>
        <div className="relative">
          <h1 className="font-display text-4xl leading-[0.95] uppercase tracking-tight sm:text-6xl">
            Wat eten we vandaag?
          </h1>
          <div className="mt-5 max-w-xl">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={`Zoek in ${recipes.length} recepten`}
              label="Zoek een recept"
            />
          </div>
        </div>
      </section>

      {/* Staat er altijd, anders leest een schermlezer het eerste resultaat niet voor. */}
      <p role="status" className="text-muted-foreground not-empty:mb-4">
        {found && (found.length === 1 ? '1 recept gevonden' : `${found.length || 'Geen'} recepten gevonden`)}
      </p>
      {found ? <RecipeGrid recipes={found} /> : children}
    </>
  )
}
