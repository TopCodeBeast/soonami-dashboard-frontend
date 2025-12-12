'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import Cookies from 'js-cookie'
import api from '@/lib/api'

interface User {
  id: string
  email: string
  name?: string
  gem: number
  role: 'manager' | 'admin' | 'user'
  isActive: boolean
  lastLoginAt: string
  lastDailyRewardClaimDate?: string
  stampsCollected?: number
  lastStampClaimDate?: string
  firstStampClaimDate?: string
  createdAt: string
  updatedAt: string
  wallets: Wallet[]
}

interface Wallet {
  id: string
  address: string
  label: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  loginWithCode: (data: any) => Promise<void>
  logout: () => void
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const initAuth = async () => {
      const token = Cookies.get('accessToken')
      if (token) {
        try {
          const response = await api.get('/users/profile')
          console.log('✅ Dashboard: User profile fetched:', response.data)
          console.log('📍 Wallets in profile:', response.data.wallets)
          setUser({
            ...response.data,
            gem: Number(response.data?.gem ?? 0),
            wallets: response.data?.wallets ?? [],
          })
        } catch (error: any) {
          console.error('Auth initialization failed:', error)
          // Only clear tokens if it's an authentication error
          if (error.response?.status === 401) {
            Cookies.remove('accessToken')
            Cookies.remove('refreshToken')
          }
        }
      }
      setLoading(false)
    }

    initAuth()
  }, [])

  const login = async (email: string, password: string) => {
    try {
      const response = await api.post('/auth/login', { email, password })
      const { accessToken, refreshToken, user: userData } = response.data

      Cookies.set('accessToken', accessToken, { expires: 1 })
      Cookies.set('refreshToken', refreshToken, { expires: 7 })
      setUser({
        ...userData,
        gem: Number(userData?.gem ?? 0),
        wallets: userData?.wallets ?? [],
      })
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Login failed')
    }
  }

  const loginWithCode = async (data: any) => {
    try {
      const { accessToken, refreshToken, user: userData } = data

      Cookies.set('accessToken', accessToken, { expires: 1 })
      Cookies.set('refreshToken', refreshToken, { expires: 7 })
      setUser({
        ...userData,
        gem: Number(userData?.gem ?? 0),
        wallets: userData?.wallets ?? [],
      })
      
      // Verify user exists and is activated in database
      if (userData?.email) {
        try {
          const checkResponse = await api.post('/auth/check-user', { email: userData.email })
          if (checkResponse.data.exists) {
            console.log('✅ User verified in database:', {
              email: checkResponse.data.email,
              role: checkResponse.data.role,
              isActive: checkResponse.data.isActive
            })
            if (checkResponse.data.isActive) {
              console.log(`✅ User is saved and activated in database`)
            } else {
              console.warn('⚠️ User account is deactivated')
            }
          } else {
            console.error('❌ User NOT found in database after login!')
            console.error('❌ User was NOT saved to database')
          }
        } catch (checkError: any) {
          console.error('❌ Error checking database:', checkError)
        }
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Login failed')
    }
  }

  const logout = () => {
    Cookies.remove('accessToken')
    Cookies.remove('refreshToken')
    setUser(null)
  }

  const isAdmin = user?.role === 'admin'

  return (
    <AuthContext.Provider value={{ user, loading, login, loginWithCode, logout, isAdmin }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
