const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Zoekt op alle woorden, zonder op hoofdletters of accenten te letten. Null als er niets te zoeken is. */
export function matcher(search: string): ((name: string) => boolean) | null {
  const words = plain(search).split(/\s+/).filter(Boolean)
  if (!words.length) return null
  return (name) => words.every((word) => plain(name).includes(word))
}
