// Sort options of the filtered lists, the first one is the default.
export const listSorts = ["newest", "oldest", "name"] as const

export type ListSort = (typeof listSorts)[number]

export const defaultListSort: ListSort = listSorts[0]

// Sort options of clan members, the first one is the default.
export const memberSorts = ["rank", ...listSorts] as const

export type MemberSort = (typeof memberSorts)[number]

export const defaultMemberSort: MemberSort = memberSorts[0]

// Sort options of the item list, the first one is the default.
export const itemSorts = ["name", "priceHigh", "priceLow", "rarity"] as const

export type ItemSort = (typeof itemSorts)[number]

export const defaultItemSort: ItemSort = itemSorts[0]

// Every option a list can sort by (ListSortSelect).
export type AnyListSort = MemberSort | ItemSort
