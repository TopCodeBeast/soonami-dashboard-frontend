'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { 
  Users, 
  UserPlus, 
  LogIn, 
  TrendingUp,
  Calendar,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Coins,
  TrendingDown,
  Trophy,
  History
} from 'lucide-react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
  Filler,
} from 'chart.js'
import { Bar, Line } from 'react-chartjs-2'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
  Filler
)

interface ChartData {
  date: string
  count: number
}

interface GemSpender {
  userId: string
  totalSpent: number
  user: {
    id: string
    email: string
    name?: string
    gem: number
  }
}

interface GemTransaction {
  id: string
  userId: string
  change: number
  type: 'earn' | 'spend'
  reason?: string
  metadata?: string
  createdAt: string
  user?: {
    id: string
    email: string
    name?: string
  }
}

interface RecentActivity {
  type: 'user_registered' | 'user_login' | 'wallet_added' | 'gem_transaction'
  action: string
  user: {
    id: string
    email: string
    name?: string
  }
  timestamp: string
}

interface DashboardStats {
  totalUsers: number
  activeUsers: number
  newUsersToday: number
  loginsToday: number
  loginActivity: ChartData[]
  registrationActivity: ChartData[]
  topGemSpenders: GemSpender[]
  gemTransactions: GemTransaction[]
  recentActivities: RecentActivity[]
}

