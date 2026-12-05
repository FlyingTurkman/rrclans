import { useTranslations } from "next-intl"
import { IoCheckmark } from "react-icons/io5"
import ItemHoverCard from "@/components/items/ItemHoverCard"
import ItemImage from "@/components/items/ItemImage"
import { collectionGroupTiers, collectionTierData } from "@/lib/src/collectionGroups"
import type { CollectionDetail, InventoryTargets, ItemClanListing } from "@/types"









type CollectionCardProps = {
    collection: CollectionDetail
    // Items listed in the clans of the user on their active server.
    listings: ItemClanListing[]
    // Clans and active server of the user, null for visitors or while loading.
    inventoryTargets: InventoryTargets | null
    onInventoryChange: () => void
}

// One collection of the Collection Table as a row: its number and a tile per
// item. Names are in the hover card of each tile, items listed in a clan
// inventory of the user get a mark.
export default function CollectionCard({ collection, listings, inventoryTargets, onInventoryChange }: CollectionCardProps) {
    const t = useTranslations("CollectionTablePage")
    const ta = useTranslations("AddToInventory")
    const { color } = collectionTierData[collectionGroupTiers[collection.group]]

    return (
        <div
        className="flex items-center gap-2 rounded-lg border-l-3 bg-card p-1.5 ring-1 ring-foreground/5"
        style={{ borderLeftColor: color }}
        >
            <span
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-xs font-bold tabular-nums"
            style={{ color, backgroundColor: `color-mix(in srgb, ${color} 15%, transparent)` }}
            >
                {String(collection.number).padStart(2, "0")}
            </span>
            <ul
            className="grid min-w-0 flex-1 gap-1.5"
            style={{ gridTemplateColumns: `repeat(${collection.items.length}, minmax(0, 1fr))` }}
            >
                {collection.items.map(({ item, quantity }) => {
                    const itemListings = listings.filter(({ itemId }) => itemId === item.id)

                    return (
                        <li key={item.id}>
                            <ItemHoverCard
                            item={item}
                            listings={itemListings}
                            inventoryTargets={inventoryTargets}
                            onAdded={onInventoryChange}
                            className="relative block"
                            >
                                <ItemImage
                                item={item}
                                className="aspect-square size-auto w-full rounded-md"
                                sizes="96px"
                                />
                                <span className="sr-only">{item.name}</span>
                                {quantity > 1 && (
                                    <span
                                    className="absolute right-1 bottom-1 rounded px-1 text-[0.65rem] leading-4 font-bold tabular-nums"
                                    style={{ color, backgroundColor: `color-mix(in srgb, ${color} 20%, var(--card))` }}
                                    >
                                        {t("quantity", { count: quantity })}
                                    </span>
                                )}
                                {itemListings.length > 0 && (
                                    <span
                                    className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card"
                                    role="img"
                                    aria-label={ta("listedBadge")}
                                    title={ta("listedBadge")}
                                    >
                                        <IoCheckmark className="size-3"/>
                                    </span>
                                )}
                            </ItemHoverCard>
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}
