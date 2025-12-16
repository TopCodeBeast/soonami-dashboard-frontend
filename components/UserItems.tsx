'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Package, Sparkles, Zap, Coins } from 'lucide-react'

interface UserItem {
  id: string
  itemType: string
  amount: number
  description?: string
}

const itemIcons: Record<string, any> = {
  backflip: Sparkles,
  choicePriority: Zap,
  rekallTokenAirdrop: Coins,
}

const itemLabels: Record<string, string> = {
  backflip: 'Backflip',
  choicePriority: 'Choice Priority',
  rekallTokenAirdrop: 'Rekall Token Airdrop',
}

const itemColors: Record<string, string> = {
  backflip: 'text-purple-600 bg-purple-50 border-purple-200',
  choicePriority: 'text-blue-600 bg-blue-50 border-blue-200',
  rekallTokenAirdrop: 'text-green-600 bg-green-50 border-green-200',
}

export default function UserItems() {
  const { user } = useAuth()
  const [items, setItems] = useState<UserItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) {
      fetchUserItems()
    }
  }, [user])

  const fetchUserItems = async () => {
    try {
      const response = await api.get('/users/items')
      setItems(response.data || [])
    } catch (error: any) {
      console.error('Failed to fetch user items:', error)
      if (error.response?.status !== 401) {
        toast.error('Failed to load your items')
      }
    } finally {
      setLoading(false)
    }
  }

  const getItemIcon = (itemType: string) => {
    const Icon = itemIcons[itemType] || Package
    return Icon
  }

  const getItemColor = (itemType: string) => {
    return itemColors[itemType] || 'text-gray-600 bg-gray-50 border-gray-200'
  }

  const getItemLabel = (itemType: string) => {
    return itemLabels[itemType] || itemType
  }

  // Filter out items with 0 amount
  const validItems = items.filter(item => item.amount > 0)

  if (loading) {
    return (
      <div className="card p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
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
          <Package className="h-6 w-6 text-primary-600" />
          <h3 className="text-xl font-bold text-gray-900">My Items</h3>
        </div>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
          {validItems.length} {validItems.length === 1 ? 'Item' : 'Items'}
        </span>
      </div>

      {validItems.length === 0 ? (
        <div className="text-center py-12">
          <Package className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-sm">No items yet</p>
          <p className="text-gray-400 text-xs mt-2">
            Collect 7 stamps to earn your first reward item!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {validItems.map((item) => {
            const Icon = getItemIcon(item.itemType)
            const colorClass = getItemColor(item.itemType)

            return (
              <div
                key={item.id}
                className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all hover:shadow-md ${colorClass}`}
              >
                <div className="flex items-center space-x-4 flex-1">
                  <div className={`p-3 rounded-lg ${colorClass.split(' ')[1]}`}>
                    <Icon className={`h-6 w-6 ${colorClass.split(' ')[0]}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-semibold text-gray-900">
                        {getItemLabel(item.itemType)}
                      </h4>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/50">
                        ×{item.amount}
                      </span>
                    </div>
                    {item.description && (
                      <p className="text-xs text-gray-500 mt-1">{item.description}</p>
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
