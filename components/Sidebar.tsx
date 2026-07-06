'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { 
  Home, 
  Users, 
  BarChart3, 
  Settings, 
  LogOut, 
  Menu, 
  X,
  Wallet,
  Shield,
  UserCheck,
  History,
  CreditCard,
  Calendar,
  MessageSquare,
  Key
} from 'lucide-react'
import ThemeToggle from './ThemeToggle'
import { isAdminEmail } from '@/lib/admin-email'

export default function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const { user, logout } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  const socketUrl = user?.socketPort
    ? `${typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss' : 'ws'}://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:${user.socketPort}`
    : 'Not assigned'

  const pixelStreamUrl = user?.pixelStreamUrl || 'Not assigned'

  // Role-based menu items
  const getMenuItems = () => {
    const baseItems = [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: Home,
        roles: ['admin', 'manager']
      },
      {
        id: 'wallets',
        label: 'Stamps',
        icon: Calendar,
        roles: ['admin', 'manager']
      },
      {
        id: 'wallet-management',
        label: 'Wallets',
        icon: Wallet,
        roles: ['admin', 'manager']
      },
      {
        id: 'transactions',
        label: 'Gem Transactions',
        icon: History,
        roles: ['admin', 'manager']
      },
      {
        id: 'analytics-chat',
        label: 'Analytics Chat',
        icon: MessageSquare,
        roles: ['admin', 'manager', 'user']
      }
    ]

    // Admin-specific items (can manage users only)
    if (user?.role === 'admin') {
      baseItems.push(
        {
          id: 'users',
          label: 'User Management',
          icon: Users,
          roles: ['admin']
        },
        {
          id: 'admins',
          label: 'Admin Management',
          icon: Shield,
          roles: ['admin']
        }
      )
    }

    // Manager-specific items (can manage users, admins, and managers)
    if (user?.role === 'manager') {
      baseItems.push(
        {
          id: 'users',
          label: 'User Management',
          icon: Users,
          roles: ['manager']
        },
        {
          id: 'admins',
          label: 'Admin Management',
          icon: Shield,
          roles: ['manager']
        },
        {
          id: 'managers',
          label: 'Manager Management',
          icon: UserCheck,
          roles: ['manager']
        },
        {
          id: 'user_tokens',
          label: 'User Tokens',
          icon: Key,
          roles: ['manager']
        },
        {
          id: 'stream-instances',
          label: 'Stream Instances',
          icon: BarChart3,
          roles: ['manager']
        }
      )
    }

    if (user?.role === 'admin') {
      baseItems.push({
        id: 'stream-instances',
        label: 'Stream Instances',
        icon: BarChart3,
        roles: ['admin']
      })
    }

    // Stripe Cards (Admin email only)
    if (isAdminEmail(user?.email)) {
      baseItems.push(
        {
          id: 'stripe-cards',
          label: 'Stripe Cards',
          icon: CreditCard,
          roles: ['admin', 'manager'] // Access based on email, not role
        }
      )
    }

    // Settings always at the end
    baseItems.push({
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      roles: ['admin', 'manager']
    })

    return baseItems
  }

  const menuItems = getMenuItems()

  return (
    <>
      {/* Mobile overlay */}
      {!isCollapsed && (
        <div 
          className="fixed inset-0 bg-gray-600 dark:bg-gray-900 bg-opacity-75 dark:bg-opacity-90 z-20 lg:hidden"
          onClick={() => setIsCollapsed(true)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed top-0 left-0 h-full bg-white dark:bg-gray-900 shadow-lg z-30 transition-all duration-300
        ${isCollapsed ? 'w-16' : 'w-64'}
        lg:translate-x-0 ${isCollapsed ? '-translate-x-full lg:translate-x-0' : 'translate-x-0'}
      `}>
        {/* Header */}
        <div className="flex items-center justify-between gap-2 p-4 border-b border-gray-200 dark:border-gray-700">
          {!isCollapsed && (
            <h1
              className="two-line-title min-w-0 flex-1 text-xl font-bold text-gray-900 dark:text-white"
              title="Soonami Dashboard"
            >
              Soonami Dashboard
            </h1>
          )}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300 lg:hidden"
            >
              {isCollapsed ? <Menu className="h-5 w-5" /> : <X className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* User Info */}
        {!isCollapsed && (
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
                <span className="text-primary-600 dark:text-primary-300 font-medium text-sm">
                  {user?.email?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {user?.name || user?.email || 'Unknown User'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {user?.email}
                </p>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200">
                    {user?.role}
                  </span>
                  {user?.stampsCollected !== undefined && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200">
                      {user.stampsCollected}/7 Stamps
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-2 break-all">
                  <span className="font-medium">Socket URL:</span> {socketUrl}
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 break-all">
                  <span className="font-medium">Pixel Stream URL:</span> {pixelStreamUrl}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {menuItems
              .filter((item) => item.roles.includes(user?.role || ''))
              .map((item) => {
                const Icon = item.icon
                const href = `/${item.id}`
                const isActive = pathname === href || (item.id === 'dashboard' && pathname === '/dashboard')
                
                return (
                  <li key={item.id}>
                    <Link
                      href={href}
                      className={`
                        w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
                        ${isActive 
                          ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300' 
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                        }
                        ${isCollapsed ? 'justify-center' : 'justify-start'}
                      `}
                      title={isCollapsed ? item.label : undefined}
                    >
                      <Icon className={`h-5 w-5 shrink-0 ${isCollapsed ? '' : 'mr-3'}`} />
                      {!isCollapsed && (
                        <span className="two-line-title min-w-0 flex-1" title={item.label}>
                          {item.label}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
          </ul>
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={() => {
              logout()
              router.push('/')
            }}
            className={`
              w-full flex items-center px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white transition-colors
              ${isCollapsed ? 'justify-center' : 'justify-start'}
            `}
            title={isCollapsed ? 'Logout' : undefined}
          >
            <LogOut className={`h-5 w-5 shrink-0 ${isCollapsed ? '' : 'mr-3'}`} />
            {!isCollapsed && (
              <span className="two-line-title min-w-0 flex-1" title="Logout">
                Logout
              </span>
            )}
          </button>
        </div>
      </div>
    </>
  )
}
