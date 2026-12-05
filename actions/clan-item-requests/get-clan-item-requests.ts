"use server"

import { getTranslations } from "next-intl/server"
import type { Prisma } from "@prisma/client"
import { ClanItemRequestDto } from "@/dtos/clanItemRequestDTO"
import { ServerDto } from "@/dtos/serverDTO"
import { getClanAccess } from "@/lib/clans/access"
import { getActivePlayerServer } from "@/lib/players/servers"
import { prisma } from "@/lib/prisma"
import { objectIdSchema } from "@/lib/schemas/auth.schema"
import { clanItemRequestQuerySchema } from "@/lib/schemas/clan-item-request-query.schema"
import { pageLimit } from "@/lib/src/constants"
import { getItem, items as gameItems } from "@/lib/src/items"
import { getActiveServerRange } from "@/lib/src/serverLifetime"
import type { ActionResult, ClanItemRequestList } from "@/types"

/**
 * Returns one page of the item requests of a clan, last changed first. Only for
 * members, and only requests on active servers. Every request says how many of
 * the item other members listed in the clan inventory on the same server.
 */
export async function getClanItemRequests(clanId: unknown, input: unknown): Promise<ActionResult<ClanItemRequestList>> {
    const t = await getTranslations("ClanItemRequests")

    const parsedId = objectIdSchema.safeParse(clanId)
    const parsed = clanItemRequestQuerySchema.safeParse(input)

    if (!parsedId.success || !parsed.success) return { success: false, error: t("loadError") }

    const { item, rarity, server, page } = parsed.data

    try {
        const access = await getClanAccess(parsedId.data)

        if (!access?.isMember) return { success: false, error: t("membersOnly") }

        const where: Prisma.ClanItemRequestWhereInput = {
            clanId: parsedId.data,
            server: { beganAt: getActiveServerRange() },
        }

        // The rarity is not saved, it is turned into the ids of its items.
        const rarityIds: string[] | null = rarity ? gameItems.filter((gameItem) => gameItem.rarity === rarity).map(({ id }) => id) : null

        if (item) where.itemId = rarityIds && !rarityIds.includes(item) ? { in: [] } : item
        else if (rarityIds) where.itemId = { in: rarityIds }
        if (server) where.serverId = server

        const [records, total, viewerServer] = await Promise.all([
            prisma.clanItemRequest.findMany({
                where,
                orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
                skip: (page - 1) * pageLimit,
                take: pageLimit,
                include: { member: { include: { user: { omit: { password: true } } } }, server: true },
            }),
            prisma.clanItemRequest.count({ where }),
            getActivePlayerServer(access.userId),
        ])

        // Inventory items of the clan for the requests of this page only.
        const stock = records.length === 0 ? [] : await prisma.clanInventoryItem.findMany({
            where: {
                clanId: parsedId.data,
                itemId: { in: [...new Set(records.map(({ itemId }) => itemId))] },
                serverId: { in: [...new Set(records.map(({ serverId }) => serverId))] },
            },
            select: { memberId: true, serverId: true, itemId: true, quantity: true },
        })

        return {
            success: true,
            data: {
                requests: records.map((record) => {
                    // The requester's own items do not count, they would not ask.
                    const available = stock
                        .filter((entry) => entry.itemId === record.itemId && entry.serverId === record.serverId && entry.memberId !== record.memberId)
                        .reduce((sum, entry) => sum + entry.quantity, 0)

                    return {
                        ...new ClanItemRequestDto(record, getItem(record.itemId), {
                            available,
                            canRemove: record.member.userId === access.userId,
                        }),
                    }
                }),
                total,
                pageCount: Math.max(1, Math.ceil(total / pageLimit)),
                viewerServer: viewerServer ? { ...new ServerDto(viewerServer) } : null,
            },
        }
    } catch (error) {
        console.error("getClanItemRequests failed", error)

        return { success: false, error: t("loadError") }
    }
}
