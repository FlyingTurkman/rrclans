"use server"

import { getTranslations } from "next-intl/server"
import { getSession } from "@/lib/auth/session"
import { prisma } from "@/lib/prisma"
import { objectIdSchema } from "@/lib/schemas/auth.schema"
import type { ActionResult } from "@/types"

/** Removes an item request of a clan, only the member who listed it. */
export async function removeItemRequest(requestId: string): Promise<ActionResult> {
    const t = await getTranslations("ClanItemRequests")

    const parsed = objectIdSchema.safeParse(requestId)

    if (!parsed.success) return { success: false, error: t("requestNotFound") }

    try {
        const session = await getSession()

        if (!session) return { success: false, error: t("membersOnly") }

        const { count } = await prisma.clanItemRequest.deleteMany({
            where: { id: parsed.data, member: { userId: session.userId } },
        })

        if (count === 0) return { success: false, error: t("requestNotFound") }

        return { success: true, data: undefined }
    } catch (error) {
        console.error("removeItemRequest failed", error)

        return { success: false, error: t("actionError") }
    }
}
