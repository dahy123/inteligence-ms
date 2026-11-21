// Part du prix payé par l'annonceur reversée au travailleur.
export const BONUS_WORKER_RATE = 0.6

export function getBonusReward(campaign) {
  if (!campaign || !campaign.quantity) return 0
  const unitPrice = campaign.budget / campaign.quantity
  return Math.max(10, Math.round(unitPrice * BONUS_WORKER_RATE))
}
