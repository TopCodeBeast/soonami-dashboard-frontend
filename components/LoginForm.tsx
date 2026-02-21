'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import api from '@/lib/api'

interface EmailData {
  email: string
}

interface CodeData {
  code: string
}

export default function LoginForm() {
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [loginError, setLoginError] = useState<string>('')
  const { loginWithCode } = useAuth()
  const router = useRouter()
  
  const emailForm = useForm<EmailData>()
  const codeForm = useForm<CodeData>()

  const onRequestCode = async (data: EmailData) => {
    setIsLoading(true)
    try {
      // Request verification code
      await api.post('/auth/request-code', { email: data.email })
      setEmail(data.email)
      setStep('code')
      toast.success('Verification code sent to your email!')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to send verification code')
    } finally {
      setIsLoading(false)
    }
  }

  const onVerifyCode = async (data: CodeData) => {
    setIsLoading(true)
    setLoginError('') // Clear previous errors
    try {
      // Verify code and login through Python backend
      // Python backend handles token creation via TypeScript backend
      const response = await api.post('/auth/verify-code', {
        email: email,
        code: data.code,
      })
      
      // Python backend returns: { ok, user_id, remote, is_first_login, stamp_info, accessToken, refreshToken, user }
      if (response.data.accessToken && response.data.user) {
        const user = response.data.user
        
        // Login successful - use tokens from Python backend response
        await loginWithCode({
          accessToken: response.data.accessToken,
          refreshToken: response.data.refreshToken,
          user: response.data.user
        })
        toast.success(`✅ Logged in as ${user.name || email}`)
        router.push('/dashboard')
      } else if (response.data.ok) {
        // Fallback: if response is ok but no tokens, still proceed
        toast.success(`✅ Logged in`)
        router.push('/dashboard')
      }
    } catch (error: any) {
      // Get error message from backend response
      // NestJS ConflictException (409) returns: { statusCode: 409, message: "..." }
      // NestJS UnauthorizedException (401) returns: { statusCode: 401, message: "..." }
      let errorMessage = 'Invalid or expired verification code'
      
      console.log('🔍 Login error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        fullError: error
      })
      
      if (error.response?.data) {
        const responseData = error.response.data
        
        // NestJS error format: { statusCode: number, message: string }
        if (responseData.message) {
          errorMessage = responseData.message
        } else if (responseData.detail) {
          errorMessage = responseData.detail
        } else if (typeof responseData === 'string') {
          errorMessage = responseData
        } else if (responseData.error) {
          errorMessage = responseData.error
        }
      } else if (error.message) {
        errorMessage = error.message
      }
      
      console.log('📝 Final error message:', errorMessage)
      
      setLoginError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const handleBackToEmail = () => {
    setStep('email')
    codeForm.reset()
    setLoginError('') // Clear error when going back
  }

  if (step === 'code') {
    return (
      <form className="space-y-6" onSubmit={codeForm.handleSubmit(onVerifyCode)}>
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            We sent a verification code to <strong>{email}</strong>
          </p>
          <label htmlFor="code" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Verification Code
          </label>
          <div className="mt-1">
            <input
              {...codeForm.register('code', {
                required: 'Verification code is required',
                pattern: {
                  value: /^\d{6}$/,
                  message: 'Code must be 6 digits'
                }
              })}
              type="text"
              maxLength={6}
              className="input text-center text-2xl tracking-widest"
              placeholder="000000"
              autoComplete="off"
            />
            {codeForm.formState.errors.code && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {codeForm.formState.errors.code.message}
              </p>
            )}
            {loginError && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {loginError}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Verifying...' : 'Verify & Login'}
          </button>
          
          <button
            type="button"
            onClick={handleBackToEmail}
            disabled={isLoading}
            className="w-full btn btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Back to Email
          </button>
        </div>
      </form>
    )
  }

  return (
    <form className="space-y-6" onSubmit={emailForm.handleSubmit(onRequestCode)}>
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Email address
        </label>
        <div className="mt-1">
          <input
            {...emailForm.register('email', {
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
          {emailForm.formState.errors.email && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">
              {emailForm.formState.errors.email.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <button
          type="submit"
          disabled={isLoading}
          className="w-full btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Sending code...' : 'Send Verification Code'}
        </button>
      </div>
      
      <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
        Only administrators and managers can access this dashboard
      </p>
    </form>
  )
}
