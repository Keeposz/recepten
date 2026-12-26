import { Logger } from '@/components/logger'
import { listEntries, listFoods } from '@/lib/food-log'
import { today } from '@/lib/today'

export const dynamic = 'force-dynamic'

export default async function LoggerPage() {
  const [foods, entries] = await Promise.all([listFoods(), listEntries(today())])

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h1 className="font-display text-5xl uppercase leading-[0.95] tracking-tight sm:text-6xl">Loggen</h1>
        <p className="text-muted-foreground first-letter:uppercase">
          {new Date().toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </div>
      <Logger foods={foods} entries={entries} />
    </main>
  )
}
