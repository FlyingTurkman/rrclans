// Buildings, walls and structures of ROB RUN bases, used for the targets of raid
// plans. Collected from community wikis (https://robrun.pro/en/base,
// https://robrunwiki.com/en/mechanics/game-data/ and /raid/, game version 0.7.0).
// Defense numbers come from player reports, the game files do not confirm them.
// Only ids are saved: add new entries, never rename or remove an id that plans
// may use. Names are game names, they are not translated (like items).

export type RaidDefense = {
    // Defense without fuses.
    defense: number
    fuseSlots: number
    // Defense with every fuse slot used.
    maxDefense: number
}

export type RaidTarget = {
    id: string
    name: string
    // Null where the wikis give no numbers.
    defense: RaidDefense | null
}

export const raidStructureGroups = ["buildings", "storage", "racks", "security"] as const

export type RaidStructureGroup = (typeof raidStructureGroups)[number]

export type RaidStructure = RaidTarget & {
    group: RaidStructureGroup
}

// Main building of a plot.
export const raidHouseTypes: RaidTarget[] = [
    { id: "trailer", name: "Trailer", defense: { defense: 5, fuseSlots: 9, maxDefense: 50 } },
    { id: "small-house", name: "Small House", defense: { defense: 15, fuseSlots: 27, maxDefense: 150 } },
    { id: "mansion", name: "Mansion", defense: { defense: 30, fuseSlots: 42, maxDefense: 240 } },
]

// Compound wall around a plot.
export const raidWallTypes: RaidTarget[] = [
    { id: "farm-fence", name: "Farm Fence", defense: null },
    { id: "mesh-fence", name: "Mesh Fence", defense: { defense: 2, fuseSlots: 3, maxDefense: 17 } },
    { id: "metal-fence", name: "Metal Fence", defense: { defense: 5, fuseSlots: 6, maxDefense: 35 } },
    { id: "concrete-fence", name: "Concrete Fence", defense: { defense: 10, fuseSlots: 9, maxDefense: 55 } },
]

// Outbuildings and furniture of a plot, saved with a quantity.
export const raidStructures: RaidStructure[] = [
    { id: "car-garage", name: "Car Garage", group: "buildings", defense: { defense: 4, fuseSlots: 6, maxDefense: 34 } },
    { id: "large-car-garage", name: "Large Car Garage", group: "buildings", defense: { defense: 6, fuseSlots: 12, maxDefense: 66 } },
    { id: "warehouse", name: "Warehouse", group: "buildings", defense: { defense: 10, fuseSlots: 15, maxDefense: 85 } },
    { id: "workshop", name: "Workshop", group: "buildings", defense: { defense: 5, fuseSlots: 9, maxDefense: 50 } },
    { id: "grow-room", name: "Grow Room", group: "buildings", defense: { defense: 5, fuseSlots: 9, maxDefense: 50 } },
    { id: "chemical-laboratory", name: "Chemical Laboratory", group: "buildings", defense: { defense: 3, fuseSlots: 6, maxDefense: 33 } },
    { id: "small-nightstand", name: "Small Nightstand", group: "storage", defense: null },
    { id: "medium-nightstand", name: "Medium Nightstand", group: "storage", defense: null },
    { id: "large-nightstand", name: "Large Nightstand", group: "storage", defense: null },
    { id: "small-safe", name: "Small Safe", group: "storage", defense: null },
    { id: "medium-safe", name: "Medium Safe", group: "storage", defense: null },
    { id: "large-safe", name: "Large Safe", group: "storage", defense: null },
    { id: "small-rack", name: "Small Rack", group: "racks", defense: null },
    { id: "medium-rack", name: "Medium Rack", group: "racks", defense: null },
    { id: "large-rack", name: "Large Rack", group: "racks", defense: null },
    { id: "small-security-cabinet", name: "Small Security Cabinet", group: "racks", defense: null },
    { id: "medium-security-cabinet", name: "Medium Security Cabinet", group: "racks", defense: null },
    { id: "large-security-cabinet", name: "Large Security Cabinet", group: "racks", defense: null },
    { id: "electronic-fuse", name: "Electronic Fuse", group: "security", defense: null },
    { id: "alarm-system", name: "Alarm System", group: "security", defense: null },
]

export function getRaidHouseType(id: string | null): RaidTarget | undefined {
    return raidHouseTypes.find((target) => target.id === id)
}

export function getRaidWallType(id: string | null): RaidTarget | undefined {
    return raidWallTypes.find((target) => target.id === id)
}

export function getRaidStructure(id: string): RaidStructure | undefined {
    return raidStructures.find((target) => target.id === id)
}

/**
 * Defense of a target without fuses and with every fuse slot used: house, wall
 * and outbuildings added up. Null if none of them has numbers.
 */
export function getRaidTargetDefense(target: {
    houseType: string | null
    wallType: string | null
    houseContents: { content: string, quantity: number }[]
}): { defense: number, maxDefense: number } | null {
    const parts: { defense: RaidDefense | null, quantity: number }[] = [
        { defense: getRaidHouseType(target.houseType)?.defense ?? null, quantity: 1 },
        { defense: getRaidWallType(target.wallType)?.defense ?? null, quantity: 1 },
        ...target.houseContents.map(({ content, quantity }) => ({ defense: getRaidStructure(content)?.defense ?? null, quantity })),
    ]

    const known = parts.filter((part): part is { defense: RaidDefense, quantity: number } => part.defense !== null)

    if (known.length === 0) return null

    return {
        defense: known.reduce((sum, { defense, quantity }) => sum + defense.defense * quantity, 0),
        maxDefense: known.reduce((sum, { defense, quantity }) => sum + defense.maxDefense * quantity, 0),
    }
}
