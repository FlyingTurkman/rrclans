import CollectionTablePageClient from "./page.client"
import { getPageMetadata } from "@/lib/metadata"










export function generateMetadata() {
    return getPageMetadata("collectionTable")
}

export default function Page() {

    return (
        <CollectionTablePageClient/>
    )
}
