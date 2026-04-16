'use client'

import { useEffect, useState } from 'react'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { RefreshCw } from 'lucide-react'

interface StreamInstanceRow {
  id: string
  socketPort: number
  pixelStreamUrl: string
  userId: string | null
  userEmail: string | null
  createdAt: string
  updatedAt: string
}

export default function StreamInstancesManagement() {
  const [rows, setRows] = useState<StreamInstanceRow[]>([])
  const [loading, setLoading] = useState(true)

  const fetchStreamInstances = async () => {
    try {
      setLoading(true)
      const response = await api.get('/auth/stream-instances')
      setRows(Array.isArray(response.data) ? response.data : [])
    } catch (error: any) {
      console.error('Error fetching stream instances:', error)
      if (error.response?.status === 403) {
        toast.error('Only managers/admins can view stream instances')
      } else {
        toast.error('Failed to fetch stream instances')
      }
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStreamInstances()
  }, [])

  const formatDate = (value: string) => {
    if (!value) return '—'
    try {
      return new Date(value).toLocaleString()
    } catch {
      return value
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const activeRow = rows[0] || null

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Shared Stream Endpoint
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            All users share one socket/pixel-stream endpoint. Multi-login blocking is per-email token only.
          </p>
        </div>
        <button
          onClick={fetchStreamInstances}
          disabled={loading}
          className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 flex items-center space-x-2 disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        {!activeRow ? (
          <div className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
            No stream instance configured.
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Socket Port</p>
                <p className="text-sm text-gray-900 dark:text-white">{activeRow.socketPort}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Pixel Stream URL</p>
                <p className="text-sm text-gray-900 dark:text-white break-all">{activeRow.pixelStreamUrl || '—'}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Mode</p>
                <p className="text-sm text-gray-900 dark:text-white">Shared (multi-user)</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Session Policy</p>
                <span
                  className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300"
                >
                  Block same email on 2nd browser
                </span>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Created</p>
                <p className="text-sm text-gray-900 dark:text-white">{formatDate(activeRow.createdAt)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Updated</p>
                <p className="text-sm text-gray-900 dark:text-white">{formatDate(activeRow.updatedAt)}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
