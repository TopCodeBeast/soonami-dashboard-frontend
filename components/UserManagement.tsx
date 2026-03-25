'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, ChevronLeft, ChevronRight, Search, ChevronUp, ChevronDown, Calendar } from 'lucide-react'
import UserModal from './UserModal'

interface User {
  id: string
  email: string
  name?: string
  gem: number
  role: 'manager' | 'admin' | 'user'
  isActive: boolean
  lastLoginAt: string
  lastDailyRewardClaimDate?: string
  createdAt: string
  updatedAt: string
  socketPort?: number
  pixelStreamUrl?: string
  gameSaveFile?: string
}

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [showUserModal, setShowUserModal] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'user'>('all')
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all')
  const [sortField, setSortField] = useState<keyof User | null>(null)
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

  const getSocketUrl = (socketPort?: number) => {
    if (!socketPort) return 'Not assigned'
    const protocol = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss' : 'ws'
    const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost'
    return `${protocol}://${host}:${socketPort}`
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
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const response = await api.get('/users')
      
      // Filter to show ONLY users (role='user') - regardless of current user's role
      const filteredUsers = (response.data || [])
        .filter((u: any) => u.role === 'user')
        .map((userRecord: any) => ({
          ...userRecord,
          gem: Number(userRecord?.gem ?? 0),
          gameSaveFile: normalizeGameSaveFile(userRecord?.gameSaveFile),
        }))

      setUsers(filteredUsers)
    } catch (error) {
      console.error('Error fetching users:', error)
      toast.error('Failed to fetch users')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateUser = () => {
    setEditingUser(null)
    setShowUserModal(true)
  }

  const handleEditUser = (user: User) => {
    setEditingUser(user)
    setShowUserModal(true)
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user?')) return

    try {
      await api.delete(`/users/${userId}`)
      toast.success('User deleted successfully')
      fetchUsers()
    } catch (error) {
      console.error('Error deleting user:', error)
      toast.error('Failed to delete user')
    }
  }

  const handleSetupStampsTo6 = async (userId: string, userEmail: string) => {
    if (!confirm(`Set stamps to 6 for ${userEmail}? This will make them eligible to claim the 7th stamp for testing.`)) return

    try {
      const response = await api.post(`/stamps/setup-to-6/${userId}`)
      toast.success(response.data.message || 'Stamps set to 6 successfully')
      fetchUsers()
    } catch (error: any) {
      console.error('Error setting stamps to 6:', error)
      const errorMessage = error.response?.data?.message || 'Failed to set stamps to 6'
      toast.error(errorMessage)
    }
  }

  const handleSaveUser = async (userData: any) => {
    try {
      const { sanitizedPayload, skippedFields } = await sanitizeManualStreamAssignments(
        userData,
        editingUser?.id,
      )

      if (skippedFields.length > 0) {
        toast('Duplicate stream values detected; skipped: ' + skippedFields.join(', '))
      }

      if (editingUser) {
        // When editing, allow role change based on current user's permissions
        // Backend will enforce restrictions
        await api.patch(`/users/${editingUser.id}`, sanitizedPayload)
        toast.success('User updated successfully')
      } else {
        // When creating, use role from form (restricted by getRoleOptions)
        await api.post('/users', sanitizedPayload)
        toast.success('User created successfully')
      }
      setShowUserModal(false)
      fetchUsers()
    } catch (error: any) {
      console.error('Error saving user:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to save user'
      toast.error(errorMessage)
    }
  }

  // Filter and sort users
  // Note: All users shown here already have role='user', so role filter is not needed
  // But we keep it for consistency in case the filter dropdown is still visible
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.name?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesRole = filterRole === 'all' || user.role === filterRole
    const matchesStatus = filterStatus === 'all' || 
                         (filterStatus === 'active' && user.isActive) ||
                         (filterStatus === 'inactive' && !user.isActive)
    return matchesSearch && matchesRole && matchesStatus
  })

  const sortedUsers = [...filteredUsers].sort((a, b) => {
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
  const totalPages = Math.ceil(sortedUsers.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedUsers = sortedUsers.slice(startIndex, startIndex + itemsPerPage)

  const handleSort = (field: keyof User) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const SortIcon = ({ field }: { field: keyof User }) => {
    if (sortField !== field) return <ChevronUp className="h-4 w-4 opacity-50" />
    return sortDirection === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
  }

  const getRoleOptions = () => {
    // Role options depend on current user's role
    // Managers can assign any role (user, admin, manager)
    // Admins can only assign user role
    if (user?.role === 'manager') {
      return [
        { value: 'user', label: 'User' },
        { value: 'admin', label: 'Admin' },
        { value: 'manager', label: 'Manager' }
      ]
    } else if (user?.role === 'admin') {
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
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-600">Manage users in your system</p>
        </div>
        <button
          onClick={handleCreateUser}
          className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>Add User</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500 w-full"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value as 'all' | 'admin' | 'user')}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="all">All Roles</option>
              <option value="user">Users</option>
            </select>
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
            <div className="p-2 bg-blue-100 rounded-lg">
              <span className="text-blue-600 font-semibold">Total Users</span>
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-gray-900">{users.length}</div>
            <div className="text-sm text-gray-600">All users</div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <span className="text-green-600 font-semibold">Active Users</span>
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-gray-900">
              {users.filter(user => user.isActive).length}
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
              {users.reduce((sum, user) => sum + user.gem, 0)}
            </div>
            <div className="text-sm text-gray-600">Across all users</div>
          </div>
        </div>
      </div>

      {/* Users Table */}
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
                    onClick={() => handleSort('role')}>
                  <div className="flex items-center space-x-1">
                    <span>Role</span>
                    <SortIcon field="role" />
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('lastDailyRewardClaimDate')}>
                  <div className="flex items-center space-x-1">
                    <span>Last Daily Reward</span>
                    <SortIcon field="lastDailyRewardClaimDate" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Socket URL
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Pixel Stream URL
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
              {paginatedUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{user.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{user.name || 'N/A'}</div>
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
                    <div className="text-sm text-gray-900">{user.gem}</div>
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
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {user.lastDailyRewardClaimDate ? new Date(user.lastDailyRewardClaimDate).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <span className="break-all">{getSocketUrl(user.socketPort)}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <span className="break-all">{user.pixelStreamUrl || 'Not assigned'}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <span className="break-all">{user.gameSaveFile || 'Not assigned'}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEditUser(user)}
                        className="text-primary-600 hover:text-primary-900"
                        title="Edit user"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleSetupStampsTo6(user.id, user.email)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Set stamps to 6 for testing"
                      >
                        <Calendar className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete user"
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
                  <span className="font-medium">{Math.min(startIndex + itemsPerPage, sortedUsers.length)}</span> of{' '}
                  <span className="font-medium">{sortedUsers.length}</span> results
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

      {/* User Modal */}
      {showUserModal && (
        <UserModal
          user={editingUser}
          onClose={() => setShowUserModal(false)}
          onSave={handleSaveUser}
          title={editingUser ? 'Edit User' : 'Create User'}
          defaultRole="user"
          roleOptions={getRoleOptions()}
        />
      )}
    </div>
  )
}

