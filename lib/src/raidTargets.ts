import type { ItemRarity } from "@/lib/src/itemRarities"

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

type RaidTargetInput = {
    houseType: string | null
    wallType: string | null
    houseContents: { content: string, quantity: number }[]
}

/**
 * Defense of every structure of a target with numbers, one entry per structure
 * (a structure with quantity 2 is two entries, each is broken into on its own):
 * `min` without fuses, `max` with every fuse slot used. Empty if none has numbers.
 */
export function getRaidTargetDefenses(target: RaidTargetInput): { min: number[], max: number[] } {
    const parts: { defense: RaidDefense | null, quantity: number }[] = [
        { defense: getRaidHouseType(target.houseType)?.defense ?? null, quantity: 1 },
        { defense: getRaidWallType(target.wallType)?.defense ?? null, quantity: 1 },
        ...target.houseContents.map(({ content, quantity }) => ({ defense: getRaidStructure(content)?.defense ?? null, quantity })),
    ]

    const min: number[] = []
    const max: number[] = []

    for (const { defense, quantity } of parts) {
        if (!defense) continue

        for (let index = 0; index < quantity; index++) {
            min.push(defense.defense)
            max.push(defense.maxDefense)
        }
    }

    return { min, max }
}

/**
 * Defense of a target without fuses and with every fuse slot used: house, wall
 * and outbuildings added up. Null if none of them has numbers.
 */
export function getRaidTargetDefense(target: RaidTargetInput): { defense: number, maxDefense: number } | null {
    const { min, max } = getRaidTargetDefenses(target)

    if (min.length === 0) return null

    return {
        defense: min.reduce((sum, value) => sum + value, 0),
        maxDefense: max.reduce((sum, value) => sum + value, 0),
    }
}

// Decoders break into a structure: each one is used up and lowers its defense by
// its breaching. Fuses add 1, 3 or 5 defense by rarity in the same way, so
// `maxDefense` is a structure with a Legendary fuse in every slot. Breaching
// values from community guides. Ids are items of lib/src/data/items.json.
export const raidDecoders: { id: string, rarity: ItemRarity, breaching: number }[] = [
    { id: "decoder-1", rarity: "Uncommon", breaching: 1 },
    { id: "decoder-2", rarity: "Epic", breaching: 3 },
    { id: "decoder-3", rarity: "Legendary", breaching: 5 },
]

/**
 * Decoders of one breaching needed to break into every structure. Each
 * structure is broken into on its own, so the count is rounded up per structure.
 */
export function getRequiredDecoders(defenses: number[], breaching: number): number {
    return defenses.reduce((sum, defense) => sum + Math.ceil(defense / breaching), 0)
}

/** Whether a structure is an outbuilding (garage, warehouse...), not furniture. */
export function isRaidOutbuilding(id: string): boolean {
    return getRaidStructure(id)?.group === "buildings"
}

/**
 * Splits the saved structures of a target for the form: outbuildings one by one
 * (a quantity of 2 is two, at most `count`), the other structures with their
 * quantity.
 */
export function splitRaidContents(houseContents: { content: string, quantity: number }[], count: number) {
    const outbuildings = houseContents
        .filter(({ content }) => isRaidOutbuilding(content))
        .flatMap(({ content, quantity }) => Array.from({ length: quantity }, () => content))
        .slice(0, count)

    return {
        outbuildings,
        others: houseContents.filter(({ content }) => !isRaidOutbuilding(content)),
    }
}

/** Saved structures of a target: the chosen outbuildings ("" is none) and the other structures. */
export function joinRaidContents(outbuildings: string[], others: { content: string, quantity: number }[]) {
    const counts = new Map<string, number>()

    for (const id of outbuildings) {
        if (id) counts.set(id, (counts.get(id) ?? 0) + 1)
    }

    return [...[...counts].map(([content, quantity]) => ({ content, quantity })), ...others]
}
