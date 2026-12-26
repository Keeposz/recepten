'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLogFood } from '@/components/use-log-food'
import type { FoodEntry } from '@/db/schema'
import type { Food } from '@/lib/foods'
import { changeAmount, logFood, logOther, unlogFood } from '@/lib/logger-actions'
import { kcalOf, type Macros } from '@/lib/nutrition'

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

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <section className="min-w-0">
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Wat heb je gegeten?"
          aria-label="Zoek eten"
          maxLength={100}
          className="h-14 rounded-none border-2 border-foreground px-4 text-lg md:text-lg"
        />
        <ul className="mt-3 border-2 border-foreground">
          {found.map((food) => (
            <li key={food.key} className="border-b border-foreground/20 last:border-b-0">
              <button
                type="button"
                disabled={pending}
                onClick={() => log(food.name, () => logFood(food.key))}
                className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-accent/10"
              >
                <FoodLabel {...food} />
                <Plus className="h-5 w-5 shrink-0 text-accent" strokeWidth={3} aria-label="Log" />
              </button>
            </li>
          ))}
          {words.length > 0 && (
            <li className="px-4 py-3">
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  const kcal = Number(new FormData(e.currentTarget).get('kcal'))
                  log(search.trim(), async () => {
                    const id = await logOther(search, kcal)
                    setSearch('')
                    return id
                  })
                }}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium break-words">{search}</span>
                  <span className="font-mono text-xs text-muted-foreground">Staat er niet bij? Vul de kcal in.</span>
                </span>
                <Input
                  name="kcal"
                  type="number"
                  required
                  min={1}
                  max={10_000}
                  inputMode="numeric"
                  placeholder="kcal"
                  aria-label={`Kcal van ${search}`}
                  className="w-20 border-2 border-foreground text-center tabular-nums"
                />
                <Button type="submit" disabled={pending}>
                  Log
                </Button>
              </form>
            </li>
          )}
        </ul>
      </section>

      <Today entries={entries} />
    </div>
  )
}

function FoodLabel({ name, amount, unit, ...macros }: Macros & { name: string; amount: number; unit: string }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block font-medium">{name}</span>
      <span className="font-mono text-xs text-muted-foreground">
        {amount} {unit} · {Math.round(kcalOf(macros) * amount)} kcal
      </span>
    </span>
  )
}

function Today({ entries }: { entries: FoodEntry[] }) {
  const sum = (value: (entry: FoodEntry) => number) =>
    Math.round(entries.reduce((total, entry) => total + value(entry) * entry.amount, 0))

  return (
    <section className="min-w-0">
      <div className="border-2 border-foreground bg-card p-5 shadow-[6px_6px_0_0_var(--foreground)]">
        <h2 className="font-display text-2xl uppercase tracking-tight">Vandaag gegeten</h2>
        <p className="mt-2 font-display text-5xl leading-none tabular-nums">
          {sum(kcalOf)} <span className="text-2xl">kcal</span>
        </p>
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          {sum((e) => e.proteinG)} g eiwit · {sum((e) => e.carbsG)} g koolh. · {sum((e) => e.fatG)} g vet
        </p>
        {entries.length > 0 && (
          <ul className="mt-4 border-t-2 border-foreground">
            {entries.map((entry) => (
              <EntryRow key={entry.id} entry={entry} />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function EntryRow({ entry }: { entry: FoodEntry }) {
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
    <li className="flex items-center gap-2 border-b border-foreground/20 py-2 last:border-b-0">
      <FoodLabel {...entry} />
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
        className="w-16 border-2 border-foreground text-center tabular-nums"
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
