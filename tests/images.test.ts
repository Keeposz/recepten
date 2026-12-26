import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { before, test } from 'node:test'
import sharp from 'sharp'

let dir: string
let images: typeof import('@/lib/images')
let route: typeof import('@/app/api/images/[filename]/route')

// De map wordt gelezen bij het laden, dus pas daarna importeren.
before(async () => {
  dir = process.env.UPLOAD_DIR = await mkdtemp(join(tmpdir(), 'recepten-'))
  images = await import('@/lib/images')
  route = await import('@/app/api/images/[filename]/route')
})

const photo = () =>
  sharp({ create: { width: 1600, height: 1200, channels: 3, background: 'orange' } }).webp().toBuffer()
const get = (filename: string, query = '') =>
  route.GET(new Request(`http://x/api/images/${filename}${query}`), { params: Promise.resolve({ filename }) })
const thumbnails = () => readdir(join(dir, 'klein'))

test('een nieuwe foto heeft meteen kleine versies, die mee verdwijnen', async () => {
  const filename = await images.saveImage(new File([new Uint8Array(await photo())], 'x.webp', { type: 'image/webp' }))
  assert.equal((await thumbnails()).length, 3)

  const response = await get(filename, '?w=160')
  assert.equal(response.headers.get('content-type'), 'image/webp')
  assert.equal((await sharp(Buffer.from(await response.arrayBuffer())).metadata()).width, 160)
  const original = await get(filename)
  assert.equal((await sharp(Buffer.from(await original.arrayBuffer())).metadata()).width, 1600)

  await images.deleteImage(filename)
  assert.deepEqual(await thumbnails(), [])
  assert.equal((await get(filename, '?w=160')).status, 404)
})

test('bestaande foto’s krijgen kleine versies, een kapotte foto houdt de rest niet tegen', async () => {
  await writeFile(join(dir, 'kapot.webp'), 'geen foto')
  await writeFile(join(dir, 'oud.webp'), await photo())
  await images.makeThumbnails()
  assert.deepEqual((await thumbnails()).sort(), ['oud.webp.1440.webp', 'oud.webp.160.webp', 'oud.webp.750.webp'])
})

test('andere breedtes en paden worden geweigerd', async () => {
  for (const query of ['?w=161', '?w=99999', '?w=x', '?w=']) assert.equal((await get('oud.webp', query)).status, 404)
  assert.equal((await get('../oud.webp', '?w=160')).status, 404)
})

test('lukt een kleine versie niet, dan krijg je de originele foto', async () => {
  await rm(join(dir, 'klein'), { recursive: true })
  await writeFile(join(dir, 'klein'), 'geen map')
  const filename = await images.saveImage(new File([new Uint8Array(await photo())], 'x.webp', { type: 'image/webp' }))
  const response = await get(filename, '?w=160')
  assert.equal((await sharp(Buffer.from(await response.arrayBuffer())).metadata()).width, 1600)
})
