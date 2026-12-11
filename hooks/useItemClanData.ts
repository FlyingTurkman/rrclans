'use client'

import { useCallback, useEffect, useState } from "react"
import { getInventoryTargets } from "@/actions/clan-inventory/get-inventory-targets"
import { getItemClanListings } from "@/actions/clan-inventory/get-item-clan-listings"
import { useSiteContext } from "@/context/SiteContext"
import type { ActionResult, InventoryTargets, ItemClanListing } from "@/types"

/**
 * Clan data of the logged-in user for the items shown on a page (ItemHoverCard):
 * which of them are listed in a clan inventory of the user, and the clans and
 * active server to add them to. Visitors get nothing. `itemIds` must be memoized.
 */
export function useItemClanData(itemIds: string[]) {
    const { user } = useSiteContext()
    const userId = user?.id ?? null

    // Loaded data with the user it belongs to.
    const [loadedListings, setLoadedListings] = useState<{ userId: string, listings: ItemClanListing[] } | null>(null)
    const [loadedTargets, setLoadedTargets] = useState<{ userId: string, targets: InventoryTargets } | null>(null)
    // Increased to load the listings again after an item was added.
    const [listingsVersion, setListingsVersion] = useState(0)

    const reloadListings = useCallback(() => setListingsVersion((current) => current + 1), [])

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

    // Without them the add button is disabled with the reason.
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

    // Data of another user (before a logout) is never returned.
    const listings = loadedListings && loadedListings.userId === userId ? loadedListings.listings : []
    const targets = loadedTargets && loadedTargets.userId === userId ? loadedTargets.targets : null

    return { listings, targets, reloadListings }
}
