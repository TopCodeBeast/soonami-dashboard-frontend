'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import LoginForm from '@/components/LoginForm'
import AdminDashboard from '@/components/AdminDashboard'
import UserDashboard from '@/components/UserDashboard'
import HomeDashboard from '@/components/HomeDashboard'
import UserManagement from '@/components/UserManagement'
import AdminManagement from '@/components/AdminManagement'
import Sidebar from '@/components/Sidebar'

export default function Home() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [currentPage, setCurrentPage] = useState('dashboard')

  useEffect(() => {
    if (!loading && !user) {
      // User not logged in, show login form
    }
  }, [user, loading])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            User Management System
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Sign in to your account
          </p>
        </div>
        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <LoginForm />
          </div>
        </div>
      </div>
    )
  }

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <HomeDashboard />
      case 'users':
        return <UserManagement />
      case 'admins':
        return <AdminManagement />
      case 'wallets':
        return <UserDashboard /> // For now, show user dashboard for wallets
      case 'settings':
        return <UserDashboard /> // For now, show user dashboard for settings
      default:
        return <HomeDashboard />
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />
      
      <div className="flex-1 lg:ml-64">
        <main className="p-6">
          {renderCurrentPage()}
        </main>
      </div>
    </div>
  )
}
