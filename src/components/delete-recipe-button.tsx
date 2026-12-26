'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'

import { Trash2 } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { deleteRecipe } from '@/lib/actions'

export function DeleteRecipeButton({ slug, title }: { slug: string; title: string }) {
  const [isPending, startTransition] = useTransition()

  return (
    <AlertDialog>
      <AlertDialogTrigger
        aria-label="Recept verwijderen"
        title="Recept verwijderen"
        className="ml-auto flex size-10 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"
      >
        <Trash2 className="h-4 w-4" />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Recept verwijderen?</AlertDialogTitle>
          <AlertDialogDescription>
            &ldquo;{title}&rdquo; wordt definitief verwijderd. Deze actie kan niet ongedaan gemaakt worden.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Annuleren</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(event) => {
              event.preventDefault()
              startTransition(async () => {
                try {
                  await deleteRecipe(slug)
                } catch (err) {
                  if (err instanceof Error && err.message === 'NEXT_REDIRECT') return
                  toast.error('Verwijderen mislukt.')
                }
              })
            }}
          >
            {isPending ? 'Verwijderen…' : 'Verwijderen'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
