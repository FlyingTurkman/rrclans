'use client'

import { createContext, useCallback, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useLocale } from "next-intl"
import { getCurrentUser } from "@/actions/auth/current-user"
import { getMyClans } from "@/actions/clans/get-my-clans"
import { getUnreadCount } from "@/actions/notifications/get-unread-count"
import type { ClanDto } from "@/dtos/clanDTO"
import type { UserDto } from "@/dtos/userDTO"
import { setLocale } from "@/i18n/actions"









type SiteContextValue = {
    // Logged-in user, or null for visitors (and until it has been loaded).
    user: UserDto | null
    setUser: Dispatch<SetStateAction<UserDto | null>>
    // True while the user (and their clans) is being loaded on first mount.
    isUserLoading: boolean
    // Clans the user is a member of, loaded together with the user (empty for
    // visitors). Call reloadClans after joining, leaving or editing a clan.
    clans: ClanDto[]
    reloadClans: () => void
    // Unread notifications of the user.
    unreadCount: number
    reloadUnreadCount: () => void
}

const SiteContext = createContext<SiteContextValue | null>(null)

// Same empty list every render, so effects that depend on `clans` do not run again.
const noClans: ClanDto[] = []

type SiteContextProviderProps = {
    children: ReactNode
}

export function SiteContextProvider({ children }: SiteContextProviderProps) {
    const [user, setUser] = useState<UserDto | null>(null)
    const [isUserLoading, setIsUserLoading] = useState(true)
    const [unread, setUnread] = useState({ userId: "", count: 0 })
    // Clans with the user they belong to.
    const [loadedClans, setLoadedClans] = useState<{ userId: string, clans: ClanDto[] } | null>(null)
    const pathname = usePathname()
    const router = useRouter()
    const locale = useLocale()
    const userId = user?.id
    const savedLocale = user?.locale ?? null

    // Load the logged-in user and their clans on the client after the first
    // render: the user counts as loaded when both are there.
    useEffect(() => {
        let cancelled = false

        async function load() {
            const currentUser = await getCurrentUser().catch(() => null)
            const result = currentUser ? await getMyClans().catch(() => null) : null

            if (cancelled) return

            setUser(currentUser)
            if (currentUser) setLoadedClans({ userId: currentUser.id, clans: result?.success ? result.data : [] })
            setIsUserLoading(false)
        }

        load()

        return () => {
            cancelled = true
        }
    }, [])

    const reloadClans = useCallback(() => {
        if (!userId) return

        getMyClans()
            .then((result) => {
                if (result.success) setLoadedClans({ userId, clans: result.data })
            })
            .catch(() => undefined)
    }, [userId])

    // A user who logs in or registers later gets their clans too.
    const clansUserId = loadedClans?.userId
    useEffect(() => {
        if (!isUserLoading && userId && clansUserId !== userId) reloadClans()
    }, [isUserLoading, userId, clansUserId, reloadClans])

    // The language saved in the database (e.g. chosen on another device) is
    // written into the cookie of this browser, then the page renders again in it.
    // Change it with setLocale and update `user.locale` too (MainMenuLanguage).
    useEffect(() => {
        if (!savedLocale || savedLocale === locale) return

        let cancelled = false

        setLocale(savedLocale)
            .then(() => {
                if (!cancelled) router.refresh()
            })
            .catch(() => undefined)

        return () => {
            cancelled = true
        }
    }, [savedLocale, locale, router])

    const reloadUnreadCount = useCallback(() => {
        if (!userId) return

        getUnreadCount()
            .then((result) => {
                if (result.success) setUnread({ userId, count: result.data })
            })
            .catch(() => undefined)
    }, [userId])

    // Load the number on login and on every page change. There is no polling:
    // live updates will come from a socket later.
    useEffect(() => {
        reloadUnreadCount()
    }, [reloadUnreadCount, pathname])

    // The number of another user (before a logout) is never shown.
    const unreadCount = unread.userId === userId ? unread.count : 0
    // Clans of another user (before a logout) are never shown.
    const clans = loadedClans && loadedClans.userId === userId ? loadedClans.clans : noClans

    return (
        <SiteContext.Provider value={{ user, setUser, isUserLoading, clans, reloadClans, unreadCount, reloadUnreadCount }}>
            {children}
        </SiteContext.Provider>
    )
}

// Access site-wide state from any client component.
export function useSiteContext() {
    const context = useContext(SiteContext)

    if (!context) {
        throw new Error("useSiteContext must be used inside SiteContextProvider")
    }

    return context
}
