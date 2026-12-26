import { z } from 'zod'

const asDay = (date: Date) => date.toLocaleDateString('sv')

/** De klok van de server beslist welke dag het is (TZ in de Dockerfile). */
export const today = () => asDay(new Date())

/** De laatste dagen tot en met vandaag. */
export function lastDays(count: number): string[] {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (count - 1 - index))
    return asDay(date)
  })
}

/** De dag als ze bestaat en al voorbij is, anders undefined. */
export function pastDay(value: unknown): string | undefined {
  const { data } = z.iso.date().safeParse(value)
  return data && data < today() ? data : undefined
}
