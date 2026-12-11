"use server"

import { getTranslations } from "next-intl/server"
import { canEditRaidPlan, getClanAccess } from "@/lib/clans/access"
import { notifyClanServerMembers } from "@/lib/notifications/clan"
import { prisma } from "@/lib/prisma"
import { objectIdSchema } from "@/lib/schemas/auth.schema"
import { createRaidPlanSchema, type RaidPlanFormValues } from "@/lib/schemas/clan-raid-plan.schema"
import { joinRaidContents } from "@/lib/src/raidTargets"
import { getActiveServerRange, getServerEndsAt } from "@/lib/src/serverLifetime"
import { toFieldErrors } from "@/lib/validation"
import type { ActionResult } from "@/types"

/**
 * Creates a raid plan (planId null, every member) or edits one (its author, the
 * leader and officers). The server must be an active server of the clan and the
 * raid, if it has a date, must start before it closes. A new plan notifies the
 * members on that server.
 */
export async function saveRaidPlan(clanId: string, planId: string | null, input: RaidPlanFormValues): Promise<ActionResult> {
    const t = await getTranslations("ClanRaidPlans")
    const tv = await getTranslations("Validation")

    const parsedClanId = objectIdSchema.safeParse(clanId)
    const parsedPlanId = objectIdSchema.nullable().safeParse(planId)
    const parsed = createRaidPlanSchema(tv).safeParse(input)

    if (!parsedClanId.success || !parsedPlanId.success) return { success: false, error: t("actionError") }
    if (!parsed.success) return { success: false, fieldErrors: toFieldErrors(parsed.error) }

    const values = parsed.data
    const startsAt = values.startsAt ? new Date(values.startsAt) : null

    try {
        const access = await getClanAccess(parsedClanId.data)

        if (!access?.isMember) return { success: false, error: t("membersOnly") }

        const clanServer = await prisma.clanServer.findFirst({
            where: { clanId: parsedClanId.data, serverId: values.serverId, server: { beganAt: getActiveServerRange() } },
            include: { server: true },
        })

        if (!clanServer) return { success: false, fieldErrors: { serverId: t("serverNotActive") } }
        if (startsAt && startsAt >= getServerEndsAt(clanServer.server.beganAt)) return { success: false, fieldErrors: { startsAt: t("afterServerEnd") } }

        const data = {
            serverId: values.serverId,
            title: values.title,
            startsAt,
            district: values.district || null,
            settlement: values.settlement ? Number(values.settlement) : null,
            houseType: values.houseType || null,
            wallType: values.wallType || null,
            // Outbuildings are saved with the other structures.
            houseContents: joinRaidContents(values.outbuildings, values.houseContents.map(({ content, quantity }) => ({ content, quantity: Number(quantity) }))),
            note: values.note || null,
        }

        if (parsedPlanId.data) {
            const plan = await prisma.clanRaidPlan.findFirst({
                where: { id: parsedPlanId.data, clanId: parsedClanId.data },
                select: { authorId: true },
            })

            if (!plan) return { success: false, error: t("planNotFound") }
            if (!canEditRaidPlan(access, plan.authorId)) return { success: false, error: t("forbidden") }

            await prisma.clanRaidPlan.update({ where: { id: parsedPlanId.data }, data })

            return { success: true, data: undefined }
        }

        await prisma.clanRaidPlan.create({ data: { ...data, clanId: parsedClanId.data, authorId: access.userId } })

        await notifyClanServerMembers(values.serverId, {
            type: "CLAN_RAID_PLANNED",
            clanId: parsedClanId.data,
            playerId: access.userId,
            title: values.title,
            href: `/c/${parsedClanId.data}/raid-plans`,
        })

        return { success: true, data: undefined }
    } catch (error) {
        console.error("saveRaidPlan failed", error)

        return { success: false, error: t("actionError") }
    }
}
