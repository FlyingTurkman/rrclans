'use client'

import { useEffect, useMemo, useState } from "react"
import { useFormatter, useTranslations } from "next-intl"
import { getCollections } from "@/actions/collections/get-collections"
import CollectionCard from "@/components/collections/CollectionCard"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useItemClanData } from "@/hooks/useItemClanData"
import { collectionGroups, collectionGroupTiers, collectionTierData, collectionTiers } from "@/lib/src/collectionGroups"
import type { ActionResult, CollectionDetail } from "@/types"
import { LoadingArea, SkeletonRepeat, TabsSkeleton } from "@/components/layout/Skeletons"
import { Skeleton } from "@/components/ui/skeleton"









// Every collection of the Collection Table on one page, grouped like in the game.
export default function CollectionTablePageClient() {
    const t = useTranslations("CollectionTablePage")
    const format = useFormatter()
    const [result, setResult] = useState<ActionResult<CollectionDetail[]> | null>(null)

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

    const { listings, targets, reloadListings } = useItemClanData(itemIds)

    return (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8">
            <div className="flex flex-col gap-1">
                <h1 className="font-heading text-3xl font-extrabold italic font-stretch-condensed">{t("title")}</h1>
                <p>{t("description")}</p>
                <p className="text-sm text-muted-foreground">{t("source")}</p>
            </div>

            {!result && (
                <LoadingArea
                label={t("loading")}
                className="flex flex-col gap-6"
                >
                    <TabsSkeleton count={3}/>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <SkeletonRepeat count={8}>
                            <Skeleton className="h-14 rounded-lg"/>
                        </SkeletonRepeat>
                    </div>
                </LoadingArea>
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
