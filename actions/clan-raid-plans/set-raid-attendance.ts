"use server"

import { getTranslations } from "next-intl/server"
import { z } from "zod"
import { getSession } from "@/lib/auth/session"
import { prisma } from "@/lib/prisma"
import { objectIdSchema } from "@/lib/schemas/auth.schema"
import { raidAttendanceStatuses } from "@/lib/src/raidAttendance"
import type { ActionResult } from "@/types"

const statusSchema = z.enum(raidAttendanceStatuses)

/** Saves the answer of the logged-in member to a raid plan that has not started. */
export async function setRaidAttendance(planId: string, status: unknown): Promise<ActionResult> {
    const t = await getTranslations("ClanRaidPlans")

    const parsedId = objectIdSchema.safeParse(planId)
    const parsedStatus = statusSchema.safeParse(status)

    if (!parsedId.success) return { success: false, error: t("planNotFound") }
    if (!parsedStatus.success) return { success: false, error: t("actionError") }

    try {
        const session = await getSession()

        if (!session) return { success: false, error: t("membersOnly") }

        const plan = await prisma.clanRaidPlan.findUnique({ where: { id: parsedId.data }, select: { clanId: true, startsAt: true } })

        if (!plan) return { success: false, error: t("planNotFound") }
        // A plan without a date can be answered until it is deleted.
        if (plan.startsAt && plan.startsAt <= new Date()) return { success: false, error: t("alreadyStarted") }

        const member = await prisma.clanMember.findUnique({
            where: { userId_clanId: { userId: session.userId, clanId: plan.clanId } },
            select: { id: true },
        })

        if (!member) return { success: false, error: t("membersOnly") }

        await prisma.clanRaidAttendance.upsert({
            where: { planId_memberId: { planId: parsedId.data, memberId: member.id } },
            create: { planId: parsedId.data, memberId: member.id, status: parsedStatus.data },
            update: { status: parsedStatus.data },
        })

        return { success: true, data: undefined }
    } catch (error) {
        console.error("setRaidAttendance failed", error)

        return { success: false, error: t("actionError") }
    }
}
