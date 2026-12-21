import 'server-only'
import { createRawgCatalog } from '@/lib/data/rawg'

export function isRawgConfigured() {
  return Boolean(process.env.RAWG_API_KEY?.trim())
}

export const rawgCatalog = createRawgCatalog(process.env.RAWG_API_KEY)
