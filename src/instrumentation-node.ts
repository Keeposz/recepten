import { makeThumbnails } from './lib/images'
import { runStartupTasks } from './lib/startup'

await runStartupTasks()
// Niet op wachten, de app werkt intussen al.
makeThumbnails().catch((err) => console.error('[startup] kleine versies mislukt', err))
