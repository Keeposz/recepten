export type Macros = {
  proteinG: number
  carbsG: number
  fatG: number
  /** Zelf ingevuld, gaat voor op de som van de macro's. */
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
