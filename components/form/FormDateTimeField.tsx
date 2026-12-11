'use client'

import { useState } from "react"
import { format, startOfToday } from "date-fns"
import { useLocale } from "next-intl"
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form"
import { IoCalendarOutline, IoClose } from "react-icons/io5"
import { enUS, tr } from "react-day-picker/locale"
import { cn } from "cn"
import { Button, buttonVariants } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { Locale } from "@/i18n/config"

// Calendar and date format language of every site language.
const dateLocales = { en: enUS, tr }

// Time of a newly picked day while no time is set.
const defaultTime = "12:00"

type FormDateTimeFieldProps<T extends FieldValues> = {
    control: Control<T>
    name: FieldPath<T>
    id: string
    label: string
    placeholder: string
    timeLabel: string
    // With it, a button next to the field clears the date (optional fields).
    clearLabel?: string
    // Days before today cannot be picked.
    disablePast?: boolean
}

// Date and time of a react-hook-form form: a calendar and a time input in a popover.
// The value is "yyyy-MM-ddTHH:mm" in the local time of the browser ("" when empty),
// like a datetime-local input: convert it to ISO before sending it to the server.
export default function FormDateTimeField<T extends FieldValues>({ control, name, id, label, placeholder, timeLabel, clearLabel, disablePast = false }: FormDateTimeFieldProps<T>) {
    const locale = dateLocales[useLocale() as Locale] ?? enUS
    const [open, setOpen] = useState(false)

    return (
        <Controller
            name={name}
            control={control}
            render={({ field, fieldState }) => {
                const value: string = field.value ?? ""
                const day = value.slice(0, 10)
                const time = value.slice(11, 16)
                const date = day ? parseDay(day) : undefined

                return (
                    <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={id}>{label}</FieldLabel>
                        <div className="flex gap-2">
                        <Popover
                            open={open}
                            onOpenChange={(next) => {
                                setOpen(next)
                                if (!next) field.onBlur()
                            }}
                        >
                            <PopoverTrigger
                                id={id}
                                aria-invalid={fieldState.invalid}
                                className={cn(
                                    buttonVariants({ variant: "outline" }),
                                    "min-w-0 flex-1 justify-between font-normal aria-invalid:border-destructive",
                                    !date && "text-muted-foreground"
                                )}
                            >
                                {date ? format(parseDay(day, time), "PPP p", { locale }) : placeholder}
                                <IoCalendarOutline/>
                            </PopoverTrigger>
                            <PopoverContent
                                className="w-auto p-0"
                                align="start"
                            >
                                <Calendar
                                    mode="single"
                                    locale={locale}
                                    selected={date}
                                    defaultMonth={date}
                                    disabled={disablePast ? { before: startOfToday() } : undefined}
                                    onSelect={(selected) => {
                                        if (selected) field.onChange(`${format(selected, "yyyy-MM-dd")}T${time || defaultTime}`)
                                    }}
                                />
                                <div className="flex items-center gap-3 border-t p-3">
                                    <Label htmlFor={`${id}-time`}>{timeLabel}</Label>
                                    <Input
                                        id={`${id}-time`}
                                        type="time"
                                        autoComplete="off"
                                        className="appearance-none [&::-webkit-calendar-picker-indicator]:hidden"
                                        value={time}
                                        onChange={(event) => {
                                            const nextTime = event.target.value
                                            // A time without a day starts today.
                                            const nextDay = day || format(new Date(), "yyyy-MM-dd")

                                            field.onChange(nextTime ? `${nextDay}T${nextTime}` : "")
                                        }}
                                    />
                                </div>
                            </PopoverContent>
                        </Popover>
                        {clearLabel && value && (
                            <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                aria-label={clearLabel}
                                title={clearLabel}
                                onClick={() => {
                                    field.onChange("")
                                    field.onBlur()
                                }}
                            >
                                <IoClose/>
                            </Button>
                        )}
                        </div>
                        {fieldState.invalid && <FieldError errors={[fieldState.error]}/>}
                    </Field>
                )
            }}
        />
    )
}

// "yyyy-MM-dd" (and "HH:mm") as a date in the local time of the browser.
function parseDay(day: string, time = "00:00"): Date {
    const [year, month, date] = day.split("-").map(Number)
    const [hours, minutes] = time.split(":").map(Number)

    return new Date(year, month - 1, date, hours || 0, minutes || 0)
}
