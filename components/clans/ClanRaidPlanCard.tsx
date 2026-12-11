'use client'

import { useState } from "react"
import Link from "next/link"
import { useFormatter, useNow, useTranslations } from "next-intl"
import { IoCreateOutline, IoTrash } from "react-icons/io5"
import { deleteRaidPlan } from "@/actions/clan-raid-plans/delete-raid-plan"
import { setRaidAttendance } from "@/actions/clan-raid-plans/set-raid-attendance"
import ConfirmDialog from "@/components/layout/ConfirmDialog"
import RaidDecoderTable from "@/components/raids/RaidDecoderTable"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import UserAvatar from "@/components/user/UserAvatar"
import type { ClanRaidPlanDto } from "@/dtos/clanRaidPlanDTO"
import { raidAttendanceStatuses } from "@/lib/src/raidAttendance"
import { getRaidHouseType, getRaidStructure, getRaidTargetDefense, getRaidTargetDefenses, getRaidWallType, isRaidOutbuilding } from "@/lib/src/raidTargets"
import type { RaidAttendanceStatus } from "@/types"









type ClanRaidPlanCardProps = {
    plan: ClanRaidPlanDto
    onEdit: (plan: ClanRaidPlanDto) => void
    // Called after an answer or a delete, to load the list again.
    onChanged: () => void
}

