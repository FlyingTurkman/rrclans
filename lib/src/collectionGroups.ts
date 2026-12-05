// Tiers of the Collection Table, in the order of the game. `reward` is what one
// completed collection of the tier pays in dollars, `color` the color of the tier.
export const collectionTiers = ["basic", "purple", "gold"] as const

export type CollectionTier = (typeof collectionTiers)[number]

export const collectionTierData: Record<CollectionTier, { reward: number, color: string }> = {
    basic: { reward: 50000, color: "#70DC9A" },
    purple: { reward: 150000, color: "#BF83FF" },
    gold: { reward: 500000, color: "#F5C65C" },
}

// Groups of the Collection Table and the tier each one belongs to.
// Additional collections need the "Additional Collection" workbench upgrade.
export const collectionGroups = ["base", "additional", "special", "unique"] as const

export type CollectionGroup = (typeof collectionGroups)[number]

export const collectionGroupTiers: Record<CollectionGroup, CollectionTier> = {
    base: "basic",
    additional: "basic",
    special: "purple",
    unique: "gold",
}
