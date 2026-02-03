import type React from "react"
import { Sidebar } from "./sidebar"
import { UserRole } from "@/routes"

interface DashboardLayoutProps {
  children: React.ReactNode
  userRole: UserRole
}

export function DashboardLayout({ children, userRole }: DashboardLayoutProps) {
  return (
    <div className="flex h-screen">
      <Sidebar userRole={userRole} />
      <div className="flex-1 overflow-auto bg-gradient-to-br from-slate-900 to-slate-800">
        <main className="min-h-full pb-6 pt-14 lg:pt-0 px-3 sm:px-4 lg:px-6">
          {children}
        </main>
      </div>
    </div>
  )
}
