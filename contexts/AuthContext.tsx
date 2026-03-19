'use client'

import React, { createContext, useContext, useEffect, useState, useRef } from 'react'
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
  socketPort?: number
  pixelStreamUrl?: string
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
  const activityIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const lastActivityRef = useRef<number>(Date.now())

  // Activity heartbeat - send every 2 minutes
  useEffect(() => {
    const sendActivity = async () => {
      const token = Cookies.get('accessToken')
      if (!token) return

      try {
        await api.get('/auth/activity')
        lastActivityRef.current = Date.now()
      } catch (error: any) {
        // If token expired, clear it
        if (error.response?.status === 401) {
          Cookies.remove('accessToken')
          Cookies.remove('refreshToken')
          setUser(null)
          if (activityIntervalRef.current) {
            clearInterval(activityIntervalRef.current)
            activityIntervalRef.current = null
          }
        }
      }
    }

    // Start activity tracking if user is logged in
    if (user) {
      // Send immediately
      sendActivity()
      // Then every 2 minutes
      activityIntervalRef.current = setInterval(sendActivity, 2 * 60 * 1000)
    }

    return () => {
      if (activityIntervalRef.current) {
        clearInterval(activityIntervalRef.current)
        activityIntervalRef.current = null
      }
    }
  }, [user])

  // Track user activity (mouse, keyboard, scroll, touch) and send updates immediately
  useEffect(() => {
    if (!user) return

    let activityDebounceTimer: NodeJS.Timeout | null = null
    const ACTIVITY_DEBOUNCE_MS = 30000 // Send activity update every 30 seconds max

    const sendActivityUpdate = async () => {
      const token = Cookies.get('accessToken')
      if (!token) return

      try {
        // Call Python backend /api/auth/activity endpoint
        // Python backend middleware will update TypeScript backend
        await api.get('/auth/activity')
        lastActivityRef.current = Date.now()
        console.log('✅ Activity updated via user interaction')
      } catch (error: any) {
        // If token expired, clear it
        if (error.response?.status === 401) {
          Cookies.remove('accessToken')
          Cookies.remove('refreshToken')
          setUser(null)
          if (activityIntervalRef.current) {
            clearInterval(activityIntervalRef.current)
            activityIntervalRef.current = null
          }
        }
      }
    }

    const handleUserActivity = () => {
      lastActivityRef.current = Date.now()

      // Debounce activity updates - only send every 30 seconds max
      if (activityDebounceTimer) {
        clearTimeout(activityDebounceTimer)
      }

      activityDebounceTimer = setTimeout(() => {
        sendActivityUpdate()
      }, ACTIVITY_DEBOUNCE_MS)
    }

    // Track all user interaction events
    const events = [
      'mousedown', 'mousemove', 'mouseup',
      'keydown', 'keypress', 'keyup',
      'touchstart', 'touchmove', 'touchend',
      'scroll', 'click', 'focus'
    ]

    events.forEach(event => {
      document.addEventListener(event, handleUserActivity, { passive: true })
    })

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleUserActivity)
      })
      if (activityDebounceTimer) {
        clearTimeout(activityDebounceTimer)
      }
    }
  }, [user])

  // Handle browser close/visibility change - tokens expire on close
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // User switched tabs or minimized - this is OK, activity will resume
        return
      }
      // User came back - check if token is still valid
      const token = Cookies.get('accessToken')
      if (token && user) {
        // Verify token is still valid by checking activity
        const timeSinceLastActivity = Date.now() - lastActivityRef.current
        // If more than 5 minutes inactive, token should be expired
        if (timeSinceLastActivity > 5 * 60 * 1000) {
          // Token likely expired, clear it
          Cookies.remove('accessToken')
          Cookies.remove('refreshToken')
          setUser(null)
        }
      }
    }

    const handleBeforeUnload = () => {
      // On browser close, tokens will expire naturally
      // No need to do anything - backend will expire tokens after 5 min inactivity
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [user])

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
          lastActivityRef.current = Date.now()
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

  const logout = async () => {
    const token = Cookies.get('accessToken')
    
    // Call logout endpoint to expire token on backend
    if (token) {
      try {
        await api.post('/auth/logout')
      } catch (error: any) {
        console.error('Logout API call failed:', error)
        // Continue with logout anyway
      }
    }

    // Clear activity interval
    if (activityIntervalRef.current) {
      clearInterval(activityIntervalRef.current)
      activityIntervalRef.current = null
    }

    // Clear tokens and user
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
