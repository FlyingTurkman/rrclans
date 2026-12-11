"use server"

import { getTranslations } from "next-intl/server"
import { ItemDto } from "@/dtos/itemDTO"
import { itemQuerySchema } from "@/lib/schemas/item-query.schema"
import { pageLimit } from "@/lib/src/constants"
import { itemRarities } from "@/lib/src/itemRarities"
import { items } from "@/lib/src/items"
import type { ItemSort } from "@/lib/src/listSorts"
import type { ActionResult, Item, ItemList } from "@/types"

// Rank of a rarity, items without one come last.
function rarityRank(item: Item): number {
    return item.rarity ? itemRarities.indexOf(item.rarity) : -1
}

const byName = (a: Item, b: Item) => a.name.localeCompare(b.name, "en") || a.id.localeCompare(b.id)

// Items without a price come last in both price orders.
const comparators: Record<ItemSort, (a: Item, b: Item) => number> = {
    name: byName,
    priceHigh: (a, b) => (b.price ?? -1) - (a.price ?? -1) || byName(a, b),
    priceLow: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) || byName(a, b),
    rarity: (a, b) => rarityRank(b) - rarityRank(a) || byName(a, b),
}

/** One page of every ROB RUN item, filtered by name and rarity. Public. */
export async function getItems(input: unknown): Promise<ActionResult<ItemList>> {
    const t = await getTranslations("ItemsPage")

    const parsed = itemQuerySchema.safeParse(input)

    if (!parsed.success) return { success: false, error: t("loadError") }

    const { term, rarity, sort, page } = parsed.data
    const lowerTerm = term.toLowerCase()

    const found = items
        .filter((item) => (!lowerTerm || item.name.toLowerCase().includes(lowerTerm)) && (!rarity || item.rarity === rarity))
        .sort(comparators[sort])

    return {
        success: true,
        data: {
            items: found.slice((page - 1) * pageLimit, page * pageLimit).map((item) => ({ ...new ItemDto(item) })),
            total: found.length,
            pageCount: Math.max(1, Math.ceil(found.length / pageLimit)),
        },
    }
}
