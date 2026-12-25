import { NextResponse } from 'next/server'

import { eatenSince } from '@/lib/food-log'

export const dynamic = 'force-dynamic'

/** Voor het Garmin-dashboard: wat er per dag gegeten is, vanaf ?from=2026-12-25. */
export async function GET(request: Request) {
  return NextResponse.json(await eatenSince(new URL(request.url).searchParams.get('from') ?? ''))
}
