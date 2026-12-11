"use server"

import { getTranslations } from "next-intl/server"
import type { Prisma } from "@prisma/client"
import { ClanRaidPlanDto } from "@/dtos/clanRaidPlanDTO"
import { canEditRaidPlan, getClanAccess } from "@/lib/clans/access"
import { prisma } from "@/lib/prisma"
import { objectIdSchema } from "@/lib/schemas/auth.schema"
import { clanRaidPlanQuerySchema } from "@/lib/schemas/clan-raid-plan-query.schema"
import { pageLimit } from "@/lib/src/constants"
import { getActiveServerRange } from "@/lib/src/serverLifetime"
import type { ActionResult, ClanRaidPlanList } from "@/types"

/**
 * Returns one page of the raid plans of a clan: upcoming ones soonest first (plans
 * without a date before them), past ones latest first. Only for members.
 */
export async function getClanRaidPlans(clanId: unknown, input: unknown): Promise<ActionResult<ClanRaidPlanList>> {
    const t = await getTranslations("ClanRaidPlans")

    const parsedId = objectIdSchema.safeParse(clanId)
    const parsed = clanRaidPlanQuerySchema.safeParse(input)

    if (!parsedId.success || !parsed.success) return { success: false, error: t("loadError") }

    const { when, page } = parsed.data

    try {
        const access = await getClanAccess(parsedId.data)

        if (!access?.isMember) return { success: false, error: t("membersOnly") }

        const now = new Date()
        const activeRange = getActiveServerRange(now)
        // Plans without a date are upcoming while their server is active, past after it closed.
        const noDate: Prisma.ClanRaidPlanWhereInput = { OR: [{ startsAt: null }, { startsAt: { isSet: false } }] }
        const where: Prisma.ClanRaidPlanWhereInput = {
            clanId: parsedId.data,
            OR: when === "upcoming"
                ? [{ startsAt: { gte: now } }, { AND: [noDate, { server: { beganAt: activeRange } }] }]
                : [{ startsAt: { lt: now } }, { AND: [noDate, { server: { beganAt: { lte: activeRange.gt } } }] }],
        }
        const direction = when === "upcoming" ? "asc" : "desc"

        const [records, total] = await Promise.all([
            prisma.clanRaidPlan.findMany({
                where,
                orderBy: [{ startsAt: direction }, { id: direction }],
                skip: (page - 1) * pageLimit,
                take: pageLimit,
                include: {
                    server: true,
                    author: { omit: { password: true } },
                    attendances: {
                        orderBy: { updatedAt: "asc" },
                        include: { member: { include: { user: { omit: { password: true } } } } },
                    },
                },
            }),
            prisma.clanRaidPlan.count({ where }),
        ])

        return {
            success: true,
            data: {
                plans: records.map((record) => ({
                    ...new ClanRaidPlanDto(record, { viewerId: access.userId, canEdit: canEditRaidPlan(access, record.authorId) }),
                })),
                total,
                pageCount: Math.max(1, Math.ceil(total / pageLimit)),
            },
        }
    } catch (error) {
        console.error("getClanRaidPlans failed", error)

        return { success: false, error: t("loadError") }
    }
}
