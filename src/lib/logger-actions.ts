'use server'

import { refresh } from 'next/cache'

import { addEntry, removeEntry, setAmount } from '@/lib/food-log'
import { today } from '@/lib/today'

export async function logFood(key: string) {
  const id = await addEntry(today(), key)
  refresh()
  return id
}

export async function changeAmount(id: number, amount: number) {
  await setAmount(today(), id, amount)
  refresh()
}

export async function unlogFood(id: number) {
  await removeEntry(today(), id)
  refresh()
}
