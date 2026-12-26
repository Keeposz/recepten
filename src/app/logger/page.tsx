import { Logger } from '@/components/logger'
import { listEntries, listFoods } from '@/lib/food-log'
import { today } from '@/lib/today'

export const dynamic = 'force-dynamic'

export default async function LoggerPage() {
  const [foods, entries] = await Promise.all([listFoods(), listEntries(today())])

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="mb-6 font-display text-5xl uppercase leading-[0.95] tracking-tight sm:text-6xl">Loggen</h1>
      <Logger foods={foods} entries={entries} />
    </main>
  )
}
