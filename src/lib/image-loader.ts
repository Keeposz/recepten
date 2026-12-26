/** De foto's staan al verkleind klaar, dus Next moet ze niet zelf verkleinen. */
export default function imageLoader({ src, width }: { src: string; width: number }) {
  return `${src}?w=${width}`
}
