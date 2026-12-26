'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Plus, Utensils } from 'lucide-react'

import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/', label: 'Home', Icon: Home },
  { href: '/logger', label: 'Log', Icon: Utensils },
  { href: '/recept/nieuw', label: 'New', Icon: Plus },
]

/** De vaste balk onderaan, enkel op de telefoon. */
export function BottomNav() {
  const pathname = usePathname()
  return (
    <nav
      aria-label="Menu"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t-2 border-foreground bg-background sm:hidden print:hidden"
    >
      {LINKS.map(({ href, label, Icon }) => {
        const active = pathname === href
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-16 flex-col items-center justify-center gap-1 font-display text-xs tracking-wide uppercase',
              active ? 'text-accent' : 'text-foreground',
            )}
          >
            <Icon className="size-6" aria-hidden="true" />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
