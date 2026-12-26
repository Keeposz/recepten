'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'

import { unlogFood } from '@/lib/logger-actions'

/** Logt met één tik, met een melding waarmee je het ongedaan maakt. */
export function useLogFood() {
  const [pending, startTransition] = useTransition()

  function undo(id: number) {
    unlogFood(id).catch(() => toast.error('Niet ongedaan gemaakt, probeer opnieuw'))
  }
  function log(name: string, save: () => Promise<number>) {
    startTransition(async () => {
      try {
        const id = await save()
        toast.success('Gelogd', {
          description: name,
          action: { label: 'Ongedaan maken', onClick: () => undo(id) },
        })
      } catch {
        toast.error('Niet gelogd, probeer opnieuw', { description: name })
      }
    })
  }
  return { log, pending }
}
