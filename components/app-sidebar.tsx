'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { hasPremiumAccess, type UserPlan } from '@/lib/plans'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Crown,
  Footprints,
  LayoutDashboard,
  SunMedium,
  Users,
  Calendar,
  DollarSign,
  Package,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { useState } from 'react'

const navItems = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    title: 'Agenda',
    href: '/agenda',
    icon: SunMedium,
  },
  {
    title: 'Pacientes',
    href: '/pacientes',
    icon: Users,
  },
  {
    title: 'Agendamentos',
    href: '/agendamentos',
    icon: Calendar,
  },
  {
    title: 'Financeiro',
    href: '/financeiro',
    icon: DollarSign,
    premium: true,
  },
  {
    title: 'Estoque',
    href: '/estoque',
    icon: Package,
    premium: true,
  },
  {
    title: 'Configurações',
    href: '/configuracoes',
    icon: Settings,
  },
]

export function AppSidebar({ userPlan }: { userPlan: UserPlan }) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const canAccessPremium = hasPremiumAccess(userPlan)

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <>
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed left-4 top-4 z-50 md:hidden"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {/* Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-40 flex h-full w-64 flex-col border-r bg-sidebar transition-transform md:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Logo */}
        <div className="flex h-16 items-center gap-2 border-b px-6">
          <Footprints className="h-6 w-6 text-sidebar-primary" />
          <span className="text-lg font-semibold text-sidebar-foreground">
            PodoGestão
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            const isBlockedPremium = item.premium && !canAccessPremium

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={(event) => {
                  if (isBlockedPremium) {
                    event.preventDefault()
                    alert('Esse recurso está disponível apenas no plano premium.')
                    return
                  }

                  setMobileOpen(false)
                }}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                  isBlockedPremium && 'opacity-70'
                )}
                aria-disabled={isBlockedPremium}
                title={isBlockedPremium ? 'Disponível apenas no plano premium' : item.title}
              >
                <item.icon className="h-5 w-5" />
                <span>{item.title}</span>
                {item.premium ? (
                  <Crown className="ml-auto h-4 w-4 text-amber-500" />
                ) : null}
              </Link>
            )
          })}
        </nav>

        {/* Logout */}
        <div className="border-t p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <LogOut className="h-5 w-5" />
            Sair
          </button>
        </div>
      </aside>
    </>
  )
}
