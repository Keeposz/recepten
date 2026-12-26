'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Camera, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { createRecipe, updateRecipe } from '@/lib/actions'
import { imageUrl } from '@/lib/image-url'
import { kcalOf } from '@/lib/nutrition'
import { recipeFormSchema, type RecipeFormValues } from '@/lib/validators'

function parseDecimal(value: string): number {
  const n = Number(value.replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : 0
}

type Category = { id: number; slug: string; name: string }

export type RecipeFormInitial = {
  slug: string
  title: string
  categoryId: number
  description: string | null
  servings: number | null
  prepMinutes: number | null
  cookMinutes: number | null
  proteinG: number | null
  carbsG: number | null
  fatG: number | null
  kcal: number | null
  notes: string | null
  imagePath: string | null
  ingredients: { quantity: string | null; name: string }[]
  steps: { body: string }[]
}

type Props = {
  categories: Category[]
  initialCategorySlug?: string
  initial?: RecipeFormInitial
}

function toDefaults(
  categories: Category[],
  initial: RecipeFormInitial | undefined,
  initialCategorySlug: string | undefined,
): RecipeFormValues {
  const defaultCategoryId =
    initial?.categoryId ??
    categories.find((c) => c.slug === initialCategorySlug)?.id ??
    categories[0]?.id ??
    0

  return {
    title: initial?.title ?? '',
    categoryId: String(defaultCategoryId),
    description: initial?.description ?? '',
    servings: initial?.servings != null ? String(initial.servings) : '',
    prepMinutes: initial?.prepMinutes != null ? String(initial.prepMinutes) : '',
    cookMinutes: initial?.cookMinutes != null ? String(initial.cookMinutes) : '',
    proteinG: initial?.proteinG != null ? String(initial.proteinG) : '',
    carbsG: initial?.carbsG != null ? String(initial.carbsG) : '',
    fatG: initial?.fatG != null ? String(initial.fatG) : '',
    kcal: initial?.kcal != null ? String(initial.kcal) : '',
    notes: initial?.notes ?? '',
    ingredients: initial?.ingredients?.length
      ? initial.ingredients.map((i) => ({ quantity: i.quantity ?? '', name: i.name }))
      : [{ quantity: '', name: '' }],
    steps: initial?.steps?.length
      ? initial.steps.map((s) => ({ body: s.body }))
      : [{ body: '' }],
  }
}

export function RecipeForm({ categories, initialCategorySlug, initial }: Props) {
  const isEdit = Boolean(initial)
  const [isPending, startTransition] = useTransition()
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [removeExisting, setRemoveExisting] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)

  const form = useForm<RecipeFormValues>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues: toDefaults(categories, initial, initialCategorySlug),
  })
  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = form
  const categoryId = watch('categoryId')
  const [proteinG, carbsG, fatG, kcal] = watch(['proteinG', 'carbsG', 'fatG', 'kcal'])
  const hasNutrition = [proteinG, carbsG, fatG, kcal].some((v) => v.trim() !== '')
  const shownKcal = Math.round(
    kcalOf({
      proteinG: parseDecimal(proteinG),
      carbsG: parseDecimal(carbsG),
      fatG: parseDecimal(fatG),
      kcal: kcal.trim() === '' ? null : parseDecimal(kcal),
    }),
  )

  const ingredients = useFieldArray({ control, name: 'ingredients' })
  const steps = useFieldArray({ control, name: 'steps' })

  const existingImageUrl = initial?.imagePath ? imageUrl(initial.imagePath) : null
  const showExistingImage = existingImageUrl && !removeExisting && !preview

  function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    setImageFile(file)
    setRemoveExisting(false)
    if (preview) URL.revokeObjectURL(preview)
    setPreview(file ? URL.createObjectURL(file) : null)
  }

  async function onSubmit(values: RecipeFormValues) {
    const fd = new FormData()
    fd.set('title', values.title)
    fd.set('categoryId', values.categoryId)
    fd.set('description', values.description)
    fd.set('servings', values.servings)
    fd.set('prepMinutes', values.prepMinutes)
    fd.set('cookMinutes', values.cookMinutes)
    fd.set('proteinG', values.proteinG)
    fd.set('carbsG', values.carbsG)
    fd.set('fatG', values.fatG)
    fd.set('kcal', values.kcal)
    fd.set('notes', values.notes)
    fd.set('ingredients', JSON.stringify(values.ingredients))
    fd.set('steps', JSON.stringify(values.steps))
    if (imageFile) fd.set('image', imageFile)
    if (isEdit && removeExisting) fd.set('removeImage', '1')

    startTransition(async () => {
      try {
        const result = isEdit && initial
          ? await updateRecipe(initial.slug, fd)
          : await createRecipe(fd)
        if (result && !result.ok) {
          toast.error(result.error)
        }
      } catch (err) {
        if (err instanceof Error && err.message === 'NEXT_REDIRECT') return
        toast.error('Er ging iets mis bij het opslaan.')
      }
    })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <section className="space-y-4">
        <div className="grid gap-1.5">
          <Label htmlFor="title">Titel</Label>
          <Input id="title" placeholder="Spaghetti bolognese" {...register('title')} />
          {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="categoryId">Categorie</Label>
          <Select
            items={categories.map((c) => ({ value: String(c.id), label: c.name }))}
            value={categoryId}
            onValueChange={(v) => setValue('categoryId', v ?? '', { shouldValidate: true })}
          >
            <SelectTrigger id="categoryId" className="w-full">
              <SelectValue placeholder="Kies een categorie" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.categoryId && (
            <p className="text-sm text-destructive">{errors.categoryId.message}</p>
          )}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="description">Beschrijving (optioneel)</Label>
          <Textarea
            id="description"
            rows={2}
            placeholder="Korte intro..."
            {...register('description')}
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="servings">Porties</Label>
            <Input id="servings" type="number" min={0} {...register('servings')} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="prepMinutes">Prep (min)</Label>
            <Input id="prepMinutes" type="number" min={0} {...register('prepMinutes')} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="cookMinutes">Koken (min)</Label>
            <Input id="cookMinutes" type="number" min={0} {...register('cookMinutes')} />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl tracking-tight uppercase">Voedingswaarde per portie</h2>
          <span className="font-mono text-xs text-muted-foreground">
            {hasNutrition ? (
              <>
                ≈ <span className="font-semibold text-foreground">{shownKcal}</span> kcal
              </>
            ) : (
              'optioneel'
            )}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          Per 1 portie. Laat kcal leeg, dan wordt ze berekend uit de macro’s (4/4/9). Vul ze zelf in bij alcohol.
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="grid gap-1.5">
            <Label htmlFor="proteinG">Protein (g)</Label>
            <Input
              id="proteinG"
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              placeholder="28"
              {...register('proteinG')}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="carbsG">Carbs (g)</Label>
            <Input
              id="carbsG"
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              placeholder="15"
              {...register('carbsG')}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="fatG">Fat (g)</Label>
            <Input
              id="fatG"
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              placeholder="3,7"
              {...register('fatG')}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="kcal">Kcal (optioneel)</Label>
            <Input id="kcal" type="number" min={0} step="any" inputMode="decimal" {...register('kcal')} />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <span className="block text-sm leading-none font-medium">Foto (optioneel)</span>
        <div className="space-y-3">
          <label className="relative flex aspect-[4/3] max-w-sm cursor-pointer items-center justify-center overflow-hidden border-2 border-dashed border-foreground bg-card hover:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
            <input type="file" accept="image/*" onChange={onFileChange} className="sr-only" />
            {preview ? (
              <Image src={preview} alt="Nieuwe foto" fill className="object-cover" unoptimized />
            ) : showExistingImage && existingImageUrl ? (
              <Image
                src={existingImageUrl}
                alt="Huidige foto"
                fill
                sizes="(min-width: 432px) 384px, 100vw"
                className="object-cover"
              />
            ) : null}
            <span className="relative flex items-center gap-2 border-2 border-foreground bg-card px-3 py-2 text-sm font-medium">
              <Camera className="size-4" aria-hidden="true" />
              {preview || showExistingImage ? 'Andere foto kiezen' : 'Foto kiezen'}
            </span>
          </label>
          {isEdit && initial?.imagePath && !preview && !removeExisting && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setRemoveExisting(true)}
            >
              Huidige foto verwijderen
            </Button>
          )}
          {isEdit && removeExisting && (
            <p className="text-sm text-muted-foreground">
              Foto wordt verwijderd bij opslaan.{' '}
              <button
                type="button"
                className="underline"
                onClick={() => setRemoveExisting(false)}
              >
                Ongedaan maken
              </button>
            </p>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-2xl tracking-tight uppercase">Ingrediënten</h2>
        <ul className="space-y-2">
          {ingredients.fields.map((field, index) => (
            <li key={field.id} className="flex items-center gap-2">
              <Input
                className="max-w-28"
                placeholder="40 g"
                aria-label="Hoeveelheid"
                {...register(`ingredients.${index}.quantity` as const)}
              />
              <Input
                className="flex-1"
                placeholder="Ingrediënt"
                aria-label="Ingrediënt"
                {...register(`ingredients.${index}.name` as const)}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => ingredients.remove(index)}
                disabled={ingredients.fields.length <= 1}
                aria-label="Verwijderen"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
        <Button
          type="button"
          variant="outline"
          className="h-10 rounded-none border-2"
          onClick={() => ingredients.append({ quantity: '', name: '' })}
        >
          <Plus />
          Ingrediënt toevoegen
        </Button>
        {errors.ingredients && (
          <p className="text-sm text-destructive">
            {typeof errors.ingredients.message === 'string'
              ? errors.ingredients.message
              : 'Kijk de ingrediënten na.'}
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-2xl tracking-tight uppercase">Bereiding</h2>
        <ol className="space-y-2">
          {steps.fields.map((field, index) => (
            <li key={field.id} className="flex gap-2">
              <span className="flex size-10 shrink-0 items-center justify-center border-2 border-foreground bg-accent font-display text-lg leading-none text-accent-foreground">
                {index + 1}
              </span>
              <Textarea
                rows={3}
                placeholder="Beschrijf de stap…"
                aria-label={`Stap ${index + 1}`}
                {...register(`steps.${index}.body` as const)}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => steps.remove(index)}
                disabled={steps.fields.length <= 1}
                aria-label="Verwijderen"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ol>
        <Button
          type="button"
          variant="outline"
          className="h-10 rounded-none border-2"
          onClick={() => steps.append({ body: '' })}
        >
          <Plus />
          Stap toevoegen
        </Button>
        {errors.steps && (
          <p className="text-sm text-destructive">
            {typeof errors.steps.message === 'string' ? errors.steps.message : 'Kijk de stappen na.'}
          </p>
        )}
      </section>

      <section className="space-y-3">
        <div className="grid gap-1.5">
          <Label htmlFor="notes">Notities (optioneel)</Label>
          <Textarea
            id="notes"
            rows={4}
            placeholder="Tips, variaties…"
            {...register('notes')}
          />
        </div>
      </section>

      <div className="flex items-center justify-end gap-3 border-t-2 pt-6">
        <Link
          href={initial ? `/recept/${initial.slug}` : '/'}
          className={
            buttonVariants({ variant: 'ghost' }) +
            (isPending ? ' pointer-events-none opacity-50' : '')
          }
        >
          Annuleren
        </Link>
        <Button type="submit" variant="pop" className="h-11 px-5" disabled={isPending}>
          {isPending ? 'Opslaan…' : isEdit ? 'Opslaan' : 'Recept toevoegen'}
        </Button>
      </div>
    </form>
  )
}
