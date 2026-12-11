"use server"

import { getTranslations } from "next-intl/server"
import { ClanDto } from "@/dtos/clanDTO"
import { getSession } from "@/lib/auth/session"
import { prisma } from "@/lib/prisma"
import type { ActionResult } from "@/types"

/** Clans the logged-in user is a member of, the first one joined first. */
export async function getMyClans(): Promise<ActionResult<ClanDto[]>> {
    const t = await getTranslations("MainMenu")
    const te = await getTranslations("AuthErrors")

    try {
        const session = await getSession()

        if (!session) return { success: false, error: te("unauthorized") }

        const memberships = await prisma.clanMember.findMany({
            where: { userId: session.userId },
            orderBy: { createdAt: "asc" },
            include: { clan: { include: { _count: { select: { members: true } } } } },
        })

        return { success: true, data: memberships.map(({ clan }) => ({ ...new ClanDto(clan) })) }
    } catch (error) {
        console.error("getMyClans failed", error)

        return { success: false, error: t("clansError") }
    }
}
