import { Logger } from '@/components/logger'
import { WeekStrip } from '@/components/week-strip'
import { eatenSince, listEntries, listFoods } from '@/lib/food-log'
import { getKcalGoal } from '@/lib/goal'
import { lastDays, pastDay, today } from '@/lib/today'

export const dynamic = 'force-dynamic'

export default async function LoggerPage({ searchParams }: { searchParams: Promise<{ dag?: string }> }) {
  const past = pastDay((await searchParams).dag)
  const day = past ?? today()
  const week = lastDays(7)
  const [foods, entries, goal, eaten] = await Promise.all([
    listFoods(),
    listEntries(day),
    getKcalGoal(),
    eatenSince(week[0]!),
  ])
  const kcal = new Map(eaten.map((total) => [total.date, total.kcal]))

  return (
    <main className="mx-auto max-w-5xl px-6 py-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h1 className="font-display text-5xl uppercase leading-[0.95] tracking-tight sm:text-6xl">Loggen</h1>
        <p className="text-muted-foreground first-letter:uppercase">
          {new Date(`${day}T12:00`).toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </div>
      <div className="mb-6">
        <WeekStrip days={week.map((date) => ({ date, kcal: kcal.get(date) ?? 0 }))} selected={day} goal={goal} />
      </div>
      <Logger key={day} foods={foods} entries={entries} goal={goal} past={past} />
    </main>
  )
}
