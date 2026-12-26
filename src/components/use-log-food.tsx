'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'

import { logFood, unlogFood } from '@/lib/logger-actions'

/** Logt met één tik, met een melding waarmee je het ongedaan maakt. */
export function useLogFood() {
  const [pending, startTransition] = useTransition()

  function undo(id: number) {
    unlogFood(id).catch(() => toast.error('Niet ongedaan gemaakt, probeer opnieuw'))
  }
  function log(food: { key: string; name: string }) {
    startTransition(async () => {
      try {
        const id = await logFood(food.key)
        toast.success('Gelogd', {
          description: food.name,
          action: { label: 'Ongedaan maken', onClick: () => undo(id) },
        })
      } catch {
        toast.error('Niet gelogd, probeer opnieuw', { description: food.name })
      }
    })
  }
  return { log, pending }
}
