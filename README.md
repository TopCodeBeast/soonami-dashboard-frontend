# User Management Frontend

A modern, secure user management system built with Next.js and Tailwind CSS.

## Features

- 🔐 Secure authentication with JWT tokens
- 👥 User management (Admin only)
- 💼 Wallet address management
- 🎨 Modern UI with Tailwind CSS
- 📱 Responsive design
- 🔄 Real-time updates

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Copy environment variables:
```bash
cp env.example .env.local
```

3. Update the API URL in `.env.local`:
```
NEXT_PUBLIC_API_URL=http://127.0.0.1:5001
NEXT_PUBLIC_PYTHON_API_URL=http://127.0.0.1:8005
```

4. Start the development server:
```bash
npm run dev
```

5. Open [http://127.0.0.1:5000](http://127.0.0.1:5000) in your browser.

Public API addresses are included in the production build. Rebuild after changing
them, then start with `npm run start -- --hostname 127.0.0.1 --port 5000`.

Admins and managers can open **Feedback Inbox** and **Feedback Database** from the
dashboard menu. These links open the player site configured by
`NEXT_PUBLIC_PYTHON_API_URL` and use the staff account signed in there. Set this
value to the player URL for the dashboard's environment before building.

## Features

### Authentication
- Secure login with email/password
- JWT token management
- Automatic token refresh
- Protected routes

### User Management (Admin)
- View all users
- Create new users
- Edit user details
- Delete users
- Manage user roles (Admin/User)
- Activate/deactivate users

### Wallet Management
- Add multiple wallet addresses per user
- Edit wallet labels
- Activate/deactivate wallets
- View wallet history

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Role-based access control
- Input validation
- XSS protection
- CSRF protection

## API Integration

The frontend integrates with the NestJS backend API:

- `POST /auth/login` - User login
- `POST /auth/refresh` - Token refresh
- `GET /users` - Get all users (Admin)
- `POST /users` - Create user (Admin)
- `PATCH /users/:id` - Update user
- `DELETE /users/:id` - Delete user (Admin)
- `GET /wallets` - Get user wallets
- `POST /wallets` - Add wallet
- `PATCH /wallets/:id` - Update wallet
- `DELETE /wallets/:id` - Delete wallet

## Tech Stack

- **Framework**: Next.js 14
- **Styling**: Tailwind CSS
- **State Management**: React Context
- **HTTP Client**: Axios
- **Forms**: React Hook Form
- **Notifications**: React Hot Toast
- **Icons**: Lucide React
- **TypeScript**: Full type safety
