'use client'

import { useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { getInventoryTargets } from "@/actions/clan-inventory/get-inventory-targets"
import { saveInventoryItem } from "@/actions/clan-inventory/save-inventory-item"
import { saveItemRequest } from "@/actions/clan-item-requests/save-item-request"
import ClanAvatar from "@/components/clans/ClanAvatar"
import FormTextField from "@/components/form/FormTextField"
import ItemImage from "@/components/items/ItemImage"
import ItemRarity from "@/components/items/ItemRarity"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { ClanDto } from "@/dtos/clanDTO"
import type { ItemDto } from "@/dtos/itemDTO"
import { createAddToInventorySchema, type AddToInventoryFormValues } from "@/lib/schemas/add-to-inventory.schema"
import type { ActionResult, InventoryTargets } from "@/types"
import { LoadingArea, SkeletonRepeat } from "@/components/layout/Skeletons"
import { Skeleton } from "@/components/ui/skeleton"









// "inventory" lists an item the user has, "request" asks the clan for it.
export type AddToClanMode = "inventory" | "request"

// Translation keys of each mode in the "AddToInventory" namespace, the other
// texts are shared.
const modeTexts = {
    inventory: { title: "title", description: "description", add: "add", success: "success", open: "openInventory" },
    request: { title: "requestTitle", description: "requestDescription", add: "requestAdd", success: "requestSuccess", open: "openRequests" },
} as const

const modeSave = {
    inventory: saveInventoryItem,
    request: saveItemRequest,
}

const modePaths = {
    inventory: "inventory",
    request: "item-requests",
}

type AddToInventoryDialogProps = {
    item: ItemDto
    mode?: AddToClanMode
    open: boolean
    onOpenChange: (open: boolean) => void
    // Called after the item was saved, e.g. to load the marks of a list again.
    onSaved?: () => void
}

// Adds an item to the inventory of one of the clans of the logged-in user, or
// requests it there (mode "request").
export default function AddToInventoryDialog({ item, mode = "inventory", open, onOpenChange, onSaved }: AddToInventoryDialogProps) {
    const t = useTranslations("AddToInventory")

    return (
        <Dialog
        open={open}
        onOpenChange={onOpenChange}
        >
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t(modeTexts[mode].title)}</DialogTitle>
                    <DialogDescription render={<div/>}>
                        <span className="flex items-center gap-3 pt-1">
                            <ItemImage item={item}/>
                            <span className="flex min-w-0 flex-col">
                                <span className="font-medium text-foreground">{item.name}</span>
                                <ItemRarity item={item}/>
                            </span>
                        </span>
                    </DialogDescription>
                </DialogHeader>
                {/* Mounted only while open: the clans are loaded again and the form starts empty. */}
                {open && (
                    <AddToInventoryContent
                        item={item}
                        mode={mode}
                        onClose={() => onOpenChange(false)}
                        onSaved={onSaved}
                    />
                )}
            </DialogContent>
        </Dialog>
    )
}

type AddToInventoryContentProps = {
    item: ItemDto
    mode: AddToClanMode
    onClose: () => void
    onSaved?: () => void
}

function AddToInventoryContent({ item, mode, onClose, onSaved }: AddToInventoryContentProps) {
    const t = useTranslations("AddToInventory")
    const [result, setResult] = useState<ActionResult<InventoryTargets> | null>(null)
    // Clan the item was added to, shows the success message.
    const [savedClan, setSavedClan] = useState<ClanDto | null>(null)

    useEffect(() => {
        let cancelled = false

        getInventoryTargets()
            .catch((): ActionResult<InventoryTargets> => ({ success: false }))
            .then((loaded) => {
                if (!cancelled) setResult(loaded)
            })

        return () => {
            cancelled = true
        }
    }, [])

    if (!result) {
        return (
            <LoadingArea
            label={t("loading")}
            className="flex flex-col gap-4"
            >
                <SkeletonRepeat count={3}>
                    <div className="flex flex-col gap-2">
                        <Skeleton className="h-4 w-24"/>
                        <Skeleton className="h-8 w-full"/>
                    </div>
                </SkeletonRepeat>
            </LoadingArea>
        )
    }

    if (!result.success) {
        return (
            <p className="text-sm text-destructive">{result.error ?? t("loadError")}</p>
        )
    }

    if (result.data.clans.length === 0) {
        return (
            <p className="text-sm text-muted-foreground">
                {t.rich("noClan", {
                    link: (chunks) => <Link href="/clans" className="text-primary hover:underline">{chunks}</Link>,
                })}
            </p>
        )
    }

    if (!result.data.server) {
        return (
            <p className="text-sm text-muted-foreground">
                {t.rich("noServerHint", {
                    link: (chunks) => <Link href="/profile/server" className="text-primary hover:underline">{chunks}</Link>,
                })}
            </p>
        )
    }

    if (savedClan) {
        return (
            <>
                <p className="text-sm">{t(modeTexts[mode].success, { item: item.name, clan: `[${savedClan.clanTag}] ${savedClan.clanName}` })}</p>
                <DialogFooter>
                    <Link
                        href={`/c/${savedClan.id}/${modePaths[mode]}`}
                        className={buttonVariants({ variant: "outline" })}
                    >
                        {t(modeTexts[mode].open)}
                    </Link>
                    <Button onClick={onClose}>{t("close")}</Button>
                </DialogFooter>
            </>
        )
    }

    return (
        <AddToInventoryForm
            item={item}
            mode={mode}
            targets={{ clans: result.data.clans, serverName: result.data.server.serverName }}
            onSaved={(clan) => {
                setSavedClan(clan)
                onSaved?.()
            }}
        />
    )
}

