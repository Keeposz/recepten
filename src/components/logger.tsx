'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { FoodPhoto } from '@/components/food-photo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLogFood } from '@/components/use-log-food'
import type { FoodEntry } from '@/db/schema'
import type { Food } from '@/lib/foods'
import { changeAmount, logFood, logOther, unlogFood } from '@/lib/logger-actions'
import { kcalOf, type Macros } from '@/lib/nutrition'
import { cn } from '@/lib/utils'

const SHOWN_WITHOUT_SEARCH = 5

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function Logger({ foods, entries }: { foods: Food[]; entries: FoodEntry[] }) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const { log, pending } = useLogFood()
  // De volgorde blijft staan zolang de pagina open is, anders tik je na het loggen op iets anders.
  const [order] = useState(() => new Map(foods.map((food, index) => [food.key, index])))
  const sorted = foods.toSorted((a, b) => (order.get(a.key) ?? -1) - (order.get(b.key) ?? -1))

  // Een ander toestel kan intussen iets gelogd hebben, of het is een nieuwe dag.
  useEffect(() => {
    const reload = () => {
      if (!document.hidden) router.refresh()
    }
    document.addEventListener('visibilitychange', reload)
    window.addEventListener('focus', reload)
    return () => {
      document.removeEventListener('visibilitychange', reload)
      window.removeEventListener('focus', reload)
    }
  }, [router])

  const words = plain(search).split(/\s+/).filter(Boolean)
  const found = words.length
    ? sorted.filter((food) => words.every((word) => plain(food.name).includes(word)))
    : sorted.slice(0, SHOWN_WITHOUT_SEARCH)

  const photos = new Map(foods.map((food) => [food.key, food.imagePath]))

  return (
    <div className="space-y-10">
      <DayTotal entries={entries} />

      <div className="grid gap-10 lg:grid-cols-2">
        <section className="min-w-0">
          <h2 className="mb-3 font-display text-2xl uppercase tracking-tight">Toevoegen</h2>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2" aria-hidden="true" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Wat heb je gegeten?"
              aria-label="Zoek eten"
              maxLength={100}
              className="h-14 rounded-none border-2 border-foreground bg-card pr-4 pl-12 text-lg md:text-lg"
            />
          </div>
          {found.length > 0 && (
            <ul className={LIST}>
              {found.map((food) => (
                <li key={food.key} className={ROW}>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => log(food.name, () => logFood(food.key))}
                    className="group flex h-full w-full items-center gap-3 px-3 py-2 text-left hover:bg-muted"
                  >
                    <Thumbnail name={food.name} imagePath={food.imagePath} />
                    <FoodLabel name={food.name} detail={`${food.amount} ${food.unit}`} food={food} />
                    <Kcal value={kcalOf(food) * food.amount} />
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background group-hover:bg-accent">
                      <Plus className="h-4 w-4" strokeWidth={3} aria-label="Log" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {words.length > 0 && (
            <form
              className="mt-3 space-y-3 border-2 border-dashed border-foreground/40 p-3"
              onSubmit={(e) => {
                e.preventDefault()
                const form = new FormData(e.currentTarget)
                // Een leeg vak telt als 0.
                const value = (field: string) => Number(form.get(field))
                log(search.trim(), async () => {
                  const id = await logOther(search, value('kcal'), {
                    proteinG: value('proteinG'),
                    carbsG: value('carbsG'),
                    fatG: value('fatG'),
                  })
                  setSearch('')
                  return id
                })
              }}
            >
              <div className="flex items-center gap-3">
                <FoodLabel name={search} detail="Staat er niet bij? Vul de kcal in, de rest mag leeg." />
                <Button type="submit" disabled={pending}>
                  Log
                </Button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <OtherInput label="Kcal" name="kcal" min={1} required />
                <OtherInput label="Eiwit (g)" name="proteinG" />
                <OtherInput label="Koolh. (g)" name="carbsG" />
                <OtherInput label="Vet (g)" name="fatG" />
              </div>
            </form>
          )}
        </section>

        <section className="min-w-0">
          <h2 className="mb-3 font-display text-2xl uppercase tracking-tight">Vandaag</h2>
          {entries.length > 0 ? (
            <ul className={LIST}>
              {entries.map((entry) => (
                <EntryRow key={entry.id} entry={entry} imagePath={photos.get(entry.food)} />
              ))}
            </ul>
          ) : (
            <p className="border-2 border-dashed border-foreground/40 p-6 text-center text-muted-foreground">
              Nog niets gelogd.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}

// Met auto-rows-fr zijn alle rijen even hoog, ook als een naam over twee regels loopt.
const LIST = 'mt-3 grid auto-rows-fr grid-cols-1 border-2 border-foreground bg-card'
const ROW = 'min-h-19 border-b border-foreground/20 last:border-b-0'

const MACROS = [
  { key: 'proteinG', label: 'Eiwit', color: 'bg-[#3987e5]' },
  { key: 'carbsG', label: 'Koolhydraten', color: 'bg-[#1baf7a]' },
  { key: 'fatG', label: 'Vet', color: 'bg-[#eda100]' },
] as const

const NUMBER =
  '[appearance:textfield] border-2 border-foreground bg-card px-1 text-center tabular-nums [&::-webkit-inner-spin-button]:appearance-none'

function OtherInput({ label, ...props }: { label: string; name: string; min?: number; required?: boolean }) {
  return (
    <label className="text-center text-xs text-muted-foreground">
      {label}
      <Input
        type="number"
        min={0}
        max={10_000}
        step="any"
        inputMode="decimal"
        className={cn('mt-1 text-foreground', NUMBER)}
        {...props}
      />
    </label>
  )
}

function Thumbnail({
  name,
  imagePath,
  className,
}: {
  name: string
  imagePath?: string | null
  className?: string
}) {
  return (
    <span className={cn('relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-muted', className)}>
      <FoodPhoto name={name} imagePath={imagePath} sizes="48px" className="text-xl" />
    </span>
  )
}

function FoodLabel({ name, detail, food }: { name: string; detail: string; food?: Macros & { amount: number } }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="line-clamp-2 leading-tight font-medium break-words">{name}</span>
      <span className="mt-0.5 block text-xs text-muted-foreground">{detail}</span>
      {/* Alles op 0 betekent dat enkel de kcal bekend is. */}
      {food && MACROS.some(({ key }) => food[key] > 0) && (
        <span className="mt-1 flex gap-2.5 text-xs font-medium tabular-nums">
          {MACROS.map((macro) => (
            <span key={macro.key} className="flex items-center gap-1" title={`${macro.label} in gram`}>
              <MacroBadge macro={macro} />
              <span className="sr-only">{macro.label} in gram</span>
              {Math.round(food[macro.key] * food.amount)}
            </span>
          ))}
        </span>
      )}
    </span>
  )
}

/** Vaste letter en kleur per macro. Het dagtotaal is de legende voor de rijen. */
function MacroBadge({ macro }: { macro: (typeof MACROS)[number] }) {
  return (
    <span
      aria-hidden="true"
      className={cn('flex size-4 shrink-0 items-center justify-center rounded-sm text-[10px] leading-none font-bold text-foreground', macro.color)}
    >
      {macro.label[0]}
    </span>
  )
}

function Kcal({ value }: { value: number }) {
  return (
    <span className="shrink-0 text-right leading-tight font-semibold tabular-nums">
      {Math.round(value)}
      <span className="block text-xs font-normal text-muted-foreground">kcal</span>
    </span>
  )
}

function DayTotal({ entries }: { entries: FoodEntry[] }) {
  const sum = (value: (entry: FoodEntry) => number) =>
    Math.round(entries.reduce((total, entry) => total + value(entry) * entry.amount, 0))

  return (
    <section className="grid border-2 border-foreground bg-card shadow-[6px_6px_0_0_var(--foreground)] sm:grid-cols-2">
      <div className="p-5">
        <h2 className="text-sm text-muted-foreground">Vandaag gegeten</h2>
        <p className="mt-1 font-display text-6xl leading-none tabular-nums">
          {sum(kcalOf)} <span className="text-2xl">kcal</span>
        </p>
      </div>
      <dl className="grid grid-cols-3 divide-x-2 divide-foreground border-t-2 border-foreground sm:border-t-0 sm:border-l-2">
        {MACROS.map((macro) => (
          <div key={macro.key} className="flex flex-col-reverse justify-center gap-1 px-1 py-3 text-center">
            <dt className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
              <MacroBadge macro={macro} />
              {macro.label}
            </dt>
            <dd className="font-display text-2xl leading-tight tabular-nums">{sum((entry) => entry[macro.key])} g</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function EntryRow({ entry, imagePath }: { entry: FoodEntry; imagePath?: string | null }) {
  const router = useRouter()
  // Wat je intikt, tot het bewaard is.
  const [draft, setDraft] = useState<string | null>(null)

  function failed(message: string) {
    toast.error(message, { description: entry.name })
    router.refresh()
  }
  async function save() {
    if (draft === null) return
    try {
      await changeAmount(entry.id, Number(draft))
    } catch {
      failed('Hoeveelheid niet bewaard')
    }
    setDraft((latest) => (latest === draft ? null : latest))
  }

  return (
    <li className={`flex items-center gap-3 px-3 py-2 ${ROW}`}>
      <Thumbnail name={entry.name} imagePath={imagePath} className="hidden sm:block" />
      <FoodLabel name={entry.name} detail={entry.unit} food={entry} />
      <Kcal value={kcalOf(entry) * entry.amount} />
      <Input
        type="number"
        min={0}
        step="any"
        inputMode="decimal"
        value={draft ?? entry.amount}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={save}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        className={cn('w-14', NUMBER)}
        aria-label={`Hoeveelheid ${entry.name} in ${entry.unit}`}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => unlogFood(entry.id).catch(() => failed('Niet verwijderd'))}
        aria-label={`Verwijder ${entry.name}`}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </li>
  )
}
