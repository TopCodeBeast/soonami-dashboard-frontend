'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { X } from 'lucide-react'

interface User {
  id: string
  email: string
  name?: string
  gem: number
  role: 'manager' | 'admin' | 'user'
  isActive: boolean
  socketPort?: number
  pixelStreamUrl?: string
}

interface UserFormData {
  email: string
  name?: string
  gem: number
  role: 'manager' | 'admin' | 'user'
  isActive: boolean
  socketPort?: number
  pixelStreamUrl?: string
  gemTransactionReason?: string
}

interface UserModalProps {
  user: User | null
  onClose: () => void
  onSave: (data: UserFormData) => void
  title: string
  defaultRole?: 'manager' | 'admin' | 'user'
  roleOptions?: { value: string; label: string }[]
}

export default function UserModal({ user, onClose, onSave, title, defaultRole = 'user', roleOptions }: UserModalProps) {
  const [isLoading, setIsLoading] = useState(false)
  const { register, handleSubmit, formState: { errors }, reset } = useForm<UserFormData>()

  useEffect(() => {
    if (user) {
      reset({
        email: user.email,
        name: user.name || '',
        gem: user.gem || 0,
        role: user.role,
        isActive: user.isActive,
        socketPort: user.socketPort,
        pixelStreamUrl: user.pixelStreamUrl || '',
        gemTransactionReason: '',
      })
    } else {
      reset({
        email: '',
        name: '',
        gem: 0,
        role: defaultRole,
        isActive: true,
        socketPort: undefined,
        pixelStreamUrl: '',
        gemTransactionReason: '',
      })
    }
  }, [user, reset])

  const handleFormSubmit = async (data: UserFormData) => {
    setIsLoading(true)
    try {
      await onSave(data)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: 'Invalid email address'
                }
              })}
              type="email"
              className="input"
              placeholder="Enter email"
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
            )}
          </div>

          {user && (
            <div>
              <label htmlFor="gemTransactionReason" className="block text-sm font-medium text-gray-700">
                Gem Transaction Note
              </label>
              <input
                {...register('gemTransactionReason')}
                type="text"
                className="input"
                placeholder="Describe why the gem balance is changing"
              />
              <p className="mt-1 text-xs text-gray-500">
                This message is stored with the gem history for auditing.
              </p>
            </div>
          )}

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700">
              Name (Optional)
            </label>
            <input
              {...register('name')}
              type="text"
              className="input"
              placeholder="Enter full name"
            />
          </div>

          <div>
            <label htmlFor="gem" className="block text-sm font-medium text-gray-700">
              Gems
            </label>
            <input
              {...register('gem', {
                valueAsNumber: true,
                min: { value: 0, message: 'Gems cannot be negative' }
              })}
              type="number"
              className="input"
              placeholder="Enter gem amount"
            />
            {errors.gem && (
              <p className="mt-1 text-sm text-red-600">{errors.gem.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="socketPort" className="block text-sm font-medium text-gray-700">
              Socket Port
            </label>
            <input
              {...register('socketPort', {
                setValueAs: (value) => (value === '' ? undefined : Number(value)),
                min: { value: 1, message: 'Socket port must be greater than 0' },
                max: { value: 65535, message: 'Socket port must be 65535 or less' },
              })}
              type="number"
              className="input"
              placeholder="e.g. 7001"
            />
            {errors.socketPort && (
              <p className="mt-1 text-sm text-red-600">{errors.socketPort.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="pixelStreamUrl" className="block text-sm font-medium text-gray-700">
              pixel_stream_url
            </label>
            <input
              {...register('pixelStreamUrl')}
              type="text"
              className="input"
              placeholder="https://.../uiless.html?AutoPlayVideo=true"
            />
          </div>

          <div>
            <label htmlFor="role" className="block text-sm font-medium text-gray-700">
              Role
            </label>
            <select
              {...register('role')}
              className="input"
            >
              {roleOptions ? roleOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              )) : (
                <>
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                  <option value="manager">Manager</option>
                </>
              )}
            </select>
          </div>

          <div className="flex items-center">
            <input
              {...register('isActive')}
              type="checkbox"
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">
              Active
            </label>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="btn btn-primary disabled:opacity-50"
            >
              {isLoading ? 'Saving...' : (user ? 'Update' : 'Create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
