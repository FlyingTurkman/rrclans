"use server"

import { getSession } from "@/lib/auth/session"
import { prisma } from "@/lib/prisma"
import { isLocale } from "./config"
import { setLocaleCookie } from "./cookie"

// Saves the selected language in a cookie and, for a logged-in user, in the
// database. Call from a client component, then refresh the page
// (router.refresh()) to re-render with the new language.
export async function setLocale(locale: unknown) {
    if (!isLocale(locale)) return

    await setLocaleCookie(locale)

    try {
        const session = await getSession()

        if (session) await prisma.user.update({ where: { id: session.userId }, data: { locale } })
    } catch (error) {
        // The cookie is already saved, the language still changes on this device.
        console.error("setLocale failed", error)
    }
}
