"use client"

import { useState, useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Dock, DockItem } from "@/components/motion/dock"
import { Home, ChartNoAxesColumn, Settings2 } from "lucide-react"

const TABS = [
  { name: "Home", href: "/home", icon: Home },
  { name: "Analytics", href: "/analytics", icon: ChartNoAxesColumn },
  { name: "Settings", href: "/settings", icon: Settings2 },
] as const

export function BottomNav() {
  const pathname = usePathname()
  const router = useRouter()

  const [activeHref, setActiveHref] = useState(pathname)
  const [prevPathname, setPrevPathname] = useState(pathname)
  const [scrubIndex, setScrubIndex] = useState<number | null>(null)

  useEffect(() => {
    TABS.forEach((tab) => {
      router.prefetch(tab.href)
    })
  }, [router])

  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setActiveHref(pathname)
  }

  const handleTabClick = (href: string) => {
    if (href === activeHref) return
    setActiveHref(href)
    router.push(href)
  }

  const isRouteActive = (href: string) =>
    activeHref === href || activeHref.startsWith(`${href}/`)

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-[max(0.75rem,calc(env(safe-area-inset-bottom)-0.75rem))] inset-x-0 flex justify-center px-4 z-50 pointer-events-none"
    >
      <div className="pointer-events-auto w-full max-w-[304px]">
        <Dock
          role="tablist"
          aria-label="Main navigation"
          className="w-full"
          onScrubIndexChange={setScrubIndex}
          onScrubCommit={(index) => {
            const tab = TABS[index]
            if (tab) handleTabClick(tab.href)
          }}
        >
          {TABS.map((tab, index) => {
            const isActive =
              scrubIndex !== null ? scrubIndex === index : isRouteActive(tab.href)

            return (
              <DockItem
                key={tab.name}
                role="tab"
                active={isActive}
                aria-selected={isRouteActive(tab.href)}
                onClick={() => handleTabClick(tab.href)}
                aria-label={tab.name}
              >
                <div className="flex flex-col items-center justify-center gap-0.5">
                  <tab.icon
                    className="size-6 transition-transform duration-200"
                    strokeWidth={isActive ? 2.1 : 1.75}
                  />
                  <span className="text-[10px] font-medium leading-none tracking-[-0.01em]">
                    {tab.name}
                  </span>
                </div>
              </DockItem>
            )
          })}
        </Dock>
      </div>
    </nav>
  )
}
