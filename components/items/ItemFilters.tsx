'use client'

import { useTranslations } from "next-intl"
import ListRaritySelect from "@/components/layout/ListRaritySelect"
import ListResetButton from "@/components/layout/ListResetButton"
import ListSearch from "@/components/layout/ListSearch"
import ListSortSelect from "@/components/layout/ListSortSelect"
import type { ItemQuery } from "@/lib/schemas/item-query.schema"
import { defaultItemSort, itemSorts } from "@/lib/src/listSorts"

type ItemFiltersProps = {
    query: ItemQuery
}

// Filters of the item list. The URL is the only state.
export default function ItemFilters({ query }: ItemFiltersProps) {
    const t = useTranslations("ItemsPage")

    const hasFilters = !!query.term || !!query.rarity || query.sort !== defaultItemSort

    return (
        <div className="flex flex-wrap items-center gap-2">
            <ListSearch
            term={query.term}
            triggerText={t("searchTrigger")}
            placeholder={t("searchPlaceholder")}
            />
            <ListRaritySelect rarity={query.rarity}/>
            <ListSortSelect
            sort={query.sort}
            sorts={itemSorts}
            />
            {hasFilters && <ListResetButton/>}
        </div>
    )
}
