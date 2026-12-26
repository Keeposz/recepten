export type Macros = {
  proteinG: number
  carbsG: number
  fatG: number
}

/** Kilocalorieën uit macro's — 4 kcal/g eiwit & koolhydraten, 9 kcal/g vet. */
export function kcalOf({ proteinG, carbsG, fatG }: Macros): number {
  return proteinG * 4 + carbsG * 4 + fatG * 9
}

/** Hele getallen zonder decimaal, anders op 1 decimaal. */
export function formatGrams(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}
