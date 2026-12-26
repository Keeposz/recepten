import { randomBytes } from 'node:crypto'
import { access, mkdir, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

import { THUMBNAIL_WIDTHS } from './image-url'

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? './public/uploads'
const THUMBNAIL_DIR = join(UPLOAD_DIR, 'klein')
const MAX_WIDTH = 1600
const JPEG_QUALITY = 82

export function uploadDir(): string {
  return UPLOAD_DIR
}

export async function saveImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Alleen afbeeldingen zijn toegestaan.')
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const resized = await sharp(buffer)
    .rotate()
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: JPEG_QUALITY })
    .toBuffer()

  const filename = `${randomBytes(12).toString('hex')}.webp`
  await mkdir(UPLOAD_DIR, { recursive: true })
  await writeFile(join(UPLOAD_DIR, filename), resized)
  await Promise.all(THUMBNAIL_WIDTHS.map((width) => ensureThumbnail(filename, width))).catch((err) =>
    console.error(`geen kleine versie van ${filename}`, err),
  )
  return filename
}

export async function deleteImage(filename: string | null | undefined): Promise<void> {
  if (!filename) return
  const paths = [join(UPLOAD_DIR, filename), ...THUMBNAIL_WIDTHS.map((width) => thumbnailPath(filename, width))]
  await Promise.all(paths.map((path) => rm(path, { force: true })))
}

const thumbnailPath = (filename: string, width: number) => join(THUMBNAIL_DIR, `${filename}.${width}.webp`)

/** Het pad van de kleine versie, die gemaakt wordt als ze nog niet bestaat. */
export async function ensureThumbnail(filename: string, width: number): Promise<string> {
  const path = thumbnailPath(filename, width)
  try {
    await access(path)
  } catch {
    await mkdir(THUMBNAIL_DIR, { recursive: true })
    // Eerst onder een andere naam, zodat niemand een halve foto te zien krijgt.
    const temporary = `${path}.${randomBytes(4).toString('hex')}`
    await sharp(join(UPLOAD_DIR, filename))
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 75 })
      .toFile(temporary)
    await rename(temporary, path)
  }
  return path
}

/** Maakt wat nog ontbreekt, één voor één zodat de Pi intussen vlot blijft. */
export async function makeThumbnails(): Promise<void> {
  await mkdir(UPLOAD_DIR, { recursive: true })
  const files = await readdir(UPLOAD_DIR, { withFileTypes: true })
  for (const { name } of files.filter((file) => file.isFile())) {
    try {
      for (const width of THUMBNAIL_WIDTHS) await ensureThumbnail(name, width)
    } catch (err) {
      console.error(`[startup] geen kleine versie van ${name}`, err)
    }
  }
  console.log('[startup] kleine versies van de foto’s staan klaar')
}

export { imageUrl } from './image-url'
