'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { X } from 'lucide-react'

interface User {
  id: string
  email: string
}

interface Wallet {
  id: string
  address: string
  label: string
  isActive: boolean
}

interface WalletFormData {
  address: string
  label: string
  isActive: boolean
}

interface WalletModalProps {
  user: User
  wallet?: Wallet | null
  onClose: () => void
  onSubmit: (data: WalletFormData) => void
}

export default function WalletModal({ user, wallet, onClose, onSubmit }: WalletModalProps) {
  const [isLoading, setIsLoading] = useState(false)
  const { register, handleSubmit, formState: { errors }, reset } = useForm<WalletFormData>()

  useEffect(() => {
    if (wallet) {
      reset({
        address: wallet.address,
        label: wallet.label || '',
        isActive: wallet.isActive,
      })
    } else {
      reset({
        address: '',
        label: '',
        isActive: true,
      })
    }
  }, [wallet, reset])

  const handleFormSubmit = async (data: WalletFormData) => {
    setIsLoading(true)
    try {
      await onSubmit(data)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">
            {wallet ? 'Edit Wallet' : 'Add New Wallet'}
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
            <label htmlFor="address" className="block text-sm font-medium text-gray-700">
              Wallet Address
            </label>
            <input
              {...register('address', {
                required: 'Wallet address is required',
                minLength: {
                  value: 42,
                  message: 'Wallet address must be at least 42 characters'
                }
              })}
              type="text"
              className="input font-mono"
              placeholder="0x..."
            />
            {errors.address && (
              <p className="mt-1 text-sm text-red-600">{errors.address.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="label" className="block text-sm font-medium text-gray-700">
              Label (Optional)
            </label>
            <input
              {...register('label')}
              type="text"
              className="input"
              placeholder="My Main Wallet"
            />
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
              {isLoading ? 'Saving...' : (wallet ? 'Update' : 'Add')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
