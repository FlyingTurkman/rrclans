import "server-only"
import { cookies } from "next/headers"
import { LOCALE_COOKIE, type Locale } from "./config"

/** Saves a language in the NEXT_LOCALE cookie of the browser. */
export async function setLocaleCookie(locale: Locale) {
    const store = await cookies()

    store.set(LOCALE_COOKIE, locale, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
    })
}
