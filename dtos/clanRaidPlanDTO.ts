import { ServerDto } from "@/dtos/serverDTO"
import { PublicUserDto } from "@/dtos/userDTO"
import type { ClanMember, ClanRaidAttendance, ClanRaidPlan, RaidAttendanceStatus, Server, User } from "@/types"









type ClanRaidPlanSource = ClanRaidPlan & {
    server: Server
    author: Omit<User, "password">
    attendances: (ClanRaidAttendance & { member: ClanMember & { user: Omit<User, "password"> } })[]
}

// Raid planned by a member of a clan, with the answers of the members.
export class ClanRaidPlanDto {
    id: string
    title: string
    // Null without a date.
    startsAt: Date | null
    // Location of the target, both or none.
    district: string | null
    settlement: number | null
    // Ids of lib/src/raidTargets.ts.
    houseType: string | null
    wallType: string | null
    houseContents: { content: string, quantity: number }[]
    note: string | null
    server: ServerDto
    author: PublicUserDto
    attendees: { status: RaidAttendanceStatus, user: PublicUserDto }[]
    // Answer of the logged-in member, null without one.
    viewerStatus: RaidAttendanceStatus | null
    // The logged-in user edits and deletes it.
    canEdit: boolean
    createdAt: Date

    constructor(data: ClanRaidPlanSource, extra: { viewerId: string, canEdit: boolean }) {
        const hasLocation = !!data.district && !!data.settlement

        this.id = data.id
        this.title = data.title
        this.startsAt = data.startsAt ?? null
        this.district = hasLocation ? data.district : null
        this.settlement = hasLocation ? data.settlement : null
        this.houseType = data.houseType ?? null
        this.wallType = data.wallType ?? null
        this.houseContents = (data.houseContents ?? []).map(({ content, quantity }) => ({ content, quantity }))
        this.note = data.note || null
        this.server = { ...new ServerDto(data.server) }
        this.author = { ...new PublicUserDto(data.author) }
        this.attendees = data.attendances.map(({ status, member }) => ({ status, user: { ...new PublicUserDto(member.user) } }))
        this.viewerStatus = data.attendances.find(({ member }) => member.userId === extra.viewerId)?.status ?? null
        this.canEdit = extra.canEdit
        this.createdAt = data.createdAt
    }
}
