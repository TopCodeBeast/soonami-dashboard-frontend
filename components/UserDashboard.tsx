'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, Wallet, User as UserIcon } from 'lucide-react'
import WalletModal from './WalletModal'
import StampStatus from './StampStatus'
import RewardHistory from './RewardHistory'
import UserItems from './UserItems'

interface Wallet {
  id: string
  address: string
  label: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  userId: string
  user?: {
    id: string
    email: string
    name?: string
  }
}

export default function UserDashboard() {
  const { user } = useAuth()
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [loading, setLoading] = useState(true)
  const [showWalletModal, setShowWalletModal] = useState(false)
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null)

  useEffect(() => {
    console.log('🔄 UserDashboard mounted, fetching wallets...')
    fetchWallets(true)
  }, [])

  // Re-fetch wallets when user changes
  useEffect(() => {
    if (user) {
      console.log('👤 User changed, re-fetching wallets for user:', user.id)
      fetchWallets(true)
    }
  }, [user?.id])

  const fetchWallets = async (isInitialLoad = false) => {
    try {
      console.log('📡 Fetching wallets from /wallets endpoint...')
      
      // For admins/managers, we can fetch all wallets by getting wallets for each user
      // Or we can fetch all wallets if there's an endpoint for that
      // For now, let's fetch wallets for the current user, and admins/managers can see all users' wallets
      // by using the userId query parameter
      let response
      
      if (user && (user.role === 'admin' || user.role === 'manager')) {
        // For admins/managers, fetch all wallets by getting wallets for the current user first
        // (We can enhance this later to fetch all wallets at once if needed)
        response = await api.get('/wallets')
      } else {
        // Regular users fetch their own wallets
        response = await api.get('/wallets')
      }
      
      console.log('✅ Wallets fetched from API:', response.data)
      
      // Transform the response to handle array of wallets
      const walletsData = Array.isArray(response.data) ? response.data : [response.data]
      setWallets(walletsData)
      
      // Also check if user has wallets in their profile
      if (user?.wallets) {
        console.log('📍 User also has wallets in profile:', user.wallets)
      }
      
      // If no wallets from API but user has wallets in profile, use those
      if (walletsData.length === 0 && user?.wallets && user.wallets.length > 0) {
        console.log('⚠️ No wallets from /wallets endpoint, using wallets from user profile')
        const mappedWallets = user.wallets.map((w: any) => ({
          id: w.id,
          address: w.address,
          label: w.label,
          isActive: w.isActive,
          createdAt: w.createdAt,
          updatedAt: w.updatedAt,
          userId: w.userId || user.id,
        }))
        setWallets(mappedWallets)
      }
    } catch (error: any) {
      console.error('Failed to fetch wallets:', error)
      if (error.response?.status === 401) {
        // Token expired or invalid - don't show error toast, let auth context handle it
        console.error('Authentication error while fetching wallets')
      } else {
        toast.error('Failed to fetch wallets')
      }
      
      // Fallback to wallets from user profile
      if (user?.wallets && user.wallets.length > 0) {
        console.log('🔄 Using wallets from user profile as fallback')
        const mappedWallets = user.wallets.map((w: any) => ({
          id: w.id,
          address: w.address,
          label: w.label,
          isActive: w.isActive,
          createdAt: w.createdAt,
          updatedAt: w.updatedAt,
          userId: w.userId || user.id,
        }))
        setWallets(mappedWallets)
      }
    } finally {
      if (isInitialLoad) {
        setLoading(false)
      }
    }
  }

  const handleCreateWallet = async (walletData: any) => {
    try {
      const { userId, ...data } = walletData
      const params = userId && user && (user.role === 'admin' || user.role === 'manager') 
        ? `?userId=${userId}` 
        : ''
      await api.post(`/wallets${params}`, data)
      toast.success('Wallet added successfully')
      setShowWalletModal(false)
      // Refresh wallets list - don't wait for it to complete
      // If it fails, we'll handle it gracefully in fetchWallets
      fetchWallets()
    } catch (error: any) {
      console.error('Failed to add wallet:', error)
      toast.error(error.response?.data?.message || 'Failed to add wallet')
    }
  }

  const handleUpdateWallet = async (walletData: any) => {
    if (!editingWallet) return

    try {
      await api.patch(`/wallets/${editingWallet.id}`, walletData)
      toast.success('Wallet updated successfully')
      fetchWallets()
      setShowWalletModal(false)
      setEditingWallet(null)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update wallet')
    }
  }

  const handleDeleteWallet = async (walletId: string) => {
    if (!confirm('Are you sure you want to delete this wallet?')) return

    try {
      await api.delete(`/wallets/${walletId}`)
      toast.success('Wallet deleted successfully')
      fetchWallets()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete wallet')
    }
  }

  const handleEditWallet = (wallet: Wallet) => {
    setEditingWallet(wallet)
    setShowWalletModal(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stamp Status Section */}
      <StampStatus />

      {/* Current Items Section */}
      <UserItems />

      {/* Reward History Section */}
      <RewardHistory />

      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">
          {user && (user.role === 'admin' || user.role === 'manager') ? 'Wallets' : 'My Wallets'}
        </h2>
        <button
          onClick={() => {
            setEditingWallet(null)
            setShowWalletModal(true)
          }}
          className="btn btn-primary flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>Add Wallet</span>
        </button>
      </div>

      <div className="grid gap-4">
        {wallets.length === 0 ? (
          <div className="text-center py-12">
            <Wallet className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No wallets</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by adding a wallet address.</p>
          </div>
        ) : (
          wallets.map((wallet) => (
            <div key={wallet.id} className="card p-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-3">
                    <h3 className="text-lg font-mono text-gray-900">{wallet.address}</h3>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      wallet.isActive 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {wallet.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  {wallet.label && (
                    <p className="text-sm text-gray-500 mt-1">{wallet.label}</p>
                  )}
                  {wallet.user && (user?.role === 'admin' || user?.role === 'manager') && (
                    <div className="flex items-center space-x-1 mt-1">
                      <UserIcon className="h-3 w-3 text-gray-400" />
                      <p className="text-sm text-gray-500">
                        {wallet.user.name || wallet.user.email}
                      </p>
                    </div>
                  )}
                  <p className="text-sm text-gray-500 mt-1">
                    Added: {new Date(wallet.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleEditWallet(wallet)}
                    className="p-2 text-gray-400 hover:text-primary-600"
                    title="Edit Wallet"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteWallet(wallet.id)}
                    className="p-2 text-gray-400 hover:text-red-600"
                    title="Delete Wallet"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {showWalletModal && user && (
        <WalletModal
          user={user}
          wallet={editingWallet}
          onClose={() => {
            setShowWalletModal(false)
            setEditingWallet(null)
          }}
          onSubmit={editingWallet ? handleUpdateWallet : handleCreateWallet}
        />
      )}
    </div>
  )
}
