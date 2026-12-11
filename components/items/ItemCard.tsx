'use client'

import { useFormatter, useTranslations } from "next-intl"
import { IoCheckmark } from "react-icons/io5"
import ItemHoverCard from "@/components/items/ItemHoverCard"
import ItemImage from "@/components/items/ItemImage"
import ItemRarity from "@/components/items/ItemRarity"
import type { ItemDto } from "@/dtos/itemDTO"
import type { InventoryTargets, ItemClanListing } from "@/types"

type ItemCardProps = {
    item: ItemDto
    // Clan inventories of the user that list the item.
    listings: ItemClanListing[]
    // Clans and active server of the user, null for visitors or while loading.
    inventoryTargets: InventoryTargets | null
    onInventoryChange: () => void
}

// One item of the item list: image, name, rarity and price. The hover card has
// the description and the buttons to add or request it.
export default function ItemCard({ item, listings, inventoryTargets, onInventoryChange }: ItemCardProps) {
    const t = useTranslations("ItemsPage")
    const ta = useTranslations("AddToInventory")
    const format = useFormatter()

    return (
        <ItemHoverCard
        item={item}
        listings={listings}
        inventoryTargets={inventoryTargets}
        onAdded={onInventoryChange}
        className="h-full"
        >
            <div className="flex h-full items-center gap-3 rounded-lg bg-card p-2 ring-1 ring-foreground/10">
                <span className="relative shrink-0">
                    <ItemImage
                    item={item}
                    className="size-14"
                    sizes="56px"
                    />
                    {listings.length > 0 && (
                        <span
                        className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card"
                        role="img"
                        aria-label={ta("listedBadge")}
                        title={ta("listedBadge")}
                        >
                            <IoCheckmark className="size-3"/>
                        </span>
                    )}
                </span>
                <div className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{item.name}</span>
                    <ItemRarity item={item}/>
                    <span className="text-sm tabular-nums">
                        {item.price !== null
                            ? format.number(item.price, { style: "currency", currency: "USD", maximumFractionDigits: 0 })
                            : t("noPrice")}
                    </span>
                </div>
            </div>
        </ItemHoverCard>
    )
}
