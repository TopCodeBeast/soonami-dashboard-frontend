'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Gift, Gem, Sparkles, Zap, Coins, Calendar, Clock } from 'lucide-react'

interface Reward {
  id: string
  rewardType: string
  amount: number
  createdAt: string
  rewardName: string
}

const rewardIcons: Record<string, any> = {
  gems: Gem,
  backflip: Sparkles,
  choice_priority: Zap,
  rekall_token_airdrop: Coins,
}

const rewardColors: Record<string, string> = {
  gems: 'text-yellow-600 bg-yellow-50 border-yellow-200',
  backflip: 'text-purple-600 bg-purple-50 border-purple-200',
  choice_priority: 'text-blue-600 bg-blue-50 border-blue-200',
  rekall_token_airdrop: 'text-green-600 bg-green-50 border-green-200',
}

export default function RewardHistory() {
  const { user } = useAuth()
  const [rewards, setRewards] = useState<Reward[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) {
      fetchRewardHistory()
    }
  }, [user])

  const fetchRewardHistory = async () => {
    try {
      const response = await api.get('/stamps/rewards')
      setRewards(response.data)
    } catch (error: any) {
      console.error('Failed to fetch reward history:', error)
      if (error.response?.status !== 401) {
        toast.error('Failed to load reward history')
      }
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getRewardIcon = (rewardType: string) => {
    const Icon = rewardIcons[rewardType.toLowerCase()] || Gift
    return Icon
  }

  const getRewardColor = (rewardType: string) => {
    return rewardColors[rewardType.toLowerCase()] || 'text-gray-600 bg-gray-50 border-gray-200'
  }

  if (loading) {
    return (
      <div className="card p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-16 bg-gray-200 rounded"></div>
            <div className="h-16 bg-gray-200 rounded"></div>
            <div className="h-16 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Gift className="h-6 w-6 text-primary-600" />
          <h3 className="text-xl font-bold text-gray-900">Reward History</h3>
        </div>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
          {rewards.length} {rewards.length === 1 ? 'Reward' : 'Rewards'}
        </span>
      </div>

      {rewards.length === 0 ? (
        <div className="text-center py-12">
          <Gift className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-sm">No rewards yet</p>
          <p className="text-gray-400 text-xs mt-2">
            Collect 7 stamps to earn your first reward!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rewards.map((reward) => {
            const Icon = getRewardIcon(reward.rewardType)
            const colorClass = getRewardColor(reward.rewardType)

            return (
              <div
                key={reward.id}
                className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all hover:shadow-md ${colorClass}`}
              >
                <div className="flex items-center space-x-4 flex-1">
                  <div className={`p-3 rounded-lg ${colorClass.split(' ')[1]}`}>
                    <Icon className={`h-6 w-6 ${colorClass.split(' ')[0]}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h4 className={`font-semibold ${reward.amount < 0 ? 'text-red-600' : 'text-gray-900'}`}>
                        {reward.amount < 0 ? 'Used' : 'Earned'} {Math.abs(reward.amount)} {reward.rewardName}
                      </h4>
                      <span className={`text-xs ${reward.amount < 0 ? 'text-red-500' : 'text-gray-500'}`}>
                        {reward.amount < 0 ? '−' : '+'}{Math.abs(reward.amount)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 mt-1">
                      <Calendar className="h-3 w-3 text-gray-400" />
                      <p className="text-xs text-gray-500">
                        {formatDate(reward.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                    reward.amount < 0 
                      ? 'bg-red-100 text-red-700 border border-red-200' 
                      : 'bg-white/50'
                  }`}>
                    {reward.amount < 0 ? (
                      <>
                        <span className="mr-1">−</span>
                        <span>Used</span>
                      </>
                    ) : (
                      <>
                        <Clock className="h-3 w-3 mr-1" />
                        {formatDate(reward.createdAt).split(',')[0]}
                      </>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
