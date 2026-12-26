'use client'

import { useEffect, useState } from 'react'
import { Minus, Plus, Sun } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { scaleQuantity } from '@/lib/scale'

type Ingredient = { id: number; quantity: string | null; name: string }

/** De ingrediënten om af te vinken, omgerekend naar het aantal porties dat je maakt. */
export function IngredientList({ ingredients, servings }: { ingredients: Ingredient[]; servings: number | null }) {
  const [wanted, setWanted] = useState(servings)

  return (
    <section className="mb-12">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 className="font-display text-3xl uppercase tracking-tight">Ingrediënten</h2>
        <div className="flex items-center gap-3">
          {/* Zonder porties is er niets om van uit te gaan. */}
          {servings && wanted ? (
            <div className="flex items-center border-2 border-foreground bg-card print:border-0">
              <Button
                variant="ghost"
                size="icon-lg"
                className="rounded-none print:hidden"
                disabled={wanted <= 1}
                onClick={() => setWanted(wanted - 1)}
                aria-label="Een portie minder"
              >
                <Minus />
              </Button>
              <span role="status" className="min-w-20 text-center text-sm font-medium tabular-nums">
                {wanted} {wanted === 1 ? 'portie' : 'porties'}
              </span>
              <Button
                variant="ghost"
                size="icon-lg"
                className="rounded-none print:hidden"
                disabled={wanted >= 99}
                onClick={() => setWanted(wanted + 1)}
                aria-label="Een portie meer"
              >
                <Plus />
              </Button>
            </div>
          ) : null}
          <KeepAwake />
        </div>
      </div>
      <ul className="border-2 border-foreground bg-card">
        {ingredients.map(({ id, quantity, name }) => (
          <li key={id} className="border-b border-foreground/20 last:border-b-0">
            <label className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-muted has-checked:text-muted-foreground has-checked:line-through">
              <input type="checkbox" className="size-5 shrink-0 accent-accent print:hidden" />
              <span className="w-24 shrink-0 font-mono text-sm font-semibold tabular-nums text-accent">
                {quantity && scaleQuantity(quantity, servings && wanted ? wanted / servings : 1)}
              </span>
              <span className="min-w-0 flex-1">{name}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Houdt het scherm aan tijdens het koken. */
function KeepAwake() {
  const [on, setOn] = useState(false)

  useEffect(() => {
    if (!on) return
    let lock: WakeLockSentinel | undefined
    let stopped = false
    // De browser laat het los zodra je naar een andere app gaat: vraag het opnieuw als je terug bent.
    const request = async () => {
      if (document.hidden) return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (stopped) await next.release()
        else lock = next
      } catch {
        // Ging je net weg, dan volgt een nieuwe poging als je terug bent.
        if (stopped || document.hidden) return
        setOn(false)
        toast.error('Het scherm aanhouden lukt niet op dit toestel')
      }
    }
    request()
    document.addEventListener('visibilitychange', request)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', request)
      lock?.release()
    }
  }, [on])

  return (
    <Button
      variant={on ? 'default' : 'outline'}
      className="h-10 rounded-none border-2 border-foreground print:hidden"
      aria-pressed={on}
      onClick={() => setOn(!on)}
    >
      <Sun />
      Scherm aan
    </Button>
  )
}
