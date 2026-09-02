'use client'

import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { 
  Coins, 
  History, 
  ArrowUpRight, 
  ArrowDownRight,
  Filter,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  X,
  Eye
} from 'lucide-react'

interface GemTransaction {
  id: string
  userId: string
  change: number
  type: 'earn' | 'spend'
  reason?: string
  metadata?: string
  createdAt: string
  user?: {
    id: string
    email: string
    name?: string
    role: 'user' | 'admin' | 'manager'
    gem: number
  }
}

export default function GemTransactionHistory() {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState<GemTransaction[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'earn' | 'spend'>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)
  const [sortField, setSortField] = useState<keyof GemTransaction | 'user' | 'email' | 'role' | 'totalEarned' | 'currentBalance' | null>(null)
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const [showTransactionModal, setShowTransactionModal] = useState(false)
  const [selectedUserStats, setSelectedUserStats] = useState<{
    user: { id: string; email: string; name?: string; role: string; gem: number }
    totalEarned: number
    totalSpent: number
    transactionCount: number
  } | null>(null)
  const [userTransactions, setUserTransactions] = useState<GemTransaction[]>([])
  const [loadingTransactions, setLoadingTransactions] = useState(false)

  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      params.append('limit', '200') // Get more transactions to calculate totals
      
      if (filter !== 'all') {
        params.append('type', filter)
      }

      // If regular user, API automatically filters to their transactions
      // If admin/manager, get all transactions
      const response = await api.get(`/users/gems/history?${params.toString()}`)
      setTransactions(response.data || [])
    } catch (error: any) {
      console.error('Error fetching gem transactions:', error)
      if (error.response?.status !== 401) {
        toast.error('Failed to fetch transaction history')
      }
    } finally {
      setLoading(false)
    }
  }, [filter])

  useEffect(() => {
    if (user) {
      void fetchTransactions()
    }
  }, [fetchTransactions, user])

  // Calculate user stats (group by user)
  const userStatsMap = new Map<string, {
    user: { id: string; email: string; name?: string; role: string; gem: number }
    totalEarned: number
    totalSpent: number
    transactionCount: number
  }>()

  transactions.forEach(tx => {
    if (!tx.user) return
    const userId = tx.userId
    if (!userStatsMap.has(userId)) {
      userStatsMap.set(userId, {
        user: tx.user,
        totalEarned: 0,
        totalSpent: 0,
        transactionCount: 0
      })
    }
    const stats = userStatsMap.get(userId)!
    if (tx.type === 'earn') {
      stats.totalEarned += Math.abs(tx.change)
    } else {
      stats.totalSpent += Math.abs(tx.change)
    }
    stats.transactionCount++
  })

  // Convert to array for table display - one row per user
  const userStatsArray = Array.from(userStatsMap.values())

  // Filter user stats
  const filteredUserStats = userStatsArray.filter(stats => {
    if (filter !== 'all') {
      if (filter === 'spend' && stats.totalSpent === 0) return false
      if (filter === 'earn' && stats.totalEarned === 0) return false
    }
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      const userName = stats.user?.name?.toLowerCase() || ''
      const userEmail = stats.user?.email?.toLowerCase() || ''
      return userName.includes(searchLower) || userEmail.includes(searchLower)
    }
    return true
  })

  const totalEarned = userStatsArray.reduce((sum, stats) => sum + stats.totalEarned, 0)
  const totalSpent = userStatsArray.reduce((sum, stats) => sum + stats.totalSpent, 0)
  
  // Calculate balance discrepancy for current user
  // Current Balance = Total Earned - Total Spent + Other Sources (initial balance, manual adjustments, etc.)
  const currentUserStats = userStatsArray.find(stats => stats.user.id === user?.id)
  const calculatedBalance = currentUserStats 
    ? currentUserStats.totalEarned - currentUserStats.totalSpent
    : 0
  const actualBalance = user?.gem || 0
  const balanceDifference = actualBalance - calculatedBalance

  // Sort user stats
  const sortedUserStats = [...filteredUserStats].sort((a, b) => {
    if (!sortField) return 0
    
    let aValue: any
    let bValue: any
    
    if (sortField === 'user') {
      aValue = a.user?.name || a.user?.email || ''
      bValue = b.user?.name || b.user?.email || ''
    } else if (sortField === 'email') {
      aValue = a.user?.email || ''
      bValue = b.user?.email || ''
    } else if (sortField === 'role') {
      aValue = a.user?.role || ''
      bValue = b.user?.role || ''
    } else if (sortField === 'change') {
      // Sort by total spent
      aValue = a.totalSpent
      bValue = b.totalSpent
    } else if (sortField === 'totalEarned') {
      // Sort by total earned
      aValue = a.totalEarned
      bValue = b.totalEarned
    } else if (sortField === 'currentBalance') {
      // Sort by current balance (gem)
      aValue = a.user?.gem || 0
      bValue = b.user?.gem || 0
    } else {
      return 0
    }
    
    if (aValue == null) aValue = ''
    if (bValue == null) bValue = ''
    
    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return sortDirection === 'asc' 
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue)
    }
    
    if (typeof aValue === 'number' && typeof bValue === 'number') {
      return sortDirection === 'asc' ? aValue - bValue : bValue - aValue
    }
    
    return 0
  })

  // Pagination
  const totalPages = Math.ceil(sortedUserStats.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedUserStats = sortedUserStats.slice(startIndex, startIndex + itemsPerPage)

  const handleSort = (field: keyof GemTransaction | 'user' | 'email' | 'role' | 'totalEarned' | 'currentBalance') => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const SortIcon = ({ field }: { field: keyof GemTransaction | 'user' | 'email' | 'role' | 'totalEarned' | 'currentBalance' }) => {
    if (sortField !== field) return <ChevronUp className="h-4 w-4 opacity-50" />
    return sortDirection === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
  }

  const handleViewTransactions = async (stats: {
    user: { id: string; email: string; name?: string; role: string; gem: number }
    totalEarned: number
    totalSpent: number
    transactionCount: number
  }) => {
    setSelectedUserStats(stats)
    setShowTransactionModal(true)
    setLoadingTransactions(true)

    try {
      const params = new URLSearchParams()
      params.append('userId', stats.user.id)
      params.append('limit', '200')

      const response = await api.get(`/users/gems/history?${params.toString()}`)
      setUserTransactions(response.data || [])
    } catch (error: any) {
      console.error('Error fetching user transactions:', error)
      toast.error('Failed to fetch transaction details')
      setUserTransactions([])
    } finally {
      setLoadingTransactions(false)
    }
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
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gem Transaction History</h1>
          <p className="text-gray-600">Track all your gem purchases and spending</p>
        </div>
        <button
          onClick={fetchTransactions}
          className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Earned</p>
              <p className="text-2xl font-bold text-green-600 mt-2">{totalEarned.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <ArrowUpRight className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Spent</p>
              <p className="text-2xl font-bold text-red-600 mt-2">{totalSpent.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <ArrowDownRight className="h-6 w-6 text-red-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Transactions</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{transactions.length}</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
              <History className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-600">Current Balance</p>
              <p className="text-2xl font-bold text-blue-600 mt-2">
                {user ? (user.gem || 0).toLocaleString() : 0}
              </p>
              {balanceDifference !== 0 && user && (
                <div className="mt-1">
                  <p className="text-xs text-gray-500">
                    {balanceDifference > 0 
                      ? `+${balanceDifference} from other sources` 
                      : `${balanceDifference} adjustment`}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    (Initial balance, manual adjustments, etc.)
                  </p>
                </div>
              )}
              {balanceDifference === 0 && user && (
                <p className="text-xs text-gray-400 mt-1">
                  = Earned ({totalEarned}) - Spent ({totalSpent})
                </p>
              )}
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <Coins className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search by user or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500 w-full"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                filter === 'all'
                  ? 'bg-primary-100 text-primary-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('earn')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                filter === 'earn'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Earned
            </button>
            <button
              onClick={() => setFilter('spend')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                filter === 'spend'
                  ? 'bg-red-100 text-red-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Spent
            </button>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {(user?.role === 'admin' || user?.role === 'manager') ? (
                  <>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('user')}>
                      <div className="flex items-center space-x-1">
                        <span>User</span>
                        <SortIcon field="user" />
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('email')}>
                      <div className="flex items-center space-x-1">
                        <span>Email</span>
                        <SortIcon field="email" />
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('role')}>
                      <div className="flex items-center space-x-1">
                        <span>Role</span>
                        <SortIcon field="role" />
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('change')}>
                      <div className="flex items-center space-x-1">
                        <span>Total Spent</span>
                        <SortIcon field="change" />
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('currentBalance')}>
                      <div className="flex items-center space-x-1">
                        <span>Current Balance</span>
                        <SortIcon field="currentBalance" />
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('totalEarned')}>
                      <div className="flex items-center space-x-1">
                        <span>Total Earned</span>
                        <SortIcon field="totalEarned" />
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Transactions
                    </th>
                  </>
                ) : (
                  <>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('change')}>
                      <div className="flex items-center space-x-1">
                        <span>Total Spent</span>
                        <SortIcon field="change" />
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('currentBalance')}>
                      <div className="flex items-center space-x-1">
                        <span>Current Balance</span>
                        <SortIcon field="currentBalance" />
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('totalEarned')}>
                      <div className="flex items-center space-x-1">
                        <span>Total Earned</span>
                        <SortIcon field="totalEarned" />
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Transactions
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedUserStats.length === 0 ? (
                <tr>
                  <td colSpan={(user?.role === 'admin' || user?.role === 'manager') ? 7 : 4} className="px-6 py-12 text-center">
                    <Coins className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                    <h3 className="text-sm font-medium text-gray-900 mb-1">No transaction data found</h3>
                    <p className="text-sm text-gray-500">
                      {filter === 'all' 
                        ? "No gem transaction history found yet."
                        : `No ${filter === 'earn' ? 'earned' : 'spent'} transaction data found.`
                      }
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedUserStats.map((stats) => (
                  <tr key={stats.user.id} className="hover:bg-gray-50">
                    {(user?.role === 'admin' || user?.role === 'manager') && (
                      <>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {stats.user?.name || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{stats.user?.email || 'N/A'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            stats.user?.role === 'manager'
                              ? 'bg-red-100 text-red-800'
                              : stats.user?.role === 'admin'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {stats.user?.role || 'user'}
                          </span>
                        </td>
                      </>
                    )}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-red-600">
                        {stats.totalSpent.toLocaleString()} gems
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {stats.user?.gem?.toLocaleString() || 0} gems
                      </div>
                      {(() => {
                        const calculated = stats.totalEarned - stats.totalSpent
                        const actual = stats.user?.gem || 0
                        const diff = actual - calculated
                        if (diff !== 0) {
                          return (
                            <div className="text-xs text-gray-500 mt-0.5">
                              {diff > 0 ? `+${diff} other` : `${diff} adj`}
                            </div>
                          )
                        }
                        return null
                      })()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-green-600">
                        {stats.totalEarned.toLocaleString()} gems
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleViewTransactions(stats)}
                        className="text-sm text-primary-600 hover:text-primary-800 font-medium flex items-center space-x-1 hover:underline"
                      >
                        <Eye className="h-4 w-4" />
                        <span>{stats.transactionCount} {stats.transactionCount === 1 ? 'transaction' : 'transactions'}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Showing <span className="font-medium">{startIndex + 1}</span> to{' '}
                  <span className="font-medium">{Math.min(startIndex + itemsPerPage, sortedUserStats.length)}</span> of{' '}
                  <span className="font-medium">{sortedUserStats.length}</span> results
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                        page === currentPage
                          ? 'z-10 bg-primary-50 border-primary-500 text-primary-600'
                          : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Transaction Details Modal */}
      {showTransactionModal && selectedUserStats && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-10 mx-auto p-6 border w-full max-w-6xl shadow-lg rounded-md bg-white mb-10">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  Transaction Details
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  {selectedUserStats.user?.name || 'N/A'} ({selectedUserStats.user?.email})
                </p>
              </div>
              <button
                onClick={() => {
                  setShowTransactionModal(false)
                  setSelectedUserStats(null)
                  setUserTransactions([])
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* User Summary */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-xs font-medium text-gray-600">Current Balance</p>
                <p className="text-lg font-bold text-gray-900 mt-1">
                  {selectedUserStats.user?.gem?.toLocaleString() || 0} gems
                </p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-xs font-medium text-gray-600">Total Earned</p>
                <p className="text-lg font-bold text-green-600 mt-1">
                  {selectedUserStats.totalEarned.toLocaleString()} gems
                </p>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-xs font-medium text-gray-600">Total Spent</p>
                <p className="text-lg font-bold text-red-600 mt-1">
                  {selectedUserStats.totalSpent.toLocaleString()} gems
                </p>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-xs font-medium text-gray-600">Total Transactions</p>
                <p className="text-lg font-bold text-blue-600 mt-1">
                  {selectedUserStats.transactionCount}
                </p>
              </div>
            </div>

            {/* Transactions Table */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              {loadingTransactions ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                </div>
              ) : userTransactions.length === 0 ? (
                <div className="text-center py-12">
                  <Coins className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                  <p className="text-sm text-gray-500">No transactions found</p>
                </div>
              ) : (
                <div className="overflow-x-auto max-h-96 overflow-y-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Type
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Amount
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Reason
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Date
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {userTransactions.map((transaction) => (
                        <tr key={transaction.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              transaction.type === 'earn'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {transaction.type === 'earn' ? (
                                <><ArrowUpRight className="h-3 w-3 mr-1" /> Earned</>
                              ) : (
                                <><ArrowDownRight className="h-3 w-3 mr-1" /> Spent</>
                              )}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className={`text-sm font-semibold ${
                              transaction.type === 'earn' ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {transaction.type === 'earn' ? '+' : '-'}{Math.abs(transaction.change).toLocaleString()} gems
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-sm text-gray-900">
                              {transaction.reason || '-'}
                            </div>
                            {transaction.metadata && (
                              <div className="text-xs text-gray-500 mt-1">
                                {(() => {
                                  try {
                                    const meta = JSON.parse(transaction.metadata)
                                    if (meta.item_id) {
                                      return <span>Item: {meta.item_id}</span>
                                    }
                                    if (meta.checkout_session) {
                                      return <span>Purchase Session</span>
                                    }
                                    if (meta.quantity) {
                                      return <span>Quantity: {meta.quantity}</span>
                                    }
                                  } catch {
                                    return null
                                  }
                                })()}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                            {new Date(transaction.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

