"use client"

import { User, LayoutTemplate, SlidersHorizontal, Plug, ChevronRight } from "lucide-react"
import { LogoutButton } from "@/components/logout-button"
import { SettingsCard } from "@/components/settings-card"
import { SettingsRow } from "@/components/settings-row"
import { useUser } from "@/components/user-provider"

export default function SettingsPage() {
  const { user } = useUser()

  const userEmail = user?.email || ""
  const userName = user?.user_metadata?.full_name || user?.user_metadata?.name || ""

  return (
    <div className="flex flex-1 flex-col p-4 pt-6 sm:pt-8 gap-6 w-full max-w-md mx-auto relative">
      <div className="flex flex-col items-center justify-center gap-1 w-full mb-2 mt-4 text-center">
        <div className="h-[84px] w-[84px] rounded-full bg-primary text-primary-foreground flex items-center justify-center text-4xl font-bold mb-3">
          {userName ? userName.charAt(0).toUpperCase() : (userEmail ? userEmail.charAt(0).toUpperCase() : "U")}
        </div>
        <span className="text-2xl font-bold text-foreground">
          {userName || "Name"}
        </span>
        <span className="text-sm text-muted-foreground">
          {userEmail || "Loading"}
        </span>
      </div>

      <div className="flex flex-col gap-6 w-full">
        <SettingsCard>
          <SettingsRow href="/settings/account">
            <div className="flex items-center gap-4">
              <div className="grid h-7 w-7 place-items-center text-muted-foreground"><User className="size-5" /></div>
              <span className="text-[15px] font-medium text-foreground">Account</span>
            </div>
            <ChevronRight className="size-4 text-muted-foreground transition-colors" />
          </SettingsRow>

          <SettingsRow href="/settings/templates">
            <div className="flex items-center gap-4">
              <div className="grid h-7 w-7 place-items-center text-muted-foreground"><LayoutTemplate className="size-5" /></div>
              <span className="text-[15px] font-medium text-foreground">Templates</span>
            </div>
            <ChevronRight className="size-4 text-muted-foreground transition-colors" />
          </SettingsRow>

          <SettingsRow href="/settings/defaults">
            <div className="flex items-center gap-4">
              <div className="grid h-7 w-7 place-items-center text-muted-foreground"><SlidersHorizontal className="size-5" /></div>
              <span className="text-[15px] font-medium text-foreground">Defaults</span>
            </div>
            <ChevronRight className="size-4 text-muted-foreground transition-colors" />
          </SettingsRow>

          <SettingsRow interactive={true}>
            <div className="flex items-center gap-4">
              <div className="grid h-7 w-7 place-items-center text-muted-foreground"><Plug className="size-5" /></div>
              <span className="text-[15px] font-medium text-foreground">Connectors</span>
            </div>
            <span className="text-[13px] text-muted-foreground/60">Coming soon</span>
          </SettingsRow>
        </SettingsCard>

      </div>

      <LogoutButton />
    </div>
  )
}
