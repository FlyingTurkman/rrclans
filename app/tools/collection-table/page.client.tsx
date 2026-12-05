'use client'

import { useCallback, useEffect, useMemo, useState } from "react"
import { useFormatter, useTranslations } from "next-intl"
import { getInventoryTargets } from "@/actions/clan-inventory/get-inventory-targets"
import { getItemClanListings } from "@/actions/clan-inventory/get-item-clan-listings"
import { getCollections } from "@/actions/collections/get-collections"
import CollectionCard from "@/components/collections/CollectionCard"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useSiteContext } from "@/context/SiteContext"
import { collectionGroups, collectionGroupTiers, collectionTierData, collectionTiers } from "@/lib/src/collectionGroups"
import type { ActionResult, CollectionDetail, InventoryTargets, ItemClanListing } from "@/types"









// Every collection of the Collection Table on one page, grouped like in the game.
export default function CollectionTablePageClient() {
    const t = useTranslations("CollectionTablePage")
    const format = useFormatter()
    const { user } = useSiteContext()
    const userId = user?.id ?? null
    const [result, setResult] = useState<ActionResult<CollectionDetail[]> | null>(null)
    // Items listed in the clans of the user, with the user they belong to.
    const [loadedListings, setLoadedListings] = useState<{ userId: string, listings: ItemClanListing[] } | null>(null)
    // Increased to load the listings again after an item was added.
    const [listingsVersion, setListingsVersion] = useState(0)
    const [loadedTargets, setLoadedTargets] = useState<{ userId: string, targets: InventoryTargets } | null>(null)

    const reloadListings = useCallback(() => setListingsVersion((current) => current + 1), [])

    useEffect(() => {
        let cancelled = false

        getCollections()
            .catch((): ActionResult<CollectionDetail[]> => ({ success: false }))
            .then((loaded) => {
                if (!cancelled) setResult(loaded)
            })

        return () => {
            cancelled = true
        }
    }, [])

    const itemIds = useMemo(() => {
        if (!result?.success) return []

        return [...new Set(result.data.flatMap((collection) => collection.items.map(({ item }) => item.id)))]
    }, [result])

    // Visitors have no clan: nothing is loaded and no item gets a mark.
    useEffect(() => {
        if (!userId || itemIds.length === 0) return

        let cancelled = false

        getItemClanListings(itemIds)
            .catch((): ActionResult<ItemClanListing[]> => ({ success: false }))
            .then((loaded) => {
                // Without the marks the page still works, errors are not shown.
                if (!cancelled && loaded.success) setLoadedListings({ userId, listings: loaded.data })
            })

        return () => {
            cancelled = true
        }
    }, [userId, itemIds, listingsVersion])

    // Clans and active server of the user: without them the add button is
    // disabled with the reason. Loaded again when the user changes.
    useEffect(() => {
        if (!userId) return

        let cancelled = false

        getInventoryTargets()
            .catch((): ActionResult<InventoryTargets> => ({ success: false }))
            .then((loaded) => {
                // On an error the button stays enabled, the dialog shows it.
                if (!cancelled && loaded.success) setLoadedTargets({ userId, targets: loaded.data })
            })

        return () => {
            cancelled = true
        }
    }, [userId])

    // Data of another user (before a logout) is never shown.
    const listings = loadedListings && loadedListings.userId === userId ? loadedListings.listings : []
    const targets = loadedTargets && loadedTargets.userId === userId ? loadedTargets.targets : null

    return (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8">
            <div className="flex flex-col gap-1">
                <h1 className="font-heading text-3xl font-extrabold italic font-stretch-condensed">{t("title")}</h1>
                <p>{t("description")}</p>
                <p className="text-sm text-muted-foreground">{t("source")}</p>
            </div>

            {!result && (
                <div className="flex justify-center py-10">
                    <Spinner className="size-6" aria-label={t("loading")}/>
                </div>
            )}

            {result && !result.success && (
                <p className="text-destructive">{result.error ?? t("loadError")}</p>
            )}

            {/* One tab per tier. The groups of a tier are panels side by side,
                every collection of the tier is visible at once. */}
            {result?.success && (
                <Tabs
                defaultValue={collectionTiers[0]}
                className="gap-6"
                >
                    <TabsList>
                        {collectionTiers.map((tier) => {

                            return (
                                <TabsTrigger
                                key={tier}
                                value={tier}
                                className="px-4"
                                >
                                    <span
                                    className="size-2.5 rounded-full"
                                    style={{ backgroundColor: collectionTierData[tier].color }}
                                    />
                                    {t(`tiers.${tier}`)}
                                </TabsTrigger>
                            )
                        })}
                    </TabsList>

                    {collectionTiers.map((tier) => {
                        const { reward, color } = collectionTierData[tier]
                        const tierGroups = collectionGroups.filter((group) => collectionGroupTiers[group] === tier)
                        const isSingleGroup = tierGroups.length === 1

                        return (
                            <TabsContent
                            key={tier}
                            value={tier}
                            className={isSingleGroup ? "grid gap-x-6 gap-y-8" : "grid gap-x-6 gap-y-8 lg:grid-cols-2"}
                            >
                                {tierGroups.map((group) => {
                                    const groupCollections = result.data.filter((collection) => collection.group === group)
                                    const numbers = groupCollections.map(({ number }) => number)

                                    if (numbers.length === 0) return null

                                    return (
                                        <section
                                        key={group}
                                        className="flex flex-col gap-2 border-t-2 pt-2"
                                        style={{ borderTopColor: color }}
                                        >
                                            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                                                <h2
                                                className="text-xs font-bold tracking-wide uppercase"
                                                style={{ color }}
                                                >
                                                    {t("groupRange", {
                                                        group: t(`groups.${group}`),
                                                        first: String(Math.min(...numbers)).padStart(2, "0"),
                                                        last: String(Math.max(...numbers)).padStart(2, "0"),
                                                    })}
                                                </h2>
                                                <span className="text-xs text-muted-foreground">
                                                    {t("reward", { amount: format.number(reward, { style: "currency", currency: "USD", maximumFractionDigits: 0 }) })}
                                                </span>
                                            </div>
                                            {group === "additional" && (
                                                <p className="text-xs text-muted-foreground">{t("additionalNote")}</p>
                                            )}
                                            {/* A tier with one group has the whole width for its rows. */}
                                            <div className={isSingleGroup ? "grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "grid gap-2 sm:grid-cols-2"}>
                                                {groupCollections.map((collection) => {

                                                    return (
                                                        <CollectionCard
                                                        key={collection.id}
                                                        collection={collection}
                                                        listings={listings}
                                                        inventoryTargets={targets}
                                                        onInventoryChange={reloadListings}
                                                        />
                                                    )
                                                })}
                                            </div>
                                        </section>
                                    )
                                })}
                            </TabsContent>
                        )
                    })}
                </Tabs>
            )}
        </div>
    )
}
