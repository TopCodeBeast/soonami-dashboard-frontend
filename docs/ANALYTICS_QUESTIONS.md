# Analytics Questions Guide

This document lists all possible analytics questions that users and admins can ask through the AI chat interface in the Soonami Dashboard.

## User-Specific Analytics (Available to All Users)

Users can ask about their own statistics using phrases like "my", "my own", "what's my", etc.

### Play Time Questions
- `@Analytics What's my play time?`
- `@Analytics My play time per episode`
- `@Analytics How long have I played?`
- `@Analytics Show me my play time statistics`
- `@Analytics My total play time`
- `@Analytics What's my average play time per episode?`

### Pixel Stream Time Questions
- `@Analytics What's my pixel stream time?`
- `@Analytics My pixelstream time per login`
- `@Analytics How long have I been streaming?`
- `@Analytics Show me my pixel stream statistics`
- `@Analytics My total pixel stream time`

### Purchase & Spending Questions
- `@Analytics What have I bought?`
- `@Analytics My purchases`
- `@Analytics How many gems have I spent?`
- `@Analytics What's my total gem spending?`
- `@Analytics Show me my purchase history`
- `@Analytics My item purchases`
- `@Analytics How much have I spent?`
- `@Analytics What items have I purchased?`

### Login Statistics Questions
- `@Analytics How many times have I logged in?`
- `@Analytics My login statistics`
- `@Analytics My daily logins`
- `@Analytics Show me my login history`
- `@Analytics How often do I log in?`

### Death Statistics Questions
- `@Analytics How many times have I died?`
- `@Analytics My deaths`
- `@Analytics Where did I die?`
- `@Analytics Show me my death statistics`
- `@Analytics My death count`

### Command Usage Questions
- `@Analytics What commands do I use?`
- `@Analytics My commands`
- `@Analytics My most used command`
- `@Analytics Show me my command usage`
- `@Analytics What's my command statistics?`

### Connection/Performance Questions
- `@Analytics What's my FPS?`
- `@Analytics My ping`
- `@Analytics My connection stats`
- `@Analytics My performance metrics`

### Wallet & Transaction Questions
- `@Analytics How many wallets do I have?`
- `@Analytics My wallet addresses`
- `@Analytics My transaction history`
- `@Analytics How many transactions have I made?`
- `@Analytics My gem transaction history`

### Stamp & Reward Questions
- `@Analytics How many stamps do I have?`
- `@Analytics My stamp collection`
- `@Analytics What rewards have I earned?`
- `@Analytics My reward history`

## Admin/Manager Analytics (Global Statistics)

These queries show global statistics across all users and are only available to admin and manager users.

### Purchase Statistics
- `@Analytics What's the most bought item?`
- `@Analytics What's the least bought item?`
- `@Analytics Show me purchase statistics`
- `@Analytics Top purchased items`
- `@Analytics Item purchase statistics`

### Gem Spending Analytics
- `@Analytics Who is the top gem spender?`
- `@Analytics Top spenders`
- `@Analytics Gem spenders`
- `@Analytics Top gem spenders list`
- `@Analytics Who spends the most gems?`

### Play Time Analytics
- `@Analytics What's the play time per episode?`
- `@Analytics Overall average play time per episode`
- `@Analytics Average play time statistics`
- `@Analytics Global play time statistics`

### Pixel Stream Analytics
- `@Analytics Overall pixel stream time`
- `@Analytics Average pixel stream time`
- `@Analytics Most popular Pixelstream Time pack purchased`
- `@Analytics Pixel stream statistics`

### Login Analytics
- `@Analytics What's the average daily logins?`
- `@Analytics Average daily logins`
- `@Analytics Daily login statistics`
- `@Analytics Global login statistics`

### Command Usage Analytics
- `@Analytics What's the most used command?`
- `@Analytics Command usage statistics`
- `@Analytics Most popular commands`
- `@Analytics Top commands`

