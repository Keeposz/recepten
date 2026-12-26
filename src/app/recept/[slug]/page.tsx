import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Pencil } from 'lucide-react'

import { AddToLoggerButton } from '@/components/add-to-logger-button'
import { DeleteRecipeButton } from '@/components/delete-recipe-button'
import { MACROS, MacroBadge } from '@/components/macros'
import { imageUrl } from '@/lib/image-url'
import { formatGrams, kcalOf, nutritionOf } from '@/lib/nutrition'
import { getRecipeBySlug } from '@/lib/queries'

export const dynamic = 'force-dynamic'

function formatMinutes(min: number | null): string | null {
  if (!min) return null
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h}u` : `${h}u ${m}min`
}

export default async function RecipePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const recipe = await getRecipeBySlug(slug)
  if (!recipe || !recipe.category) notFound()

  const url = imageUrl(recipe.imagePath)
  const prep = formatMinutes(recipe.prepMinutes)
  const cook = formatMinutes(recipe.cookMinutes)

  const facts = [
    recipe.servings && (recipe.servings === 1 ? '1 portie' : `${recipe.servings} porties`),
    prep && `${prep} voorbereiden`,
    cook && `${cook} koken`,
  ].filter(Boolean)
  const nutrition = nutritionOf(recipe)

  return (
    <main className="mx-auto max-w-3xl px-6 py-6 sm:py-10">
      <div className="mb-6 font-mono text-xs uppercase tracking-wider text-muted-foreground print:hidden">
        <Link href="/" className="hover:text-foreground">
          Recepten
        </Link>
        <span className="mx-2 text-foreground/30">/</span>
        <Link href={`/categorie/${recipe.category.slug}`} className="hover:text-foreground">
          {recipe.category.name}
        </Link>
      </div>

      <div className="mb-8">
        <h1 className="font-display text-4xl uppercase leading-[0.95] tracking-tight sm:text-6xl">{recipe.title}</h1>
        {recipe.description && <p className="mt-3 max-w-xl text-muted-foreground">{recipe.description}</p>}
        {facts.length > 0 && <p className="mt-3 text-sm font-medium">{facts.join(' · ')}</p>}

        <div className="mt-5 flex items-center gap-2 print:hidden">
          {nutrition && <AddToLoggerButton slug={recipe.slug} title={recipe.title} />}
          <Link
            href={`/recept/${recipe.slug}/bewerken`}
            className="inline-flex items-center gap-1.5 border-2 border-foreground bg-background px-3 py-2 font-display uppercase text-xs tracking-wide shadow-[3px_3px_0_0_var(--foreground)] transition-transform hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_0_var(--foreground)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_0_var(--foreground)]"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={2.5} />
            Bewerken
          </Link>
          <DeleteRecipeButton slug={recipe.slug} title={recipe.title} />
        </div>
      </div>

      {url && (
        <div className="relative mb-10 aspect-[16/10] w-full overflow-hidden border-2 border-foreground bg-muted shadow-[6px_6px_0_0_var(--foreground)]">
          <Image
            src={url}
            alt={recipe.title}
            fill
            sizes="(min-width: 768px) 720px, 100vw"
            className="object-cover"
            priority
          />
        </div>
      )}

      {nutrition && (
        <section className="mb-10">
          <h2 className="mb-2 text-sm text-muted-foreground">Voedingswaarde per portie</h2>
          <dl className="flex divide-x-2 divide-foreground border-2 border-foreground bg-card text-center">
            <div className="flex flex-1 flex-col-reverse gap-1 px-1 py-3">
              <dt className="text-xs text-muted-foreground">kcal</dt>
              <dd className="font-display text-2xl leading-tight tabular-nums">{Math.round(kcalOf(nutrition))}</dd>
            </div>
            {MACROS.map((macro) => {
              const grams = recipe[macro.key]
              return (
                grams != null && (
                  <div key={macro.key} className="flex flex-1 flex-col-reverse gap-1 px-1 py-3">
                    <dt className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                      <MacroBadge macro={macro} />
                      {macro.label}
                    </dt>
                    <dd className="font-display text-2xl leading-tight tabular-nums">{formatGrams(grams)} g</dd>
                  </div>
                )
              )
            })}
          </dl>
        </section>
      )}

      <section className="mb-12">
        <h2 className="mb-4 font-display text-3xl uppercase tracking-tight">Ingrediënten</h2>
        <ul className="border-2 border-foreground">
          {recipe.ingredients.map((ing, idx) => (
            <li
              key={ing.id}
              className={`flex items-baseline gap-4 px-4 py-3 ${
                idx !== recipe.ingredients.length - 1 ? 'border-b border-foreground/20' : ''
              }`}
            >
              <span className="min-w-20 font-mono text-sm font-semibold tabular-nums text-accent">
                {ing.quantity}
              </span>
              <span className="flex-1">{ing.name}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-12">
        <h2 className="mb-4 font-display text-3xl uppercase tracking-tight">Bereiding</h2>
        <ol className="space-y-5">
          {recipe.steps.map((step, idx) => (
            <li key={step.id} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-foreground bg-accent font-display text-lg uppercase text-accent-foreground leading-none">
                {idx + 1}
              </span>
              <p className="whitespace-pre-wrap pt-1.5 leading-7">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {recipe.notes && (
        <section className="border-2 border-foreground bg-accent/5 p-5">
          <h2 className="mb-2 font-display text-lg uppercase tracking-tight">Notities</h2>
          <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
            {recipe.notes}
          </p>
        </section>
      )}
    </main>
  )
}
