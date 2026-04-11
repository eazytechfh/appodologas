import { AppSidebar } from '@/components/app-sidebar'
import { getCurrentUserPlan } from '@/lib/plans-server'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const userPlan = await getCurrentUserPlan()

  return (
    <div className="min-h-screen bg-background">
      <AppSidebar userPlan={userPlan} />
      <main className="md:pl-64">
        <div className="p-6 pt-20 md:pt-6">
          {children}
        </div>
      </main>
    </div>
  )
}
