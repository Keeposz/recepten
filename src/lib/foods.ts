import type { Macros } from '@/lib/nutrition'

/** Iets wat je kan loggen. De macro's gelden per eenheid: per portie, per gram of per stuk. */
export type Food = Macros & {
  key: string
  name: string
  unit: string
  /** Wat één tik logt. */
  amount: number
  imagePath?: string | null
}

/** De macro's zijn die van `amount`, dus van 100 g of van 1 stuk. */
const basic =
  (unit: string, amount: number) =>
  (key: string, name: string, proteinG: number, carbsG: number, fatG: number): Food => ({
    key: `basis:${key}`,
    name,
    unit,
    amount,
    proteinG: proteinG / amount,
    carbsG: carbsG / amount,
    fatG: fatG / amount,
  })
const per100g = basic('g', 100)
const perPiece = basic('stuk', 1)

/** Los eten zonder recept. Rijst en pasta per 100 g droog gewicht: koken voegt enkel water toe. */
export const BASICS: readonly Food[] = [
  per100g('rijst-wit', 'Witte rijst (droog gewogen)', 6.7, 79, 0.9),
  per100g('rijst-zilvervlies', 'Zilvervliesrijst (droog gewogen)', 7.5, 77, 2.7),
  per100g('pasta-wit', 'Witte pasta (droog gewogen)', 12.5, 75, 1.5),
  per100g('pasta-volkoren', 'Volkorenpasta (droog gewogen)', 14, 68, 2.5),
  perPiece('brood-wit', 'Sneetje wit brood', 3, 17, 1),
  perPiece('brood-bruin', 'Sneetje bruin brood', 3.2, 15, 1),
  perPiece('sandwich', 'Sandwich (zacht broodje)', 5, 27, 3),
]
