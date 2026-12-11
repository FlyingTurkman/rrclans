'use client'

import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form"
import { useTranslations } from "next-intl"
import { IoAdd, IoClose } from "react-icons/io5"
import { saveRaidPlan } from "@/actions/clan-raid-plans/save-raid-plan"
import FormDateTimeField from "@/components/form/FormDateTimeField"
import FormSelectField from "@/components/form/FormSelectField"
import FormTextareaField from "@/components/form/FormTextareaField"
import FormTextField from "@/components/form/FormTextField"
import RaidDecoderTable from "@/components/raids/RaidDecoderTable"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useClanContext } from "@/context/ClanContext"
import type { ClanRaidPlanDto } from "@/dtos/clanRaidPlanDTO"
import { createRaidPlanSchema, type RaidPlanFormValues } from "@/lib/schemas/clan-raid-plan.schema"
import { districts, raidNoteMaxLength, raidOutbuildingCount, raidStructureMaxQuantity } from "@/lib/src/constants"
import { getRaidTargetDefenses, isRaidOutbuilding, joinRaidContents, raidHouseTypes, raidStructureGroups, raidStructures, raidWallTypes, splitRaidContents } from "@/lib/src/raidTargets"









type ClanRaidPlanDialogProps = {
    // Plan to edit, null for a new one.
    plan: ClanRaidPlanDto | null
    open: boolean
    onOpenChange: (open: boolean) => void
    onSaved: () => void
}

// Creates or edits a raid plan of the current clan.
export default function ClanRaidPlanDialog({ plan, open, onOpenChange, onSaved }: ClanRaidPlanDialogProps) {
    const t = useTranslations("ClanRaidPlans")

    return (
        <Dialog
        open={open}
        onOpenChange={onOpenChange}
        >
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>{plan ? t("editTitle") : t("createTitle")}</DialogTitle>
                    <DialogDescription>{t("formDescription")}</DialogDescription>
                </DialogHeader>
                {/* Mounted only while open: the form starts with the plan again. */}
                {open && (
                    <ClanRaidPlanForm
                        plan={plan}
                        onSaved={() => {
                            onOpenChange(false)
                            onSaved()
                        }}
                    />
                )}
            </DialogContent>
        </Dialog>
    )
}

// Value of FormDateTimeField ("yyyy-MM-ddTHH:mm") in the time zone of the browser.
function toLocalInput(date: Date): string {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)

    return local.toISOString().slice(0, 16)
}

type ClanRaidPlanFormProps = {
    plan: ClanRaidPlanDto | null
    onSaved: () => void
}

