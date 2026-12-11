import { z } from "zod"
import { listQuerySchema } from "@/lib/schemas/list-query.schema"
import { itemRarities } from "@/lib/src/itemRarities"
import { defaultItemSort, itemSorts } from "@/lib/src/listSorts"

// Search params of /tools/items. Used by the page to read the URL and by the
// getItems action to validate the query.
export const itemQuerySchema = listQuerySchema.extend({
    sort: z.enum(itemSorts).catch(defaultItemSort),
    rarity: z.enum(itemRarities).optional().catch(undefined),
})

export type ItemQuery = z.infer<typeof itemQuerySchema>
