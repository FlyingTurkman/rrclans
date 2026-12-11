'use client'

import { useState } from "react"
import { useTranslations } from "next-intl"
import RaidDecoderTable from "@/components/raids/RaidDecoderTable"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { raidHouseTypes, raidStructures, raidWallTypes, type RaidDefense, type RaidTarget } from "@/lib/src/raidTargets"

// Select value for "nothing chosen".
const NONE = "none"

type CountedTarget = RaidTarget & { defense: RaidDefense }

// Only structures with numbers count.
function withDefense(targets: RaidTarget[]): CountedTarget[] {
    return targets.filter((target): target is CountedTarget => target.defense !== null)
}

const houses = withDefense(raidHouseTypes)
const walls = withDefense(raidWallTypes)
const buildings = withDefense(raidStructures.filter(({ group }) => group === "buildings"))

type TargetSelectProps = {
    id: string
    label: string
    targets: CountedTarget[]
    value: string
    onChange: (value: string) => void
}

// Select of one structure of the base, "none" included.
function TargetSelect({ id, label, targets, value, onChange }: TargetSelectProps) {
    const t = useTranslations("RaidCalculatorPage")

    const items = [{ value: NONE, label: t("none") }, ...targets.map((target) => ({ value: target.id, label: target.name }))]

    return (
        <Field>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Select
            items={items}
            value={value}
            onValueChange={(newValue) => onChange(newValue ?? NONE)}
            >
                <SelectTrigger
                id={id}
                className="w-full"
                >
                    <SelectValue/>
                </SelectTrigger>
                <SelectContent>
                    {items.map((item) => {

                        return (
                            <SelectItem
                            key={item.value}
                            value={item.value}
                            >
                                {item.label}
                            </SelectItem>
                        )
                    })}
                </SelectContent>
            </Select>
        </Field>
    )
}

// Decoders needed to break into a base: its house, wall and two outbuildings.
// The minimum is the base without fuses, the maximum with a Legendary fuse in
// every slot.
export default function RaidCalculatorPageClient() {
    const t = useTranslations("RaidCalculatorPage")

    const [houseId, setHouseId] = useState(NONE)
    const [wallId, setWallId] = useState(NONE)
    const [firstBuildingId, setFirstBuildingId] = useState(NONE)
    const [secondBuildingId, setSecondBuildingId] = useState(NONE)

    const chosen = [
        { key: "house", kind: t("house"), target: houses.find(({ id }) => id === houseId) },
        { key: "wall", kind: t("wall"), target: walls.find(({ id }) => id === wallId) },
        { key: "first", kind: t("building"), target: buildings.find(({ id }) => id === firstBuildingId) },
        { key: "second", kind: t("building"), target: buildings.find(({ id }) => id === secondBuildingId) },
    ]
    const parts = chosen.filter((part): part is typeof part & { target: CountedTarget } => !!part.target)

    const minDefenses = parts.map(({ target }) => target.defense.defense)
    const maxDefenses = parts.map(({ target }) => target.defense.maxDefense)

    function reset() {
        setHouseId(NONE)
        setWallId(NONE)
        setFirstBuildingId(NONE)
        setSecondBuildingId(NONE)
    }

    return (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8">
            <div className="flex flex-col gap-1">
                <h1 className="font-heading text-3xl font-extrabold italic font-stretch-condensed">{t("title")}</h1>
                <p>{t("description")}</p>
                <p className="text-sm text-muted-foreground">{t("source")}</p>
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>{t("base")}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <TargetSelect
                            id="raid-calculator-house"
                            label={t("house")}
                            targets={houses}
                            value={houseId}
                            onChange={setHouseId}
                            />
                            <TargetSelect
                            id="raid-calculator-wall"
                            label={t("wall")}
                            targets={walls}
                            value={wallId}
                            onChange={setWallId}
                            />
                            <TargetSelect
                            id="raid-calculator-building-1"
                            label={t("buildingNumber", { number: 1 })}
                            targets={buildings}
                            value={firstBuildingId}
                            onChange={setFirstBuildingId}
                            />
                            <TargetSelect
                            id="raid-calculator-building-2"
                            label={t("buildingNumber", { number: 2 })}
                            targets={buildings}
                            value={secondBuildingId}
                            onChange={setSecondBuildingId}
                            />
                        </div>

                        {parts.length > 0 && (
                            <>
                                <ul className="flex flex-col gap-1 border-t pt-3 text-sm">
                                    {parts.map(({ key, kind, target }) => {

                                        return (
                                            <li
                                            key={key}
                                            className="flex justify-between gap-3"
                                            >
                                                <span className="min-w-0 truncate">
                                                    {target.name}
                                                    <span className="text-muted-foreground">{` · ${kind}`}</span>
                                                </span>
                                                <span className="shrink-0 text-muted-foreground tabular-nums">
                                                    {t("defenseRange", { min: target.defense.defense, max: target.defense.maxDefense })}
                                                </span>
                                            </li>
                                        )
                                    })}
                                    <li className="flex justify-between gap-3 border-t pt-1 font-medium">
                                        <span>{t("totalDefense")}</span>
                                        <span className="tabular-nums">
                                            {t("defenseRange", {
                                                min: minDefenses.reduce((sum, value) => sum + value, 0),
                                                max: maxDefenses.reduce((sum, value) => sum + value, 0),
                                            })}
                                        </span>
                                    </li>
                                </ul>
                                <Button
                                type="button"
                                variant="ghost"
                                className="self-start"
                                onClick={reset}
                                >
                                    {t("reset")}
                                </Button>
                            </>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>{t("result")}</CardTitle>
                        <CardDescription>{t("resultDescription")}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {parts.length === 0 ? (
                            <p className="text-sm text-muted-foreground">{t("empty")}</p>
                        ) : (
                            <RaidDecoderTable
                            min={minDefenses}
                            max={maxDefenses}
                            />
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
