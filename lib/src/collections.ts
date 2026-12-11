import "server-only"
import type { Collection } from "@/types"
import collectionsData from "./data/collections.json"

// Collections of the Collection Table, stored statically in lib/src/data/collections.json.
// Items are ids of lib/src/data/items.json.
export const collections = collectionsData as Collection[]
