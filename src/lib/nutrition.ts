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

/** De voedingswaarde van een recept: wat niet ingevuld is, is null. */
export type Nutrition = { [K in keyof Required<Macros>]: number | null }

/** Een lege macro telt als 0. Null als er niets ingevuld is. */
export function nutritionOf({ proteinG, carbsG, fatG, kcal }: Nutrition): Macros | null {
  if (proteinG == null && carbsG == null && fatG == null && kcal == null) return null
  return { proteinG: proteinG ?? 0, carbsG: carbsG ?? 0, fatG: fatG ?? 0, kcal }
}

/** Hele getallen zonder decimaal, anders op 1 decimaal. */
export function formatGrams(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}
