'use client'

import { useTranslations } from "next-intl"
import { useClanContext } from "@/context/ClanContext"









// Raid plans of the clan, only members see them. The tab is hidden from
// everyone else, this check covers a direct link. Server actions that load
// plans must check membership again with getClanAccess.
export default function ClanRaidPlans() {
    const t = useTranslations("ClanRaidPlans")
    const { viewerRole } = useClanContext()

    if (viewerRole === null) {
        return (
            <p className="text-muted-foreground">{t("membersOnly")}</p>
        )
    }

    return (
        <p className="text-muted-foreground">{t("empty")}</p>
    )
}
