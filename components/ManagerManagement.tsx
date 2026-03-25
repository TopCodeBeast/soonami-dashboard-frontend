'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, ChevronLeft, ChevronRight, Search, ChevronUp, ChevronDown } from 'lucide-react'
import UserModal from './UserModal'
import { isManagerWhitelisted } from '@/lib/manager-whitelist'

interface Manager {
  id: string
  email: string
  name?: string
  gem: number
  role: 'manager'
  isActive: boolean
  lastLoginAt: string
  createdAt: string
  updatedAt: string
  socketPort?: number
  pixelStreamUrl?: string
  gameSaveFile?: string
}

export default function ManagerManagement() {
  const [managers, setManagers] = useState<Manager[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedManager, setSelectedManager] = useState<Manager | null>(null)
  const [showManagerModal, setShowManagerModal] = useState(false)
  const [editingManager, setEditingManager] = useState<Manager | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all')
  const [sortField, setSortField] = useState<keyof Manager | null>(null)
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const { user } = useAuth()

  const normalizeGameSaveFile = (value: unknown): string => {
    if (typeof value === 'string') return value
    if (value == null) return ''
    try {
      return JSON.stringify(value)
    } catch {
      return String(value)
    }
  }

  const sanitizeManualStreamAssignments = async (payload: any, currentUserId?: string) => {
    const sanitizedPayload = { ...payload }
    const skippedFields: string[] = []

    const hasManualPort = typeof sanitizedPayload.socketPort === 'number' && Number.isFinite(sanitizedPayload.socketPort)
    const hasManualUrl = typeof sanitizedPayload.pixelStreamUrl === 'string' && sanitizedPayload.pixelStreamUrl.trim().length > 0

    if (!hasManualPort && !hasManualUrl) {
      return { sanitizedPayload, skippedFields }
    }

    const allUsersResponse = await api.get('/users')
    const allUsers = Array.isArray(allUsersResponse.data) ? allUsersResponse.data : []

    if (hasManualPort) {
      const duplicatePort = allUsers.some((record: any) =>
        record?.id !== currentUserId && Number(record?.socketPort) === sanitizedPayload.socketPort
      )
      if (duplicatePort) {
        delete sanitizedPayload.socketPort
        skippedFields.push(`socket port ${payload.socketPort}`)
      }
    }

    if (hasManualUrl) {
      const normalizedUrl = sanitizedPayload.pixelStreamUrl.trim()
      const duplicateUrl = allUsers.some((record: any) =>
        record?.id !== currentUserId && String(record?.pixelStreamUrl || '').trim() === normalizedUrl
      )
      if (duplicateUrl) {
        delete sanitizedPayload.pixelStreamUrl
        skippedFields.push('pixel stream URL')
      } else {
        sanitizedPayload.pixelStreamUrl = normalizedUrl
      }
    }

    return { sanitizedPayload, skippedFields }
  }

  useEffect(() => {
    fetchManagers()
  }, [])

  const fetchManagers = async () => {
    try {
      setLoading(true)
      const response = await api.get('/users')
      const managerUsers = (response.data || [])
        .filter((record: any) => record.role === 'manager')
        .map((record: any) => ({
          ...record,
          gem: Number(record?.gem ?? 0),
          gameSaveFile: normalizeGameSaveFile(record?.gameSaveFile),
        }))
      setManagers(managerUsers)
    } catch (error) {
      console.error('Error fetching managers:', error)
      toast.error('Failed to fetch managers')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateManager = () => {
    setEditingManager(null)
    setShowManagerModal(true)
  }

  const handleEditManager = (manager: Manager) => {
    setEditingManager(manager)
    setShowManagerModal(true)
  }

  const handleDeleteManager = async (managerId: string) => {
    if (!confirm('Are you sure you want to delete this manager?')) return

    if (!canManageManagers()) {
      toast.error('Only whitelisted managers can delete managers')
      return
    }

    try {
      await api.delete(`/users/${managerId}`)
      toast.success('Manager deleted successfully')
      fetchManagers()
    } catch (error: any) {
      console.error('Error deleting manager:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to delete manager'
      toast.error(errorMessage)
    }
  }

  const handleSaveManager = async (managerData: any) => {
    try {
      // Only whitelisted managers can create/edit users on this page
      if (!canManageManagers()) {
        toast.error('Only whitelisted managers can manage users here')
        return
      }
      
      const { sanitizedPayload, skippedFields } = await sanitizeManualStreamAssignments(
        managerData,
        editingManager?.id,
      )

      if (skippedFields.length > 0) {
        toast('Duplicate stream values detected; skipped: ' + skippedFields.join(', '))
      }

      if (editingManager) {
        // When editing, allow role change (whitelisted manager can set any role)
        await api.patch(`/users/${editingManager.id}`, sanitizedPayload)
        toast.success('User updated successfully')
      } else {
        // When creating, use role from form (whitelisted manager can set any role)
        await api.post('/users', { ...sanitizedPayload, role: sanitizedPayload.role || 'manager' })
        toast.success('User created successfully')
      }
      setShowManagerModal(false)
      fetchManagers()
    } catch (error: any) {
      console.error('Error saving user:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to save user'
      toast.error(errorMessage)
    }
  }

  // Filter and sort managers
  const filteredManagers = managers.filter(manager => {
    const matchesSearch = manager.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         manager.name?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === 'all' || 
                         (filterStatus === 'active' && manager.isActive) ||
                         (filterStatus === 'inactive' && !manager.isActive)
    return matchesSearch && matchesStatus
  })

  const sortedManagers = [...filteredManagers].sort((a, b) => {
    if (!sortField) return 0
    
    let aValue = a[sortField]
    let bValue = b[sortField]
    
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
  const totalPages = Math.ceil(sortedManagers.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedManagers = sortedManagers.slice(startIndex, startIndex + itemsPerPage)

  const handleSort = (field: keyof Manager) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const SortIcon = ({ field }: { field: keyof Manager }) => {
    if (sortField !== field) return <ChevronUp className="h-4 w-4 opacity-50" />
    return sortDirection === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
  }

  const getRoleOptions = () => {
    // Only whitelisted managers can assign any role (user, admin, manager)
    if (user?.role === 'manager' && isManagerWhitelisted(user.email)) {
      return [
        { value: 'user', label: 'User' },
        { value: 'admin', label: 'Admin' },
        { value: 'manager', label: 'Manager' }
      ]
    }
    // Non-whitelisted managers and admins cannot assign manager role
    return []
  }

  const canManageManagers = () => {
    return user?.role === 'manager' && isManagerWhitelisted(user.email)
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
          <h1 className="text-2xl font-bold text-gray-900">Manager Management</h1>
          <p className="text-gray-600">
            Manage manager users, permissions, socket port, and pixel_stream_url assignments
          </p>
        </div>
        {canManageManagers() && (
          <button
            onClick={handleCreateManager}
            className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 flex items-center space-x-2"
          >
            <Plus className="h-4 w-4" />
            <span>Add Manager</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search managers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500 w-full"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'inactive')}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="p-2 bg-red-100 rounded-lg">
              <span className="text-red-600 font-semibold">Total Managers</span>
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-gray-900">{managers.length}</div>
            <div className="text-sm text-gray-600">All manager users</div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <span className="text-green-600 font-semibold">Active Managers</span>
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-gray-900">
              {managers.filter(manager => manager.isActive).length}
            </div>
            <div className="text-sm text-gray-600">Currently active</div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <span className="text-purple-600 font-semibold">Total Gems</span>
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-gray-900">
              {managers.reduce((sum, manager) => sum + manager.gem, 0)}
            </div>
            <div className="text-sm text-gray-600">Across all managers</div>
          </div>
        </div>
      </div>

      {/* Managers Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('email')}>
                  <div className="flex items-center space-x-1">
                    <span>Email</span>
                    <SortIcon field="email" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('name')}>
                  <div className="flex items-center space-x-1">
                    <span>Name</span>
                    <SortIcon field="name" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('gem')}>
                  <div className="flex items-center space-x-1">
                    <span>Gems</span>
                    <SortIcon field="gem" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('isActive')}>
                  <div className="flex items-center space-x-1">
                    <span>Status</span>
                    <SortIcon field="isActive" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('lastLoginAt')}>
                  <div className="flex items-center space-x-1">
                    <span>Last Login</span>
                    <SortIcon field="lastLoginAt" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Socket Port
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  pixel_stream_url
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Game_Save_File
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedManagers.map((manager) => (
                <tr key={manager.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{manager.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{manager.name || 'N/A'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{manager.gem}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      manager.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {manager.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {manager.lastLoginAt ? new Date(manager.lastLoginAt).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <span>{manager.socketPort ?? 'Not assigned'}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <span className="break-all">{manager.pixelStreamUrl || 'Not assigned'}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <span className="break-all">{manager.gameSaveFile || 'Not assigned'}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {canManageManagers() ? (
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEditManager(manager)}
                          className="text-primary-600 hover:text-primary-900"
                          title="Edit manager including socket port and pixel_stream_url"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteManager(manager.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-gray-400 text-xs">Whitelist required</span>
                    )}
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
                  <span className="font-medium">{Math.min(startIndex + itemsPerPage, sortedManagers.length)}</span> of{' '}
                  <span className="font-medium">{sortedManagers.length}</span> results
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

      {/* Manager Modal */}
      {showManagerModal && (
        <UserModal
          user={editingManager}
          onClose={() => setShowManagerModal(false)}
          onSave={handleSaveManager}
          title={editingManager ? 'Edit Manager' : 'Create Manager'}
          defaultRole="manager"
          roleOptions={getRoleOptions()}
        />
      )}
    </div>
  )
}

