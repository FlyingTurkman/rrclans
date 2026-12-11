import RaidCalculatorPageClient from "./page.client"
import { getPageMetadata } from "@/lib/metadata"

export function generateMetadata() {
    return getPageMetadata("raidCalculator")
}

export default function Page() {

    return (
        <RaidCalculatorPageClient/>
    )
}
