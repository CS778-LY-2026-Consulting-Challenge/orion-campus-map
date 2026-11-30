import { z } from 'zod'

const demoBuildingSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  floors: z.number().int().nonnegative(),
})

const demoBuildingsSchema = z.array(demoBuildingSchema)

export type DemoBuilding = z.infer<typeof demoBuildingSchema>

export async function getDemoBuildings(signal: AbortSignal): Promise<DemoBuilding[]> {
  const response = await fetch('/api/demo/buildings', { signal })
  if (!response.ok) throw new Error(`Building request failed: ${response.status}`)
  return demoBuildingsSchema.parse(await response.json())
}
