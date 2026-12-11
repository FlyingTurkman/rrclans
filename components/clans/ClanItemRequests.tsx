'use client'

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { IoTrash } from "react-icons/io5"
import { getClanItemRequests } from "@/actions/clan-item-requests/get-clan-item-requests"
import { removeItemRequest } from "@/actions/clan-item-requests/remove-item-request"
import ClanItemRequestForm from "@/components/clans/ClanItemRequestForm"
import ConfirmDialog from "@/components/layout/ConfirmDialog"
import ItemImage from "@/components/items/ItemImage"
import ItemRarity from "@/components/items/ItemRarity"
import ListItemFilter from "@/components/layout/ListItemFilter"
import ListPagination from "@/components/layout/ListPagination"
import ListRaritySelect from "@/components/layout/ListRaritySelect"
import ListResetButton from "@/components/layout/ListResetButton"
import ListServerSelect from "@/components/layout/ListServerSelect"
import { Button } from "@/components/ui/button"
import UserAvatar from "@/components/user/UserAvatar"
import { useClanContext } from "@/context/ClanContext"
import { clanItemRequestQuerySchema, type ClanItemRequestQuery } from "@/lib/schemas/clan-item-request-query.schema"
import type { ActionResult, ClanItemRequestList } from "@/types"
import { LoadingArea, RowSkeleton, SkeletonRepeat } from "@/components/layout/Skeletons"









// Result of the last request and the query it belongs to.
type LoadedRequests = {
    query: ClanItemRequestQuery
    result: ActionResult<ClanItemRequestList>
}

// Items the members of the current clan need on active servers, with filters
// and pagination. Only members see it. The tab is hidden from everyone else,
// this check covers a direct link.
export default function ClanItemRequests() {
    const t = useTranslations("ClanItemRequests")
    const searchParams = useSearchParams()
    const { clan, viewerRole } = useClanContext()

    const query = useMemo(() => clanItemRequestQuerySchema.parse(Object.fromEntries(searchParams)), [searchParams])

    const [loaded, setLoaded] = useState<LoadedRequests | null>(null)
    // Increased to load the list again after a change. The old list stays
    // visible meanwhile.
    const [version, setVersion] = useState(0)

    const isMember = viewerRole !== null

    useEffect(() => {
        if (!isMember) return

        let cancelled = false

        getClanItemRequests(clan.id, query)
            .catch((): ActionResult<ClanItemRequestList> => ({ success: false }))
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

    const hasFilters = !!query.item || !!query.rarity || !!query.server

    function handleChanged() {
        setVersion((current) => current + 1)
    }

    return (
        <div className="flex flex-col gap-4">
            {result?.success && result.data.viewerServer && (
                <ClanItemRequestForm
                server={result.data.viewerServer}
                onSaved={handleChanged}
                />
            )}

            {result?.success && !result.data.viewerServer && (
                <p className="text-muted-foreground">
                    {t.rich("noServerHint", {
                        link: (chunks) => <Link href="/profile/server" className="text-primary hover:underline">{chunks}</Link>,
                    })}
                </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
                <ListItemFilter item={query.item}/>
                <ListRaritySelect rarity={query.rarity}/>
                <ListServerSelect server={query.server}/>
                {hasFilters && <ListResetButton/>}
            </div>

            {!result && (
                <LoadingArea
                label={t("loading")}
                className="flex flex-col divide-y rounded-xl border px-4"
                >
                    <SkeletonRepeat count={5}>
                        <RowSkeleton/>
                    </SkeletonRepeat>
                </LoadingArea>
            )}

            {result && !result.success && (
                <p className="text-destructive">{result.error ?? t("loadError")}</p>
            )}

            {result?.success && result.data.requests.length === 0 && (
                <p className="text-muted-foreground">{t("empty")}</p>
            )}

            {result?.success && result.data.requests.length > 0 && (
                <ul className="flex flex-col divide-y rounded-xl border">
                    {result.data.requests.map((request) => {
                        const name = request.item?.name ?? request.itemId

                        return (
                            <li
                            key={request.id}
                            className="flex flex-wrap items-center gap-3 px-4 py-3"
                            >
                                {request.item && <ItemImage item={request.item} className="size-12"/>}
                                <div className="flex min-w-0 flex-1 flex-col">
                                    <p className="font-medium">
                                        {name} <span className="text-primary">×{request.quantity}</span>
                                    </p>
                                    {request.item && <ItemRarity item={request.item}/>}
                                    <p className="text-sm text-muted-foreground">
                                        {request.server.serverName}
                                        {" · "}
                                        {request.available > 0 ? (
                                            <Link
                                            href={`/c/${clan.id}/inventory?item=${request.itemId}&server=${request.server.id}`}
                                            className="text-primary hover:underline"
                                            >
                                                {t("available", { count: request.available })}
                                            </Link>
                                        ) : t("notAvailable")}
                                    </p>
                                </div>
                                <Link
                                href={`/p/${request.player.id}`}
                                className="flex min-w-0 items-center gap-2 hover:underline"
                                >
                                    <UserAvatar
                                    username={request.player.username}
                                    avatar={request.player.avatar}
                                    size="sm"
                                    />
                                    <span className="truncate">{request.player.username}</span>
                                </Link>
                                {request.canRemove && (
                                    <ConfirmDialog
                                    trigger={<Button variant="ghost" size="icon" aria-label={t("remove", { name })} title={t("remove", { name })}/>}
                                    title={t("removeTitle")}
                                    description={t("removeDescription", { name })}
                                    confirmLabel={t("removeConfirm")}
                                    onConfirm={() => removeItemRequest(request.id)}
                                    onSuccess={handleChanged}
                                    >
                                        <IoTrash/>
                                    </ConfirmDialog>
                                )}
                            </li>
                        )
                    })}
                </ul>
            )}

            {result?.success && (
                <ListPagination
                page={query.page}
                pageCount={result.data.pageCount}
                />
            )}
        </div>
    )
}
