# Analytics Chat Implementation

## Overview

An AI-powered chat interface has been added to the Soonami Dashboard that allows users to query analytics data using natural language. The chat interface connects to the Python backend's analytics system.

## Components Created

### 1. AnalyticsChat Component (`components/AnalyticsChat.tsx`)

A full-featured chat interface component that:
- Detects analytics queries automatically
- Formats responses in a user-friendly way
- Handles both user-specific and admin queries
- Displays analytics data with proper formatting
- Shows loading states and error messages

**Features:**
- Real-time chat interface
- Automatic query detection
- Response formatting for different analytics types
- Error handling
- Responsive design with dark mode support

### 2. Analytics Chat Page (`app/(dashboard)/analytics-chat/page.tsx`)

A dedicated page route for the analytics chat interface.

### 3. Sidebar Integration

Added "Analytics Chat" menu item to the sidebar navigation, accessible to all users (admin, manager, and regular users).

## Supported Analytics Queries

The chat interface supports all analytics queries listed in `docs/ANALYTICS_QUESTIONS.md`:

### User-Specific Queries
- Play time statistics
- Pixel stream time
- Purchase history
- Login statistics
- Death statistics
- Command usage
- Connection stats (FPS, Ping)

### Admin/Manager Queries
- Most/least bought items
- Top gem spenders
- Overall play time statistics
- Global login statistics
- Death location statistics
- Command usage analytics

## How It Works

1. **Query Detection**: The component automatically detects if a query is analytics-related by checking for keywords like "analytics", "play time", "purchases", etc.

2. **Backend Communication**: Queries are sent to the Python backend's `/chat/analytics` endpoint.

3. **Response Formatting**: The Python backend returns HTML-formatted responses which are parsed and displayed in the chat interface.

4. **User Experience**: 
   - Users can type natural language queries
   - Responses are formatted with proper styling
   - Analytics responses are highlighted with a green background
   - Loading states show while processing

## Configuration

### Environment Variables

Add to `.env.local`:
```env
NEXT_PUBLIC_PYTHON_API_URL=http://localhost:8005
```

For production:
```env
NEXT_PUBLIC_PYTHON_API_URL=https://your-python-backend-url.com
```

## Usage

1. Navigate to "Analytics Chat" from the sidebar
2. Type your analytics query (e.g., "What's my play time?")
3. The system will automatically detect it's an analytics query
4. Response will be formatted and displayed

### Example Queries

**For Regular Users:**
- "What's my play time?"
- "How many times have I logged in?"
- "Show me my purchases"
- "My pixel stream time"

**For Admins/Managers:**
- "What's the most bought item?"
- "Top gem spenders"
- "Average daily logins"
- "How many deaths and where?"

## Integration with Python Backend

The chat component connects to the Python backend's analytics endpoint:
- **Endpoint**: `/chat/analytics`
- **Method**: POST
- **Content-Type**: `application/x-www-form-urlencoded`
- **Body**: `message=@Analytics <query>`

The Python backend handles:
- Query parsing and routing
- Data retrieval from database
- Response formatting
- Role-based access control

## Styling

The component uses:
- Tailwind CSS for styling
- Dark mode support
- Responsive design
- Gradient header
- Color-coded message bubbles (blue for user, green for analytics)

## Future Enhancements

Potential improvements:
1. **Visual Charts**: Integrate Chart.js to display analytics data as charts
2. **Query History**: Save and display previous queries
3. **Quick Actions**: Add buttons for common queries
4. **Export Data**: Allow users to export analytics data
5. **Real-time Updates**: WebSocket integration for live analytics
6. **Voice Input**: Add voice-to-text for queries
7. **Query Suggestions**: Auto-complete for analytics queries

## Files Modified/Created

### Created:
- `components/AnalyticsChat.tsx` - Main chat component
- `app/(dashboard)/analytics-chat/page.tsx` - Chat page route
- `docs/ANALYTICS_QUESTIONS.md` - Analytics questions guide
- `docs/ANALYTICS_CHAT_IMPLEMENTATION.md` - This file

### Modified:
- `components/Sidebar.tsx` - Added Analytics Chat menu item
- `env.example` - Added Python backend URL configuration

## Testing

To test the implementation:

1. **Start the Python backend** (port 8005)
2. **Start the Next.js frontend** (port 3000)
3. **Login to the dashboard**
4. **Navigate to Analytics Chat**
5. **Try various queries**:
   - User queries: "What's my play time?"
   - Admin queries: "What's the most bought item?"

## Troubleshooting

### Chat not responding
- Check that Python backend is running on the configured port
- Verify `NEXT_PUBLIC_PYTHON_API_URL` is set correctly
- Check browser console for errors

### Authentication issues
- Ensure user is logged in
- Check that cookies are being sent with requests
- Verify Python backend accepts the authentication method

### Response formatting issues
- Check Python backend response format
- Verify HTML parsing is working correctly
- Check browser console for parsing errors

