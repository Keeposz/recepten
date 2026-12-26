import Image from 'next/image'

import { imageUrl } from '@/lib/image-url'
import { cn } from '@/lib/utils'

/** De foto, of de eerste letter als er geen is. Vult het vak eromheen. */
export function FoodPhoto({
  name,
  imagePath,
  sizes,
  className,
}: {
  name: string
  imagePath?: string | null
  sizes: string
  className?: string
}) {
  const url = imageUrl(imagePath)
  if (url) return <Image src={url} alt="" fill sizes={sizes} className="object-cover" />
  return (
    <span
      aria-hidden="true"
      className={cn('flex h-full w-full items-center justify-center font-display uppercase text-foreground/30', className)}
    >
      {name.charAt(0)}
    </span>
  )
}