// One raid plan: when and where, the target, the note and who comes.
export default function ClanRaidPlanCard({ plan, onEdit, onChanged }: ClanRaidPlanCardProps) {
    const t = useTranslations("ClanRaidPlans")
    const format = useFormatter()
    const now = useNow({ updateInterval: 60000 })

    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const startsAt = plan.startsAt ? new Date(plan.startsAt) : null
    // A plan without a date never starts: it stays editable and can be answered.
    const hasStarted = !!startsAt && startsAt <= now
    const house = getRaidHouseType(plan.houseType)
    const wall = getRaidWallType(plan.wallType)
    const defense = getRaidTargetDefense(plan)
    const defenses = getRaidTargetDefenses(plan)
    const outbuildings = plan.houseContents.filter(({ content }) => isRaidOutbuilding(content))
    const otherContents = plan.houseContents.filter(({ content }) => !isRaidOutbuilding(content))
    const hasTarget = !!plan.district || !!house || !!wall || plan.houseContents.length > 0

    async function handleAnswer(status: RaidAttendanceStatus) {
        setIsSaving(true)
        setError(null)

        try {
            const result = await setRaidAttendance(plan.id, status)

            if (result.success) onChanged()
            else setError(result.error ?? t("actionError"))
        } catch {
            setError(t("actionError"))
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{plan.title}</CardTitle>
                <CardDescription>
                    {startsAt ? (
                        <>
                            {format.dateTime(startsAt, { dateStyle: "full", timeStyle: "short" })}
                            {" · "}
                            {format.relativeTime(startsAt, now)}
                        </>
                    ) : t("noDate")}
                    {" · "}
                    {plan.server.serverName}
                </CardDescription>
                {plan.canEdit && (
                    <CardAction className="flex gap-1">
                        {!hasStarted && (
                            <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("edit")}
                            title={t("edit")}
                            onClick={() => onEdit(plan)}
                            >
                                <IoCreateOutline/>
                            </Button>
                        )}
                        <ConfirmDialog
                        trigger={<Button variant="ghost" size="icon" aria-label={t("delete")} title={t("delete")}/>}
                        title={t("deleteTitle")}
                        description={t("deleteDescription", { title: plan.title })}
                        confirmLabel={t("deleteConfirm")}
                        onConfirm={() => deleteRaidPlan(plan.id)}
                        onSuccess={onChanged}
                        >
                            <IoTrash/>
                        </ConfirmDialog>
                    </CardAction>
                )}
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                {hasTarget && (
                    <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
                        {plan.district && (
                            <>
                                <dt className="text-muted-foreground">{t("location")}</dt>
                                <dd>{t("locationValue", { district: plan.district, settlement: plan.settlement ?? 0 })}</dd>
                            </>
                        )}
                        {house && (
                            <>
                                <dt className="text-muted-foreground">{t("houseType")}</dt>
                                <dd>{house.name}</dd>
                            </>
                        )}
                        {wall && (
                            <>
                                <dt className="text-muted-foreground">{t("wallType")}</dt>
                                <dd>{wall.name}</dd>
                            </>
                        )}
                        {outbuildings.length > 0 && (
                            <>
                                <dt className="text-muted-foreground">{t("outbuildings")}</dt>
                                <dd className="flex flex-wrap gap-1">
                                    {outbuildings.map(({ content, quantity }) => {

                                        return (
                                            <span
                                            key={content}
                                            className="rounded-md bg-muted px-1.5 py-0.5 text-xs"
                                            >
                                                {getRaidStructure(content)?.name ?? content} ×{quantity}
                                            </span>
                                        )
                                    })}
                                </dd>
                            </>
                        )}
                        {otherContents.length > 0 && (
                            <>
                                <dt className="text-muted-foreground">{t("structures")}</dt>
                                <dd className="flex flex-wrap gap-1">
                                    {otherContents.map(({ content, quantity }) => {

                                        return (
                                            <span
                                            key={content}
                                            className="rounded-md bg-muted px-1.5 py-0.5 text-xs"
                                            >
                                                {getRaidStructure(content)?.name ?? content} ×{quantity}
                                            </span>
                                        )
                                    })}
                                </dd>
                            </>
                        )}
                        {defense && (
                            <>
                                <dt className="text-muted-foreground">{t("defense")}</dt>
                                <dd>
                                    {t("defenseValue", defense)}
                                    <span className="block text-xs text-muted-foreground">{t("defenseHint")}</span>
                                </dd>
                            </>
                        )}
                    </dl>
                )}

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

                {plan.note && <p className="text-sm whitespace-pre-line">{plan.note}</p>}

                <div className="flex flex-col gap-2 border-t pt-4">
                    {hasStarted ? (
                        <p className="text-sm text-muted-foreground">{t("started")}</p>
                    ) : (
                        <ToggleGroup
                        variant="outline"
                        size="sm"
                        className="flex-wrap"
                        aria-label={t("answerLabel")}
                        disabled={isSaving}
                        value={plan.viewerStatus ? [plan.viewerStatus] : []}
                        onValueChange={(values) => {
                            const status = values[0]

                            if (status) handleAnswer(status as RaidAttendanceStatus)
                        }}
                        >
                            {raidAttendanceStatuses.map((status) => {

                                return (
                                    <ToggleGroupItem
                                    key={status}
                                    value={status}
                                    className="data-pressed:border-primary data-pressed:text-primary"
                                    >
                                        {t(`statuses.${status}`)}
                                    </ToggleGroupItem>
                                )
                            })}
                        </ToggleGroup>
                    )}
                    {error && <p className="text-sm text-destructive">{error}</p>}

                    {raidAttendanceStatuses.map((status) => {
                        const attendees = plan.attendees.filter((attendee) => attendee.status === status)

                        if (attendees.length === 0) return null

                        return (
                            <div
                            key={status}
                            className="flex flex-wrap items-center gap-2 text-sm"
                            >
                                <span className="text-muted-foreground">{t("statusCount", { status: t(`statuses.${status}`), count: attendees.length })}</span>
                                {attendees.map(({ user }) => {

                                    return (
                                        <Link
                                        key={user.id}
                                        href={`/p/${user.id}`}
                                        className="flex items-center gap-1 hover:underline"
                                        >
                                            <UserAvatar
                                            username={user.username}
                                            avatar={user.avatar}
                                            size="sm"
                                            />
                                            {user.username}
                                        </Link>
                                    )
                                })}
                            </div>
                        )
                    })}

                    <p className="text-xs text-muted-foreground">
                        {t.rich("plannedBy", {
                            player: plan.author.username,
                            link: (chunks) => <Link href={`/p/${plan.author.id}`} className="hover:underline">{chunks}</Link>,
                        })}
                    </p>
                </div>
            </CardContent>
        </Card>
    )
}
