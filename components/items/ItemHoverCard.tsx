'use client'

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { IoAdd, IoArrowForward } from "react-icons/io5"
import { cn } from "cn"
import LoginDialog from "@/components/auth/LoginDialog"
import AddToInventoryDialog from "@/components/items/AddToInventoryDialog"
import ItemImage from "@/components/items/ItemImage"
import ItemRarity from "@/components/items/ItemRarity"
import { Button, buttonVariants } from "@/components/ui/button"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { useSiteContext } from "@/context/SiteContext"
import type { ItemDto } from "@/dtos/itemDTO"
import type { InventoryTargets, ItemClanListing } from "@/types"









type ItemHoverCardProps = {
    item: ItemDto
    // What the user hovers, e.g. the image and name of the item.
    children: ReactNode
    className?: string
    // Where the item is listed in the clans of the user (getItemClanListings).
    listings?: ItemClanListing[]
    // Clans and active server of the user (getInventoryTargets). Without a clan
    // or a server the add button is disabled with the reason. Null: unknown, the
    // dialog checks it.
    inventoryTargets?: InventoryTargets | null
    // Called after the item was added to a clan inventory.
    onAdded?: () => void
}

// Shows details of an item while its trigger is hovered or focused, with a
// button to add it to a clan inventory (visitors log in first) and links to the
// clan inventories that already list it.
export default function ItemHoverCard({ item, children, className, listings = [], inventoryTargets = null, onAdded }: ItemHoverCardProps) {
    const t = useTranslations("AddToInventory")
    const { user, isUserLoading } = useSiteContext()

    // Why the user cannot add the item, visitors log in first.
    const blocker = !user || !inventoryTargets ? null
        : inventoryTargets.clans.length === 0 ? "noClan"
            : !inventoryTargets.server ? "noServerHint"
                : null

    const [isCardOpen, setIsCardOpen] = useState(false)
    // The dialogs are outside the card, they stay open when it closes.
    const [isLoginOpen, setIsLoginOpen] = useState(false)
    const [isAddOpen, setIsAddOpen] = useState(false)

    function handleAdd() {
        setIsCardOpen(false)

        if (user) setIsAddOpen(true)
        else setIsLoginOpen(true)
    }

    return (
        <>
            <HoverCard
            open={isCardOpen}
            onOpenChange={setIsCardOpen}
            >
                <HoverCardTrigger
                render={<div tabIndex={0} className={cn("cursor-default rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}/>}
                >
                    {children}
                </HoverCardTrigger>
                <HoverCardContent className="flex w-72 flex-col gap-3">
                    <div className="flex items-center gap-3">
                        <ItemImage item={item}/>
                        <div className="flex min-w-0 flex-col">
                            <span className="font-medium">{item.name}</span>
                            <ItemRarity item={item}/>
                        </div>
                    </div>

                    {listings.length > 0 && (
                        <div className="flex flex-col gap-2 border-t pt-3">
                            <span className="text-xs font-medium text-muted-foreground uppercase">{t("listedTitle")}</span>
                            {listings.map((listing) => {
                                const clan = `[${listing.clanTag}] ${listing.clanName}`

                                return (
                                    <div
                                    key={listing.clanId}
                                    className="flex flex-col gap-1.5"
                                    >
                                        <span>{t("listedIn", { clan, count: listing.quantity })}</span>
                                        <Link
                                        href={`/c/${listing.clanId}/inventory?item=${listing.itemId}&server=${listing.serverId}`}
                                        className={buttonVariants({ variant: "outline", size: "sm" })}
                                        >
                                            {t("viewInventory", { clan: listing.clanTag })}
                                            <IoArrowForward/>
                                        </Link>
                                    </div>
                                )
                            })}
                        </div>
                    )}

                    <Button
                    size="sm"
                    onClick={handleAdd}
                    disabled={isUserLoading || blocker !== null}
                    >
                        <IoAdd/>
                        {t("button")}
                    </Button>
                    {blocker && (
                        <p className="text-xs text-muted-foreground">
                            {t.rich(blocker, {
                                link: (chunks) => (
                                    <Link
                                    href={blocker === "noClan" ? "/clans" : "/profile/server"}
                                    className="text-primary hover:underline"
                                    >
                                        {chunks}
                                    </Link>
                                ),
                            })}
                        </p>
                    )}
                </HoverCardContent>
            </HoverCard>

            <LoginDialog
            open={isLoginOpen}
            onOpenChange={setIsLoginOpen}
            description={t("loginDescription")}
            onSuccess={() => setIsAddOpen(true)}
            />
            <AddToInventoryDialog
            item={item}
            open={isAddOpen}
            onOpenChange={setIsAddOpen}
            onSaved={onAdded}
            />
        </>
    )
}
