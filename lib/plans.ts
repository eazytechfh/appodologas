export const STARTER_PLAN = 'starter'
export const PREMIUM_PLAN = 'premium'

export type UserPlan = typeof STARTER_PLAN | typeof PREMIUM_PLAN

export function normalizeUserPlan(plan: string | null | undefined): UserPlan {
  return plan === PREMIUM_PLAN ? PREMIUM_PLAN : STARTER_PLAN
}

export function hasPremiumAccess(plan: string | null | undefined): boolean {
  return normalizeUserPlan(plan) === PREMIUM_PLAN
}
