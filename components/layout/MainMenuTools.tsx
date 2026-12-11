'use client'

import Link from "next/link"
import { useTranslations } from "next-intl"
import { IoChevronDown } from "react-icons/io5"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"









// Pages under /tools. `label` is a translation key in the "MainMenu.tools"
// namespace. Add new tools here.
const toolItems = [
    { label: "collectionTable", href: "/tools/collection-table" },
    { label: "items", href: "/tools/items" },
    { label: "raidCalculator", href: "/tools/raid-calculator" },
] as const

// Tools dropdown of the main menu.
export default function MainMenuTools() {
    const t = useTranslations("MainMenu.tools")

    return (
        <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-1 text-sm font-medium opacity-80 outline-none transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-primary-foreground data-popup-open:opacity-100">
                {t("label")}
                <IoChevronDown className="size-3.5"/>
            </DropdownMenuTrigger>
            <DropdownMenuContent
            align="start"
            className="w-48"
            >
                {toolItems.map((item) => {

                    return (
                        <DropdownMenuItem
                        key={item.href}
                        render={<Link href={item.href}/>}
                        >
                            {t(item.label)}
                        </DropdownMenuItem>
                    )
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
