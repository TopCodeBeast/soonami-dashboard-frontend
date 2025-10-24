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
  RefreshCw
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
  LineElement
)

interface ChartData {
  date: string
  count: number
}

interface DashboardStats {
  totalUsers: number
  activeUsers: number
  newUsersToday: number
  loginsToday: number
  loginActivity: ChartData[]
  registrationActivity: ChartData[]
}

interface RecentActivity {
  id: string
  action: string
  user: string
  timestamp: string
  type: 'login' | 'registration' | 'wallet' | 'profile'
}

export default function HomeDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    activeUsers: 0,
    newUsersToday: 0,
    loginsToday: 0,
    loginActivity: [],
    registrationActivity: []
  })
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPeriod, setSelectedPeriod] = useState<'7d' | '30d' | '90d'>('7d')

  useEffect(() => {
    fetchDashboardData()
  }, [selectedPeriod])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      
      // Fetch dashboard statistics
      const [statsResponse, loginActivityResponse, registrationActivityResponse, activitiesResponse] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get(`/dashboard/login-activity?period=${selectedPeriod}`),
        api.get(`/dashboard/registration-activity?period=${selectedPeriod}`),
        api.get('/dashboard/recent-activities?limit=5')
      ])
      
      setStats({
        totalUsers: statsResponse.data.totalUsers || 0,
        activeUsers: statsResponse.data.activeUsers || 0,
        newUsersToday: statsResponse.data.newUsersToday || 0,
        loginsToday: statsResponse.data.loginsToday || 0,
        loginActivity: loginActivityResponse.data || [],
        registrationActivity: registrationActivityResponse.data || []
      })
      
      setRecentActivities(activitiesResponse.data || [])
      
    } catch (error: any) {
      console.error('Failed to fetch dashboard data:', error)
      toast.error('Failed to load dashboard data')
      
      // Fallback to empty data on error
      setStats({
        totalUsers: 0,
        activeUsers: 0,
        newUsersToday: 0,
        loginsToday: 0,
        loginActivity: [],
        registrationActivity: []
      })
      setRecentActivities([])
    } finally {
      setLoading(false)
    }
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
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">{title}</p>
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
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            <p className="text-sm text-gray-500">Last {selectedPeriod === '7d' ? '7 days' : selectedPeriod === '30d' ? '30 days' : '90 days'}</p>
          </div>
          <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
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
          {data.length > 0 ? (
            chartType === 'line' ? (
              <Line data={chartData} options={chartOptions} />
            ) : (
              <Bar data={chartData} options={chartOptions} />
            )
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              <div className="text-center">
                <p className="text-lg font-medium">No data available</p>
                <p className="text-sm">Try selecting a different time period</p>
              </div>
            </div>
          )}
        </div>
        
        {data.length > 0 && (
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
        )}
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
        <div className="flex items-center space-x-4">
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <Calendar className="h-4 w-4" />
            <span>Last updated: {new Date().toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Users"
          value={stats.totalUsers}
          icon={Users}
          color="bg-gradient-to-r from-blue-500 to-blue-600"
          change="+12% from last month"
          trend="up"
        />
        <StatCard
          title="Active Users"
          value={stats.activeUsers}
          icon={Activity}
          color="bg-gradient-to-r from-green-500 to-green-600"
          change="+8% from last month"
          trend="up"
        />
        <StatCard
          title="New Users Today"
          value={stats.newUsersToday}
          icon={UserPlus}
          color="bg-gradient-to-r from-purple-500 to-purple-600"
          change="+23% from yesterday"
          trend="up"
        />
        <StatCard
          title="Logins Today"
          value={stats.loginsToday}
          icon={LogIn}
          color="bg-gradient-to-r from-orange-500 to-orange-600"
          change="+15% from yesterday"
          trend="up"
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

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {recentActivities.length > 0 ? (
              recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg">
                  <div className={`w-2 h-2 rounded-full ${
                    activity.type === 'login' ? 'bg-blue-500' :
                    activity.type === 'registration' ? 'bg-green-500' :
                    activity.type === 'wallet' ? 'bg-purple-500' :
                    'bg-orange-500'
                  }`}></div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-900">{activity.action}</p>
                    <p className="text-xs text-gray-500">{activity.user}</p>
                  </div>
                  <span className="text-xs text-gray-400">
                    {new Date(activity.timestamp).toLocaleString()}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>No recent activity</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
