import { Search } from 'lucide-react'

import { Input } from '@/components/ui/input'

export function SearchInput({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  label: string
}) {
  return (
    <div className="relative text-foreground">
      <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2" aria-hidden="true" />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        maxLength={100}
        className="h-14 rounded-none border-2 border-foreground bg-card pr-4 pl-12 text-lg md:text-lg"
      />
    </div>
  )
}
