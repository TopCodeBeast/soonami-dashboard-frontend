'use client'

import { useState, useRef, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'
import { Send, Bot, User, BarChart3, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import AnalyticsResponseFormatter from './AnalyticsResponseFormatter'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  isAnalytics?: boolean
  analyticsData?: any
}

export default function AnalyticsChat() {
  const { user } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const isAnalyticsQuery = (text: string): boolean => {
    const analyticsKeywords = [
      'analytics', 'play time', 'pixel stream', 'login', 'fps', 'ping',
      'command', 'purchase', 'bought', 'death', 'deaths', 'statistics',
      'stats', 'my play time', 'my purchases', 'my logins', 'most bought',
      'least bought', 'average', 'top', 'overall'
    ]
    const lowerText = text.toLowerCase()
    return analyticsKeywords.some(keyword => lowerText.includes(keyword))
  }

  const formatAnalyticsResponse = (data: any): string => {
    if (!data || !data.success) {
      return data?.message || data?.error || 'Failed to retrieve analytics data.'
    }

    const analyticsData = data.data || data
    const type = analyticsData.type

    // Format based on analytics type
    switch (type) {
      case 'user_play_time':
        return `**Your Play Time Statistics:**\n\n` +
          `Total Play Time: ${analyticsData.total_play_time_formatted || '0m'}\n` +
          `Average per Episode: ${analyticsData.average_play_time_formatted || '0m'}\n` +
          `Total Sessions: ${analyticsData.total_sessions || 0}\n` +
          `Completed Sessions: ${analyticsData.completed_sessions || 0}`

      case 'overall_average_play_time':
        return `**Overall Average Play Time:**\n\n` +
          `Average: ${analyticsData.average_play_time_formatted || '0m'} per episode\n` +
          `Based on ${analyticsData.total_episodes || 0} completed episodes`

      case 'user_pixel_stream':
        return `**Your Pixel Stream Time:**\n\n` +
          `Total Stream Time: ${analyticsData.total_stream_time_formatted || '0m'}\n` +
          `Average Session: ${analyticsData.average_session_time_formatted || '0m'}\n` +
          `Total Sessions: ${analyticsData.total_sessions || 0}`

      case 'overall_pixel_stream':
        return `**Overall Pixel Stream Statistics:**\n\n` +
          `Total Stream Time: ${analyticsData.total_stream_time_formatted || '0m'}\n` +
          `Average Session: ${analyticsData.average_session_time_formatted || '0m'}\n` +
          `Total Sessions: ${analyticsData.total_sessions || 0}`

      case 'user_login_analytics':
        return `**Your Login Statistics:**\n\n` +
          `Total Logins: ${analyticsData.total_logins || 0}\n` +
          `Average Daily: ${analyticsData.average_daily_logins?.toFixed(2) || 0}\n` +
          `Active Days: ${analyticsData.unique_days || 0}`

      case 'overall_login_analytics':
        return `**Overall Login Statistics (30 days):**\n\n` +
          `Total Logins: ${analyticsData.total_logins_30_days || 0}\n` +
          `Average Daily: ${analyticsData.average_daily_logins?.toFixed(2) || 0}\n` +
          `Average Daily Users: ${analyticsData.average_daily_users?.toFixed(2) || 0}`

      case 'connection_analytics':
        return `**Connection Statistics:**\n\n` +
          `Active Connections: ${analyticsData.active_connections || 0}\n` +
          `Estimated Ping: ${analyticsData.ping?.average_ms || 0}ms (min: ${analyticsData.ping?.min_ms || 0}ms, max: ${analyticsData.ping?.max_ms || 0}ms)`

      case 'command_analytics':
        return `**Most Used Command:**\n\n` +
          `Command: ${analyticsData.most_used_command?.command || 'N/A'}\n` +
          `Usage Count: ${analyticsData.most_used_command?.usage_count || 0}\n` +
          `Total Commands: ${analyticsData.total_commands || 0}\n` +
          `Unique Commands: ${analyticsData.unique_commands || 0}`

      case 'user_command_analytics':
        return `**Your Command Usage:**\n\n` +
          `Most Used: ${analyticsData.most_used_command?.command || 'N/A'}\n` +
          `Usage Count: ${analyticsData.most_used_command?.usage_count || 0}\n` +
          `Total Commands: ${analyticsData.total_commands || 0}\n` +
          `Unique Commands: ${analyticsData.unique_commands || 0}`

      case 'most_bought_item':
        return `**Most Bought Item:**\n\n` +
          `Item: ${analyticsData.item_name || 'N/A'}\n` +
          `Item ID: ${analyticsData.item_id || 'N/A'}\n` +
          `Purchase Count: ${analyticsData.purchase_count || 0}\n` +
          `Total Gems Spent: ${analyticsData.total_gems_spent || 0}`

      case 'least_bought_item':
        return `**Least Bought Item:**\n\n` +
          `Item: ${analyticsData.item_name || 'N/A'}\n` +
          `Item ID: ${analyticsData.item_id || 'N/A'}\n` +
          `Purchase Count: ${analyticsData.purchase_count || 0}\n` +
          `Total Gems Spent: ${analyticsData.total_gems_spent || 0}`

      case 'user_purchase_analytics':
        return `**Your Purchase Statistics:**\n\n` +
          `Total Items Purchased: ${analyticsData.total_items_purchased || 0}\n` +
          `Total Gems Spent: ${analyticsData.total_gems_spent || 0}\n` +
          `Average per Purchase: ${analyticsData.average_per_purchase?.toFixed(2) || 0} gems`

      case 'death_analytics':
        return `**Death Statistics:**\n\n` +
          `Total Deaths: ${analyticsData.total_deaths || 0}\n` +
          `Death Locations: ${analyticsData.all_death_locations?.length || 0} unique locations\n\n` +
          `Top Death Locations:\n` +
          (analyticsData.top_death_locations?.slice(0, 5).map((loc: any, idx: number) => 
            `${idx + 1}. ${loc.location}: ${loc.count} deaths`
          ).join('\n') || 'No data')

      case 'user_death_analytics':
        return `**Your Death Statistics:**\n\n` +
          `Total Deaths: ${analyticsData.total_deaths || 0}\n` +
          (analyticsData.last_death_location ? `Last Death Location: ${analyticsData.last_death_location}\n` : '') +
          (analyticsData.last_death ? `Last Death: ${analyticsData.last_death}` : '')

      case 'gem_spender_analytics':
        const spenders = analyticsData.top_spenders || []
        return `**Top Gem Spenders:**\n\n` +
          spenders.slice(0, 10).map((s: any, idx: number) => {
            const userData = s.user || {}
            const email = userData.email || s.email || 'Unknown'
            const name = userData.name || s.name || ''
            const display = name ? `${name} (${email})` : email
            return `${idx + 1}. ${display} - ${s.totalSpent || 0} gems`
          }).join('\n')

      default:
        return JSON.stringify(analyticsData, null, 2)
    }
  }

  const handleSend = async () => {
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      // Check if it's an analytics query
      if (isAnalyticsQuery(userMessage.content)) {
        // Remove @Analytics prefix if present
        let query = userMessage.content
        if (query.toLowerCase().startsWith('@analytics')) {
          query = query.substring(10).trim()
        }

        // Call NestJS backend analytics proxy endpoint
        // The NestJS backend will forward the request to Python backend with proper authentication
        const response = await api.post('/analytics/query', {
          message: query,
          user_id: user?.id
        })

        // Response is already JSON from api.post
        const data = response.data

        // Extract message from response (Python backend returns { message: "...", sender: "Analytics" })
        const responseText = data.message || data.content || 'No response received'
        
        // Keep the original HTML content for the formatter to parse
        // The formatter will handle both HTML and plain text
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: responseText, // Keep original HTML/text for formatter
          timestamp: new Date(),
          isAnalytics: true,
          analyticsData: data // Pass full data so formatter can use structured data
        }

        setMessages(prev => [...prev, assistantMessage])
      } else {
        // Regular chat - you can integrate with your AI chat service here
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: 'I can help you with analytics queries. Try asking about play time, purchases, logins, or other statistics using @Analytics or mentioning analytics keywords.',
          timestamp: new Date()
        }
        setMessages(prev => [...prev, assistantMessage])
      }
    } catch (error: any) {
      console.error('Chat error:', error)
      const errorMsg = error.message || error.response?.data?.message || 'Failed to process query'
      toast.error(errorMsg)
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `❌ Error: ${errorMsg}\n\nPlease ensure:\n- You are logged in\n- You have the correct permissions (admin/manager for global queries)\n- The Python backend is running`,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-blue-500 to-purple-600 text-white">
        <BarChart3 className="w-6 h-6" />
        <div>
          <h3 className="font-semibold text-lg">Analytics Chat</h3>
          <p className="text-sm text-blue-100">Ask about your statistics and game analytics</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50 dark:bg-gray-900/30">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 dark:text-gray-400 py-8">
            <Bot className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-sm">Start a conversation about analytics</p>
            <div className="mt-4 text-xs space-y-2">
              <p className="font-semibold">Try asking:</p>
              <ul className="list-disc list-inside space-y-1 text-left max-w-md mx-auto">
                <li>“What’s my play time?”</li>
                <li>“How many times have I logged in?”</li>
                <li>“Show me my purchases”</li>
                <li>“What’s the most bought item?” (admin)</li>
              </ul>
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {message.role === 'assistant' && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
                <Bot className="w-5 h-5 text-white" />
              </div>
            )}
            
            <div
              className={`max-w-[85%] ${
                message.role === 'user'
                  ? 'bg-blue-500 text-white rounded-lg px-4 py-2'
                  : message.isAnalytics
                  ? 'bg-transparent'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg px-4 py-2'
              }`}
            >
              {message.isAnalytics ? (
                <div className="space-y-2">
                  <AnalyticsResponseFormatter 
                    content={message.content} 
                    analyticsData={message.analyticsData}
                  />
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    {message.timestamp.toLocaleTimeString()}
                  </div>
                </div>
              ) : (
                <>
                  <div className="whitespace-pre-wrap text-sm">{message.content}</div>
                  <div className={`text-xs mt-1 ${
                    message.role === 'user' ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'
                  }`}>
                    {message.timestamp.toLocaleTimeString()}
                  </div>
                </>
              )}
            </div>

            {message.role === 'user' && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center">
                <User className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 justify-start">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-2">
              <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask about analytics (e.g., 'What's my play time?')..."
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            💡 Try: “My play time”, “Most bought item”, “Average daily logins”
        </p>
      </div>
    </div>
  )
}