type AddToInventoryFormProps = {
    item: ItemDto
    mode: AddToClanMode
    targets: { clans: ClanDto[], serverName: string }
    onSaved: (clan: ClanDto) => void
}

function AddToInventoryForm({ item, mode, targets, onSaved }: AddToInventoryFormProps) {
    const t = useTranslations("AddToInventory")
    const tv = useTranslations("Validation")

    const form = useForm<AddToInventoryFormValues>({
        resolver: zodResolver(createAddToInventorySchema(tv)),
        // A user in a single clan does not have to choose it.
        defaultValues: { itemId: item.id, quantity: "1", clanId: targets.clans.length === 1 ? targets.clans[0].id : "" },
    })

    async function onSubmit({ clanId, itemId, quantity }: AddToInventoryFormValues) {
        try {
            const result = await modeSave[mode](clanId, { itemId, quantity })

            if (result.success) {
                const clan = targets.clans.find(({ id }) => id === clanId)

                if (clan) onSaved(clan)
                return
            }

            for (const name of ["itemId", "quantity"] as const) {
                const message = result.fieldErrors?.[name]

                if (message) form.setError(name === "itemId" ? "root" : name, { message })
            }

            if (result.error) form.setError("root", { message: result.error })
        } catch {
            // The request itself failed (e.g. no connection).
            form.setError("root", { message: t("actionError") })
        }
    }

    return (
        <form autoComplete="off" onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
                <p className="text-sm text-muted-foreground">{t(modeTexts[mode].description, { server: targets.serverName })}</p>
                <Controller
                    name="clanId"
                    control={form.control}
                    render={({ field, fieldState }) => {

                        return (
                            <Field data-invalid={fieldState.invalid}>
                                <FieldLabel id="add-to-inventory-clan">{t("clan")}</FieldLabel>
                                <ToggleGroup
                                    variant="outline"
                                    orientation="vertical"
                                    className="w-full"
                                    aria-labelledby="add-to-inventory-clan"
                                    aria-invalid={fieldState.invalid}
                                    value={field.value ? [field.value] : []}
                                    onValueChange={(values) => field.onChange(values[0] ?? "")}
                                >
                                    {targets.clans.map((clan) => {

                                        return (
                                            <ToggleGroupItem
                                                key={clan.id}
                                                value={clan.id}
                                                className="h-auto justify-start gap-2 py-1.5"
                                            >
                                                <ClanAvatar
                                                    clanName={clan.clanName}
                                                    avatar={clan.avatar}
                                                    size="sm"
                                                />
                                                <span className="truncate">
                                                    <span className="text-primary">[{clan.clanTag}]</span> {clan.clanName}
                                                </span>
                                            </ToggleGroupItem>
                                        )
                                    })}
                                </ToggleGroup>
                                {fieldState.invalid && <FieldError errors={[fieldState.error]}/>}
                            </Field>
                        )
                    }}
                />
                <FormTextField
                    control={form.control}
                    name="quantity"
                    id="add-to-inventory-quantity"
                    label={t("quantity")}
                />
                {form.formState.errors.root && <FieldError errors={[form.formState.errors.root]}/>}
                <Button
                    type="submit"
                    disabled={form.formState.isSubmitting}
                >
                    {t(modeTexts[mode].add)}
                </Button>
            </FieldGroup>
        </form>
    )
}
