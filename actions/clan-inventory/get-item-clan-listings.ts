"use server"

import { getTranslations } from "next-intl/server"
import { z } from "zod"
import { getSession } from "@/lib/auth/session"
import { getActivePlayerServer } from "@/lib/players/servers"
import { prisma } from "@/lib/prisma"
import { itemIdSchema } from "@/lib/schemas/item-search.schema"
import type { ActionResult, ItemClanListing } from "@/types"

// At most as many ids as the Collection Table has items, with room to grow.
const itemIdsSchema = z.array(itemIdSchema).max(500)

/**
 * Which of the given items are listed in the clans of the logged-in user, on
 * their active server. Visitors and users without an active server get an empty
 * list, not an error: the page just shows no marks.
 */
export async function getItemClanListings(itemIds: unknown): Promise<ActionResult<ItemClanListing[]>> {
    const t = await getTranslations("AddToInventory")

    const parsed = itemIdsSchema.safeParse(itemIds)

    if (!parsed.success) return { success: false, error: t("loadError") }

    try {
        const session = await getSession()

        if (!session) return { success: true, data: [] }

        const server = await getActivePlayerServer(session.userId)

        if (!server) return { success: true, data: [] }

        const records = await prisma.clanInventoryItem.findMany({
            where: {
                serverId: server.id,
                itemId: { in: parsed.data },
                clan: { members: { some: { userId: session.userId } } },
            },
            select: { itemId: true, quantity: true, clan: { select: { id: true, clanTag: true, clanName: true } } },
        })

        // One entry per item and clan, with the quantities of all members.
        const listings = new Map<string, ItemClanListing>()

        for (const { itemId, quantity, clan } of records) {
            const key = `${itemId}:${clan.id}`
            const listing = listings.get(key)

            if (listing) listing.quantity += quantity
            else listings.set(key, { itemId, clanId: clan.id, clanTag: clan.clanTag, clanName: clan.clanName, serverId: server.id, quantity })
        }

        return { success: true, data: [...listings.values()] }
    } catch (error) {
        console.error("getItemClanListings failed", error)

        return { success: false, error: t("loadError") }
    }
}
