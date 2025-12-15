'use client'

import StampStatus from '@/components/StampStatus'
import RewardHistory from '@/components/RewardHistory'

export default function StampsPage() {
  return (
    <div className="space-y-6">
      {/* Stamp Status Section */}
      <StampStatus />

      {/* Reward History Section */}
      <RewardHistory />
    </div>
  )
}
