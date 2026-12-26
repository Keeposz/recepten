export type Macros = {
  proteinG: number
  carbsG: number
  fatG: number
  /** Enkel ingevuld als de macro's niet gekend zijn. */
  kcal?: number | null
}

/** Kilocalorieën uit macro's — 4 kcal/g eiwit & koolhydraten, 9 kcal/g vet. */
export function kcalOf({ proteinG, carbsG, fatG, kcal }: Macros): number {
  return kcal ?? proteinG * 4 + carbsG * 4 + fatG * 9
}

/** Hele getallen zonder decimaal, anders op 1 decimaal. */
export function formatGrams(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}
