'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Calendar, Gift, Clock, CheckCircle2, Settings } from 'lucide-react'

interface StampStatus {
  stampsCollected: number
  stampsNeeded: number
  message: string
  eligible: boolean
  minutesUntilNext?: number
  secondsUntilNext?: number
}

interface StampReward {
  name: string
  type: string
  amount: number
}

interface ClaimStampResponse {
  success: boolean
  message: string
  stampsCollected: number
  stampsNeeded: number
  reward?: StampReward
}

export default function StampStatus() {
  const { user } = useAuth()
  const [stampStatus, setStampStatus] = useState<StampStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [claiming, setClaiming] = useState(false)
  const [settingStamps, setSettingStamps] = useState(false)
  
  // Check if user is admin or manager
  const isAdminOrManager = user?.role === 'admin' || user?.role === 'manager'

  useEffect(() => {
    if (user) {
      fetchStampStatus()
    }
  }, [user])

  const fetchStampStatus = async () => {
    try {
      const response = await api.get('/stamps/status')
      setStampStatus(response.data)
    } catch (error: any) {
      console.error('Failed to fetch stamp status:', error)
      if (error.response?.status !== 401) {
        toast.error('Failed to load stamp status')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleClaimStamp = async () => {
    if (!stampStatus?.eligible || claiming) return

    setClaiming(true)
    try {
      const response = await api.post<ClaimStampResponse>('/stamps/claim')
      const data = response.data

      if (data.success) {
        if (data.reward) {
          // Show reward popup with longer duration for Day 7 reward
          toast.success(
            `🎉 Congratulations! You collected 7 stamps and received ${data.reward.amount} ${data.reward.name}!`,
            { 
              duration: 8000,
              icon: '🎁',
              style: {
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                fontSize: '16px',
                padding: '16px',
              }
            }
          )
        } else {
          toast.success(data.message || 'Stamp collected!', { duration: 3000 })
        }
        // Refresh stamp status
        await fetchStampStatus()
      } else {
        toast.error(data.message || 'Failed to collect stamp')
      }
    } catch (error: any) {
      console.error('Failed to claim stamp:', error)
      toast.error(error.response?.data?.message || 'Failed to claim stamp')
    } finally {
      setClaiming(false)
    }
  }

  const handleSetupStampsTo6 = async () => {
    if (!user?.id || settingStamps) return
    
    if (!confirm('Set your stamps to 6 for testing? This will make you eligible to claim the 7th stamp.')) {
      return
    }

    setSettingStamps(true)
    try {
      const response = await api.post(`/stamps/setup-to-6/${user.id}`)
      toast.success(response.data.message || 'Stamps set to 6 successfully')
      // Refresh stamp status
      await fetchStampStatus()
    } catch (error: any) {
      console.error('Failed to set stamps to 6:', error)
      const errorMessage = error.response?.data?.message || 'Failed to set stamps to 6'
      toast.error(errorMessage)
    } finally {
      setSettingStamps(false)
    }
  }

  if (loading) {
    return (
      <div className="card p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-8 bg-gray-200 rounded w-full"></div>
        </div>
      </div>
    )
  }

  if (!stampStatus) {
    return null
  }

  const progressPercent = (stampStatus.stampsCollected / 7) * 100
  const isComplete = stampStatus.stampsCollected >= 7

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <Calendar className="h-6 w-6 text-primary-600" />
          <h3 className="text-xl font-bold text-gray-900">Daily Stamps</h3>
        </div>
        {stampStatus.eligible && !isComplete && (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <Clock className="h-3 w-3 mr-1" />
            Available
          </span>
        )}
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">
            {stampStatus.stampsCollected} / 7 Stamps
          </span>
          <span className="text-sm text-gray-500">
            {stampStatus.stampsNeeded} more needed
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-6 overflow-hidden">
          <div
            className={`h-6 rounded-full transition-all duration-500 ${
              isComplete
                ? 'bg-gradient-to-r from-purple-500 to-pink-500'
                : 'bg-primary-600'
            }`}
            style={{ width: `${progressPercent}%` }}
          >
            <div className="h-full flex items-center justify-center">
              {isComplete && (
                <CheckCircle2 className="h-4 w-4 text-white" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stamp Cards */}
      <div className="grid grid-cols-7 gap-2 mb-4">
        {Array.from({ length: 7 }).map((_, index) => {
          const isCollected = index < stampStatus.stampsCollected
          return (
            <div
              key={index}
              className={`aspect-square rounded-lg flex items-center justify-center text-2xl transition-all ${
                isCollected
                  ? 'bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-300 border-2 border-dashed border-gray-300'
              }`}
            >
              {isCollected ? '✓' : index + 1}
            </div>
          )
        })}
      </div>

      {/* Message */}
      <div className="mb-4">
        <p className="text-sm text-gray-600">{stampStatus.message}</p>
        {stampStatus.minutesUntilNext && !stampStatus.eligible && (
          <p className="text-xs text-gray-500 mt-1">
            Next stamp available in {stampStatus.minutesUntilNext} minutes
          </p>
        )}
      </div>

      {/* Reward Info - Show when at 7 stamps */}
      {isComplete && (
        <div className="mb-4 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border-2 border-purple-300 animate-pulse">
          <div className="flex items-center space-x-2">
            <Gift className="h-6 w-6 text-purple-600 animate-bounce" />
            <p className="text-base font-bold text-purple-900">
              🎉 Day 7 Complete! You’ve earned your reward! 🎉
            </p>
          </div>
          <p className="text-sm text-purple-700 mt-2">
            Come back tomorrow to start collecting Day 1 stamps again!
          </p>
        </div>
      )}

      {/* Admin/Manager Testing Button */}
      {isAdminOrManager && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Settings className="h-4 w-4 text-yellow-600" />
              <span className="text-sm font-medium text-yellow-800">Testing Mode</span>
            </div>
            <button
              onClick={handleSetupStampsTo6}
              disabled={settingStamps}
              className="px-3 py-1.5 text-xs font-medium text-yellow-800 bg-yellow-100 hover:bg-yellow-200 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1"
            >
              {settingStamps ? (
                <>
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-yellow-600"></div>
                  <span>Setting...</span>
                </>
              ) : (
                <>
                  <Calendar className="h-3 w-3" />
                  <span>Set to 6 Stamps</span>
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-yellow-700 mt-1">
            Set your stamps to 6 for testing the 7th stamp reward
          </p>
        </div>
      )}

      {/* Claim Button */}
      {stampStatus.eligible && !isComplete && (
        <button
          onClick={handleClaimStamp}
          disabled={claiming}
          className="w-full btn btn-primary flex items-center justify-center space-x-2"
        >
          {claiming ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              <span>Claiming...</span>
            </>
          ) : (
            <>
              <Calendar className="h-4 w-4" />
              <span>Claim Stamp</span>
            </>
          )}
        </button>
      )}

      {/* Show message when at 7 stamps (Day 7 completed) */}
      {isComplete && !stampStatus.eligible && (
        <button
          disabled
          className="w-full btn btn-secondary opacity-50 cursor-not-allowed"
        >
          {stampStatus.minutesUntilNext
            ? `Come back tomorrow (in ${Math.ceil((stampStatus.minutesUntilNext || 0) / 60)} hours) to start Day 1`
            : 'Day 7 Complete! Come back tomorrow for Day 1'}
        </button>
      )}

      {!stampStatus.eligible && !isComplete && (
        <button
          disabled
          className="w-full btn btn-secondary opacity-50 cursor-not-allowed"
        >
          {stampStatus.minutesUntilNext
            ? `Wait ${stampStatus.minutesUntilNext} minutes`
            : 'Not Available'}
        </button>
      )}
    </div>
  )
}

