'use client'

import { useTranslations } from "next-intl"
import ItemImage from "@/components/items/ItemImage"
import type { ItemDto } from "@/dtos/itemDTO"
import { itemRarityColors } from "@/lib/src/itemRarities"
import { getRequiredDecoders, raidDecoders } from "@/lib/src/raidTargets"

// Decoders as items for ItemImage: only what the image needs.
const decoderItems = raidDecoders.map((decoder): ItemDto & { breaching: number } => {

    return {
        id: decoder.id,
        name: "Decoder",
        rarity: decoder.rarity,
        category: null,
        level: null,
        detail: null,
        price: null,
        description: null,
        image: `/items/${decoder.id}.webp`,
        breaching: decoder.breaching,
    }
})

type RaidDecoderTableProps = {
    // Defense of every structure without fuses and with every slot used
    // (getRaidTargetDefenses).
    min: number[]
    max: number[]
}

// Decoders of every rarity needed to break into a target: the minimum without
// fuses, the maximum with a Legendary fuse in every slot.
export default function RaidDecoderTable({ min, max }: RaidDecoderTableProps) {
    const t = useTranslations("RaidDecoders")

    return (
        <table className="w-full text-sm">
            <thead>
                <tr className="text-left text-muted-foreground">
                    <th className="pb-2 font-normal">{t("decoder")}</th>
                    <th className="pb-2 text-right font-normal">{t("minimum")}</th>
                    <th className="pb-2 text-right font-normal">{t("maximum")}</th>
                </tr>
            </thead>
            <tbody className="divide-y">
                {decoderItems.map((decoder) => {

                    return (
                        <tr key={decoder.id}>
                            <td className="py-1.5">
                                <span className="flex items-center gap-2">
                                    <ItemImage
                                    item={decoder}
                                    className="size-8"
                                    sizes="32px"
                                    />
                                    <span className="flex flex-col">
                                        <span
                                        className="font-medium"
                                        style={{ color: decoder.rarity ? itemRarityColors[decoder.rarity] : undefined }}
                                        >
                                            {t("decoderName", { rarity: decoder.rarity ?? "" })}
                                        </span>
                                        <span className="text-xs text-muted-foreground">{t("breaching", { value: decoder.breaching })}</span>
                                    </span>
                                </span>
                            </td>
                            <td className="py-1.5 text-right text-base font-bold tabular-nums">
                                {getRequiredDecoders(min, decoder.breaching)}
                            </td>
                            <td className="py-1.5 text-right text-base font-bold tabular-nums">
                                {getRequiredDecoders(max, decoder.breaching)}
                            </td>
                        </tr>
                    )
                })}
            </tbody>
        </table>
    )
}
