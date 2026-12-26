'use client'

import { Plus } from 'lucide-react'

import { useLogFood } from '@/components/use-log-food'
import { logFood } from '@/lib/logger-actions'

export function AddToLoggerButton({ slug, title }: { slug: string; title: string }) {
  const { log, pending } = useLogFood()

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => log(title, () => logFood(slug))}
      className="inline-flex items-center gap-1.5 border-2 border-foreground bg-accent px-3 py-2 font-display uppercase text-xs tracking-wide text-accent-foreground shadow-[3px_3px_0_0_var(--foreground)] transition-transform hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_0_var(--foreground)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_0_var(--foreground)] disabled:opacity-60"
    >
      <Plus className="h-3.5 w-3.5" strokeWidth={3} />
      Log
    </button>
  )
}
