import { z } from "zod"
import { createInventoryItemSchema } from "@/lib/schemas/clan-inventory.schema"
import type { ValidationTranslator } from "@/types"

// Item a member requests on the item requests tab of their clan. Same fields and
// limits as an inventory item.
export function createItemRequestSchema(t: ValidationTranslator) {
    return createInventoryItemSchema(t)
}

export type ItemRequestFormValues = z.infer<ReturnType<typeof createItemRequestSchema>>
