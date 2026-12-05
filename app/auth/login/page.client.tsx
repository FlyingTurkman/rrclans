'use client'

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import LoginForm from "@/components/auth/LoginForm"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { nextPathSchema } from "@/lib/schemas/auth.schema"

export default function LoginPageClient() {
    const t = useTranslations("LoginPage")
    const router = useRouter()
    const searchParams = useSearchParams()

    function handleSuccess() {
        const next = nextPathSchema.safeParse(searchParams.get("next"))

        router.replace(next.success ? next.data : "/")
    }

    return (
        <div className="flex justify-center px-4 py-10">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle>{t("title")}</CardTitle>
                    <CardDescription>{t("description")}</CardDescription>
                </CardHeader>
                <CardContent>
                    <LoginForm
                        id="login"
                        onSuccess={handleSuccess}
                    />
                </CardContent>
                <CardFooter className="justify-center">
                    <Link
                        href="/auth/register"
                        className={buttonVariants({ variant: "link" })}
                    >
                        {t("register")}
                    </Link>
                </CardFooter>
            </Card>
        </div>
    )
}
