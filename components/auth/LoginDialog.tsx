'use client'

import Link from "next/link"
import { useTranslations } from "next-intl"
import LoginForm from "@/components/auth/LoginForm"
import { buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { UserDto } from "@/dtos/userDTO"









type LoginDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    // Why the user has to log in, e.g. "Log in to add items to your clan inventory."
    description?: string
    // Called after a login, the dialog is already closed.
    onSuccess?: (user: UserDto) => void
}

// Login form in a dialog, for actions that need a user on public pages.
export default function LoginDialog({ open, onOpenChange, description, onSuccess }: LoginDialogProps) {
    const t = useTranslations("LoginPage")

    return (
        <Dialog
        open={open}
        onOpenChange={onOpenChange}
        >
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>{t("title")}</DialogTitle>
                    <DialogDescription>{description ?? t("description")}</DialogDescription>
                </DialogHeader>
                {/* Mounted only while open, so every opening starts with an empty form. */}
                {open && (
                    <LoginForm
                        id="login-dialog"
                        onSuccess={(user) => {
                            onOpenChange(false)
                            onSuccess?.(user)
                        }}
                    />
                )}
                <DialogFooter className="sm:justify-center">
                    <Link
                        href="/auth/register"
                        className={buttonVariants({ variant: "link" })}
                    >
                        {t("register")}
                    </Link>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
