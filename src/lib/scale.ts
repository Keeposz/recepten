const FRACTIONS: Record<string, number> = {
  '¼': 1 / 4, '½': 1 / 2, '¾': 3 / 4, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 1 / 8, '⅜': 3 / 8, '⅝': 5 / 8, '⅞': 7 / 8,
}

// 1 1/2, 1/2, 2½, 1,5 en ½
const NUMBER = /\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?(?:\s?[¼½¾⅓⅔⅛⅜⅝⅞])?|[¼½¾⅓⅔⅛⅜⅝⅞]/g

const decimal = (text: string) => Number(text.replace(/\.(?=\d{3}$)/, '').replace(',', '.'))

function read(text: string): number {
  const glyph = FRACTIONS[text.at(-1)!]
  if (glyph) return decimal(text.slice(0, -1).trim()) + glyph
  return text.split(/\s+/).reduce((sum, part) => {
    const [top, bottom = 1] = part.split('/').map(decimal)
    return sum + top! / bottom
  }, 0)
}

function write(value: number): string {
  const decimals = value >= 100 ? 0 : value >= 10 ? 1 : 2
  return value.toLocaleString('nl-BE', { maximumFractionDigits: decimals, useGrouping: false })
}

/** Rekent een hoeveelheid om, zoals '2-3 el' of '10 g (2 tl)'. Tekst zonder getal blijft staan. */
export function scaleQuantity(quantity: string, factor: number): string {
  if (factor === 1) return quantity
  // Bij '2 x 400 g' verandert enkel het aantal.
  const times = quantity.search(/\s*[x×]\s*\d/)
  const end = times > 0 ? times : quantity.length
  return quantity.slice(0, end).replace(NUMBER, (number) => write(read(number) * factor)) + quantity.slice(end)
}
