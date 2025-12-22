'use client'

import React from 'react'
import { BarChart3, Users, TrendingUp, Clock, ShoppingCart, Skull, Command, Wifi, LogIn } from 'lucide-react'

interface FormattedResponseProps {
  content: string
  analyticsData?: any
}

export default function AnalyticsResponseFormatter({ content, analyticsData }: FormattedResponseProps) {
  // First, try to use analyticsData if available (more structured)
  const formatFromAnalyticsData = (data: any) => {
    // Handle different response structures
    // Python backend returns: { message: "...", data: {...}, success: true }
    // Or nested: { data: { data: {...} } }
    let analyticsData = null
    if (data?.data?.type) {
      analyticsData = data.data
    } else if (data?.data?.data?.type) {
      analyticsData = data.data.data
    } else if (data?.type) {
      analyticsData = data
    }
    
    if (!analyticsData || !analyticsData.type) return null
    
    const type = analyticsData.type
    
    // Format based on analytics type
    switch (type) {
      case 'user_purchase_analytics':
        const purchases = analyticsData.purchases || []
        const totalSpent = analyticsData.total_gems_spent || 0
        const totalItems = analyticsData.total_items_purchased || 0
        
        const purchaseData: any[] = [
          { type: 'keyvalue', key: 'Total Items Purchased', value: totalItems.toString() },
          { type: 'keyvalue', key: 'Total Gems Spent', value: `${totalSpent} gems` }
        ]
        
        if (purchases.length > 0) {
          purchaseData.push({ type: 'subheader', content: 'Your Purchases:' })
          purchaseData.push(...purchases.map((p: any, idx: number) => ({
            type: 'item',
            rank: (idx + 1).toString(),
            name: p.item_name || p.item_id || 'Unknown Item',
            value: `${p.count}x (${p.total_gems || 0} gems)`
          })))
        } else {
          purchaseData.push({ 
            type: 'text', 
            content: 'No purchases found. Start shopping to see your purchase history here!' 
          })
        }
        
        return [{
          type: 'purchases',
          title: 'Your Purchase Statistics',
          data: purchaseData
        }]
      
      case 'user_play_time':
        return [{
          type: 'playtime',
          title: 'Your Play Time Statistics',
          data: [
            { type: 'keyvalue', key: 'Total Play Time', value: analyticsData.total_play_time_formatted || '0m' },
            { type: 'keyvalue', key: 'Average per Episode', value: analyticsData.average_play_time_formatted || '0m' },
            { type: 'keyvalue', key: 'Total Sessions', value: (analyticsData.total_sessions || 0).toString() },
            { type: 'keyvalue', key: 'Completed Sessions', value: (analyticsData.completed_sessions || 0).toString() }
          ]
        }]
      
      case 'gem_spender_analytics':
        const spenders = analyticsData.top_spenders || []
        return [{
          type: 'spenders',
          title: 'Top Gem Spenders',
          data: spenders.map((s: any, idx: number) => {
            const userData = s.user || {}
            const email = userData.email || s.email || 'Unknown'
            const name = userData.name || s.name || ''
            const display = name ? `${name} (${email})` : email
            return {
              type: 'item',
              rank: (idx + 1).toString(),
              name: display,
              value: `${s.totalSpent || 0} gems`
            }
          })
        }]
      
      default:
        return null
    }
  }
  
  // Parse the content to extract structured data
  const parseAnalyticsResponse = (text: string) => {
    // First, try to extract HTML content if present
    let cleanText = text
    if (text.includes('<div') || text.includes('<span') || text.includes('<strong>')) {
      // Use DOMParser to properly extract text while preserving structure
      const parser = new DOMParser()
      const doc = parser.parseFromString(text, 'text/html')
      
      // Extract text from all divs, preserving line breaks and structure
      const divs = doc.querySelectorAll('div')
      if (divs.length > 0) {
        const extractedLines: string[] = []
        divs.forEach(div => {
          // Get text content, preserving strong tags as **
          let content = div.innerHTML || div.textContent || ''
          // Convert <strong> to **
          content = content.replace(/<strong[^>]*>/g, '**')
          content = content.replace(/<\/strong>/g, '**')
          // Remove other HTML tags
          content = content.replace(/<[^>]+>/g, ' ')
          // Clean up whitespace
          content = content.replace(/\s+/g, ' ').trim()
          if (content.length > 0) {
            extractedLines.push(content)
          }
        })
        cleanText = extractedLines.join('\n')
      } else {
        // Fallback: extract all text
        cleanText = doc.body.textContent || text
      }
      
      // Clean up markdown formatting
      cleanText = cleanText
        .replace(/\*\*\s+/g, '**')
        .replace(/\s+\*\*/g, '**')
        .trim()
    }
    
    // If still empty or very short, return null to show original
    if (!cleanText || cleanText.trim().length < 5) {
      return null
    }
    
    const lines = cleanText.split('\n').map(l => l.trim()).filter(line => line.length > 0)
    const sections: { type: string; title: string; data: any; metadata?: any }[] = []
    
    let currentSection: any = null
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      
      // Check for section headers (marked with **)
      const headerMatch = line.match(/\*\*(.+?)\*\*/)
      if (headerMatch) {
        if (currentSection) {
          sections.push(currentSection)
        }
        currentSection = {
          type: detectSectionType(headerMatch[1]),
          title: headerMatch[1],
          data: [],
          metadata: {}
        }
        continue
      }
      
      // Check for headers without ** (some responses might not have markdown)
      if (!currentSection && line.match(/^[A-Z][^:]+:$/)) {
        currentSection = {
          type: detectSectionType(line.replace(':', '')),
          title: line.replace(':', ''),
          data: [],
          metadata: {}
        }
        continue
      }
      
      // Parse data lines
      if (currentSection) {
        const data = parseDataLine(line)
        if (data) {
          currentSection.data.push(data)
        } else if (line.trim() && !line.match(/^[\s\-]*$/)) {
          // Don't skip lines that have actual content
          currentSection.data.push({ type: 'text', content: line.trim() })
        }
      } else {
        // If no section yet, create a default one
        currentSection = {
          type: 'general',
          title: 'Analytics Response',
          data: [],
          metadata: {}
        }
        const data = parseDataLine(line)
        if (data) {
          currentSection.data.push(data)
        } else if (line.trim()) {
          currentSection.data.push({ type: 'text', content: line.trim() })
        }
      }
    }
    
    if (currentSection && currentSection.data.length > 0) {
      sections.push(currentSection)
    }
    
    return sections.length > 0 ? sections : null
  }
  
  const detectSectionType = (title: string): string => {
    const lower = title.toLowerCase()
    if (lower.includes('gem spender') || lower.includes('spender')) return 'spenders'
    if (lower.includes('bought item') || lower.includes('purchase')) return 'purchases'
    if (lower.includes('play time')) return 'playtime'
    if (lower.includes('pixel stream')) return 'pixelstream'
    if (lower.includes('login')) return 'logins'
    if (lower.includes('command')) return 'commands'
    if (lower.includes('death')) return 'deaths'
    if (lower.includes('connection') || lower.includes('fps') || lower.includes('ping')) return 'connection'
    return 'general'
  }
  
  const parseDataLine = (line: string): any => {
    // Parse numbered list items (e.g., "1. User Name - 100 gems" or "1. moved to pc - 52 times")
    const numberedMatch = line.match(/^(\d+)\.\s*(.+?)\s*-\s*(.+)$/)
    if (numberedMatch) {
      return {
        type: 'item',
        rank: numberedMatch[1],
        name: numberedMatch[2].trim(),
        value: numberedMatch[3].trim()
      }
    }
    
    // Parse emoji lines (e.g., "💀 Total Deaths: 5" or "📦 Choice Priority")
    const emojiMatch = line.match(/^([^\s]+)\s+(.+)$/)
    if (emojiMatch) {
      // Check if first part is likely an emoji (non-ASCII character)
      const firstChar = emojiMatch[1]
      const isEmoji = firstChar && firstChar.length > 0 && firstChar.charCodeAt(0) > 127
      if (isEmoji) {
        // Check if it's a key-value with emoji
        const kvMatch = emojiMatch[2].match(/^([^:]+):\s*(.+)$/)
        if (kvMatch) {
          return {
            type: 'emojikv',
            emoji: emojiMatch[1],
            key: kvMatch[1].trim(),
            value: kvMatch[2].trim()
          }
        }
      }
      return {
        type: 'emoji',
        emoji: emojiMatch[1],
        content: emojiMatch[2]
      }
    }
    
    // Parse key-value pairs (e.g., "Total: 100" or "Average: 2.5" or "Item ID: character-boost")
    const kvMatch = line.match(/^([^:]+):\s*(.+)$/)
    if (kvMatch) {
      const key = kvMatch[1].trim()
      const value = kvMatch[2].trim()
      
      // Check if it's a date line (e.g., "2025-12-22: 1 users, 3 logins")
      if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
        return {
          type: 'dateentry',
          date: key,
          content: value
        }
      }
      
      return {
        type: 'keyvalue',
        key,
        value
      }
    }
    
    return null
  }
  
  const getSectionIcon = (type: string) => {
    switch (type) {
      case 'spenders': return <Users className="w-5 h-5" />
      case 'purchases': return <ShoppingCart className="w-5 h-5" />
      case 'playtime': return <Clock className="w-5 h-5" />
      case 'pixelstream': return <BarChart3 className="w-5 h-5" />
      case 'logins': return <LogIn className="w-5 h-5" />
      case 'commands': return <Command className="w-5 h-5" />
      case 'deaths': return <Skull className="w-5 h-5" />
      case 'connection': return <Wifi className="w-5 h-5" />
      default: return <BarChart3 className="w-5 h-5" />
    }
  }
  
  const getSectionColor = (type: string) => {
    switch (type) {
      case 'spenders': return 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
      case 'purchases': return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
      case 'playtime': return 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800'
      case 'pixelstream': return 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800'
      case 'logins': return 'bg-cyan-50 dark:bg-cyan-900/20 border-cyan-200 dark:border-cyan-800'
      case 'commands': return 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800'
      case 'deaths': return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
      case 'connection': return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
      default: return 'bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-800'
    }
  }
  
  // Try to use structured data first
  let sections = formatFromAnalyticsData(analyticsData)
  
  // Fallback to parsing text content
  if (!sections || sections.length === 0) {
    sections = parseAnalyticsResponse(content)
  }
  
  if (!sections || sections.length === 0) {
    // Fallback to plain text if parsing fails
    // Try to parse HTML and show formatted text
    let displayContent = content
    if (content.includes('<div') || content.includes('<span')) {
      const parser = new DOMParser()
      const doc = parser.parseFromString(content, 'text/html')
      displayContent = doc.body.textContent || content
    }
    
    return (
      <div className="rounded-lg border-2 p-4 bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-700">
        <div className="whitespace-pre-wrap text-sm text-gray-900 dark:text-gray-100">
          {displayContent}
        </div>
      </div>
    )
  }
  
  return (
    <div className="space-y-4">
      {sections.map((section, idx) => {
        // Check if section has a list of items (for better layout)
        const hasItems = section.data.some((item: any) => item.type === 'item')
        const hasDateEntries = section.data.some((item: any) => item.type === 'dateentry')
        
        return (
          <div
            key={idx}
            className={`rounded-xl border-2 p-5 shadow-sm ${getSectionColor(section.type)}`}
          >
            {/* Section Header */}
            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gray-200 dark:border-gray-700">
              <div className="text-blue-600 dark:text-blue-400">
                {getSectionIcon(section.type)}
              </div>
              <h3 className="font-bold text-xl text-gray-900 dark:text-gray-100">
                {section.title}
              </h3>
            </div>
          
          {/* Section Content */}
          <div className={hasItems || hasDateEntries ? "space-y-2" : "space-y-3"}>
            {section.data.map((item: any, itemIdx: number) => {
              if (item.type === 'item') {
                // Ranked list item (e.g., "1. User Name - 100 gems")
                return (
                  <div
                    key={itemIdx}
                    className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white font-bold text-sm shadow-sm">
                        {item.rank}
                      </span>
                      <span className="text-gray-900 dark:text-gray-100 font-medium flex-1">
                        {item.name}
                      </span>
                    </div>
                    <span className="text-blue-600 dark:text-blue-400 font-bold text-lg ml-4">
                      {item.value}
                    </span>
                  </div>
                )
              } else if (item.type === 'keyvalue') {
                // Key-value pair (e.g., "Total: 100")
                const isHighlight = ['Total', 'Average', 'Active', 'Based on'].some(k => item.key.includes(k))
                return (
                  <div
                    key={itemIdx}
                    className={`flex justify-between items-center py-2.5 px-2 rounded ${
                      isHighlight 
                        ? 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700' 
                        : ''
                    }`}
                  >
                    <span className={`font-medium ${
                      isHighlight 
                        ? 'text-gray-700 dark:text-gray-300' 
                        : 'text-gray-600 dark:text-gray-400'
                    }`}>
                      {item.key}:
                    </span>
                    <span className={`font-bold ${
                      isHighlight 
                        ? 'text-blue-600 dark:text-blue-400 text-lg' 
                        : 'text-gray-900 dark:text-gray-100'
                    }`}>
                      {item.value}
                    </span>
                  </div>
                )
              } else if (item.type === 'emojikv') {
                // Emoji with key-value (e.g., "💀 Total Deaths: 5")
                return (
                  <div
                    key={itemIdx}
                    className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
                  >
                    <span className="text-3xl">{item.emoji}</span>
                    <div className="flex-1">
                      <div className="text-gray-600 dark:text-gray-400 text-sm font-medium">
                        {item.key}
                      </div>
                      <div className="text-gray-900 dark:text-gray-100 text-xl font-bold">
                        {item.value}
                      </div>
                    </div>
                  </div>
                )
              } else if (item.type === 'emoji') {
                // Emoji line (e.g., "📦 Choice Priority")
                return (
                  <div
                    key={itemIdx}
                    className="flex items-center gap-3 p-2"
                  >
                    <span className="text-2xl">{item.emoji}</span>
                    <span className="text-gray-900 dark:text-gray-100 font-semibold text-lg">
                      {item.content}
                    </span>
                  </div>
                )
              } else if (item.type === 'dateentry') {
                // Date entry (e.g., "2025-12-22: 1 users, 3 logins")
                return (
                  <div
                    key={itemIdx}
                    className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700"
                  >
                    <span className="text-gray-700 dark:text-gray-300 font-medium">
                      {item.date}
                    </span>
                    <span className="text-gray-900 dark:text-gray-100 font-semibold">
                      {item.content}
                    </span>
                  </div>
                )
              } else if (item.type === 'subheader') {
                // Subheader (e.g., "Your Purchases:")
                return (
                  <div
                    key={itemIdx}
                    className="mt-4 mb-2 text-gray-700 dark:text-gray-300 font-semibold text-base"
                  >
                    {item.content}
                  </div>
                )
              } else {
                // Plain text
                return (
                  <div
                    key={itemIdx}
                    className="text-gray-700 dark:text-gray-300 text-sm"
                  >
                    {item.content}
                  </div>
                )
              }
            })}
          </div>
        </div>
        )
      })}
    </div>
  )
}

