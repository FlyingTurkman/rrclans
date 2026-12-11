import { z } from "zod"
import { listQuerySchema } from "@/lib/schemas/list-query.schema"

export const raidPlanTimes = ["upcoming", "past"] as const

// Search params of the raid plans of a clan. Used by the page to read the URL and
// by the getClanRaidPlans action to validate the query.
export const clanRaidPlanQuerySchema = listQuerySchema.pick({ page: true }).extend({
    when: z.enum(raidPlanTimes).catch("upcoming"),
})

export type ClanRaidPlanQuery = z.infer<typeof clanRaidPlanQuerySchema>
