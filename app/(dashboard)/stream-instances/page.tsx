'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import StreamInstancesManagement from '@/components/StreamInstancesManagement'

export default function StreamInstancesPage() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && user) {
      if (user.role !== 'manager' && user.role !== 'admin') {
        router.push('/dashboard')
      }
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!user || (user.role !== 'manager' && user.role !== 'admin')) {
    return null
  }

  return <StreamInstancesManagement />
}
