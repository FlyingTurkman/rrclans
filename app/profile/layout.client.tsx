'use client'

import type { ReactNode } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { IoKeyOutline, IoMailOutline, IoPersonAddOutline, IoPersonOutline, IoServerOutline } from "react-icons/io5"
import PanelSidebar from "@/components/layout/PanelSidebar"
import { buttonVariants } from "@/components/ui/button"
import UserAvatar from "@/components/user/UserAvatar"
import { useSiteContext } from "@/context/SiteContext"
import { HeaderSkeleton, LoadingArea, TextCardSkeleton } from "@/components/layout/Skeletons"
import { Skeleton } from "@/components/ui/skeleton"









// Pages of the profile. `value` is the translation key in the "ProfilePage.pages"
// namespace, `segment` the route folder (null is the first page).
const profilePages = [
    { value: "info", segment: null, icon: IoPersonOutline },
    { value: "server", segment: "server", icon: IoServerOutline },
    { value: "invites", segment: "invites", icon: IoPersonAddOutline },
    { value: "email", segment: "email", icon: IoMailOutline },
    { value: "password", segment: "password", icon: IoKeyOutline },
] as const

type ProfileLayoutClientProps = {
    children: ReactNode
}

// Profile of the logged-in user. The pages are only rendered once it is loaded.
export default function ProfileLayoutClient({ children }: ProfileLayoutClientProps) {
    const t = useTranslations("ProfilePage")
    const { user, isUserLoading } = useSiteContext()

    if (isUserLoading) {
        return (
            <LoadingArea
            label={t("loading")}
            className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8"
            >
                <HeaderSkeleton lines={0}/>
                <div className="flex flex-col gap-6 md:flex-row">
                    <Skeleton className="h-48 w-full shrink-0 rounded-xl md:w-56"/>
                    <div className="min-w-0 flex-1">
                        <TextCardSkeleton lines={4}/>
                    </div>
                </div>
            </LoadingArea>
        )
    }

    // Visitors are redirected by proxy.ts, this is only seen right after a logout.
    if (!user) return null

    return (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8">
            <div className="flex items-center gap-4">
                <UserAvatar
                username={user.username}
                avatar={user.avatar}
                size="lg"
                />
                <h1 className="min-w-0 flex-1 truncate font-heading text-3xl font-extrabold italic font-stretch-condensed">
                    {user.username}
                </h1>
                <Link
                href={`/p/${user.id}`}
                className={buttonVariants({ variant: "outline" })}
                >
                    {t("viewProfile")}
                </Link>
            </div>

            <PanelSidebar
            title={t("title")}
            pages={profilePages.map(({ value, segment, icon }) => ({
                segment,
                href: segment ? `/profile/${segment}` : "/profile",
                label: t(`pages.${value}`),
                icon,
            }))}
            >
                {children}
            </PanelSidebar>
        </div>
    )
}
