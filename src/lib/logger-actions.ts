'use server'

import { refresh } from 'next/cache'

import { addEntry, addOther, removeEntry, setAmount } from '@/lib/food-log'
import { setKcalGoal } from '@/lib/goal'
import type { Macros } from '@/lib/nutrition'
import { pastDay, today } from '@/lib/today'

/** Zonder dag is het vandaag, ook als de pagina nog van gisteren openstaat. */
function dayOf(day: string | undefined): string {
  if (day === undefined) return today()
  const past = pastDay(day)
  if (!past) throw new Error('deze dag kan je niet aanpassen')
  return past
}

export async function logFood(key: string, day?: string) {
  const id = await addEntry(dayOf(day), key)
  refresh()
  return id
}

export async function logOther(name: string, kcal: number, macros: Macros, day?: string) {
  const id = await addOther(dayOf(day), name, kcal, macros)
  refresh()
  return id
}

export async function changeAmount(id: number, amount: number, day?: string) {
  await setAmount(dayOf(day), id, amount)
  refresh()
}

export async function unlogFood(id: number, day?: string) {
  await removeEntry(dayOf(day), id)
  refresh()
}

export async function changeGoal(goal: number | null) {
  await setKcalGoal(goal)
  refresh()
}
