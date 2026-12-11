'use client'

import { useEffect, useMemo, useState } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { IoAdd } from "react-icons/io5"
import { useSearchQuery } from "use-search-query"
import { getClanRaidPlans } from "@/actions/clan-raid-plans/get-clan-raid-plans"
import ClanRaidPlanCard from "@/components/clans/ClanRaidPlanCard"
import ClanRaidPlanDialog from "@/components/clans/ClanRaidPlanDialog"
import ListPagination from "@/components/layout/ListPagination"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useClanContext } from "@/context/ClanContext"
import type { ClanRaidPlanDto } from "@/dtos/clanRaidPlanDTO"
import { clanRaidPlanQuerySchema, raidPlanTimes, type ClanRaidPlanQuery } from "@/lib/schemas/clan-raid-plan-query.schema"
import type { ActionResult, ClanRaidPlanList } from "@/types"
import { LoadingArea, SkeletonRepeat, TextCardSkeleton } from "@/components/layout/Skeletons"









// Result of the last request and the query it belongs to.
type LoadedPlans = {
    query: ClanRaidPlanQuery
    result: ActionResult<ClanRaidPlanList>
}

// Raid plans of the clan, only members see them. The tab is hidden from
// everyone else, this check covers a direct link. Every member plans raids and
// answers them, plans are edited by their author, the leader and officers.
export default function ClanRaidPlans() {
    const t = useTranslations("ClanRaidPlans")
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const { routeToSearchParams } = useSearchQuery()
    const { clan, viewerRole } = useClanContext()

    const query = useMemo(() => clanRaidPlanQuerySchema.parse(Object.fromEntries(searchParams)), [searchParams])

    const [loaded, setLoaded] = useState<LoadedPlans | null>(null)
    // Increased to load the list again after a change. The old list stays
    // visible meanwhile.
    const [version, setVersion] = useState(0)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    // Plan in the dialog, null for a new one.
    const [editedPlan, setEditedPlan] = useState<ClanRaidPlanDto | null>(null)

    const isMember = viewerRole !== null

    useEffect(() => {
        if (!isMember) return

        let cancelled = false

        getClanRaidPlans(clan.id, query)
            .catch((): ActionResult<ClanRaidPlanList> => ({ success: false }))
            .then((result) => {
                if (!cancelled) setLoaded({ query, result })
            })

        return () => {
            cancelled = true
        }
    }, [clan.id, query, version, isMember])

    if (!isMember) {
        return (
            <p className="text-muted-foreground">{t("membersOnly")}</p>
        )
    }

    const result = loaded?.query === query ? loaded.result : null

    function handleChanged() {
        setVersion((current) => current + 1)
    }

    function openDialog(plan: ClanRaidPlanDto | null) {
        setEditedPlan(plan)
        setIsDialogOpen(true)
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <ToggleGroup
                variant="outline"
                aria-label={t("whenLabel")}
                value={[query.when]}
                onValueChange={(values) => {
                    const when = values[0]

                    // The default is not written into the URL.
                    if (when) routeToSearchParams(pathname, { when: when === raidPlanTimes[0] ? undefined : when, page: undefined })
                }}
                >
                    {raidPlanTimes.map((when) => {

                        return (
                            <ToggleGroupItem
                            key={when}
                            value={when}
                            className="data-pressed:border-primary data-pressed:text-primary"
                            >
                                {t(`times.${when}`)}
                            </ToggleGroupItem>
                        )
                    })}
                </ToggleGroup>
                <Button onClick={() => openDialog(null)}>
                    <IoAdd/>
                    {t("create")}
                </Button>
            </div>

            {!result && (
                <LoadingArea
                label={t("loading")}
                className="grid gap-4 lg:grid-cols-2"
                >
                    <SkeletonRepeat count={2}>
                        <TextCardSkeleton lines={3}/>
                    </SkeletonRepeat>
                </LoadingArea>
            )}

            {result && !result.success && (
                <p className="text-destructive">{result.error ?? t("loadError")}</p>
            )}

            {result?.success && result.data.plans.length === 0 && (
                <p className="text-muted-foreground">{t(query.when === "upcoming" ? "empty" : "emptyPast")}</p>
            )}

            {result?.success && result.data.plans.length > 0 && (
                <div className="grid gap-4 lg:grid-cols-2">
                    {result.data.plans.map((plan) => {

                        return (
                            <ClanRaidPlanCard
                            key={plan.id}
                            plan={plan}
                            onEdit={openDialog}
                            onChanged={handleChanged}
                            />
                        )
                    })}
                </div>
            )}

            {result?.success && (
                <ListPagination
                page={query.page}
                pageCount={result.data.pageCount}
                />
            )}

            <ClanRaidPlanDialog
            plan={editedPlan}
            open={isDialogOpen}
            onOpenChange={setIsDialogOpen}
            onSaved={handleChanged}
            />
        </div>
    )
}
