'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, Wallet, Users } from 'lucide-react'
import UserModal from './UserModal'
import WalletModal from './WalletModal'

interface User {
  id: string
  email: string
  name?: string
  role: 'admin' | 'user'
  isActive: boolean
  lastLoginAt: string
  createdAt: string
  updatedAt: string
  wallets: Wallet[]
}

interface Wallet {
  id: string
  address: string
  label: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export default function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [showUserModal, setShowUserModal] = useState(false)
  const [showWalletModal, setShowWalletModal] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users')
      setUsers(response.data)
    } catch (error) {
      toast.error('Failed to fetch users')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateUser = async (userData: any) => {
    try {
      await api.post('/users', userData)
      toast.success('User created successfully')
      fetchUsers()
      setShowUserModal(false)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create user')
    }
  }

  const handleUpdateUser = async (userData: any) => {
    if (!editingUser) return
    
    try {
      await api.patch(`/users/${editingUser.id}`, userData)
      toast.success('User updated successfully')
      fetchUsers()
      setShowUserModal(false)
      setEditingUser(null)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update user')
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user?')) return

    try {
      await api.delete(`/users/${userId}`)
      toast.success('User deleted successfully')
      fetchUsers()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete user')
    }
  }

  const handleAddWallet = (userId: string) => {
    const user = users.find(u => u.id === userId)
    setSelectedUser(user || null)
    setShowWalletModal(true)
  }

  const handleCreateWallet = async (walletData: any) => {
    if (!selectedUser) return

    try {
      await api.post('/wallets', { ...walletData, userId: selectedUser.id })
      toast.success('Wallet added successfully')
      fetchUsers()
      setShowWalletModal(false)
      setSelectedUser(null)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to add wallet')
    }
  }

  const handleEditUser = (user: User) => {
    setEditingUser(user)
    setShowUserModal(true)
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
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">User Management</h2>
        <button
          onClick={() => {
            setEditingUser(null)
            setShowUserModal(true)
          }}
          className="btn btn-primary flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>Add User</span>
        </button>
      </div>

      <div className="grid gap-6">
        {users.map((user) => (
          <div key={user.id} className="card p-6">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center space-x-3">
                  <h3 className="text-lg font-medium text-gray-900">
                    {user.name || user.email}
                  </h3>
                  {user.name && (
                    <p className="text-sm text-gray-500">{user.email}</p>
                  )}
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    user.role === 'admin' 
                      ? 'bg-purple-100 text-purple-800' 
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {user.role}
                  </span>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    user.isActive 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Last login: {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : 'Never'}
                </p>
                <p className="text-sm text-gray-500">
                  Created: {new Date(user.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleAddWallet(user.id)}
                  className="p-2 text-gray-400 hover:text-primary-600"
                  title="Add Wallet"
                >
                  <Wallet className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleEditUser(user)}
                  className="p-2 text-gray-400 hover:text-primary-600"
                  title="Edit User"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDeleteUser(user.id)}
                  className="p-2 text-gray-400 hover:text-red-600"
                  title="Delete User"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {user.wallets && user.wallets.length > 0 && (
              <div className="mt-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Wallets ({user.wallets.length})</h4>
                <div className="space-y-2">
                  {user.wallets.map((wallet) => (
                    <div key={wallet.id} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                      <div>
                        <p className="text-sm font-mono text-gray-900">{wallet.address}</p>
                        {wallet.label && (
                          <p className="text-xs text-gray-500">{wallet.label}</p>
                        )}
                      </div>
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        wallet.isActive 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {wallet.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {showUserModal && (
        <UserModal
          user={editingUser}
          onClose={() => {
            setShowUserModal(false)
            setEditingUser(null)
          }}
          onSubmit={editingUser ? handleUpdateUser : handleCreateUser}
        />
      )}

      {showWalletModal && selectedUser && (
        <WalletModal
          user={selectedUser}
          onClose={() => {
            setShowWalletModal(false)
            setSelectedUser(null)
          }}
          onSubmit={handleCreateWallet}
        />
      )}
    </div>
  )
}
