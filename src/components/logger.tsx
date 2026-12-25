'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { loadToday, saveLog } from '@/lib/logger-actions'
import { MEALS, emptyLog, totalsOf, type Log, type LogChange, type MealId } from '@/lib/logger-store'
import {
  BREAD,
  DAY_TYPES,
  MAINTENANCE_KCAL,
  SANDWICH,
  SIDES,
  dayTarget,
  formatGrams,
  kcalOf,
  scaleMacros,
  type BreadVariant,
  type Macros,
  type PastaVariant,
  type RiceVariant,
} from '@/lib/nutrition'
import type { LoggerRecipe } from '@/lib/queries'

function round(n: number): number {
  return Math.round(n)
}

export function Logger({ recipes }: { recipes: LoggerRecipe[] }) {
  const [log, setLog] = useState(() => emptyLog(''))
  const [loaded, setLoaded] = useState(false)
  const changes = useRef(0)
  const { dayType, meals, sides } = log

  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes])
  const totals = useMemo(() => totalsOf(log, recipes), [log, recipes])

  // Haal de dag op, ook als je terugkomt: een ander toestel kan intussen iets gelogd hebben.
  useEffect(() => {
    const load = async () => {
      if (document.hidden) return
      const before = changes.current
      try {
        const latest = await loadToday()
        // Wat je tijdens het laden intikte, is nieuwer.
        if (before === changes.current) setLog(latest)
        setLoaded(true)
      } catch {
        toast.error('De dag kon niet geladen worden, herlaad de pagina')
      }
    }
    load()
    document.addEventListener('visibilitychange', load)
    window.addEventListener('focus', load)
    return () => {
      document.removeEventListener('visibilitychange', load)
      window.removeEventListener('focus', load)
    }
  }, [])

  async function change(part: LogChange) {
    const number = ++changes.current
    setLog({
      ...log,
      dayType: part.dayType ?? dayType,
      meals: { ...meals, ...part.meals },
      sides: { ...sides, ...part.sides },
    })
    try {
      const latest = await saveLog(log.date, part)
      if (number === changes.current) setLog(latest)
    } catch {
      setLoaded(false)
      toast.error('Niet bewaard, herlaad de pagina')
    }
  }
  const setSides = (part: LogChange['sides']) => change({ sides: part })
  const setMeal = (mealId: MealId, items: Log['meals'][MealId]) => change({ meals: { [mealId]: items } })

  const target = dayTarget(dayType)

  function setPortions(mealId: MealId, index: number, portions: number) {
    setMeal(mealId, meals[mealId].map((it, i) => (i === index ? { ...it, portions } : it)))
  }
  function removeItem(mealId: MealId, index: number) {
    setMeal(mealId, meals[mealId].filter((_, i) => i !== index))
  }
  function clearDay() {
    const { meals, sides } = emptyLog('')
    change({ meals, sides })
  }

  const itemCount =
    MEALS.reduce((sum, m) => sum + meals[m.id].length, 0) +
    (sides.riceRawG > 0 ? 1 : 0) +
    (sides.pastaRawG > 0 ? 1 : 0) +
    (sides.breadCount > 0 ? 1 : 0) +
    (sides.sandwichCount > 0 ? 1 : 0)

  const bars = [
    { key: 'kcal', label: 'kcal', current: round(totals.kcal), target: round(target.kcal), unit: '' },
    { key: 'protein', label: 'Eiwit', current: totals.proteinG, target: target.proteinG, unit: ' g' },
    { key: 'carbs', label: 'Koolhydraten', current: totals.carbsG, target: target.carbsG, unit: ' g' },
    { key: 'fat', label: 'Vet', current: totals.fatG, target: target.fatG, unit: ' g' },
  ]

  return (
    <fieldset disabled={!loaded} className="grid min-w-0 gap-8 lg:grid-cols-[1fr_360px]">
      <div className="min-w-0 space-y-8">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Dagtype
            </h2>
            {itemCount > 0 && (
              <button
                type="button"
                onClick={clearDay}
                className="font-mono text-xs uppercase tracking-wider text-muted-foreground underline hover:text-foreground"
              >
                Dag leegmaken
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {DAY_TYPES.map((dt) => {
              const active = dt.id === dayType
              return (
                <button
                  key={dt.id}
                  type="button"
                  onClick={() => change({ dayType: dt.id })}
                  className={`border-2 border-foreground px-3 py-1.5 text-left transition-transform ${
                    active
                      ? 'bg-accent text-accent-foreground shadow-[3px_3px_0_0_var(--foreground)]'
                      : 'bg-background hover:-translate-y-[1px]'
                  }`}
                >
                  <span className="block font-display text-sm uppercase leading-none tracking-wide">
                    {dt.label}
                  </span>
                  <span className="mt-1 block font-mono text-[10px] uppercase tracking-wider opacity-70">
                    {dt.carbsG} g kh{dt.hint ? ` · ${dt.hint}` : ''}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {MEALS.map((meal) => (
          <section key={meal.id}>
            <h2 className="mb-3 font-display text-2xl uppercase tracking-tight">{meal.label}</h2>
            {meals[meal.id].length === 0 ? (
              <p className="border-2 border-dashed border-foreground/25 px-4 py-3 text-sm text-muted-foreground">
                Nog niets gelogd.
              </p>
            ) : (
              <ul className="space-y-2">
                {meals[meal.id].map((item, index) => {
                  const r = byId.get(item.recipeId)
                  if (!r) return null
                  const kcal = round(
                    kcalOf({
                      proteinG: (r.proteinG ?? 0) * item.portions,
                      carbsG: (r.carbsG ?? 0) * item.portions,
                      fatG: (r.fatG ?? 0) * item.portions,
                    }),
                  )
                  return (
                    <li
                      key={`${meal.id}-${index}`}
                      className="flex items-center gap-3 border-2 border-foreground px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{r.title}</p>
                        <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                          {kcal} kcal · E {formatGrams((r.proteinG ?? 0) * item.portions)} · K{' '}
                          {formatGrams((r.carbsG ?? 0) * item.portions)} · V{' '}
                          {formatGrams((r.fatG ?? 0) * item.portions)}
                        </p>
                      </div>
                      <Input
                        type="number"
                        min={0}
                        step="any"
                        inputMode="decimal"
                        value={item.portions}
                        onChange={(e) =>
                          setPortions(meal.id, index, Math.max(0, Number(e.target.value) || 0))
                        }
                        className="w-16 text-center tabular-nums"
                        aria-label="Porties"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeItem(meal.id, index)}
                        aria-label="Verwijderen"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        ))}

        {/* Rijst & pasta, per droog gewicht */}
        <section>
          <h2 className="mb-1 font-display text-2xl uppercase tracking-tight">Rijst &amp; pasta</h2>
          <p className="mb-3 text-sm text-muted-foreground">
            Hoeveel <strong>droge</strong> rijst/pasta je neemt.{' '}
            <span className="text-muted-foreground/80">
              (Gekookt = zelfde kcal, enkel meer water.)
            </span>
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <AmountInput
              label={SIDES.rice.label}
              variants={Object.entries(SIDES.rice.variants).map(([id, v]) => ({
                id,
                label: v.label,
                per: v.per100g,
              }))}
              variant={sides.riceVariant}
              amount={sides.riceRawG}
              step={5}
              unitSuffix="g"
              perLabel="droog · per 100 g"
              toFactor={(g) => g / 100}
              onVariant={(id) => setSides({ riceVariant: id as RiceVariant })}
              onAmount={(g) => setSides({ riceRawG: g })}
            />
            <AmountInput
              label={SIDES.pasta.label}
              variants={Object.entries(SIDES.pasta.variants).map(([id, v]) => ({
                id,
                label: v.label,
                per: v.per100g,
              }))}
              variant={sides.pastaVariant}
              amount={sides.pastaRawG}
              step={5}
              unitSuffix="g"
              perLabel="droog · per 100 g"
              toFactor={(g) => g / 100}
              onVariant={(id) => setSides({ pastaVariant: id as PastaVariant })}
              onAmount={(g) => setSides({ pastaRawG: g })}
            />
          </div>
        </section>

        {/* Brood & sandwiches, per stuk — vooral voor de lunch */}
        <section>
          <h2 className="mb-1 font-display text-2xl uppercase tracking-tight">Brood &amp; sandwich</h2>
          <p className="mb-3 text-sm text-muted-foreground">
            Aantal sneetjes of broodjes — handig voor je lunch.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <AmountInput
              label={BREAD.label}
              variants={Object.entries(BREAD.variants).map(([id, v]) => ({
                id,
                label: v.label,
                per: v.per1,
              }))}
              variant={sides.breadVariant}
              amount={sides.breadCount}
              step={1}
              unitSuffix="×"
              perLabel="per sneetje"
              toFactor={(c) => c}
              onVariant={(id) => setSides({ breadVariant: id as BreadVariant })}
              onAmount={(c) => setSides({ breadCount: c })}
            />
            <AmountInput
              label={SANDWICH.label}
              variants={Object.entries(SANDWICH.variants).map(([id, v]) => ({
                id,
                label: v.label,
                per: v.per1,
              }))}
              variant="sandwich"
              amount={sides.sandwichCount}
              step={1}
              unitSuffix="×"
              perLabel="per stuk"
              toFactor={(c) => c}
              onVariant={() => {}}
              onAmount={(c) => setSides({ sandwichCount: c })}
            />
          </div>
        </section>
      </div>

      <aside className="lg:sticky lg:top-20 lg:self-start">
        <div className="border-2 border-foreground bg-card p-5 shadow-[6px_6px_0_0_var(--foreground)]">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-2xl uppercase tracking-tight">Vandaag</h2>
            <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              {target.label}
            </span>
          </div>
          <div className="space-y-4">
            {bars.map(({ key, ...bar }) => (
              <Bar key={key} {...bar} />
            ))}
          </div>
          <p className="mt-4 border-t-2 border-foreground/15 pt-3 font-mono text-[11px] leading-5 text-muted-foreground">
            Onderhoud ≈ {MAINTENANCE_KCAL} kcal (referentie). kcal-doel volgt uit je macro’s en
            stijgt vanzelf op zwaardere dagen.
          </p>
        </div>
      </aside>
    </fieldset>
  )
}

function AmountInput({
  label,
  variants,
  variant,
  amount,
  step,
  unitSuffix,
  perLabel,
  toFactor,
  onVariant,
  onAmount,
}: {
  label: string
  variants: { id: string; label: string; per: Macros }[]
  variant: string
  amount: number
  step: number
  unitSuffix: string
  perLabel: string
  toFactor: (amount: number) => number
  onVariant: (id: string) => void
  onAmount: (amount: number) => void
}) {
  const current = variants.find((v) => v.id === variant) ?? variants[0]
  const per = current.per
  const macros = scaleMacros(per, toFactor(amount))
  return (
    <div className="border-2 border-foreground px-3 py-2.5">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm uppercase tracking-wide">{label}</p>
          {variants.length > 1 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {variants.map((v) => {
                const active = v.id === current.id
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onVariant(v.id)}
                    className={`border-2 border-foreground px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                      active
                        ? 'bg-foreground text-background'
                        : 'bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {v.label}
                  </button>
                )
              })}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Input
            type="number"
            min={0}
            step={step}
            inputMode="numeric"
            value={amount || ''}
            onChange={(e) => onAmount(Math.max(0, Number(e.target.value) || 0))}
            className="w-20 text-center tabular-nums"
            aria-label={`${label} aantal`}
          />
          <span className="font-mono text-xs text-muted-foreground">{unitSuffix}</span>
        </div>
      </div>
      <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
        {perLabel}: E {formatGrams(per.proteinG)} · K {formatGrams(per.carbsG)} · V{' '}
        {formatGrams(per.fatG)}
      </p>
      {amount > 0 && (
        <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-foreground">
          = {round(kcalOf(macros))} kcal · E {formatGrams(macros.proteinG)} · K{' '}
          {formatGrams(macros.carbsG)} · V {formatGrams(macros.fatG)}
        </p>
      )}
    </div>
  )
}

function Bar({
  label,
  current,
  target,
  unit,
}: {
  label: string
  current: number
  target: number
  unit: string
}) {
  const pct = target > 0 ? (current / target) * 100 : 0
  const over = current > target
  const remaining = target - current
  const fmt = unit === ' g' ? formatGrams : (n: number) => String(round(n))

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="font-display text-sm uppercase tracking-wide">{label}</span>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {fmt(current)}
          {unit} / {fmt(target)}
          {unit}
        </span>
      </div>
      <div className="h-4 w-full overflow-hidden border-2 border-foreground bg-background">
        <div
          className={`h-full ${over ? 'bg-destructive' : 'bg-accent'}`}
          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
        />
      </div>
      <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
        {over ? `${fmt(-remaining)}${unit} over` : `nog ${fmt(remaining)}${unit}`} · {round(pct)}%
      </div>
    </div>
  )
}
