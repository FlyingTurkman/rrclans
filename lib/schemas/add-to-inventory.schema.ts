import { z } from "zod"
import { createInventoryItemSchema } from "@/lib/schemas/clan-inventory.schema"
import type { ValidationTranslator } from "@/types"

// Item added to the inventory of a clan from outside the clan page, e.g. the
// Collection Table: the user also chooses the clan. The server saves it with
// saveInventoryItem, which validates the clan id and the item again.
export function createAddToInventorySchema(t: ValidationTranslator) {
    return createInventoryItemSchema(t).extend({
        clanId: z.string().regex(/^[a-f\d]{24}$/i, t("required")),
    })
}

export type AddToInventoryFormValues = z.infer<ReturnType<typeof createAddToInventorySchema>>