function ClanRaidPlanForm({ plan, onSaved }: ClanRaidPlanFormProps) {
    const t = useTranslations("ClanRaidPlans")
    const tv = useTranslations("Validation")
    const { clan, servers } = useClanContext()

    // Outbuildings are chosen one by one, the other structures with a quantity.
    const saved = splitRaidContents(plan?.houseContents ?? [], raidOutbuildingCount)

    const form = useForm<RaidPlanFormValues>({
        resolver: zodResolver(createRaidPlanSchema(tv)),
        defaultValues: {
            title: plan?.title ?? "",
            // A clan with one active server does not have to choose it.
            serverId: plan?.server.id ?? (servers.length === 1 ? servers[0].id : ""),
            startsAt: plan?.startsAt ? toLocalInput(new Date(plan.startsAt)) : "",
            district: plan?.district ?? "",
            settlement: plan?.settlement ? String(plan.settlement) : "",
            houseType: plan?.houseType ?? "",
            wallType: plan?.wallType ?? "",
            outbuildings: Array.from({ length: raidOutbuildingCount }, (_, index) => saved.outbuildings[index] ?? ""),
            houseContents: saved.others.map(({ content, quantity }) => ({ content, quantity: String(quantity) })),
            note: plan?.note ?? "",
        },
    })

    const contents = useFieldArray({ control: form.control, name: "houseContents" })

    // Decoders for the target as it is typed: invalid quantities count as none.
    const [houseType, wallType, outbuildings, houseContents] = useWatch({
        control: form.control,
        name: ["houseType", "wallType", "outbuildings", "houseContents"],
    })
    const defenses = getRaidTargetDefenses({
        houseType: houseType || null,
        wallType: wallType || null,
        houseContents: joinRaidContents(outbuildings ?? [], (houseContents ?? []).map(({ content, quantity }) => {
            const count = /^[1-9]\d*$/.test(quantity) ? Math.min(Number(quantity), raidStructureMaxQuantity) : 0

            return { content, quantity: count }
        })),
    })

    const none = { value: "", label: t("none") }
    const districtItems = [none, ...districts.map(({ name, level }) => ({ value: name, label: t("districtOption", { name, level }) }))]
    const houseItems = [none, ...raidHouseTypes.map(({ id, name }) => ({ value: id, label: name }))]
    const wallItems = [none, ...raidWallTypes.map(({ id, name }) => ({ value: id, label: name }))]
    const outbuildingItems = [none, ...raidStructures.filter(({ id }) => isRaidOutbuilding(id)).map(({ id, name }) => ({ value: id, label: name }))]
    // Outbuildings have their own selects.
    const otherStructures = raidStructures.filter(({ id }) => !isRaidOutbuilding(id))
    const structureItems = raidStructureGroups.flatMap((group) => {

        return otherStructures
            .filter((structure) => structure.group === group)
            .map(({ id, name }) => ({ value: id, label: `${name} · ${t(`structureGroups.${group}`)}` }))
    })

    async function onSubmit(values: RaidPlanFormValues) {
        try {
            // The input has the local time of the browser, the server gets ISO ("" without a date).
            const startsAt = values.startsAt ? new Date(values.startsAt).toISOString() : ""
            const result = await saveRaidPlan(clan.id, plan?.id ?? null, { ...values, startsAt })

            if (result.success) {
                onSaved()
                return
            }

            for (const name of ["title", "serverId", "startsAt", "district", "settlement", "houseType", "wallType", "note"] as const) {
                const message = result.fieldErrors?.[name]

                if (message) form.setError(name, { message })
            }

            if (result.error) form.setError("root", { message: result.error })
        } catch {
            // The request itself failed (e.g. no connection).
            form.setError("root", { message: t("actionError") })
        }
    }

    if (servers.length === 0) {
        return (
            <p className="text-sm text-muted-foreground">{t("noServers")}</p>
        )
    }

    return (
        <form autoComplete="off" onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
                <FormTextField
                    control={form.control}
                    name="title"
                    id="raid-plan-title"
                    label={t("titleLabel")}
                />
                <Controller
                    name="serverId"
                    control={form.control}
                    render={({ field, fieldState }) => {

                        return (
                            <Field data-invalid={fieldState.invalid}>
                                <FieldLabel id="raid-plan-server">{t("server")}</FieldLabel>
                                <ToggleGroup
                                    variant="outline"
                                    className="flex-wrap"
                                    aria-labelledby="raid-plan-server"
                                    aria-invalid={fieldState.invalid}
                                    value={field.value ? [field.value] : []}
                                    onValueChange={(values) => field.onChange(values[0] ?? "")}
                                >
                                    {servers.map((server) => {

                                        return (
                                            <ToggleGroupItem
                                                key={server.id}
                                                value={server.id}
                                                className="data-pressed:border-primary data-pressed:text-primary"
                                            >
                                                {server.serverName}
                                            </ToggleGroupItem>
                                        )
                                    })}
                                </ToggleGroup>
                                {fieldState.invalid && <FieldError errors={[fieldState.error]}/>}
                            </Field>
                        )
                    }}
                />
                <FormDateTimeField
                    control={form.control}
                    name="startsAt"
                    id="raid-plan-starts-at"
                    label={t("startsAt")}
                    placeholder={t("pickDate")}
                    timeLabel={t("time")}
                    clearLabel={t("clearDate")}
                    disablePast
                />

                <FieldSet>
                    <FieldLegend>{t("target")}</FieldLegend>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormSelectField
                            control={form.control}
                            name="district"
                            id="raid-plan-district"
                            label={t("district")}
                            placeholder={t("none")}
                            items={districtItems}
                        />
                        <FormTextField
                            control={form.control}
                            name="settlement"
                            id="raid-plan-settlement"
                            label={t("settlement")}
                        />
                        <FormSelectField
                            control={form.control}
                            name="houseType"
                            id="raid-plan-house"
                            label={t("houseType")}
                            placeholder={t("none")}
                            items={houseItems}
                        />
                        <FormSelectField
                            control={form.control}
                            name="wallType"
                            id="raid-plan-wall"
                            label={t("wallType")}
                            placeholder={t("none")}
                            items={wallItems}
                        />
                        {Array.from({ length: raidOutbuildingCount }, (_, index) => {

                            return (
                                <FormSelectField
                                    key={index}
                                    control={form.control}
                                    name={`outbuildings.${index}`}
                                    id={`raid-plan-outbuilding-${index}`}
                                    label={t("outbuilding", { number: index + 1 })}
                                    placeholder={t("none")}
                                    items={outbuildingItems}
                                />
                            )
                        })}
                    </div>

                    <Field>
                        <FieldLabel>{t("structures")}</FieldLabel>
                        {contents.fields.map((row, index) => {

                            return (
                                <div
                                    key={row.id}
                                    className="grid grid-cols-[1fr_5rem_auto] items-start gap-2"
                                >
                                    <FormSelectField
                                        control={form.control}
                                        name={`houseContents.${index}.content`}
                                        id={`raid-plan-structure-${index}`}
                                        label={t("structure")}
                                        placeholder={t("chooseStructure")}
                                        items={structureItems}
                                    />
                                    <FormTextField
                                        control={form.control}
                                        name={`houseContents.${index}.quantity`}
                                        id={`raid-plan-structure-quantity-${index}`}
                                        label={t("quantity")}
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="mt-6"
                                        aria-label={t("removeStructure")}
                                        title={t("removeStructure")}
                                        onClick={() => contents.remove(index)}
                                    >
                                        <IoClose/>
                                    </Button>
                                </div>
                            )
                        })}
                        {contents.fields.length < otherStructures.length && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="self-start"
                                onClick={() => contents.append({ content: "", quantity: "1" })}
                            >
                                <IoAdd/>
                                {t("addStructure")}
                            </Button>
                        )}
                    </Field>

                    {defenses.min.length > 0 && (
                        <div className="flex flex-col gap-2 rounded-lg bg-muted/40 p-3">
                            <span className="text-sm font-medium">{t("decoders")}</span>
                            <RaidDecoderTable
                                min={defenses.min}
                                max={defenses.max}
                            />
                            <span className="text-xs text-muted-foreground">{t("decodersHint")}</span>
                        </div>
                    )}
                </FieldSet>

                <FormTextareaField
                    control={form.control}
                    name="note"
                    id="raid-plan-note"
                    label={t("note")}
                    maxLength={raidNoteMaxLength}
                />
                {form.formState.errors.root && <FieldError errors={[form.formState.errors.root]}/>}
                <Button
                    type="submit"
                    disabled={form.formState.isSubmitting}
                >
                    {plan ? t("save") : t("create")}
                </Button>
            </FieldGroup>
        </form>
    )
}