export default function HomeDashboard() {
  const [topSpendersPage, setTopSpendersPage] = useState(1)
  const [transactionsPage, setTransactionsPage] = useState(1)
  const [activitiesPage, setActivitiesPage] = useState(1)
  const itemsPerPage = 10
  const activitiesPerPage = 5
  const { user } = useAuth()
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    activeUsers: 0,
    newUsersToday: 0,
    loginsToday: 0,
    loginActivity: [],
    registrationActivity: [],
    topGemSpenders: [],
    gemTransactions: [],
    recentActivities: []
  })
  const [loading, setLoading] = useState(true)
  const [selectedPeriod, setSelectedPeriod] = useState<'7d' | '30d' | '90d'>('7d')

  useEffect(() => {
    fetchDashboardData()
  }, [selectedPeriod, user])

  // Reset pagination when data changes
  useEffect(() => {
    setTopSpendersPage(1)
    setTransactionsPage(1)
    setActivitiesPage(1)
  }, [stats.topGemSpenders.length, stats.gemTransactions.length, stats.recentActivities.length])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      
      // Fetch dashboard stats, top gem spenders, activities, and chart data (admin/manager only)
      let totalUsers = 0
      let activeUsers = 0
      let newUsersToday = 0
      let loginsToday = 0
      let topGemSpenders: GemSpender[] = []
      let gemTransactions: GemTransaction[] = []
      let recentActivities: RecentActivity[] = []
      let loginActivity: ChartData[] = []
      let registrationActivity: ChartData[] = []
      
      if (user && (user.role === 'admin' || user.role === 'manager')) {
        try {
          const daysMap: Record<'7d' | '30d' | '90d', number> = { '7d': 7, '30d': 30, '90d': 90 }
          const days = daysMap[selectedPeriod] || 7

          // Fetch dashboard stats
          const statsResponse = await api.get('/users/stats/dashboard')
          console.log('✅ Dashboard stats response:', statsResponse.data)
          
          if (statsResponse.data) {
            totalUsers = Number(statsResponse.data.totalUsers) || 0
            activeUsers = Number(statsResponse.data.activeUsers) || 0
            newUsersToday = Number(statsResponse.data.newUsersToday) || 0
            loginsToday = Number(statsResponse.data.loginsToday) || 0
          }

          // Fetch login activity
          const loginActivityResponse = await api.get(`/users/activities/login?days=${days}`)
          console.log('✅ Login activity response:', loginActivityResponse.data)
          
          if (Array.isArray(loginActivityResponse.data)) {
            loginActivity = loginActivityResponse.data.map((item: any) => ({
              date: item.date,
              count: Number(item.count) || 0
            }))
          } else if (loginActivityResponse.data && Array.isArray(loginActivityResponse.data.data)) {
            loginActivity = loginActivityResponse.data.data.map((item: any) => ({
              date: item.date,
              count: Number(item.count) || 0
            }))
          } else {
            loginActivity = generateMockChartData(selectedPeriod, 'login')
          }

          // Fetch registration activity
          const registrationActivityResponse = await api.get(`/users/activities/registration?days=${days}`)
          console.log('✅ Registration activity response:', registrationActivityResponse.data)
          
          if (Array.isArray(registrationActivityResponse.data)) {
            registrationActivity = registrationActivityResponse.data.map((item: any) => ({
              date: item.date,
              count: Number(item.count) || 0
            }))
          } else if (registrationActivityResponse.data && Array.isArray(registrationActivityResponse.data.data)) {
            registrationActivity = registrationActivityResponse.data.data.map((item: any) => ({
              date: item.date,
              count: Number(item.count) || 0
            }))
          } else {
            registrationActivity = generateMockChartData(selectedPeriod, 'registration')
          }

          // Fetch top gem spenders
          const spendersResponse = await api.get('/users/leaderboard/gems/spenders?limit=10')
          console.log('✅ Top gem spenders response:', spendersResponse.data)
          
          // Handle response - check if it's an array or has data property
          if (Array.isArray(spendersResponse.data)) {
            topGemSpenders = spendersResponse.data
          } else if (spendersResponse.data && Array.isArray(spendersResponse.data.data)) {
            topGemSpenders = spendersResponse.data.data
          } else {
            topGemSpenders = []
          }
          
          // Fetch recent gem transactions
          const transactionsResponse = await api.get('/users/gems/history?limit=20')
          console.log('✅ Gem transactions response:', transactionsResponse.data)
          
          // Handle response - check if it's an array or has data property
          let rawTransactions = []
          if (Array.isArray(transactionsResponse.data)) {
            rawTransactions = transactionsResponse.data
          } else if (transactionsResponse.data && Array.isArray(transactionsResponse.data.data)) {
            rawTransactions = transactionsResponse.data.data
          } else {
            rawTransactions = []
          }
          
          // Normalize transaction type (backend uses 'SPEND'/'EARN', frontend uses 'spend'/'earn')
          gemTransactions = rawTransactions.map((tx: any) => ({
            ...tx,
            type: tx.type?.toLowerCase() || (tx.change >= 0 ? 'earn' : 'spend'),
            change: Number(tx.change) || 0,
          }))

          // Fetch recent activities
          const activitiesResponse = await api.get('/users/activities/recent?limit=20')
          console.log('✅ Recent activities response:', activitiesResponse.data)
          
          if (Array.isArray(activitiesResponse.data)) {
            recentActivities = activitiesResponse.data
          } else if (activitiesResponse.data && Array.isArray(activitiesResponse.data.data)) {
            recentActivities = activitiesResponse.data.data
          } else {
            recentActivities = []
          }
        } catch (error: any) {
          console.error('❌ Error fetching dashboard data:', error)
          console.error('Error details:', {
            message: error.message,
            status: error.response?.status,
            data: error.response?.data
          })
          
          // Show error toast only if it's not a 401 (unauthorized)
          if (error.response?.status !== 401) {
            toast.error('Failed to fetch dashboard data: ' + (error.response?.data?.message || error.message))
          }
          
          // Set empty arrays on error, fallback to mock data for charts
          topGemSpenders = []
          gemTransactions = []
          recentActivities = []
          loginActivity = generateMockChartData(selectedPeriod, 'login')
          registrationActivity = generateMockChartData(selectedPeriod, 'registration')
          // Stats will remain 0 on error
        }
      } else {
        // For non-admin users, use mock data for charts
        loginActivity = generateMockChartData(selectedPeriod, 'login')
        registrationActivity = generateMockChartData(selectedPeriod, 'registration')
        // Stats will remain 0 for non-admin users
      }
      
      // Combine all stats data
      const mockData: DashboardStats = {
        totalUsers,
        activeUsers,
        newUsersToday,
        loginsToday,
        loginActivity,
        registrationActivity,
        topGemSpenders,
        gemTransactions,
        recentActivities
      }
      setStats(mockData)
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error)
      toast.error('Failed to fetch dashboard data: ' + (error.message || 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  const generateMockChartData = (period: string, type: 'login' | 'registration'): ChartData[] => {
    const days = period === '7d' ? 7 : period === '30d' ? 30 : 90
    const data: ChartData[] = []
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      
      // Generate realistic mock data with trends
      let baseCount
      if (type === 'login') {
        baseCount = Math.floor(Math.random() * 150) + 80
        // Add some trending behavior
        if (i < days * 0.3) baseCount += 20 // Recent days higher
      } else {
        baseCount = Math.floor(Math.random() * 30) + 10
        // Registration tends to be higher on weekdays
        if (date.getDay() >= 1 && date.getDay() <= 5) baseCount += 15
      }
      
      const weekendMultiplier = date.getDay() === 0 || date.getDay() === 6 ? 0.6 : 1
      
      data.push({
        date: date.toISOString().split('T')[0],
        count: Math.floor(baseCount * weekendMultiplier)
      })
    }
    
    return data
  }

  const getChartData = (data: ChartData[], label: string, color: string) => {
    return {
      labels: data.map(d => formatDate(d.date)),
      datasets: [
        {
          label: label,
          data: data.map(d => d.count),
          backgroundColor: color + '20',
          borderColor: color,
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: color,
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
        },
      ],
    }
  }

  const getChartOptions = (title: string) => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#fff',
        bodyColor: '#fff',
        borderColor: '#e5e7eb',
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: false,
        callbacks: {
          title: (context: any) => {
            return context[0].label
          },
          label: (context: any) => {
            return `${title}: ${context.parsed.y}`
          }
        }
      }
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: '#6b7280',
          font: {
            size: 12,
          }
        }
      },
      y: {
        grid: {
          color: '#f3f4f6',
          drawBorder: false,
        },
        ticks: {
          color: '#6b7280',
          font: {
            size: 12,
          },
          callback: function(value: any) {
            return value
          }
        }
      }
    },
    elements: {
      bar: {
        borderRadius: 4,
      }
    }
  })

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const getTimeAgo = (date: Date) => {
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
    
    if (diffInSeconds < 60) {
      return 'Just now'
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60)
      return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600)
      return `${hours} hour${hours !== 1 ? 's' : ''} ago`
    } else if (diffInSeconds < 604800) {
      const days = Math.floor(diffInSeconds / 86400)
      return `${days} day${days !== 1 ? 's' : ''} ago`
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }
  }

  const getMaxValue = (data: ChartData[]) => {
    return Math.max(...data.map(d => d.count))
  }

  const StatCard = ({ title, value, icon: Icon, color, change, trend }: {
    title: string
    value: number
    icon: any
    color: string
    change?: string
    trend?: 'up' | 'down'
  }) => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className={`p-3 rounded-xl ${color} shadow-sm`}>
            <Icon className="h-6 w-6 text-white" />
          </div>
          <div className="ml-4 min-w-0">
            <p className="two-line-title text-sm font-medium text-gray-600" title={title}>{title}</p>
            <p className="text-2xl font-bold text-gray-900">{value.toLocaleString()}</p>
            {change && (
              <div className="flex items-center mt-1">
                {trend === 'up' ? (
                  <ArrowUpRight className="h-4 w-4 text-green-500 mr-1" />
                ) : trend === 'down' ? (
                  <ArrowDownRight className="h-4 w-4 text-red-500 mr-1" />
                ) : null}
                <p className={`text-sm ${trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-gray-600'}`}>
                  {change}
                </p>
              </div>
            )}
          </div>
        </div>
        <div className="text-right">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
            trend === 'up' ? 'bg-green-50' : trend === 'down' ? 'bg-red-50' : 'bg-gray-50'
          }`}>
            <TrendingUp className={`h-6 w-6 ${
              trend === 'up' ? 'text-green-500' : trend === 'down' ? 'text-red-500' : 'text-gray-400'
            }`} />
          </div>
        </div>
      </div>
    </div>
  )

  const ChartCard = ({ title, data, color, chartType = 'line' }: {
    title: string
    data: ChartData[]
    color: string
    chartType?: 'line' | 'bar'
  }) => {
    const chartData = getChartData(data, title, color)
    const chartOptions = getChartOptions(title)
    
    return (
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="min-w-0">
            <h3 className="two-line-title text-lg font-semibold text-gray-900" title={title}>{title}</h3>
            <p className="text-sm text-gray-500">Last {selectedPeriod === '7d' ? '7 days' : selectedPeriod === '30d' ? '30 days' : '90 days'}</p>
          </div>
          <div className="flex flex-shrink-0 space-x-1 bg-gray-100 rounded-lg p-1">
            {(['7d', '30d', '90d'] as const).map((period) => (
              <button
                key={period}
                onClick={() => setSelectedPeriod(period)}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  selectedPeriod === period
                    ? 'bg-white text-primary-700 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {period}
              </button>
            ))}
          </div>
        </div>
        
        <div className="h-80">
          {chartType === 'line' ? (
            <Line data={chartData} options={chartOptions} />
          ) : (
            <Bar data={chartData} options={chartOptions} />
          )}
        </div>
        
        <div className="mt-4 flex items-center justify-between text-sm">
          <div className="flex items-center space-x-4">
            <div className="flex items-center">
              <div className={`w-3 h-3 rounded-full ${color.replace('bg-', 'bg-')} mr-2`}></div>
              <span className="text-gray-600">Average: {Math.round(data.reduce((sum, d) => sum + d.count, 0) / data.length)}</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 rounded-full bg-gray-300 mr-2"></div>
              <span className="text-gray-600">Peak: {Math.max(...data.map(d => d.count))}</span>
            </div>
          </div>
          <div className="text-gray-500">
            Total: {data.reduce((sum, d) => sum + d.count, 0).toLocaleString()}
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Welcome back! Here's what's happening with your users.</p>
        </div>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <Calendar className="h-4 w-4" />
          <span>Last updated: {new Date().toLocaleString()}</span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Users"
          value={stats.totalUsers}
          icon={Users}
          color="bg-gradient-to-r from-blue-500 to-blue-600"
        />
        <StatCard
          title="Active Users"
          value={stats.activeUsers}
          icon={Activity}
          color="bg-gradient-to-r from-green-500 to-green-600"
        />
        <StatCard
          title="New Users Today"
          value={stats.newUsersToday}
          icon={UserPlus}
          color="bg-gradient-to-r from-purple-500 to-purple-600"
        />
        <StatCard
          title="Logins Today"
          value={stats.loginsToday}
          icon={LogIn}
          color="bg-gradient-to-r from-orange-500 to-orange-600"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="User Login Activity"
          data={stats.loginActivity}
          color="#3b82f6"
          chartType="line"
        />
        <ChartCard
          title="User Registration Activity"
          data={stats.registrationActivity}
          color="#10b981"
          chartType="bar"
        />
      </div>

      {/* Top Gem Spenders & Transaction History */}
      {(user?.role === 'admin' || user?.role === 'manager') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Gem Spenders */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Trophy className="h-5 w-5 text-yellow-500" />
                  <h3 className="text-lg font-medium text-gray-900">Top Gem Spenders</h3>
                </div>
                {stats.topGemSpenders.length > itemsPerPage && (
                  <span className="text-sm text-gray-500">
                    Page {topSpendersPage} of {Math.ceil(stats.topGemSpenders.length / itemsPerPage)}
                  </span>
                )}
              </div>
            </div>
            <div className="p-6">
              {stats.topGemSpenders.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Coins className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No gem spending data yet</p>
                </div>
              ) : (
                <>
                  <div className="space-y-4">
                    {stats.topGemSpenders
                      .slice((topSpendersPage - 1) * itemsPerPage, topSpendersPage * itemsPerPage)
                      .map((spender, index) => {
                        const globalIndex = (topSpendersPage - 1) * itemsPerPage + index
                        return (
                          <div key={spender.userId} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg">
                            <div className="flex items-center space-x-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm ${
                                globalIndex === 0 ? 'bg-yellow-100 text-yellow-700' :
                                globalIndex === 1 ? 'bg-gray-100 text-gray-700' :
                                globalIndex === 2 ? 'bg-orange-100 text-orange-700' :
                                'bg-blue-100 text-blue-700'
                              }`}>
                                #{globalIndex + 1}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-900">
                                  {spender.user.name || spender.user.email}
                                </p>
                                <p className="text-xs text-gray-500">{spender.user.email}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-semibold text-red-600">{spender.totalSpent.toLocaleString()} gems</p>
                              <p className="text-xs text-gray-500">Balance: {spender.user.gem}</p>
                            </div>
                          </div>
                        )
                      })}
                  </div>
                  {stats.topGemSpenders.length > itemsPerPage && (
                    <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4">
                      <button
                        onClick={() => setTopSpendersPage(prev => Math.max(1, prev - 1))}
                        disabled={topSpendersPage === 1}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Previous
                      </button>
                      <span className="text-sm text-gray-700">
                        Showing {(topSpendersPage - 1) * itemsPerPage + 1} to {Math.min(topSpendersPage * itemsPerPage, stats.topGemSpenders.length)} of {stats.topGemSpenders.length}
                      </span>
                      <button
                        onClick={() => setTopSpendersPage(prev => Math.min(Math.ceil(stats.topGemSpenders.length / itemsPerPage), prev + 1))}
                        disabled={topSpendersPage >= Math.ceil(stats.topGemSpenders.length / itemsPerPage)}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Gem Transaction History */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <History className="h-5 w-5 text-blue-500" />
                  <h3 className="text-lg font-medium text-gray-900">Recent Gem Transactions</h3>
                </div>
                {stats.gemTransactions.length > itemsPerPage && (
                  <span className="text-sm text-gray-500">
                    Page {transactionsPage} of {Math.ceil(stats.gemTransactions.length / itemsPerPage)}
                  </span>
                )}
              </div>
            </div>
            <div className="p-6">
              {stats.gemTransactions.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Coins className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No gem transactions yet</p>
                </div>
              ) : (
                <>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {stats.gemTransactions
                      .slice((transactionsPage - 1) * itemsPerPage, transactionsPage * itemsPerPage)
                      .map((transaction) => (
                        <div key={transaction.id} className="flex items-start justify-between p-3 hover:bg-gray-50 rounded-lg border border-gray-100">
                          <div className="flex items-start space-x-3 flex-1">
                            <div className={`mt-1 w-8 h-8 rounded-full flex items-center justify-center ${
                              transaction.type === 'earn' 
                                ? 'bg-green-100 text-green-600' 
                                : 'bg-red-100 text-red-600'
                            }`}>
                              {transaction.type === 'earn' ? (
                                <ArrowUpRight className="h-4 w-4" />
                              ) : (
                                <ArrowDownRight className="h-4 w-4" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2">
                                <p className={`text-sm font-semibold ${
                                  transaction.type === 'earn' ? 'text-green-600' : 'text-red-600'
                                }`}>
                                  {transaction.type === 'earn' ? '+' : '-'}{Math.abs(transaction.change)} gems
                                </p>
                                <span className={`text-xs px-2 py-0.5 rounded-full ${
                                  transaction.type === 'earn'
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-red-100 text-red-700'
                                }`}>
                                  {transaction.type === 'earn' ? 'Earned' : 'Spent'}
                                </span>
                              </div>
                              {transaction.reason && (
                                <p className="text-xs text-gray-600 mt-1">{transaction.reason}</p>
                              )}
                              {transaction.user && (
                                <p className="text-xs text-gray-500 mt-1">
                                  {transaction.user.name || transaction.user.email}
                                </p>
                              )}
                              <p className="text-xs text-gray-400 mt-1">
                                {new Date(transaction.createdAt).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                  {stats.gemTransactions.length > itemsPerPage && (
                    <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4">
                      <button
                        onClick={() => setTransactionsPage(prev => Math.max(1, prev - 1))}
                        disabled={transactionsPage === 1}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Previous
                      </button>
                      <span className="text-sm text-gray-700">
                        Showing {(transactionsPage - 1) * itemsPerPage + 1} to {Math.min(transactionsPage * itemsPerPage, stats.gemTransactions.length)} of {stats.gemTransactions.length}
                      </span>
                      <button
                        onClick={() => setTransactionsPage(prev => Math.min(Math.ceil(stats.gemTransactions.length / itemsPerPage), prev + 1))}
                        disabled={transactionsPage >= Math.ceil(stats.gemTransactions.length / itemsPerPage)}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
            {stats.recentActivities.length > activitiesPerPage && (
              <span className="text-sm text-gray-500">
                Page {activitiesPage} of {Math.ceil(stats.recentActivities.length / activitiesPerPage)}
              </span>
            )}
          </div>
        </div>
        <div className="p-6">
          {stats.recentActivities.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Activity className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No recent activity</p>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {stats.recentActivities
                  .slice((activitiesPage - 1) * activitiesPerPage, activitiesPage * activitiesPerPage)
                  .map((activity, index) => {
                    const timeAgo = getTimeAgo(new Date(activity.timestamp))
                    return (
                      <div key={`${activity.type}-${activity.user.id}-${index}`} className="flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg">
                        <div className={`w-2 h-2 rounded-full ${
                          activity.type === 'user_registered' ? 'bg-green-500' :
                          activity.type === 'user_login' ? 'bg-blue-500' :
                          activity.type === 'wallet_added' ? 'bg-purple-500' :
                          'bg-orange-500'
                        }`}></div>
                        <div className="flex-1">
                          <p className="text-sm text-gray-900">{activity.action}</p>
                          <p className="text-xs text-gray-500">{activity.user.name || activity.user.email}</p>
                        </div>
                        <span className="text-xs text-gray-400">{timeAgo}</span>
                      </div>
                    )
                  })}
              </div>
              {stats.recentActivities.length > activitiesPerPage && (
                <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4">
                  <button
                    onClick={() => setActivitiesPage(prev => Math.max(1, prev - 1))}
                    disabled={activitiesPage === 1}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-gray-700">
                    Showing {(activitiesPage - 1) * activitiesPerPage + 1} to {Math.min(activitiesPage * activitiesPerPage, stats.recentActivities.length)} of {stats.recentActivities.length}
                  </span>
                  <button
                    onClick={() => setActivitiesPage(prev => Math.min(Math.ceil(stats.recentActivities.length / activitiesPerPage), prev + 1))}
                    disabled={activitiesPage >= Math.ceil(stats.recentActivities.length / activitiesPerPage)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
