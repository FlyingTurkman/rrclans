"use server"

import { getTranslations } from "next-intl/server"
import { ClanDto } from "@/dtos/clanDTO"
import { ServerDto } from "@/dtos/serverDTO"
import { getSession } from "@/lib/auth/session"
import { getActivePlayerServer } from "@/lib/players/servers"
import { prisma } from "@/lib/prisma"
import type { ActionResult, InventoryTargets } from "@/types"

/**
 * Clans of the logged-in user and their active server: where they can list an
 * item with saveInventoryItem, which checks both again.
 */
export async function getInventoryTargets(): Promise<ActionResult<InventoryTargets>> {
    const t = await getTranslations("AddToInventory")
    const te = await getTranslations("AuthErrors")

    try {
        const session = await getSession()

        if (!session) return { success: false, error: te("unauthorized") }

        const [memberships, server] = await Promise.all([
            prisma.clanMember.findMany({
                where: { userId: session.userId },
                orderBy: { createdAt: "asc" },
                include: { clan: { include: { _count: { select: { members: true } } } } },
            }),
            getActivePlayerServer(session.userId),
        ])

        return {
            success: true,
            data: {
                clans: memberships.map(({ clan }) => ({ ...new ClanDto(clan) })),
                server: server ? { ...new ServerDto(server) } : null,
            },
        }
    } catch (error) {
        console.error("getInventoryTargets failed", error)

        return { success: false, error: t("loadError") }
    }
}
