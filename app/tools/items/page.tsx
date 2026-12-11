import ItemsPageClient from "./page.client"
import { getPageMetadata } from "@/lib/metadata"

export function generateMetadata() {
    return getPageMetadata("items")
}

export default function Page() {

    return (
        <ItemsPageClient/>
    )
}
