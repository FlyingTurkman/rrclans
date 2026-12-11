import { z } from "zod"
import { districts, raidNoteMaxLength, raidOutbuildingCount, raidStructureMaxQuantity, raidTitleMaxLength, settlementCount } from "@/lib/src/constants"
import { isRaidOutbuilding, raidHouseTypes, raidStructures, raidWallTypes } from "@/lib/src/raidTargets"
import type { ValidationTranslator } from "@/types"

const districtNames: string[] = districts.map(({ name }) => name)
const houseTypeIds: string[] = raidHouseTypes.map(({ id }) => id)
const wallTypeIds: string[] = raidWallTypes.map(({ id }) => id)
const outbuildingIds: string[] = raidStructures.filter(({ id }) => isRaidOutbuilding(id)).map(({ id }) => id)
// Structures with a quantity: everything except the outbuildings.
const structureIds: string[] = raidStructures.filter(({ id }) => !isRaidOutbuilding(id)).map(({ id }) => id)

// Raid plan of a clan. Optional fields are "" when empty, numbers are typed into
// text inputs, so they are strings here. `startsAt` is optional ("" without a
// date), otherwise a date the browser can parse: the form converts its local time
// to ISO before sending it.
export function createRaidPlanSchema(t: ValidationTranslator) {
    return z
        .object({
            title: z
                .string()
                .trim()
                .min(1, t("required"))
                .max(raidTitleMaxLength, t("maxLength", { max: raidTitleMaxLength })),
            serverId: z.string().regex(/^[a-f\d]{24}$/i, t("chooseServer")),
            startsAt: z
                .string()
                .trim()
                .refine((value) => value === "" || !Number.isNaN(Date.parse(value)), t("invalidDate"))
                .refine((value) => value === "" || Date.parse(value) > Date.now(), t("futureDate")),
            district: z.string().refine((value) => value === "" || districtNames.includes(value), t("required")),
            settlement: z
                .string()
                .trim()
                .refine(
                    (value) => value === "" || (/^[1-9]\d*$/.test(value) && Number(value) <= settlementCount),
                    t("numberRange", { min: 1, max: settlementCount })
                ),
            houseType: z.string().refine((value) => value === "" || houseTypeIds.includes(value), t("required")),
            wallType: z.string().refine((value) => value === "" || wallTypeIds.includes(value), t("required")),
            // One id per outbuilding, "" for none. The same one may be chosen twice.
            outbuildings: z
                .array(z.string().refine((value) => value === "" || outbuildingIds.includes(value), t("required")))
                .max(raidOutbuildingCount),
            houseContents: z
                .array(z.object({
                    content: z.string().refine((value) => structureIds.includes(value), t("required")),
                    quantity: z
                        .string()
                        .trim()
                        .refine(
                            (value) => /^[1-9]\d*$/.test(value) && Number(value) <= raidStructureMaxQuantity,
                            t("numberRange", { min: 1, max: raidStructureMaxQuantity })
                        ),
                }))
                .max(structureIds.length),
            note: z
                .string()
                .trim()
                .max(raidNoteMaxLength, t("maxLength", { max: raidNoteMaxLength })),
        })
        .superRefine((values, context) => {
            // The location is both or none.
            if (!values.district !== !values.settlement) {
                context.addIssue({ code: "custom", path: [values.district ? "settlement" : "district"], message: t("required") })
            }

            const seen = new Set<string>()

            values.houseContents.forEach(({ content }, index) => {
                if (seen.has(content)) context.addIssue({ code: "custom", path: ["houseContents", index, "content"], message: t("duplicate") })
                seen.add(content)
            })
        })
}

export type RaidPlanFormValues = z.infer<ReturnType<typeof createRaidPlanSchema>>