### Death Statistics
- `@Analytics How many deaths and where?`
- `@Analytics Show me death statistics`
- `@Analytics Death location statistics`
- `@Analytics Total deaths`
- `@Analytics Death statistics by location`

### Connection/Performance Analytics
- `@Analytics What's the FPS?`
- `@Analytics Connection statistics`
- `@Analytics Average ping`
- `@Analytics Performance metrics`

### User Management Analytics (Admin/Manager Only)
- `@Analytics How many total users are there?`
- `@Analytics Total active users`
- `@Analytics User registration statistics`
- `@Analytics New users this month`
- `@Analytics User activity statistics`

### Transaction Analytics (Admin/Manager Only)
- `@Analytics Total gem transactions`
- `@Analytics Transaction volume`
- `@Analytics Average transaction amount`
- `@Analytics Transaction statistics by date`

### Wallet Analytics (Admin/Manager Only)
- `@Analytics Total wallets registered`
- `@Analytics Average wallets per user`
- `@Analytics Wallet statistics`

### Stamp Analytics (Admin/Manager Only)
- `@Analytics Total stamps distributed`
- `@Analytics Most collected stamps`
- `@Analytics Stamp completion rates`
- `@Analytics Stamp statistics`

## Query Patterns

The system recognizes various patterns:

### User-Specific Patterns
- Questions starting with "my", "my own", "my stats"
- Questions containing "what's my", "show me my", "how many have I"
- Questions about personal statistics

### Global Patterns
- Questions about "most", "least", "top", "overall", "average"
- Questions about "all users", "everyone", "global"
- Questions without personal pronouns (when not admin/manager, defaults to user-specific)

## Examples by Category

### Quick Stats
- `@Analytics My stats` - Shows summary of user's statistics
- `@Analytics Summary` - Shows available analytics (user-specific or admin based on role)

### Detailed Queries
- `@Analytics What's my play time per episode and how many times have I logged in?`
- `@Analytics Show me my purchases and total gem spending`
- `@Analytics My play time, purchases, and deaths`

### Dashboard-Specific Queries
- `@Analytics My wallet addresses and transaction count`
- `@Analytics Show me my stamps and rewards`
- `@Analytics My complete dashboard statistics`

## Notes

1. **User Queries**: Regular users can only query their own data. Use "my" or "my own" to ensure the query is treated as user-specific.

2. **Admin Queries**: Admin/manager users can query both global statistics and specific user data (if they specify a user ID in future updates).

3. **Default Behavior**: If a regular user asks a question without "my", the system will attempt to provide user-specific data when possible.

4. **Privacy**: Users cannot see other users' personal statistics. Only aggregated global data is available to admins.

5. **Real-time Data**: Some statistics (like FPS and ping) require client-side tracking implementation for accurate data.

6. **Dashboard Integration**: Analytics queries can be integrated with the dashboard UI to show visual charts and graphs.

7. **API Endpoints**: Analytics queries will be routed to appropriate backend endpoints:
   - User queries: `/api/analytics/user/*`
   - Admin queries: `/api/analytics/admin/*`

## Implementation Notes

When implementing the AI chat interface in the dashboard:

1. **Chat Component**: Create a chat interface component that accepts `@Analytics` commands
2. **Query Routing**: Route queries to appropriate analytics endpoints based on user role
3. **Response Formatting**: Format responses as cards, charts, or tables in the dashboard UI
4. **Real-time Updates**: Consider WebSocket integration for real-time analytics updates
5. **Visualization**: Use Chart.js or similar libraries to visualize analytics data
6. **Caching**: Implement caching for frequently requested analytics to improve performance

## Future Enhancements

- **Time Range Queries**: "My play time this week" or "purchases last month"
- **Comparative Analytics**: "How does my play time compare to average?"
- **Export Functionality**: Allow users to export their analytics data
- **Custom Dashboards**: Let users create custom analytics dashboards
- **Alerts & Notifications**: Set up alerts for specific analytics thresholds

