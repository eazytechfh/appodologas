import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { hasPremiumAccess, normalizeUserPlan, type UserPlan } from './plans'

export async function getCurrentUserPlan(): Promise<UserPlan> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return 'starter'
  }

  const { data } = await supabase
    .from('usuarios')
    .select('planos')
    .eq('id', user.id)
    .maybeSingle()

  return normalizeUserPlan(data?.planos)
}

export async function requirePremiumAccess() {
  const plan = await getCurrentUserPlan()

  if (!hasPremiumAccess(plan)) {
    redirect('/dashboard')
  }
}
