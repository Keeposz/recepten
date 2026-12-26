import Link from 'next/link'

import { cn } from '@/lib/utils'

const HEIGHT = 48

/** De laatste dagen naast elkaar. De streep is je doel. */
export function WeekStrip({
  days,
  selected,
  goal,
}: {
  days: { date: string; kcal: number }[]
  selected: string
  goal: number | null
}) {
  const highest = Math.max(goal ?? 0, ...days.map((day) => day.kcal), 1)
  const height = (kcal: number) => Math.round((kcal / highest) * HEIGHT)

  return (
    <nav aria-label="Vorige dagen" className="grid grid-cols-7 border-2 border-foreground bg-card">
      {days.map(({ date, kcal }, index) => {
        const at = new Date(`${date}T12:00`)
        const isToday = index === days.length - 1
        const active = date === selected
        return (
          <Link
            key={date}
            href={isToday ? '/logger' : `/logger?dag=${date}`}
            aria-current={active ? 'date' : undefined}
            aria-label={`${at.toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' })}, ${Math.round(kcal)} kcal`}
            className={cn(
              'flex flex-col items-center gap-1 border-r border-foreground/20 pt-3 pb-2 text-xs last:border-r-0',
              active ? 'bg-foreground text-background' : 'hover:bg-muted',
            )}
          >
            <span className="relative flex w-full items-end justify-center" style={{ height: HEIGHT }}>
              <span className="w-5 bg-accent" style={{ height: height(kcal) }} />
              {goal && (
                <span className="absolute inset-x-0 border-t-2 border-dashed border-current/40" style={{ bottom: height(goal) - 2 }} />
              )}
            </span>
            <span className="font-medium tabular-nums">{kcal ? Math.round(kcal) : '–'}</span>
            <span className={active ? undefined : 'text-muted-foreground'}>
              {at.toLocaleDateString('nl-BE', { weekday: 'short' })} {at.getDate()}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
