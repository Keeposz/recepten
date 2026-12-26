import type { Macros } from '@/lib/nutrition'
import { cn } from '@/lib/utils'

export const MACROS = [
  { key: 'proteinG', label: 'Protein', color: 'bg-[#3987e5]' },
  { key: 'carbsG', label: 'Carbs', color: 'bg-[#1baf7a]' },
  { key: 'fatG', label: 'Fat', color: 'bg-[#eda100]' },
] as const

/** Vaste letter en kleur per macro, overal dezelfde. */
export function MacroBadge({ macro }: { macro: (typeof MACROS)[number] }) {
  return (
    <span
      aria-hidden="true"
      className={cn('flex size-4 shrink-0 items-center justify-center rounded-sm text-[10px] leading-none font-bold text-foreground', macro.color)}
    >
      {macro.label[0]}
    </span>
  )
}

/** De macro's op één regel. Alles op 0 betekent dat enkel de kcal bekend is: dan staat er niets. */
export function MacroLine({ macros, amount = 1, className }: { macros: Macros; amount?: number; className?: string }) {
  if (!MACROS.some(({ key }) => macros[key] > 0)) return null
  return (
    <span className={cn('flex gap-2.5 text-xs font-medium tabular-nums', className)}>
      {MACROS.map((macro) => (
        <span key={macro.key} className="flex items-center gap-1" title={`${macro.label} in grams`}>
          <MacroBadge macro={macro} />
          <span className="sr-only">{macro.label} in grams</span>
          {Math.round(macros[macro.key] * amount)}
        </span>
      ))}
    </span>
  )
}
