'use client'

import { useEffect, useState } from 'react'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Edit3, RefreshCw, Save, Trash2, X } from 'lucide-react'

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
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftEmail, setDraftEmail] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)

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

  const startEdit = (row: StreamInstanceRow) => {
    setEditingId(row.id)
    setDraftEmail(row.userEmail || '')
  }

  const cancelEdit = () => {
    setEditingId(null)
    setDraftEmail('')
  }

  const applyUpdatedRow = (updated: StreamInstanceRow) => {
    setRows((prev) => prev.map((row) => (row.id === updated.id ? updated : row)))
  }

  const saveEmail = async (rowId: string) => {
    try {
      setSavingId(rowId)
      const response = await api.patch(`/auth/stream-instances/${rowId}`, {
        userEmail: draftEmail.trim() || null,
      })
      applyUpdatedRow(response.data)
      toast.success('Stream instance updated')
      cancelEdit()
    } catch (error: any) {
      console.error('Error updating stream instance:', error)
      toast.error(error.response?.data?.message || 'Failed to update stream instance')
    } finally {
      setSavingId(null)
    }
  }

  const clearEmail = async (rowId: string) => {
    if (!confirm('Remove user email from this stream instance?')) return
    try {
      setSavingId(rowId)
      const response = await api.patch(`/auth/stream-instances/${rowId}`, {
        userEmail: null,
      })
      applyUpdatedRow(response.data)
      toast.success('User email removed')
      if (editingId === rowId) {
        cancelEdit()
      }
    } catch (error: any) {
      console.error('Error clearing stream instance user email:', error)
      toast.error(error.response?.data?.message || 'Failed to remove user email')
    } finally {
      setSavingId(null)
    }
  }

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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Stream Instances
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Current rows from `stream_instances` table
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
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">Socket Port</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">Pixel Stream URL</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">User Email</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">Created</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">Updated</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    No stream instances found
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                      {row.socketPort}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
                      <span className="break-all">{row.pixelStreamUrl || '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
                      {editingId === row.id ? (
                        <input
                          type="email"
                          value={draftEmail}
                          onChange={(e) => setDraftEmail(e.target.value)}
                          placeholder="user@email.com"
                          className="w-full min-w-[220px] px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        />
                      ) : (
                        <div className="flex items-center gap-2">
                          <span>{row.userEmail || '—'}</span>
                          <span
                            className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                              row.userEmail
                                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                            }`}
                          >
                            {row.userEmail ? 'Assigned' : 'Unassigned'}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
                      {formatDate(row.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
                      {formatDate(row.updatedAt)}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {editingId === row.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => saveEmail(row.id)}
                            disabled={savingId === row.id}
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs rounded-md bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50"
                          >
                            <Save className="h-3.5 w-3.5" />
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            disabled={savingId === row.id}
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs rounded-md border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(row)}
                            disabled={savingId === row.id}
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs rounded-md border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => clearEmail(row.id)}
                            disabled={savingId === row.id}
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs rounded-md bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/30 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
