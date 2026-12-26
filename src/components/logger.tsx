'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { FoodPhoto } from '@/components/food-photo'
import { MACROS, MacroBadge, MacroLine } from '@/components/macros'
import { SearchInput } from '@/components/search-input'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLogFood } from '@/components/use-log-food'
import type { FoodEntry } from '@/db/schema'
import type { Food } from '@/lib/foods'
import { changeAmount, changeGoal, logFood, logOther, unlogFood } from '@/lib/logger-actions'
import { kcalOf, type Macros } from '@/lib/nutrition'
import { matcher } from '@/lib/search'
import { cn } from '@/lib/utils'

const SHOWN_WITHOUT_SEARCH = 5

export function Logger({
  foods,
  entries,
  goal,
  past,
}: {
  foods: Food[]
  entries: FoodEntry[]
  goal: number | null
  /** De vorige dag die je bekijkt, leeg voor vandaag. */
  past?: string
}) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const { log, pending } = useLogFood(past)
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

  const matches = matcher(search)
  const found = matches ? sorted.filter((food) => matches(food.name)) : sorted.slice(0, SHOWN_WITHOUT_SEARCH)

  const photos = new Map(foods.map((food) => [food.key, food.imagePath]))

  return (
    <div className="space-y-10">
      <DayTotal entries={entries} goal={goal} past={past} />

      <div className="grid gap-10 lg:grid-cols-2">
        <section className="min-w-0">
          <h2 className="mb-3 font-display text-2xl uppercase tracking-tight">Toevoegen</h2>
          <SearchInput value={search} onChange={setSearch} placeholder="Wat heb je gegeten?" label="Zoek eten" />
          {found.length > 0 && (
            <ul className={LIST}>
              {found.map((food) => (
                <li key={food.key} className={ROW}>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => log(food.name, () => logFood(food.key, past))}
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
          {matches && (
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
                  }, past)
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
                <OtherInput label="Protein (g)" name="proteinG" />
                <OtherInput label="Carbs (g)" name="carbsG" />
                <OtherInput label="Fat (g)" name="fatG" />
              </div>
            </form>
          )}
        </section>

        <section className="min-w-0">
          <h2 className="mb-3 font-display text-2xl uppercase tracking-tight">{past ? 'Gegeten' : 'Vandaag'}</h2>
          {entries.length > 0 ? (
            <ul className={LIST}>
              {entries.map((entry) => (
                <EntryRow key={entry.id} entry={entry} past={past} imagePath={photos.get(entry.food)} />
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

const NUMBER =
  'h-8 rounded-lg [appearance:textfield] px-1 text-center tabular-nums [&::-webkit-inner-spin-button]:appearance-none'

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
      {food && <MacroLine macros={food} amount={food.amount} className="mt-1" />}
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

function DayTotal({ entries, goal, past }: { entries: FoodEntry[]; goal: number | null; past?: string }) {
  const sum = (value: (entry: FoodEntry) => number) =>
    Math.round(entries.reduce((total, entry) => total + value(entry) * entry.amount, 0))

  const kcal = sum(kcalOf)

  return (
    <section className="grid border-2 border-foreground bg-card shadow-[6px_6px_0_0_var(--foreground)] sm:grid-cols-2">
      <div className="p-5">
        <h2 className="text-sm text-muted-foreground">{past ? 'Gegeten' : 'Vandaag gegeten'}</h2>
        <p className="mt-1 font-display text-6xl leading-none tabular-nums">
          {kcal} <span className="text-2xl">kcal</span>
        </p>
        {goal && (
          <div className="mt-4 h-3 border-2 border-foreground" aria-hidden="true">
            <div className="h-full bg-accent" style={{ width: `${Math.min(100, (kcal / goal) * 100)}%` }} />
          </div>
        )}
        <div className="mt-3 flex items-center justify-between gap-3 text-sm">
          <p className="font-medium tabular-nums">
            {!goal
              ? 'Vul je doel in om te zien wat je nog over hebt.'
              : kcal > goal
                ? `${kcal - goal} kcal boven je doel`
                : `Nog ${goal - kcal} kcal over`}
          </p>
          <GoalInput key={goal} goal={goal} />
        </div>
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

function GoalInput({ goal }: { goal: number | null }) {
  const [draft, setDraft] = useState(goal?.toString() ?? '')

  async function save(input: HTMLInputElement) {
    // Bij iets als '12e' geeft de browser een lege waarde: dat mag je doel niet wissen.
    const next = input.validity.badInput ? NaN : draft === '' ? null : Number(draft)
    if (next === goal) return
    try {
      await changeGoal(next)
    } catch {
      input.value = ''
      setDraft(goal?.toString() ?? '')
      toast.error('Doel niet bewaard', { description: 'Vul een getal tussen 500 en 10000 in.' })
    }
  }

  return (
    <label className="flex shrink-0 items-center gap-2 text-muted-foreground">
      Doel
      <Input
        type="number"
        min={500}
        max={10_000}
        inputMode="numeric"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={(e) => save(e.currentTarget)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        className={cn('w-18 text-foreground', NUMBER)}
        placeholder="kcal"
        aria-label="Doel in kcal per dag"
      />
    </label>
  )
}

function EntryRow({ entry, past, imagePath }: { entry: FoodEntry; past?: string; imagePath?: string | null }) {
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
      await changeAmount(entry.id, Number(draft), past)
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
        onClick={() => unlogFood(entry.id, past).catch(() => failed('Niet verwijderd'))}
        aria-label={`Verwijder ${entry.name}`}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </li>
  )
}
