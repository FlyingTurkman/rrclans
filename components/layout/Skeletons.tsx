import { Fragment, type ReactNode } from "react"
import { cn } from "cn"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

// Loading placeholders in the shape of the content they stand for, built from the
// shadcn Skeleton. Every loading area is wrapped in LoadingArea, which tells
// screen readers what is loading.

type LoadingAreaProps = {
    // What is loading, e.g. t("loading").
    label: string
    className?: string
    children: ReactNode
}

/** Container of a loading placeholder, announced to screen readers. */
export function LoadingArea({ label, className, children }: LoadingAreaProps) {

    return (
        <div
        role="status"
        aria-label={label}
        aria-busy
        className={className}
        >
            {children}
        </div>
    )
}

type SkeletonRepeatProps = {
    count: number
    children: ReactNode
}

/** The same placeholder a number of times, e.g. one per card of a page. */
export function SkeletonRepeat({ count, children }: SkeletonRepeatProps) {

    return (
        <>
            {Array.from({ length: count }, (_, index) => {

                return (
                    <Fragment key={index}>
                        {children}
                    </Fragment>
                )
            })}
        </>
    )
}

type AvatarCardSkeletonProps = {
    // Size of the avatar, like the card it stands for.
    avatarClassName?: string
}

/** Card with an avatar and two lines (clans, players). */
export function AvatarCardSkeleton({ avatarClassName = "size-16" }: AvatarCardSkeletonProps) {

    return (
        <Card>
            <CardContent className="flex items-center gap-4">
                <Skeleton className={cn("shrink-0 rounded-full", avatarClassName)}/>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <Skeleton className="h-5 w-3/4"/>
                    <Skeleton className="h-4 w-1/2"/>
                </div>
            </CardContent>
        </Card>
    )
}

type TextCardSkeletonProps = {
    // Lines of text in the body.
    lines?: number
}

/** Card with a title, a subtitle and a text (listings, posts, raid plans). */
export function TextCardSkeleton({ lines = 2 }: TextCardSkeletonProps) {

    return (
        <Card>
            <CardHeader className="flex flex-col gap-2">
                <Skeleton className="h-5 w-1/2"/>
                <Skeleton className="h-4 w-1/3"/>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
                {Array.from({ length: lines }, (_, index) => {

                    return (
                        <Skeleton
                        key={index}
                        className={cn("h-4", index === lines - 1 ? "w-2/3" : "w-full")}
                        />
                    )
                })}
            </CardContent>
        </Card>
    )
}

type RowSkeletonProps = {
    // Round avatar (members, invites) or square image (items).
    shape?: "round" | "square"
    className?: string
}

/** Row of a divided list: an image, two lines and a value on the right. */
export function RowSkeleton({ shape = "square", className }: RowSkeletonProps) {

    return (
        <div className={cn("flex items-center gap-3 py-3", className)}>
            <Skeleton className={cn("size-10 shrink-0", shape === "round" ? "rounded-full" : "rounded-md")}/>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-1/3"/>
                <Skeleton className="h-3 w-1/4"/>
            </div>
            <Skeleton className="h-8 w-16 shrink-0"/>
        </div>
    )
}

/** Tile of the item list: image, name, rarity and price. */
export function ItemCardSkeleton() {

    return (
        <div className="flex items-center gap-3 rounded-lg bg-card p-2 ring-1 ring-foreground/10">
            <Skeleton className="size-14 shrink-0"/>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-3/4"/>
                <Skeleton className="h-3 w-1/2"/>
                <Skeleton className="h-3 w-1/3"/>
            </div>
        </div>
    )
}

/** One notification: the unread dot and two lines. */
export function NotificationSkeleton() {

    return (
        <div className="flex gap-3 px-3 py-2">
            <Skeleton className="mt-1.5 size-2 shrink-0 rounded-full"/>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-full"/>
                <Skeleton className="h-3 w-1/4"/>
            </div>
        </div>
    )
}

type HeaderSkeletonProps = {
    // Lines under the title.
    lines?: number
}

/** Page header of a clan, a player or the profile: a large avatar and a title. */
export function HeaderSkeleton({ lines = 2 }: HeaderSkeletonProps) {

    return (
        <div className="flex items-center gap-4">
            <Skeleton className="size-20 shrink-0 rounded-full"/>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-8 w-1/2 max-w-64"/>
                {Array.from({ length: lines }, (_, index) => {

                    return (
                        <Skeleton
                        key={index}
                        className={cn("h-4 max-w-48", index === 0 ? "w-1/3" : "w-1/4")}
                        />
                    )
                })}
            </div>
        </div>
    )
}

type TabsSkeletonProps = {
    count: number
}

/** A row of tabs. */
export function TabsSkeleton({ count }: TabsSkeletonProps) {

    return (
        <div className="flex flex-wrap gap-2">
            <SkeletonRepeat count={count}>
                <Skeleton className="h-8 w-24"/>
            </SkeletonRepeat>
        </div>
    )
}
