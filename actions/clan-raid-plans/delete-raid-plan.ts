"use server"

import { getTranslations } from "next-intl/server"
import { canEditRaidPlan, getClanAccess } from "@/lib/clans/access"
import { prisma } from "@/lib/prisma"
import { objectIdSchema } from "@/lib/schemas/auth.schema"
import type { ActionResult } from "@/types"

/** Deletes a raid plan with its answers: its author, the leader and officers. */
export async function deleteRaidPlan(planId: string): Promise<ActionResult> {
    const t = await getTranslations("ClanRaidPlans")

    const parsed = objectIdSchema.safeParse(planId)

    if (!parsed.success) return { success: false, error: t("planNotFound") }

    try {
        const plan = await prisma.clanRaidPlan.findUnique({ where: { id: parsed.data }, select: { clanId: true, authorId: true } })

        if (!plan) return { success: false, error: t("planNotFound") }

        const access = await getClanAccess(plan.clanId)

        if (!canEditRaidPlan(access, plan.authorId)) return { success: false, error: t("forbidden") }

        await prisma.clanRaidPlan.delete({ where: { id: parsed.data } })

        return { success: true, data: undefined }
    } catch (error) {
        console.error("deleteRaidPlan failed", error)

        return { success: false, error: t("actionError") }
    }
}
