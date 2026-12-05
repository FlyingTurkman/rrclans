'use client'

import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { useTranslations } from "next-intl"
import { login } from "@/actions/auth/login"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useSiteContext } from "@/context/SiteContext"
import type { UserDto } from "@/dtos/userDTO"
import { createLoginSchema, type LoginFormValues } from "@/lib/schemas/login.schema"









// Form fields rendered in order. `name` is both the form field and the
// translation key in the "LoginPage" namespace.
const loginFields = [
    { name: "email", type: "email" },
    { name: "password", type: "password" },
] as const

type LoginFormProps = {
    // Prefix of the input ids, unique on the page.
    id: string
    // Called after the user has been saved in the site context.
    onSuccess: (user: UserDto) => void
}

// Login form of the login page and the login dialog.
export default function LoginForm({ id, onSuccess }: LoginFormProps) {
    const t = useTranslations("LoginPage")
    const tv = useTranslations("Validation")
    const te = useTranslations("AuthErrors")
    const { setUser } = useSiteContext()

    const form = useForm<LoginFormValues>({
        resolver: zodResolver(createLoginSchema(tv)),
        defaultValues: { email: "", password: "" },
    })

    async function onSubmit(values: LoginFormValues) {
        try {
            const result = await login(values)

            if (result.success) {
                setUser(result.data)
                onSuccess(result.data)
                return
            }

            loginFields.forEach(({ name }) => {
                const message = result.fieldErrors?.[name]

                if (message) form.setError(name, { message })
            })

            if (result.error) form.setError("root", { message: result.error })
        } catch {
            // The request itself failed (e.g. no connection).
            form.setError("root", { message: te("unknown") })
        }
    }

    return (
        <form autoComplete="off" onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
                {loginFields.map((loginField) => {

                    return (
                        <Controller
                            key={loginField.name}
                            name={loginField.name}
                            control={form.control}
                            render={({ field, fieldState }) => {

                                return (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor={`${id}-${loginField.name}`}>
                                            {t(loginField.name)}
                                        </FieldLabel>
                                        <Input
                                            {...field}
                                            id={`${id}-${loginField.name}`}
                                            type={loginField.type}
                                            autoComplete="off"
                                            aria-invalid={fieldState.invalid}
                                        />
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]}/>}
                                    </Field>
                                )
                            }}
                        />
                    )
                })}
                {form.formState.errors.root && <FieldError errors={[form.formState.errors.root]}/>}
                <Button
                    type="submit"
                    className="w-full"
                    disabled={form.formState.isSubmitting}
                >
                    {t("submit")}
                </Button>
            </FieldGroup>
        </form>
    )
}
