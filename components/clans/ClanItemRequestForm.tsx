'use client'

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { useTranslations } from "next-intl"
import { saveItemRequest } from "@/actions/clan-item-requests/save-item-request"
import FormTextField from "@/components/form/FormTextField"
import ItemSearch from "@/components/items/ItemSearch"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { useClanContext } from "@/context/ClanContext"
import type { ItemDto } from "@/dtos/itemDTO"
import type { ServerDto } from "@/dtos/serverDTO"
import { createItemRequestSchema, type ItemRequestFormValues } from "@/lib/schemas/clan-item-request.schema"









const emptyValues: ItemRequestFormValues = { itemId: "", quantity: "1" }

type ClanItemRequestFormProps = {
    // Active server of the logged-in member, the requests are listed there.
    server: ServerDto
    onSaved: () => void
}

// Requests an item the logged-in member needs from the clan.
export default function ClanItemRequestForm({ server, onSaved }: ClanItemRequestFormProps) {
    const t = useTranslations("ClanItemRequests")
    const tv = useTranslations("Validation")
    const { clan } = useClanContext()

    // Chosen item, to show its name on the trigger.
    const [item, setItem] = useState<ItemDto | null>(null)

    const form = useForm<ItemRequestFormValues>({
        resolver: zodResolver(createItemRequestSchema(tv)),
        defaultValues: emptyValues,
    })

    async function onSubmit(values: ItemRequestFormValues) {
        try {
            const result = await saveItemRequest(clan.id, values)

            if (result.success) {
                form.reset(emptyValues)
                setItem(null)
                onSaved()
                return
            }

            for (const name of ["itemId", "quantity"] as const) {
                const message = result.fieldErrors?.[name]

                if (message) form.setError(name, { message })
            }

            if (result.error) form.setError("root", { message: result.error })
        } catch {
            // The request itself failed (e.g. no connection).
            form.setError("root", { message: t("actionError") })
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("addTitle")}</CardTitle>
                <CardDescription>{t("addDescription", { server: server.serverName })}</CardDescription>
            </CardHeader>
            <CardContent>
                <form autoComplete="off" onSubmit={form.handleSubmit(onSubmit)}>
                    <FieldGroup>
                        <div className="grid gap-4 sm:grid-cols-[1fr_10rem_auto] sm:items-start">
                            <Controller
                                name="itemId"
                                control={form.control}
                                render={({ field, fieldState }) => {

                                    return (
                                        <Field data-invalid={fieldState.invalid}>
                                            <FieldLabel htmlFor="item-request-item">{t("item")}</FieldLabel>
                                            <ItemSearch
                                                id="item-request-item"
                                                triggerText={item?.name ?? t("chooseItem")}
                                                selectedId={field.value}
                                                invalid={fieldState.invalid}
                                                onSelect={(newItem) => {
                                                    setItem(newItem)
                                                    field.onChange(newItem.id)
                                                }}
                                            />
                                            {fieldState.invalid && <FieldError errors={[fieldState.error]}/>}
                                        </Field>
                                    )
                                }}
                            />
                            <FormTextField
                                control={form.control}
                                name="quantity"
                                id="item-request-quantity"
                                label={t("quantity")}
                            />
                            <Button
                                type="submit"
                                className="sm:mt-6"
                                disabled={form.formState.isSubmitting}
                            >
                                {t("add")}
                            </Button>
                        </div>
                        {form.formState.errors.root && <FieldError errors={[form.formState.errors.root]}/>}
                    </FieldGroup>
                </form>
            </CardContent>
        </Card>
    )
}
