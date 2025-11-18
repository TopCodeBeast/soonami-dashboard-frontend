'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import api from '@/lib/api'

interface CheckUserData {
  email: string
}

export default function LoginForm() {
  const [isLoading, setIsLoading] = useState(false)
  const { loginWithCode } = useAuth()
  const router = useRouter()
  
  const { register, handleSubmit, formState: { errors } } = useForm<CheckUserData>()

  const onCheckUser = async (data: CheckUserData) => {
    setIsLoading(true)
    try {
      // Check if user exists, is activated, and is admin/manager
      const response = await api.post('/auth/check-user', { email: data.email })
      
      if (!response.data.exists) {
        toast.error('User not found. Please contact administrator.')
        return
      }
      
      if (!response.data.isActive) {
        toast.error('Account is deactivated. Please contact administrator.')
        return
      }
      
      const role = response.data.role
      if (role !== 'admin' && role !== 'manager') {
        toast.error('Access denied. Only administrators and managers can access this dashboard.')
        return
      }
      
      // User exists, is active, and is admin/manager - log them in directly (no email code needed)
      try {
        const loginResponse = await api.post('/auth/direct-login', { email: data.email })
        
        if (loginResponse.data.accessToken) {
          await loginWithCode(loginResponse.data)
          toast.success(`✅ Logged in as ${response.data.name || data.email}`)
          router.push('/dashboard')
        }
      } catch (loginError: any) {
        console.error('Direct login failed:', loginError)
        toast.error(loginError.response?.data?.message || 'Failed to login. Please try again.')
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to verify user')
    } finally {
      setIsLoading(false)
    }
  }


  return (
    <form className="space-y-6" onSubmit={handleSubmit(onCheckUser)}>
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
          Email address
        </label>
        <div className="mt-1">
          <input
            {...register('email', {
              required: 'Email is required',
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: 'Invalid email address'
              }
            })}
            type="email"
            autoComplete="email"
            className="input"
            placeholder="Enter your email"
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
          )}
        </div>
      </div>

      <div>
        <button
          type="submit"
          disabled={isLoading}
          className="w-full btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Verifying...' : 'Login'}
        </button>
      </div>
      
      <p className="text-xs text-gray-500 text-center">
        Only administrators and managers can access this dashboard
      </p>
    </form>
  )
}
