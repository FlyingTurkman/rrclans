import "server-only"
import type { NotificationType } from "@prisma/client"
import { createNotifications } from "@/lib/notifications/create"
import { prisma } from "@/lib/prisma"
import type { ClanRole } from "@/types"

type ClanEvent = {
    type: NotificationType
    clanId: string
    // Player the event is about, shown in the text.
    playerId?: string
    role?: ClanRole
    // Title of a raid plan, shown in the text.
    title?: string
    // Name of an item and its quantity, shown in the text.
    item?: string
    count?: number
    // Page to open on click, leave it out to open nothing.
    href?: string
}

/** Sends a notification about a clan to one user. Never throws. */
export async function notifyUser(userId: string, event: ClanEvent): Promise<void> {
    await notify([userId], event)
}

/** Sends a notification about a clan to its leader and officers. Never throws. */
export async function notifyClanManagers(event: ClanEvent): Promise<void> {
    try {
        const managers = await prisma.clanMember.findMany({
            where: { clanId: event.clanId, role: { in: ["LEADER", "OFFICER"] } },
            select: { userId: true },
        })

        await notify(managers.map(({ userId }) => userId), event)
    } catch (error) {
        console.error("notifyClanManagers failed", error)
    }
}

/**
 * Sends a notification about a clan to its members whose active server is
 * `serverId`, except the player of the event (who did it). The caller checks
 * that the server is active. Never throws.
 */
export async function notifyClanServerMembers(serverId: string, event: ClanEvent): Promise<void> {
    try {
        const members = await prisma.clanMember.findMany({
            where: {
                clanId: event.clanId,
                ...(event.playerId && { userId: { not: event.playerId } }),
                user: { servers: { some: { serverId, isActive: true } } },
            },
            select: { userId: true },
        })

        await notify(members.map(({ userId }) => userId), event)
    } catch (error) {
        console.error("notifyClanServerMembers failed", error)
    }
}

async function notify(userIds: string[], { type, clanId, playerId, role, title, item, count, href }: ClanEvent): Promise<void> {
    if (userIds.length === 0) return

    try {
        const [clan, player] = await Promise.all([
            prisma.clan.findUnique({ where: { id: clanId }, select: { clanName: true } }),
            playerId ? prisma.user.findUnique({ where: { id: playerId }, select: { username: true } }) : null,
        ])

        if (!clan) return

        await createNotifications({
            userIds,
            type,
            params: {
                clan: clan.clanName,
                ...(player && { player: player.username }),
                ...(role && { role }),
                ...(title !== undefined && { title }),
                ...(item !== undefined && { item }),
                ...(count !== undefined && { count }),
            },
            href,
            // One unread notification per player and type: the last item replaces
            // the previous one, so adding many items does not flood anybody.
            sourceKey: [type, clanId, playerId].filter(Boolean).join(":"),
        })
    } catch (error) {
        console.error("notify failed", error)
    }
}
