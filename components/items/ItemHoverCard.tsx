'use client'

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { IoAdd, IoArrowForward, IoHandRightOutline } from "react-icons/io5"
import { cn } from "cn"
import LoginDialog from "@/components/auth/LoginDialog"
import AddToInventoryDialog, { type AddToClanMode } from "@/components/items/AddToInventoryDialog"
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
    // Called after the item was added to a clan inventory (not after a request).
    onAdded?: () => void
}

// Shows details of an item while its trigger is hovered or focused, with
// buttons to add it to a clan inventory or request it from a clan (visitors log
// in first) and links to the clan inventories that already list it.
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
    // What the dialog does, kept while it closes so its text does not change.
    const [mode, setMode] = useState<AddToClanMode>("inventory")

    function handleOpen(newMode: AddToClanMode) {
        setIsCardOpen(false)
        setMode(newMode)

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

                    <div className="grid grid-cols-[1fr_auto] gap-2">
                        <Button
                        size="sm"
                        onClick={() => handleOpen("inventory")}
                        disabled={isUserLoading || blocker !== null}
                        >
                            <IoAdd/>
                            {t("button")}
                        </Button>
                        <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpen("request")}
                        disabled={isUserLoading || blocker !== null}
                        >
                            <IoHandRightOutline/>
                            {t("requestButton")}
                        </Button>
                    </div>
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
            description={t(mode === "request" ? "requestLoginDescription" : "loginDescription")}
            onSuccess={() => setIsAddOpen(true)}
            />
            <AddToInventoryDialog
            item={item}
            mode={mode}
            open={isAddOpen}
            onOpenChange={setIsAddOpen}
            onSaved={mode === "inventory" ? onAdded : undefined}
            />
        </>
    )
}
