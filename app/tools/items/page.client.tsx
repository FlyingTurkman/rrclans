'use client'

import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { getItems } from "@/actions/items/get-items"
import ItemCard from "@/components/items/ItemCard"
import ItemFilters from "@/components/items/ItemFilters"
import ListPagination from "@/components/layout/ListPagination"
import { useItemClanData } from "@/hooks/useItemClanData"
import { itemQuerySchema, type ItemQuery } from "@/lib/schemas/item-query.schema"
import type { ActionResult, ItemList } from "@/types"
import { ItemCardSkeleton, LoadingArea, SkeletonRepeat } from "@/components/layout/Skeletons"

// Result of the last request and the query it belongs to.
type LoadedItems = {
    query: ItemQuery
    result: ActionResult<ItemList>
}

// Every ROB RUN item with search, rarity filter and sort.
export default function ItemsPageClient() {
    const t = useTranslations("ItemsPage")
    const searchParams = useSearchParams()

    const query = useMemo(() => itemQuerySchema.parse(Object.fromEntries(searchParams)), [searchParams])

    const [loaded, setLoaded] = useState<LoadedItems | null>(null)

    // Reload the list when the query in the URL changes. Answers to older
    // queries are ignored.
    useEffect(() => {
        let cancelled = false

        getItems(query)
            .catch((): ActionResult<ItemList> => ({ success: false }))
            .then((result) => {
                if (!cancelled) setLoaded({ query, result })
            })

        return () => {
            cancelled = true
        }
    }, [query])

    const result = loaded?.query === query ? loaded.result : null

    const itemIds = useMemo(() => {
        if (!result?.success) return []

        return result.data.items.map(({ id }) => id)
    }, [result])

    const { listings, targets, reloadListings } = useItemClanData(itemIds)

    return (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8">
            <div className="flex flex-col gap-1">
                <h1 className="font-heading text-3xl font-extrabold italic font-stretch-condensed">{t("title")}</h1>
                <p>{t("description")}</p>
            </div>

            <ItemFilters query={query}/>

            {!result && (
                <LoadingArea
                label={t("loading")}
                className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
                >
                    <SkeletonRepeat count={15}>
                        <ItemCardSkeleton/>
                    </SkeletonRepeat>
                </LoadingArea>
            )}

            {result && !result.success && (
                <p className="text-destructive">{result.error ?? t("loadError")}</p>
            )}

            {result?.success && result.data.items.length === 0 && (
                <p className="text-muted-foreground">{t("empty")}</p>
            )}

            {result?.success && result.data.items.length > 0 && (
                <>
                    <p className="text-sm text-muted-foreground">{t("total", { count: result.data.total })}</p>
                    <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {result.data.items.map((item) => {

                            return (
                                <li key={item.id}>
                                    <ItemCard
                                    item={item}
                                    listings={listings.filter(({ itemId }) => itemId === item.id)}
                                    inventoryTargets={targets}
                                    onInventoryChange={reloadListings}
                                    />
                                </li>
                            )
                        })}
                    </ul>
                </>
            )}

            {result?.success && (
                <ListPagination
                page={query.page}
                pageCount={result.data.pageCount}
                />
            )}
        </div>
    )
}
