'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { 
  Home, 
  Users, 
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
  Inbox,
  Database,
  Key
} from 'lucide-react'
import ThemeToggle from './ThemeToggle'
import { isAdminEmail } from '@/lib/admin-email'

function feedbackOrigin() {
  const fallback = process.env.NODE_ENV === 'production' ? 'https://play.anna-is.ai' : 'http://127.0.0.1:8005'
  try {
    const url = new URL(process.env.NEXT_PUBLIC_PYTHON_API_URL || fallback)
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin
  } catch {
    // Keep dashboard navigation usable if the configured player URL is invalid.
  }
  return fallback
}

const playerOrigin = feedbackOrigin()

export default function Sidebar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(true)
  const { user, logout } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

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
        id: 'feedback-inbox',
        label: 'Feedback Inbox',
        icon: Inbox,
        href: `${playerOrigin}/#feedback/inbox`,
        roles: ['admin', 'manager']
      },
      {
        id: 'feedback-database',
        label: 'Feedback Database',
        icon: Database,
        href: `${playerOrigin}/#feedback/database`,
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
        }
      )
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
      <button
        type="button"
        aria-label={mobileMenuOpen ? 'Close dashboard menu' : 'Open dashboard menu'}
        aria-controls="dashboard-sidebar"
        aria-expanded={mobileMenuOpen}
        onClick={() => setMobileMenuOpen(open => !open)}
        className={`fixed top-3 z-40 rounded-md bg-white p-2 text-gray-600 shadow dark:bg-gray-900 dark:text-gray-300 lg:hidden ${mobileMenuOpen ? 'left-52' : 'left-3'}`}
      >
        {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-gray-600 dark:bg-gray-900 bg-opacity-75 dark:bg-opacity-90 z-20 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div id="dashboard-sidebar" className={`
        fixed top-0 left-0 flex h-full w-64 flex-col overflow-y-auto bg-white dark:bg-gray-900 shadow-lg z-30 transition-transform duration-300
        ${mobileMenuOpen ? 'translate-x-0' : 'invisible -translate-x-full lg:visible lg:translate-x-0'}
      `}>
        {/* Header */}
        <div className="flex items-center justify-between gap-2 p-4 pr-14 lg:pr-4 border-b border-gray-200 dark:border-gray-700">
          <h1
            className="two-line-title min-w-0 flex-1 text-xl font-bold text-gray-900 dark:text-white"
            title="Soonami Dashboard"
          >
            Soonami Dashboard
          </h1>
          <ThemeToggle />
        </div>

        {/* User Info */}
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
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav aria-label="Dashboard" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          <ul className="space-y-2">
            {menuItems
              .filter((item) => item.roles.includes(user?.role || ''))
              .map((item) => {
                const Icon = item.icon
                const href = item.href ?? `/${item.id}`
                const NavLink = item.href ? 'a' : Link
                const isActive = pathname === href || (item.id === 'dashboard' && pathname === '/dashboard')
                
                return (
                  <li key={item.id}>
                    <NavLink
                      href={href}
                      aria-label={item.label}
                      className={`
                        w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
                        ${isActive 
                          ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300' 
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                        }
                      `}
                    >
                      <Icon className="mr-3 h-5 w-5 shrink-0" />
                      <span className="two-line-title min-w-0 flex-1" title={item.label}>
                        {item.label}
                      </span>
                    </NavLink>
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
            className="w-full flex items-center px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5 shrink-0" />
            <span className="two-line-title min-w-0 flex-1" title="Logout">Logout</span>
          </button>
        </div>
      </div>
    </>
  )
}
