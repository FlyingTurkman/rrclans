"use server"

import { getTranslations } from "next-intl/server"
import { ItemDto } from "@/dtos/itemDTO"
import { collections } from "@/lib/src/collections"
import { getItem } from "@/lib/src/items"
import type { ActionResult, CollectionDetail } from "@/types"

/** Every collection of the Collection Table with its items, in the order of the game. */
export async function getCollections(): Promise<ActionResult<CollectionDetail[]>> {
    const t = await getTranslations("CollectionTablePage")

    const data: CollectionDetail[] = []

    for (const collection of collections) {
        const parts: CollectionDetail["items"] = []

        for (const { itemId, quantity } of collection.items) {
            const item = getItem(itemId)

            // The data is generated from items.ts, a missing item means it is out of date.
            if (!item) return { success: false, error: t("loadError") }

            parts.push({ item: { ...new ItemDto(item) }, quantity })
        }

        data.push({ id: collection.id, group: collection.group, number: collection.number, items: parts })
    }

    return { success: true, data }
}
