import "server-only"
import type { Item } from "@/types"
import itemsData from "./data/items.json"

// ROB RUN items, stored statically in lib/src/data/items.json (images in public/items).
// The id is saved in `ClanInventoryItem.itemId`: add new items, never rename or remove one.
// Server only: send items to the browser as ItemDto, never the whole list.
export const items = itemsData as Item[]

/** An item by its id, undefined if it is unknown. */
export function getItem(itemId: string): Item | undefined {
    return items.find(({ id }) => id === itemId)
}

/** Name of an item, the id itself if it is unknown. */
export function getItemName(itemId: string): string {
    return getItem(itemId)?.name ?? itemId
}
