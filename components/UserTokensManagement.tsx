'use client'

import { useState, useEffect } from 'react'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Search, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, RefreshCw, Trash2 } from 'lucide-react'

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

interface TokenRow {
  id: string
  userId: string
  username: string
  tokenPreview: string
  createdAt: string
  lastActivityAt: string
  expiresAt: string
  isActive: boolean
  frontendService: string | null
}

export default function UserTokensManagement() {
  const [tokens, setTokens] = useState<TokenRow[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortField, setSortField] = useState<keyof TokenRow | null>('createdAt')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  const fetchTokens = async () => {
    try {
      setLoading(true)
      const response = await api.get('/auth/tokens')
      setTokens(Array.isArray(response.data) ? response.data : [])
    } catch (error: any) {
      console.error('Error fetching tokens:', error)
      if (error.response?.status === 403) {
        toast.error('Only managers can view user tokens')
      } else {
        toast.error('Failed to fetch tokens')
      }
      setTokens([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTokens()
  }, [])

  const handleUpdateActive = async (id: string, isActive: boolean) => {
    try {
      setUpdatingId(id)
      await api.patch(`/auth/tokens/${id}`, { isActive })
      setTokens((prev) =>
        prev.map((t) => (t.id === id ? { ...t, isActive } : t))
      )
      toast.success(isActive ? 'Token enabled' : 'Token disabled')
    } catch (error: any) {
      console.error('Error updating token:', error)
      if (error.response?.status === 403) {
        toast.error('Only managers can update tokens')
      } else {
        toast.error('Failed to update token')
      }
    } finally {
      setUpdatingId(null)
    }
  }

  const handleDelete = async (id: string, username: string) => {
    if (!confirm(`Delete token for ${username || id}? This will invalidate the session.`)) return
    try {
      setDeletingId(id)
      await api.delete(`/auth/tokens/${id}`)
      setTokens((prev) => prev.filter((t) => t.id !== id))
      toast.success('Token record deleted')
    } catch (error: any) {
      console.error('Error deleting token:', error)
      if (error.response?.status === 403) {
        toast.error('Only managers can delete tokens')
      } else if (error.response?.status === 404) {
        toast.error('Token not found')
        setTokens((prev) => prev.filter((t) => t.id !== id))
      } else {
        toast.error('Failed to delete token')
      }
    } finally {
      setDeletingId(null)
    }
  }

  const filteredTokens = tokens.filter((t) => {
    const term = searchTerm.toLowerCase()
    return (
      t.username?.toLowerCase().includes(term) ||
      t.userId?.toLowerCase().includes(term) ||
      (t.tokenPreview && t.tokenPreview.toLowerCase().includes(term)) ||
      (t.frontendService && t.frontendService.toLowerCase().includes(term))
    )
  })

  const sortedTokens = [...filteredTokens].sort((a, b) => {
    if (!sortField) return 0
    let aVal: string | number | boolean | null = a[sortField]
    let bVal: string | number | boolean | null = b[sortField]
    aVal = aVal == null ? '' : aVal
    bVal = bVal == null ? '' : bVal
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return sortDirection === 'asc'
        ? aVal.localeCompare(bVal)
        : bVal.localeCompare(aVal)
    }
    if (typeof aVal === 'boolean' && typeof bVal === 'boolean') {
      return sortDirection === 'asc'
        ? (aVal ? 1 : 0) - (bVal ? 1 : 0)
        : (bVal ? 1 : 0) - (aVal ? 1 : 0)
    }
    return 0
  })

  const totalPages = Math.max(1, Math.ceil(sortedTokens.length / itemsPerPage))
  const safePage = Math.min(currentPage, totalPages)
  const startIndex = (safePage - 1) * itemsPerPage
  const paginatedTokens = sortedTokens.slice(startIndex, startIndex + itemsPerPage)

  useEffect(() => {
    if (currentPage > totalPages && totalPages >= 1) {
      setCurrentPage(totalPages)
    }
  }, [totalPages, currentPage])

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = Number(e.target.value)
    setItemsPerPage(value)
    setCurrentPage(1)
  }

  const handleSort = (field: keyof TokenRow) => {
    if (sortField === field) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const SortIcon = ({ field }: { field: keyof TokenRow }) => {
    if (sortField !== field) return <ChevronUp className="h-4 w-4 opacity-50" />
    return sortDirection === 'asc' ? (
      <ChevronUp className="h-4 w-4" />
    ) : (
      <ChevronDown className="h-4 w-4" />
    )
  }

  const formatDate = (s: string) => {
    if (!s) return '—'
    try {
      const d = new Date(s)
      return d.toLocaleString()
    } catch {
      return s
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            User Tokens
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage token active state (Manager only)
          </p>
        </div>
        <button
          onClick={fetchTokens}
          disabled={loading}
          className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 flex items-center space-x-2 disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <input
            type="text"
            placeholder="Search by username, userId, token, or service..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-primary-500 focus:border-primary-500 w-full bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left">
                  <button
                    onClick={() => handleSort('username')}
                    className="flex items-center gap-1 text-xs font-medium text-gray-700 dark:text-gray-300 uppercase"
                  >
                    Username <SortIcon field="username" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left">
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                    User ID
                  </span>
                </th>
                <th className="px-4 py-3 text-left">
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                    Token
                  </span>
                </th>
                <th className="px-4 py-3 text-left">
                  <button
                    onClick={() => handleSort('frontendService')}
                    className="flex items-center gap-1 text-xs font-medium text-gray-700 dark:text-gray-300 uppercase"
                  >
                    Service <SortIcon field="frontendService" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left">
                  <button
                    onClick={() => handleSort('createdAt')}
                    className="flex items-center gap-1 text-xs font-medium text-gray-700 dark:text-gray-300 uppercase"
                  >
                    Created <SortIcon field="createdAt" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left">
                  <button
                    onClick={() => handleSort('lastActivityAt')}
                    className="flex items-center gap-1 text-xs font-medium text-gray-700 dark:text-gray-300 uppercase"
                  >
                    Last activity <SortIcon field="lastActivityAt" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left">
                  <button
                    onClick={() => handleSort('expiresAt')}
                    className="flex items-center gap-1 text-xs font-medium text-gray-700 dark:text-gray-300 uppercase"
                  >
                    Expires <SortIcon field="expiresAt" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left">
                  <button
                    onClick={() => handleSort('isActive')}
                    className="flex items-center gap-1 text-xs font-medium text-gray-700 dark:text-gray-300 uppercase"
                  >
                    Active <SortIcon field="isActive" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left">
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                    Update
                  </span>
                </th>
                <th className="px-4 py-3 text-left">
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">
                    Delete
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {sortedTokens.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-8 text-center text-gray-500 dark:text-gray-400"
                  >
                    No tokens found
                  </td>
                </tr>
              ) : (
                paginatedTokens.map((t) => (
                  <tr
                    key={t.id}
                    className="bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                  >
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {t.username || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300 font-mono truncate max-w-[120px]" title={t.userId}>
                      {t.userId || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300 font-mono">
                      {t.tokenPreview || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
                      {t.frontendService || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
                      {formatDate(t.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
                      {formatDate(t.lastActivityAt)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
                      {formatDate(t.expiresAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                          t.isActive
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {t.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={t.isActive}
                          disabled={updatingId === t.id}
                          onChange={() =>
                            handleUpdateActive(t.id, !t.isActive)
                          }
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">
                          {t.isActive ? 'On' : 'Off'}
                        </span>
                      </label>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleDelete(t.id, t.username)}
                        disabled={deletingId === t.id}
                        className="p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 rounded-md disabled:opacity-50"
                        title="Delete token record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="bg-white dark:bg-gray-800 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-4 flex-wrap">
            <p className="text-sm text-gray-700 dark:text-gray-300">
              Showing{' '}
              <span className="font-medium">
                {sortedTokens.length === 0 ? 0 : startIndex + 1}
              </span>{' '}
              to{' '}
              <span className="font-medium">
                {Math.min(startIndex + itemsPerPage, sortedTokens.length)}
              </span>{' '}
              of <span className="font-medium">{sortedTokens.length}</span> results
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="page-size" className="text-sm text-gray-600 dark:text-gray-400">
                Per page
              </label>
              <select
                id="page-size"
                value={itemsPerPage}
                onChange={handlePageSizeChange}
                className="px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-primary-500 focus:border-primary-500"
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {totalPages > 1 && (
            <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
                className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm font-medium text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                    page === safePage
                      ? 'z-10 bg-primary-50 dark:bg-primary-900/30 border-primary-500 text-primary-600 dark:text-primary-400'
                      : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600'
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
                className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm font-medium text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </nav>
          )}
        </div>
      </div>
    </div>
  )
}
