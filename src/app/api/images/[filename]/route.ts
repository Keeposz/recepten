import { readFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'

import { NextResponse } from 'next/server'

import { THUMBNAIL_WIDTHS } from '@/lib/image-url'
import { ensureThumbnail, uploadDir } from '@/lib/images'

const MIME: Record<string, string> = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
}

export async function GET(
  request: Request,
  ctx: { params: Promise<{ filename: string }> },
) {
  const { filename } = await ctx.params
  const safeName = basename(filename)
  if (safeName !== filename || safeName.startsWith('.')) {
    return new NextResponse('Not found', { status: 404 })
  }

  const ext = extname(safeName).toLowerCase()
  const contentType = MIME[ext]
  if (!contentType) return new NextResponse('Not found', { status: 404 })

  const width = new URL(request.url).searchParams.get('w')
  if (width !== null && !THUMBNAIL_WIDTHS.includes(Number(width))) {
    return new NextResponse('Not found', { status: 404 })
  }

  try {
    const original = join(uploadDir(), safeName)
    const path = width === null ? original : await ensureThumbnail(safeName, Number(width)).catch(() => original)
    const data = await readFile(path)
    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        'Content-Type': path === original ? contentType : 'image/webp',
        'Cache-Control': 'public, max-age=604800, immutable',
      },
    })
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return new NextResponse('Not found', { status: 404 })
    }
    throw err
  }
}
