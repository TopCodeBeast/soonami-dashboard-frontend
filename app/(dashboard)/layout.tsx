'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import Sidebar from '@/components/Sidebar'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const redirectAttempted = useRef(false)

  useEffect(() => {
    if (loading) return
    
    // Check if redirect is needed
    const needsRedirect = !user || (user && user.role === 'user')
    
    if (needsRedirect && !redirectAttempted.current) {
      redirectAttempted.current = true
      router.replace('/')
    } else if (!needsRedirect) {
      // Reset flag when user is allowed (admin/manager)
      redirectAttempted.current = false
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600 dark:border-primary-500"></div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  // Block user role from accessing dashboard
  if (user.role === 'user') {
    return null // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex">
      <Sidebar />
      <div className="flex-1 lg:ml-64">
        <main className="p-6 pt-16 lg:pt-6">
          {children}
        </main>
      </div>
    </div>
  )
}

