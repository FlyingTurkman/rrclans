import { ItemDto } from "@/dtos/itemDTO"
import { ServerDto } from "@/dtos/serverDTO"
import { PublicUserDto } from "@/dtos/userDTO"
import type { ClanItemRequest, ClanMember, Item, Server, User } from "@/types"









type ClanItemRequestSource = ClanItemRequest & {
    member: ClanMember & { user: Omit<User, "password"> }
    server: Server
}

// Item a member needs on a server, listed on the item requests tab of their clan.
export class ClanItemRequestDto {
    id: string
    itemId: string
    // Null if the item no longer exists in lib/src/items.ts.
    item: ItemDto | null
    quantity: number
    player: PublicUserDto
    server: ServerDto
    // How many of the item other members listed in the clan inventory on the
    // same server.
    available: number
    // The logged-in user listed it.
    canRemove: boolean
    updatedAt: Date

    constructor(data: ClanItemRequestSource, item: Item | undefined, extra: { available: number, canRemove: boolean }) {
        this.id = data.id
        this.itemId = data.itemId
        this.item = item ? { ...new ItemDto(item) } : null
        this.quantity = data.quantity
        this.player = { ...new PublicUserDto(data.member.user) }
        this.server = { ...new ServerDto(data.server) }
        this.available = Math.max(0, extra.available)
        this.canRemove = extra.canRemove
        this.updatedAt = data.updatedAt
    }
}
