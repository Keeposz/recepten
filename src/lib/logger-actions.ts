'use server'

import { addToLog, changeLog, readLog } from '@/lib/food-log'
import type { LogChange, MealId } from '@/lib/logger-store'

// De klok van de server beslist welke dag het is (TZ in de Dockerfile).
const today = () => new Date().toLocaleDateString('sv')

export async function loadToday() {
  return readLog(today())
}

export async function saveLog(date: string, change: LogChange) {
  if (date !== today()) throw new Error('deze dag is voorbij')
  return changeLog(date, change)
}

export async function logRecipe(mealId: MealId, recipeId: number) {
  await addToLog(today(), mealId, recipeId)
}
