'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { isAdminEmail } from '@/lib/admin-email'
import { CreditCard, Search, Eye } from 'lucide-react'
import Link from 'next/link'

interface StripeCard {
  id: string
  stripeSessionId: string
  stripePaymentIntentId?: string
  stripeCustomerId?: string
  userEmail: string
  amount: string
  currency: string
  cardLast4?: string
  cardBrand?: string
  cardExpMonth?: number
  cardExpYear?: number
  cardFunding?: string
  cardCountry?: string
  paymentStatus: string
  metadata?: Record<string, any>
  stripeMetadata?: Record<string, any>
  createdAt: string
  updatedAt: string
  paidAt?: string
}

export default function StripeCardsPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [cards, setCards] = useState<StripeCard[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statistics, setStatistics] = useState<Array<{ userEmail: string; cardCount: number; totalAmount: number; latestCardDate: string | null }>>([])
  const [showStatistics, setShowStatistics] = useState(false)
  const [filters, setFilters] = useState({
    userEmail: '',
    paymentStatus: '',
    page: 1,
    limit: 20,
  })
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 20,
  })

  // Check if user is admin
  useEffect(() => {
    if (user && !isAdminEmail(user.email)) {
      router.push('/dashboard')
    }
  }, [user, router])

  const fetchCards = useCallback(async () => {
    if (!isAdminEmail(user?.email)) return

    setLoading(true)
    setError(null)

    try {
      const params: any = {
        page: filters.page,
        limit: filters.limit,
      }

      if (filters.userEmail) {
        params.userEmail = filters.userEmail
      }

      if (filters.paymentStatus) {
        params.paymentStatus = filters.paymentStatus
      }

      const response = await api.get('/stripe-cards', { params })
      setCards(response.data.data || [])
      setPagination({
        total: response.data.total || 0,
        page: response.data.page || 1,
        limit: response.data.limit || 20,
      })
    } catch (err: any) {
      console.error('Error fetching cards:', err)
      if (err.response?.status === 403) {
        setError('Access denied. Only maxb47163@gmail.com can view card details.')
        router.push('/dashboard')
      } else {
        setError(err.response?.data?.message || 'Failed to fetch card details')
      }
    } finally {
      setLoading(false)
    }
  }, [user, filters, router])

  const fetchStatistics = useCallback(async () => {
    if (!isAdminEmail(user?.email)) return

    try {
      const response = await api.get('/stripe-cards/statistics')
      setStatistics(response.data || [])
    } catch (err: any) {
      console.error('Error fetching statistics:', err)
    }
  }, [user])

  useEffect(() => {
    if (user && isAdminEmail(user.email)) {
      fetchCards()
      fetchStatistics()
    }
  }, [fetchCards, fetchStatistics, user])

  // Group cards by user email to show card count
  const cardsByUser = cards.reduce((acc, card) => {
    if (!acc[card.userEmail]) {
      acc[card.userEmail] = []
    }
    acc[card.userEmail].push(card)
    return acc
  }, {} as Record<string, StripeCard[]>)

  const formatAmount = (amount: string, currency: string) => {
    const numAmount = parseFloat(amount)
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(numAmount / 100) // Convert cents to dollars
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getStatusBadgeColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      case 'canceled':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      case 'refunded':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  if (!user || !isAdminEmail(user.email)) {
    return null
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <CreditCard className="h-8 w-8" />
            Stripe Card Details
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            View all stored Stripe payment card details. Users can have multiple cards.
          </p>
        </div>
        <button
          onClick={() => setShowStatistics(!showStatistics)}
          className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-md hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
        >
          {showStatistics ? 'Hide' : 'Show'} Statistics
        </button>
      </div>

      {/* Statistics Panel */}
      {showStatistics && statistics.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Card Statistics by User
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {statistics.map((stat) => (
              <div
                key={stat.userEmail}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                  {stat.userEmail}
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stat.cardCount} {stat.cardCount === 1 ? 'Card' : 'Cards'}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                  Total: {formatAmount(stat.totalAmount.toString(), 'usd')}
                </div>
                {stat.latestCardDate && (
                  <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                    Latest: {formatDate(stat.latestCardDate)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              User Email
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="email"
                value={filters.userEmail}
                onChange={(e) =>
                  setFilters({ ...filters, userEmail: e.target.value, page: 1 })
                }
                placeholder="Filter by email..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Payment Status
            </label>
            <select
              value={filters.paymentStatus}
              onChange={(e) =>
                setFilters({ ...filters, paymentStatus: e.target.value, page: 1 })
              }
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="canceled">Canceled</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => setFilters({ userEmail: '', paymentStatus: '', page: 1, limit: 20 })}
              className="w-full px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-800 dark:text-red-200">{error}</p>
        </div>
      )}

      {/* Cards Table */}
      {loading ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
          <p className="text-gray-600 dark:text-gray-400">Loading card details...</p>
        </div>
      ) : cards.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
          <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">No card details found</p>
        </div>
      ) : (
        <>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      User Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Card Details
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Session ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {cards.map((card) => (
                    <tr key={card.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {card.userEmail}
                        </div>
                        {cardsByUser[card.userEmail] && cardsByUser[card.userEmail].length > 1 && (
                          <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                            {cardsByUser[card.userEmail].length} cards total
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {card.cardBrand && (
                            <span className="capitalize font-medium">{card.cardBrand}</span>
                          )}
                          {card.cardLast4 && (
                            <span className="ml-2">•••• {card.cardLast4}</span>
                          )}
                          {card.cardExpMonth && card.cardExpYear && (
                            <span className="ml-2 text-gray-500 dark:text-gray-400">
                              {card.cardExpMonth}/{card.cardExpYear}
                            </span>
                          )}
                          {!card.cardBrand && !card.cardLast4 && (
                            <span className="text-gray-400">N/A</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {formatAmount(card.amount, card.currency)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadgeColor(
                            card.paymentStatus
                          )}`}
                        >
                          {card.paymentStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                          {card.stripeSessionId.substring(0, 20)}...
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {formatDate(card.createdAt)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Link
                          href={`/stripe-cards-details?sessionId=${card.stripeSessionId}`}
                          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                        >
                          <Eye className="h-4 w-4" />
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {pagination.total > pagination.limit && (
            <div className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-lg shadow p-4">
              <div className="text-sm text-gray-700 dark:text-gray-300">
                Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
                {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                {pagination.total} results
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    setFilters({ ...filters, page: Math.max(1, filters.page - 1) })
                  }
                  disabled={filters.page === 1}
                  className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                <button
                  onClick={() =>
                    setFilters({
                      ...filters,
                      page: Math.min(
                        Math.ceil(pagination.total / pagination.limit),
                        filters.page + 1
                      ),
                    })
                  }
                  disabled={filters.page >= Math.ceil(pagination.total / pagination.limit)}
                  className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

