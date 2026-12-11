'use client'

import { useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { IoChevronDown, IoLogOutOutline, IoPersonOutline, IoSearch } from "react-icons/io5"
import { logout } from "@/actions/auth/logout"
import ClanAvatar from "@/components/clans/ClanAvatar"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LoadingArea } from "@/components/layout/Skeletons"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import UserAvatar from "@/components/user/UserAvatar"
import { useSiteContext } from "@/context/SiteContext"









// Right side of the main menu: a spinner while the user is loading,
// a profile menu when logged in, otherwise register / login links.
export default function MainMenuAuth() {
    const t = useTranslations("MainMenu")
    const { user, setUser, isUserLoading, clans } = useSiteContext()
    const router = useRouter()
    const [isLoggingOut, startLogout] = useTransition()
    function handleLogout() {
        startLogout(async () => {
            await logout()
            setUser(null)
            router.refresh()
        })
    }

    if (isUserLoading) {
        return (
            <LoadingArea
            label={t("loading")}
            className="flex items-center gap-2"
            >
                {/* Avatar and name of the profile menu, on the primary color of the header. */}
                <Skeleton className="size-6 rounded-full bg-primary-foreground/20"/>
                <Skeleton className="h-4 w-24 bg-primary-foreground/20"/>
            </LoadingArea>
        )
    }

    if (user) {
        return (
            <div className="flex items-center">
                <DropdownMenu>
                    <DropdownMenuTrigger
                    className="flex items-center gap-2 font-medium outline-none"
                    >
                        <UserAvatar
                        username={user.username}
                        avatar={user.avatar}
                        size="sm"
                        />
                        {user.username} <IoChevronDown/>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                    align="end"
                    className="w-56"
                    >
                        <DropdownMenuGroup>
                            <DropdownMenuLabel>
                                {user.fullname}
                            </DropdownMenuLabel>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator/>
                        {clans.map((clan) => {

                            return (
                                <DropdownMenuItem
                                key={clan.id}
                                render={<Link href={`/c/${clan.id}`}/>}
                                >
                                    <ClanAvatar
                                    clanName={clan.clanName}
                                    avatar={clan.avatar}
                                    size="sm"
                                    />
                                    <span className="truncate">{`[${clan.clanTag}] ${clan.clanName}`}</span>
                                </DropdownMenuItem>
                            )
                        })}
                        {clans.length === 0 && (
                            <DropdownMenuItem
                            render={<Link href="/lfp"/>}
                            >
                                <IoSearch/>
                                {t("findClan")}
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator/>
                        <DropdownMenuItem
                        render={<Link href="/profile"/>}
                        >
                            <IoPersonOutline/>
                            {t('profile')}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                        variant="destructive"
                        disabled={isLoggingOut}
                        onClick={handleLogout}
                        >
                            {isLoggingOut ? <Spinner/> : <IoLogOutOutline/>}
                            {t('logout')}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        )
    }

    return (
        <ul
        className="flex items-center gap-4"
        >
            <li>
                <Link
                href={'/auth/register'}
                >
                    {t('register')}
                </Link>
            </li>
            <li>
                <Link
                href={'/auth/login'}
                >
                    {t('login')}
                </Link>
            </li>
        </ul>
    )
}
