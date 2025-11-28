'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, Wallet, ChevronLeft, ChevronRight, Search, ChevronUp, ChevronDown } from 'lucide-react'
import UserModal from './UserModal'
import WalletModal from './WalletModal'

interface User {
  id: string
  email: string
  name?: string
  gem: number
  role: 'manager' | 'admin' | 'user'
  isActive: boolean
  lastLoginAt: string
  createdAt: string
  updatedAt: string
}

interface GemHolder {
  rank: number
  id: string
  email: string
  name?: string
  gem: number
  role: 'manager' | 'admin' | 'user'
}

interface GemSpender {
  rank: number
  userId: string
  totalSpent: number
  user: {
    id: string
    email: string
    name?: string
    gem: number
  }
}

interface GemTransaction {
  id: string
  change: number
  type: 'earn' | 'spend'
  reason?: string
  metadata?: string
  createdAt: string
  user: {
    id: string
    email: string
    name?: string
  }
}

export default function AdminDashboard() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [showUserModal, setShowUserModal] = useState(false)
  const [showWalletModal, setShowWalletModal] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'user'>('all')
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all')
  const [sortField, setSortField] = useState<keyof User | null>(null)
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const [topHolders, setTopHolders] = useState<GemHolder[]>([])
  const [topSpenders, setTopSpenders] = useState<GemSpender[]>([])
  const [recentEarnTransactions, setRecentEarnTransactions] = useState<GemTransaction[]>([])
  const [recentSpendTransactions, setRecentSpendTransactions] = useState<GemTransaction[]>([])
  const [insightsLoading, setInsightsLoading] = useState(true)

  useEffect(() => {
    fetchUsers()
    fetchGemInsights()
  }, [])

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, filterRole, filterStatus])

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users')
      const normalizedUsers = (response.data || []).map((userRecord: any) => ({
        ...userRecord,
        gem: Number(userRecord?.gem ?? 0),
      }))
      setUsers(normalizedUsers)
    } catch (error) {
      toast.error('Failed to fetch users')
    } finally {
      setLoading(false)
    }
  }

  const fetchGemInsights = async () => {
    try {
      setInsightsLoading(true)
      const [holdersRes, spendersRes, recentEarnRes, recentSpendRes] = await Promise.all([
        api.get('/users/leaderboard/gems/holders', { params: { limit: 10 } }),
        api.get('/users/leaderboard/gems/spenders', { params: { limit: 10 } }),
        api.get('/users/gems/history', { params: { type: 'earn', limit: 10 } }),
        api.get('/users/gems/history', { params: { type: 'spend', limit: 10 } }),
      ])

      const holders = (holdersRes.data || []).map((entry: any) => ({
        ...entry,
        gem: Number(entry?.gem ?? 0),
      }))
      setTopHolders(holders)

      const spenders = (spendersRes.data || []).map((entry: any) => ({
        ...entry,
        totalSpent: Number(entry?.totalSpent ?? 0),
        user: entry?.user
          ? {
              ...entry.user,
              gem: Number(entry.user?.gem ?? 0),
            }
          : undefined,
      }))
      setTopSpenders(spenders)

      const normalizeTransactions = (transactions: any[]) =>
        (transactions || []).map((tx) => ({
          ...tx,
          change: Number(tx?.change ?? 0),
          user: tx?.user
            ? {
                ...tx.user,
              }
            : undefined,
        }))

      setRecentEarnTransactions(normalizeTransactions(recentEarnRes.data))
      setRecentSpendTransactions(normalizeTransactions(recentSpendRes.data))
    } catch (error) {
      toast.error('Failed to fetch gem insights')
    } finally {
      setInsightsLoading(false)
    }
  }

  const handleCreateUser = async (userData: any) => {
    try {
      // Only managers can assign admin or manager roles
      // Admins can only assign user role
      if (currentUser?.role === 'admin' && (userData.role === 'admin' || userData.role === 'manager')) {
        toast.error('Admins cannot assign admin or manager roles. Only managers can do this.')
        return
      }
      
      await api.post('/users', userData)
      toast.success('User created successfully')
      fetchUsers()
      fetchGemInsights()
      setShowUserModal(false)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create user')
    }
  }

  const handleUpdateUser = async (userData: any) => {
    if (!editingUser) return
    
    try {
      // Only managers can assign admin or manager roles
      // Admins can only assign user role
      if (currentUser?.role === 'admin' && (userData.role === 'admin' || userData.role === 'manager')) {
        toast.error('Admins cannot assign admin or manager roles. Only managers can do this.')
        return
      }
      
      const payload: any = { ...userData }
      const gemChanged = typeof userData.gem === 'number' && userData.gem !== editingUser.gem

      if (!userData.password) {
        delete payload.password
      }

      if (!gemChanged) {
        delete payload.gemTransactionReason
      } else if (!payload.gemTransactionReason) {
        payload.gemTransactionReason = `Adjusted via admin dashboard (${editingUser.email})`
      }

      await api.patch(`/users/${editingUser.id}`, payload)
      toast.success('User updated successfully')
      fetchUsers()
      fetchGemInsights()
      setShowUserModal(false)
      setEditingUser(null)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update user')
    }
  }
  
  const getRoleOptions = () => {
    // Role options depend on current user's role
    // Managers can assign any role (user, admin, manager)
    // Admins can only assign user role
    if (currentUser?.role === 'manager') {
      return [
        { value: 'user', label: 'User' },
        { value: 'admin', label: 'Admin' },
        { value: 'manager', label: 'Manager' }
      ]
    } else if (currentUser?.role === 'admin') {
      // Admins can only assign user role
      return [
        { value: 'user', label: 'User' }
      ]
    }
    // Default: only user role
    return [
      { value: 'user', label: 'User' }
    ]
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user?')) return

    try {
      await api.delete(`/users/${userId}`)
      toast.success('User deleted successfully')
      fetchUsers()
      fetchGemInsights()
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

  // Sort function
  const sortUsers = (users: User[], field: keyof User, direction: 'asc' | 'desc') => {
    return [...users].sort((a, b) => {
      let aValue = a[field]
      let bValue = b[field]
      
      // Handle different data types
      if (field === 'name') {
        aValue = aValue || ''
        bValue = bValue || ''
      }
      
      if (field === 'lastLoginAt' || field === 'createdAt' || field === 'updatedAt') {
        aValue = new Date(aValue as string).getTime()
        bValue = new Date(bValue as string).getTime()
      }
      
      if (field === 'gem') {
        aValue = Number(aValue) || 0
        bValue = Number(bValue) || 0
      }
      
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        aValue = aValue.toLowerCase()
        bValue = bValue.toLowerCase()
      }
      
      // Ensure values are not undefined before comparison
      if (aValue == null) aValue = ''
      if (bValue == null) bValue = ''
      
      if (aValue < bValue) return direction === 'asc' ? -1 : 1
      if (aValue > bValue) return direction === 'asc' ? 1 : -1
      return 0
    })
  }

  // Filter and search logic
  const filteredUsers = users.filter(user => {
    const matchesSearch = searchTerm === '' || 
      user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesRole = filterRole === 'all' || user.role === filterRole
    const matchesStatus = filterStatus === 'all' || 
      (filterStatus === 'active' && user.isActive) ||
      (filterStatus === 'inactive' && !user.isActive)
    
    return matchesSearch && matchesRole && matchesStatus
  })

  // Apply sorting
  const sortedUsers = sortField ? sortUsers(filteredUsers, sortField, sortDirection) : filteredUsers

  // Pagination logic
  const totalPages = Math.ceil(sortedUsers.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentUsers = sortedUsers.slice(startIndex, endIndex)

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)))
  }

  const handleSort = (field: keyof User) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
    setCurrentPage(1) // Reset to first page when sorting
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
        <div>
        <h2 className="text-2xl font-bold text-gray-900">User Management</h2>
          <p className="text-gray-600 mt-1">Manage users, roles, and permissions</p>
        </div>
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

      {/* Gem Insights */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Top Gem Holders</h3>
            {!insightsLoading && (
              <span className="text-sm text-gray-500">Top {Math.min(10, topHolders.length)} users</span>
            )}
          </div>
          {insightsLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
          ) : topHolders.length === 0 ? (
            <p className="text-sm text-gray-500">No gem data available yet.</p>
          ) : (
            <ol className="space-y-3">
              {topHolders.map((holder) => (
                <li
                  key={holder.id}
                  className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-lg px-4 py-2"
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-sm font-semibold text-gray-600 w-6 text-center">{holder.rank}</span>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{holder.name || holder.email}</p>
                      <p className="text-xs text-gray-500">{holder.email}</p>
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-primary-600">💎 {holder.gem}</div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Top Gem Spenders</h3>
            {!insightsLoading && (
              <span className="text-sm text-gray-500">Top {Math.min(10, topSpenders.length)} users</span>
            )}
          </div>
          {insightsLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
          ) : topSpenders.length === 0 ? (
            <p className="text-sm text-gray-500">No spending activity recorded yet.</p>
          ) : (
            <ol className="space-y-3">
              {topSpenders.map((spender) => (
                <li
                  key={spender.userId}
                  className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-lg px-4 py-2"
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-sm font-semibold text-gray-600 w-6 text-center">{spender.rank}</span>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {spender.user?.name || spender.user?.email || 'Unknown user'}
                      </p>
                      <p className="text-xs text-gray-500">{spender.user?.email}</p>
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-rose-600">
                    –💎 {spender.totalSpent.toLocaleString()}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Recent Gem Purchases</h3>
            {!insightsLoading && (
              <span className="text-sm text-gray-500">
                Last {Math.min(10, recentEarnTransactions.length)} transactions
              </span>
            )}
          </div>
          {insightsLoading ? (
            <div className="flex items-center justify-center h-28">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-500"></div>
            </div>
          ) : recentEarnTransactions.length === 0 ? (
            <p className="text-sm text-gray-500">No gem purchases recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {recentEarnTransactions.map((tx) => (
                <li key={tx.id} className="border border-gray-100 rounded-lg p-3 bg-gray-50">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {tx.user?.name || tx.user?.email || 'Unknown user'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(tx.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-primary-600">
                      +💎 {tx.change.toLocaleString()}
                    </span>
                  </div>
                  {tx.reason && <p className="text-xs text-gray-600 mt-1">{tx.reason}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Recent Gem Spending</h3>
            {!insightsLoading && (
              <span className="text-sm text-gray-500">
                Last {Math.min(10, recentSpendTransactions.length)} transactions
              </span>
            )}
          </div>
          {insightsLoading ? (
            <div className="flex items-center justify-center h-28">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-500"></div>
            </div>
          ) : recentSpendTransactions.length === 0 ? (
            <p className="text-sm text-gray-500">No gem spending recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {recentSpendTransactions.map((tx) => (
                <li key={tx.id} className="border border-gray-100 rounded-lg p-3 bg-gray-50">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {tx.user?.name || tx.user?.email || 'Unknown user'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(tx.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-rose-600">
                      –💎 {Math.abs(tx.change).toLocaleString()}
                    </span>
                  </div>
                  {tx.reason && <p className="text-xs text-gray-600 mt-1">{tx.reason}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
              <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search users by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>
          
          {/* Role Filter */}
          <div className="lg:w-48">
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value as 'all' | 'admin' | 'user')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admin</option>
              <option value="user">User</option>
            </select>
          </div>
          
          {/* Status Filter */}
          <div className="lg:w-48">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'inactive')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          
          {/* Clear Filters */}
          {(searchTerm || filterRole !== 'all' || filterStatus !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('')
                setFilterRole('all')
                setFilterStatus('all')
              }}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Clear Filters
            </button>
          )}
        </div>
        
        {/* Results Summary */}
        <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
          <span>
            Showing {currentUsers.length} of {sortedUsers.length} users
            {sortedUsers.length !== users.length && ` (filtered from ${users.length} total)`}
          </span>
          <span>
            Page {currentPage} of {totalPages}
          </span>
        </div>
      </div>

      {/* Table View */}
      <div className="bg-white shadow-sm rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center space-x-1">
                    <span>User Name</span>
                    <div className="flex flex-col">
                      <ChevronUp className={`h-3 w-3 ${sortField === 'name' && sortDirection === 'asc' ? 'text-primary-600' : 'text-gray-400'}`} />
                      <ChevronDown className={`h-3 w-3 ${sortField === 'name' && sortDirection === 'desc' ? 'text-primary-600' : 'text-gray-400'}`} />
                    </div>
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => handleSort('email')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Email</span>
                    <div className="flex flex-col">
                      <ChevronUp className={`h-3 w-3 ${sortField === 'email' && sortDirection === 'asc' ? 'text-primary-600' : 'text-gray-400'}`} />
                      <ChevronDown className={`h-3 w-3 ${sortField === 'email' && sortDirection === 'desc' ? 'text-primary-600' : 'text-gray-400'}`} />
                    </div>
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => handleSort('role')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Role</span>
                    <div className="flex flex-col">
                      <ChevronUp className={`h-3 w-3 ${sortField === 'role' && sortDirection === 'asc' ? 'text-primary-600' : 'text-gray-400'}`} />
                      <ChevronDown className={`h-3 w-3 ${sortField === 'role' && sortDirection === 'desc' ? 'text-primary-600' : 'text-gray-400'}`} />
                    </div>
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => handleSort('isActive')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Status</span>
                    <div className="flex flex-col">
                      <ChevronUp className={`h-3 w-3 ${sortField === 'isActive' && sortDirection === 'asc' ? 'text-primary-600' : 'text-gray-400'}`} />
                      <ChevronDown className={`h-3 w-3 ${sortField === 'isActive' && sortDirection === 'desc' ? 'text-primary-600' : 'text-gray-400'}`} />
                    </div>
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => handleSort('gem')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Gems</span>
                    <div className="flex flex-col">
                      <ChevronUp className={`h-3 w-3 ${sortField === 'gem' && sortDirection === 'asc' ? 'text-primary-600' : 'text-gray-400'}`} />
                      <ChevronDown className={`h-3 w-3 ${sortField === 'gem' && sortDirection === 'desc' ? 'text-primary-600' : 'text-gray-400'}`} />
                    </div>
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => handleSort('lastLoginAt')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Last Login</span>
                    <div className="flex flex-col">
                      <ChevronUp className={`h-3 w-3 ${sortField === 'lastLoginAt' && sortDirection === 'asc' ? 'text-primary-600' : 'text-gray-400'}`} />
                      <ChevronDown className={`h-3 w-3 ${sortField === 'lastLoginAt' && sortDirection === 'desc' ? 'text-primary-600' : 'text-gray-400'}`} />
                    </div>
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => handleSort('createdAt')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Created</span>
                    <div className="flex flex-col">
                      <ChevronUp className={`h-3 w-3 ${sortField === 'createdAt' && sortDirection === 'asc' ? 'text-primary-600' : 'text-gray-400'}`} />
                      <ChevronDown className={`h-3 w-3 ${sortField === 'createdAt' && sortDirection === 'desc' ? 'text-primary-600' : 'text-gray-400'}`} />
                    </div>
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {user.name || 'N/A'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{user.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    user.role === 'manager'
                      ? 'bg-red-100 text-red-800'
                      : user.role === 'admin' 
                      ? 'bg-purple-100 text-purple-800' 
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {user.role}
                  </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    user.isActive 
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 flex items-center">
                      💎 {user.gem || 0}
                </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Showing <span className="font-medium">{startIndex + 1}</span> to{' '}
                  <span className="font-medium">{Math.min(endIndex, sortedUsers.length)}</span> of{' '}
                  <span className="font-medium">{sortedUsers.length}</span> results
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                  <button
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  
                  {/* Page numbers */}
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => goToPage(pageNum)}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          currentPage === pageNum
                            ? 'z-10 bg-primary-50 border-primary-500 text-primary-600'
                            : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  
                  <button
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      {showUserModal && (
        <UserModal
          user={editingUser}
          onClose={() => {
            setShowUserModal(false)
            setEditingUser(null)
          }}
          onSave={editingUser ? handleUpdateUser : handleCreateUser}
          title={editingUser ? 'Edit User' : 'Create User'}
          defaultRole="user"
          roleOptions={getRoleOptions()}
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
