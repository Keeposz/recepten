'use client'

import { Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useLogFood } from '@/components/use-log-food'
import { logFood } from '@/lib/logger-actions'

export function AddToLoggerButton({ slug, title }: { slug: string; title: string }) {
  const { log, pending } = useLogFood()

  return (
    <Button
      variant="pop"
      className="h-9 px-3 text-xs"
      disabled={pending}
      onClick={() => log(title, () => logFood(slug))}
    >
      <Plus className="size-3.5" strokeWidth={3} />
      Log
    </Button>
  )
}
