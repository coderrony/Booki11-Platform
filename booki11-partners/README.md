# Booki11 Partners Portal - Admin & Partner Management Dashboard

## 📋 Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [User Roles & Permissions](#user-roles--permissions)
- [Features](#features)
- [Pages & Routes](#pages--routes)
- [Database Schema](#database-schema)
- [Authentication System](#authentication-system)
- [Admin Features](#admin-features)
- [Partner Features](#partner-features)
- [Support Features](#support-features)
- [API Endpoints](#api-endpoints)
- [Component Structure](#component-structure)
- [Setup Instructions](#setup-instructions)
- [Environment Variables](#environment-variables)
- [Vercel Deployment](#vercel-deployment)
- [Integration with Backend](#integration-with-backend)
- [Security & Best Practices](#security--best-practices)

---

## Overview

Booki11 Partners Portal is a comprehensive Next.js 15 admin dashboard for managing the P2P cricket betting platform. It provides role-based access control for admins, partners, and support staff to manage users, settle bets, monitor P2P trades, track commissions, and handle platform operations.

### Key Capabilities

- ✅ **Role-Based Access Control**: Admin, Partner, and Support roles
- ✅ **User Management**: View, activate/deactivate users, adjust balances
- ✅ **Bet Settlement**: Manual and re-settlement of bets
- ✅ **P2P Management**: Monitor and manage P2P trades and orders
- ✅ **Commission Tracking**: Real-time commission and earnings analytics
- ✅ **Withdrawal Management**: Approve/reject withdrawal requests
- ✅ **Message System**: Send notifications to users
- ✅ **Dashboard Analytics**: Comprehensive statistics and charts
- ✅ **Secure Authentication**: NextAuth.js with OTP verification
- ✅ **Production Ready**: Vercel deployment optimized

---

## Technology Stack

### Core Technologies

| Technology | Version | Purpose |
|------------|---------|---------|
| **Next.js** | 15.5.3 | React framework with App Router |
| **React** | 19.1.0 | UI library |
| **TypeScript** | 5.x | Type safety |
| **Tailwind CSS** | 4.x | Styling |
| **Prisma** | 6.16.2 | Database ORM |
| **NextAuth.js** | 5.0.0-beta | Authentication |

### Key Libraries

| Library | Purpose |
|---------|---------|
| **Radix UI** | Accessible UI components |
| **Shadcn UI** | Pre-built component system |
| **Lucide React** | Icon library |
| **react-hook-form** | Form management |
| **zod** | Schema validation |
| **bcryptjs** | Password hashing |
| **nodemailer** | Email notifications |
| **sonner** | Toast notifications |

### Database

- **Development**: SQLite (via Prisma)
- **Production**: PostgreSQL (recommended)
- **Separate Database**: Partners portal has its own database, independent from main backend

---

## Architecture

### System Architecture

```
┌─────────────────────────────────────────────┐
│      Partners Portal (Next.js 15)           │
│  Admin Dashboard + Partner Management       │
└─────────────────┬───────────────────────────┘
                  │
        ┌─────────┴─────────┐
        │                   │
        ▼                   ▼
┌───────────────┐   ┌───────────────────────┐
│   Own DB      │   │   Backend API Proxy   │
│  (Prisma)     │   │  (to booki11-backend) │
│               │   │                       │
│ - Partners    │   │ - User Management     │
│ - Sessions    │   │ - Bet Settlement      │
│ - Tokens      │   │ - Re-settlement       │
└───────────────┘   └───────────┬───────────┘
                                │
                                ▼
                    ┌───────────────────────┐
                    │  booki11-backend API  │
                    │   (Express Server)    │
                    └───────────────────────┘
```

### Directory Structure

```
booki11-partners/
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── (auth)/              # Authentication routes
│   │   │   ├── sign-in/
│   │   │   ├── sign-up/
│   │   │   ├── otp-verification/
│   │   │   └── forgot-password/
│   │   ├── (public)/            # Public pages
│   │   │   ├── about-us/
│   │   │   ├── contact-us/
│   │   │   ├── privacy-policy/
│   │   │   └── terms-and-conditions/
│   │   ├── (role)/              # Role-based routes
│   │   │   ├── admin/           # Admin dashboard
│   │   │   │   ├── page.tsx     # Admin home
│   │   │   │   ├── user-management/
│   │   │   │   ├── bet-settlement/
│   │   │   │   ├── re-settlement/
│   │   │   │   ├── p2p-management/
│   │   │   │   ├── withdrawals/
│   │   │   │   ├── messages/
│   │   │   │   └── partners/    # Partner management
│   │   │   ├── partner/         # Partner dashboard
│   │   │   │   ├── page.tsx     # Partner home
│   │   │   │   ├── account/
│   │   │   │   └── messages/
│   │   │   └── support/         # Support dashboard
│   │   │       ├── page.tsx     # Support home
│   │   │       ├── user-management/
│   │   │       ├── bet-settlement/
│   │   │       ├── re-settlement/
│   │   │       ├── p2p-management/
│   │   │       ├── withdrawals/
│   │   │       └── messages/
│   │   └── api/                 # API routes
│   │       ├── auth/            # NextAuth routes
│   │       ├── admin/           # Admin API
│   │       ├── partner/         # Partner API
│   │       ├── backend-proxy/   # Backend API proxy
│   │       ├── dashboard/       # Dashboard stats
│   │       └── commission/      # Commission tracking
│   │
│   ├── components/              # React components
│   │   ├── dashboard/           # Dashboard components
│   │   ├── layout/              # Layout components
│   │   ├── ManualSettlement/    # Settlement UI
│   │   ├── re-settlement/       # Re-settlement UI
│   │   ├── user-management/     # User management UI
│   │   ├── p2p/                 # P2P management UI
│   │   ├── withdrawals/         # Withdrawal management UI
│   │   ├── messages/            # Message system UI
│   │   └── ui/                  # Shadcn UI components
│   │
│   ├── actions/                 # Server actions
│   │   ├── auth/                # Auth actions
│   │   └── user/                # User actions
│   │
│   ├── lib/                     # Library code
│   │   ├── prisma.ts            # Prisma client
│   │   ├── mail.ts              # Email utilities
│   │   ├── tokens.ts            # Token management
│   │   ├── rate-limiter.ts      # Rate limiting
│   │   └── utils.ts             # Helper functions
│   │
│   ├── schemas/                 # Zod schemas
│   │   └── auth.ts              # Auth validation
│   │
│   ├── hooks/                   # Custom hooks
│   │   └── useSession.ts        # Session management
│   │
│   ├── providers/               # Context providers
│   │   └── SessionProvider.tsx  # Session provider
│   │
│   ├── auth.ts                  # NextAuth configuration
│   ├── auth.config.ts           # Auth config
│   ├── middleware.ts            # Route protection
│   └── routes.ts                # Route definitions
│
├── prisma/
│   ├── schema.prisma            # Database schema
│   └── migrations/              # Database migrations
│
├── next.config.ts               # Next.js config
├── tailwind.config.js           # Tailwind config
├── tsconfig.json                # TypeScript config
└── package.json
```

---

## User Roles & Permissions

### Role Hierarchy

```
Admin (Highest Authority)
  ├── Full platform access
  ├── Manage all users
  ├── Manage partners
  ├── View all statistics
  ├── Manual settlement
  ├── Re-settlement
  ├── P2P management
  ├── Withdrawal approvals
  └── Send system messages

Partner (Limited Access)
  ├── View own dashboard
  ├── View own earnings
  ├── View own statistics
  ├── Send messages to users
  └── View own account

Support (Operations Access)
  ├── User management (view/modify)
  ├── Manual settlement
  ├── Re-settlement
  ├── P2P management
  ├── Withdrawal management
  └── Send support messages
```

### Role-Based Route Access

| Feature | Admin | Partner | Support |
|---------|-------|---------|---------|
| Dashboard Stats | ✅ Full | ✅ Own | ✅ Full |
| User Management | ✅ | ❌ | ✅ |
| Bet Settlement | ✅ | ❌ | ✅ |
| Re-settlement | ✅ | ❌ | ✅ |
| P2P Management | ✅ | ❌ | ✅ |
| Withdrawals | ✅ | ❌ | ✅ |
| Partner Management | ✅ | ❌ | ❌ |
| Send Messages | ✅ | ✅ | ✅ |
| Commission View | ✅ Full | ✅ Own | ❌ |

---

## Features

### 1. Dashboard Analytics

**Admin Dashboard**:
- Total users count and growth
- Active bets statistics
- Commission earned (daily, monthly, lifetime)
- Transfer charges collected
- P2P trade statistics
- Recent activity feed
- Monthly earnings charts

**Partner Dashboard**:
- Personal referral statistics
- Earnings from referrals
- Commission breakdown
- Recent referred users

**Support Dashboard**:
- Pending settlements
- Active support tickets
- Recent user activity
- System health metrics

### 2. User Management

**Features**:
- View all platform users
- Search users by email, phone, ID
- Filter by status (active/inactive)
- User details modal with full information
- Activate/deactivate accounts
- Adjust user balances (add/subtract)
- View user transaction history
- View user bet history

**Admin Actions**:
```typescript
// Activate user
POST /api/admin/users/[id]?action=activate

// Deactivate user
POST /api/admin/users/[id]?action=deactivate

// Adjust balance
POST /api/backend-proxy/users/[userId]/adjust-balance
Body: { amount: number, type: 'add' | 'subtract', reason: string }
```

### 3. Bet Settlement (Manual)

**Purpose**: Manually settle bets that failed auto-settlement

**Features**:
- View all unsettled bets
- Filter by fixture, status, user
- View bet details and terms
- Preview settlement outcome
- Enter actual value manually
- Force settlement with admin override
- Add settlement notes
- Settlement history and audit trail

**Process**:
1. Admin/Support selects unsettled bet
2. Reviews bet terms and match result
3. Enters actual value (runs/winner)
4. Previews settlement (who wins, amounts)
5. Confirms settlement
6. System updates wallets and records transaction

### 4. Re-settlement

**Purpose**: Re-calculate and correct incorrectly settled bets

**Features**:
- Search bets by offer ID
- View original settlement details
- Preview re-settlement outcome
- Compare old vs new settlement
- Execute re-settlement with audit trail
- Automatic balance adjustments
- Email notifications to affected users

**Use Cases**:
- Incorrect match data was used
- Manual settlement error
- Disputed bet results
- System glitch during settlement

**Process**:
```
1. Enter offer public ID
   ↓
2. System fetches bet details
   ↓
3. Admin reviews original settlement
   ↓
4. Admin enters correct actual value
   ↓
5. System calculates difference
   ↓
6. Preview shows:
   - Original: User A won 1000
   - Correct: User B should win 1000
   - Adjustment: -1000 from A, +1000 to B
   ↓
7. Admin confirms
   ↓
8. System re-settles and logs
```

### 5. P2P Management

**Features**:
- View all P2P orders (buy/sell)
- View all P2P trades
- Filter by status, user, date
- P2P statistics dashboard
- Cancel problematic orders/trades
- Settle disputed trades
- View trade chat history
- Escrow balance monitoring

**P2P Statistics**:
- Total orders (active/completed)
- Total trades volume
- Escrow balance
- Failed trades
- Average trade completion time
- Most active traders

**Admin Actions**:
```typescript
// Cancel order
POST /api/admin/p2p/orders/[orderId]/cancel

// Settle trade
POST /api/admin/p2p/trades/[tradeId]/settle
Body: { resolution: 'release_to_buyer' | 'return_to_seller' }

// Cancel trade
POST /api/admin/p2p/trades/[tradeId]/cancel
```

### 6. Withdrawal Management

**Features**:
- View pending withdrawal requests
- View completed withdrawals
- User withdrawal history
- Approve withdrawals
- Reject withdrawals with reason
- Process withdrawal (update status)
- Search by user or amount
- Export withdrawal reports

**Workflow**:
```
1. User requests withdrawal
   ↓
2. Request appears in pending list
   ↓
3. Admin/Support reviews:
   - User balance
   - Account status
   - Previous withdrawals
   ↓
4. Admin approves/rejects
   ↓
5. If approved: Process payment offline
   ↓
6. Mark as completed
   ↓
7. System updates records
```

### 7. Message System

**Features**:
- Send messages to specific users
- Send broadcast messages to all users
- Message templates
- Message types (INFO, PROMOTION, WARNING, ALERT)
- Schedule messages (optional expiry)
- View message delivery status
- Message history

**Message Types**:
- **INFO**: General information
- **PROMOTION**: Offers and promotions
- **WARNING**: Important warnings
- **ALERT**: Critical alerts

**Admin/Partner Actions**:
```typescript
// Create message
POST /api/admin/messages/create
Body: {
  userId?: string,  // null for broadcast
  title: string,
  content: string,
  type: 'INFO' | 'PROMOTION' | 'WARNING' | 'ALERT',
  expiresAt?: Date
}
```

### 8. Partner Management (Admin Only)

**Features**:
- View all partners
- Create new partner accounts
- Edit partner details
- View partner earnings
- Set commission rates
- Activate/deactivate partners
- Partner performance reports

### 9. Commission Tracking

**Features**:
- View total commission earned
- Daily/monthly/yearly breakdown
- Commission by bet type
- Commission by match
- Transfer charges tracking
- Export commission reports
- Commission payout management

**Commission Dashboard**:
- Total commission earned
- Commission this month
- Commission this week
- Commission trend chart
- Top earning matches
- Commission by category

---

## Pages & Routes

### Public Routes (No Authentication)

| Route | Page | Description |
|-------|------|-------------|
| `/` | Landing | Portal landing page |
| `/about-us` | About | About partners portal |
| `/contact-us` | Contact | Contact information |
| `/privacy-policy` | Privacy | Privacy policy |
| `/terms-and-conditions` | Terms | Terms of service |

### Authentication Routes

| Route | Page | Description |
|-------|------|-------------|
| `/sign-in` | Sign In | Partner/admin login |
| `/sign-up` | Sign Up | Partner registration |
| `/otp-verification` | OTP | Email verification |
| `/forgot-password` | Forgot Password | Password reset request |
| `/reset-password` | Reset Password | Password reset with OTP |

### Admin Routes (Admin Only)

| Route | Page | Description |
|-------|------|-------------|
| `/admin` | Admin Dashboard | Admin home |
| `/admin/user-management` | Users | Manage platform users |
| `/admin/bet-settlement` | Manual Settlement | Manually settle bets |
| `/admin/re-settlement` | Re-settlement | Re-settle incorrect bets |
| `/admin/p2p-management` | P2P Management | Manage P2P trades |
| `/admin/withdrawals` | Withdrawals | Manage withdrawals |
| `/admin/messages` | Messages | Send notifications |
| `/admin/partners` | Partners | Manage partners |

### Partner Routes (Partner Only)

| Route | Page | Description |
|-------|------|-------------|
| `/partner` | Partner Dashboard | Partner home |
| `/partner/account` | Account | Partner account settings |
| `/partner/messages` | Messages | Send messages |

### Support Routes (Support Only)

| Route | Page | Description |
|-------|------|-------------|
| `/support` | Support Dashboard | Support home |
| `/support/user-management` | Users | Manage users |
| `/support/bet-settlement` | Settlement | Manual settlement |
| `/support/re-settlement` | Re-settlement | Re-settle bets |
| `/support/p2p-management` | P2P | Manage P2P |
| `/support/withdrawals` | Withdrawals | Manage withdrawals |
| `/support/messages` | Messages | Send messages |

### Route Protection

Implemented via middleware (`src/middleware.ts`):

```typescript
// Middleware checks:
1. Is user authenticated? (NextAuth session)
2. What is user role?
3. Is user trying to access authorized route?
4. Redirect if unauthorized

// Example:
Admin trying to access /support → Redirect to /admin
Partner trying to access /admin → Redirect to /partner
Unauthenticated → Redirect to /sign-in
```

---

## Database Schema

### Partners Portal Database (Separate from Backend)

#### User Model (Partners/Admins)

```prisma
model User {
  id                String    @id @default(cuid())
  name              String?
  email             String    @unique
  emailVerified     DateTime?
  image             String?
  password          String?
  role              UserRole  @default(USER)
  isActive          Boolean   @default(false)
  promoCode         String?
  otp               String?
  otpExpiresAt      DateTime?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  
  accounts          Account[]
  sessions          Session[]
}

enum UserRole {
  USER
  ADMIN
  PARTNER
  SUPPORT
}
```

#### Account Model (OAuth)

```prisma
model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String?
  access_token      String?
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String?
  session_state     String?
  
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@unique([provider, providerAccountId])
}
```

#### Session Model

```prisma
model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime
  
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

#### VerificationToken Model

```prisma
model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime
  
  @@unique([identifier, token])
}
```

#### PasswordResetToken Model

```prisma
model PasswordResetToken {
  id      String   @id @default(cuid())
  email   String
  token   String   @unique
  expires DateTime
  
  @@unique([email, token])
}
```

---

## Authentication System

### NextAuth.js v5 Configuration

**Features**:
- Email/password authentication
- OTP-based email verification
- Role-based access control
- Session management
- Password reset with OTP
- Secure cookie handling

### Authentication Flow

#### Registration Flow

```
1. Partner fills sign-up form
   ↓
2. POST /api/auth/register
   ↓
3. Account created (inactive)
   ↓
4. 6-digit OTP sent to email
   ↓
5. Redirect to /otp-verification
   ↓
6. User enters OTP
   ↓
7. OTP verified via server action
   ↓
8. Account activated
   ↓
9. Redirect to /sign-in
```

#### Sign In Flow

```
1. User enters email & password
   ↓
2. NextAuth validates credentials
   ↓
3. Checks user role and status
   ↓
4. Creates session
   ↓
5. Redirects based on role:
   - Admin → /admin
   - Partner → /partner
   - Support → /support
```

#### Password Reset Flow

```
1. User requests password reset
   ↓
2. OTP sent to email
   ↓
3. User enters OTP
   ↓
4. OTP verified
   ↓
5. User sets new password
   ↓
6. Password updated
   ↓
7. Redirect to /sign-in
```

### NextAuth Configuration

```typescript
// src/auth.ts
export const authOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    Credentials({
      async authorize(credentials) {
        // Validate credentials
        // Check role and status
        // Return user object
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      // Add role to token
    },
    async session({ session, token }) {
      // Add role to session
    }
  },
  pages: {
    signIn: '/sign-in',
    error: '/sign-in',
  }
};
```

---

## Admin Features

### User Management Dashboard

**Component**: `UserManagementDashboard.tsx`

**Features**:
- Real-time user list
- Search functionality
- Status filters
- Pagination
- User actions (activate, deactivate, adjust balance)
- User details modal

**API Integration**:
```typescript
// Fetch users
GET /api/admin/users
Response: { users: User[], total: number }

// Search users
GET /api/admin/users/search?q=email@example.com

// Update user
PATCH /api/admin/users/[id]
Body: { isActive: boolean }

// Adjust balance
POST /api/backend-proxy/users/[userId]/adjust-balance
Body: { amount: number, type: 'add' | 'subtract', reason: string }
```

### Manual Settlement Dashboard

**Component**: `ManualSettlementDashboard.tsx`

**Features**:
- List unsettled bets
- Bet details view
- Settlement form
- Preview settlement outcome
- Execute settlement
- Settlement history

**Settlement Process**:
```typescript
// 1. Fetch unsettled bets
GET /api/backend-proxy/bets/unsettled

// 2. View bet details
GET /api/backend-proxy/bets/[betId]

// 3. Submit settlement
POST /api/backend-proxy/settlement/manual
Body: {
  legId: string,
  actualValue: number,
  settlementNote: string
}
```

### Re-settlement Interface

**Component**: `ReSettlementInterface.tsx`

**Features**:
- Search by offer public ID
- View original settlement
- Calculate re-settlement
- Preview changes
- Execute re-settlement
- Audit trail

**Re-settlement Process**:
```typescript
// 1. Preview re-settlement
POST /api/backend-proxy/re-settlement/preview/[offerId]
Body: { actualValue: number }
Response: {
  originalSettlement: {...},
  newSettlement: {...},
  adjustments: [...]
}

// 2. Execute re-settlement
POST /api/backend-proxy/re-settlement/execute
Body: {
  offerId: string,
  actualValue: number,
  reason: string
}
```

### P2P Management

**Component**: `P2PManagement.tsx`

**Features**:
- P2P statistics cards
- Orders table with filters
- Trades table with filters
- Action buttons (cancel, settle)
- Trade details modal

**API Integration**:
```typescript
// Get P2P stats
GET /api/admin/p2p/stats

// Get orders
GET /api/admin/p2p/orders

// Get trades
GET /api/admin/p2p/trades

// Cancel order
POST /api/admin/p2p/orders/[orderId]/cancel

// Settle trade
POST /api/admin/p2p/trades/[tradeId]/settle
```

---

## Partner Features

### Partner Dashboard

**Features**:
- Personal statistics
- Referral earnings
- Commission breakdown
- Recent activity

### Account Management

**Features**:
- View profile
- Change password
- Update promo code
- View earnings history

---

## Support Features

Support staff have access to most admin features except:
- Partner management
- Full commission reports
- System configuration

**Support Access**:
- User management ✅
- Bet settlement ✅
- Re-settlement ✅
- P2P management ✅
- Withdrawals ✅
- Messages ✅

---

## API Endpoints

### Admin API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/users` | Get all users |
| GET | `/api/admin/users/search?q=` | Search users |
| PATCH | `/api/admin/users/[id]` | Update user |
| GET | `/api/admin/p2p/stats` | P2P statistics |
| GET | `/api/admin/p2p/orders` | P2P orders |
| GET | `/api/admin/p2p/trades` | P2P trades |
| POST | `/api/admin/messages/create` | Create message |
| GET | `/api/admin/withdrawals/pending` | Pending withdrawals |
| POST | `/api/admin/withdrawals/complete` | Complete withdrawal |
| GET | `/api/admin/commission-paid` | Commission data |
| GET | `/api/admin/transfer-charges` | Transfer charges |

### Partner API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/partner/messages` | Partner messages |
| POST | `/api/partner/messages/create` | Create message |

### Dashboard API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | Dashboard statistics |
| GET | `/api/dashboard/monthly-earnings` | Monthly earnings |
| GET | `/api/commission` | Commission data |

### Backend Proxy API

These endpoints proxy to booki11-backend:

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/backend-proxy/users/search` | Search backend users |
| GET | `/api/backend-proxy/users/[userId]` | Get user details |
| POST | `/api/backend-proxy/users/[userId]/adjust-balance` | Adjust balance |
| POST | `/api/backend-proxy/re-settlement/preview/[offerId]` | Preview re-settlement |
| POST | `/api/backend-proxy/re-settlement/execute` | Execute re-settlement |

---

## Component Structure

### Dashboard Components

**DashboardStats.tsx**:
- Statistics cards
- Total users, bets, commission
- Real-time updates

**DashboardCharts.tsx**:
- Earnings charts
- Activity graphs
- Visual analytics

**AdminCommissionCards.tsx**:
- Commission breakdown
- Daily/monthly stats
- Commission trends

### Management Components

**UserManagementDashboard.tsx**:
- User table
- Search and filters
- Action buttons
- User details modal

**ManualSettlementDashboard.tsx**:
- Unsettled bets list
- Settlement form
- Preview modal

**ReSettlementInterface.tsx**:
- Search form
- Settlement preview
- Execution confirmation

**P2PManagement.tsx**:
- Orders table
- Trades table
- Statistics dashboard

**WithdrawalManagement.tsx**:
- Pending withdrawals list
- Approval workflow
- Completed withdrawals

### Layout Components

**sidebar.tsx**:
- Navigation menu
- Role-based items
- Active route highlighting

**navbar.tsx**:
- User info
- Logout button
- Notifications (optional)

**dashboard-layout.tsx**:
- Layout wrapper
- Sidebar + main content
- Responsive design

---

## Setup Instructions

### Prerequisites

- Node.js v18 or higher
- PostgreSQL (production) or SQLite (development)
- booki11-backend running (for proxy features)

### Installation

1. **Navigate to directory**:
```bash
cd booki11-platform/booki11-partners
```

2. **Install dependencies**:
```bash
npm install
```

3. **Configure environment**:
```bash
cp .env.example .env
# Edit .env with your values
```

4. **Setup database**:
```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev

# (Optional) Seed admin user
npx prisma db seed
```

5. **Start development server**:
```bash
npm run dev
```

Portal runs on `http://localhost:3001`

### Create First Admin User

**Option 1: Database Seed**

Create `prisma/seed.ts`:
```typescript
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  await prisma.user.create({
    data: {
      email: 'admin@booki11.com',
      password: hashedPassword,
      name: 'Admin User',
      role: 'ADMIN',
      isActive: true,
      emailVerified: new Date()
    }
  });
}

main();
```

Run: `npx prisma db seed`

**Option 2: Sign Up + Manual Activation**

1. Sign up via `/sign-up`
2. Verify email with OTP
3. Manually set role in database:
```sql
UPDATE "User" SET role = 'ADMIN', isActive = true WHERE email = 'your@email.com';
```

---

## Environment Variables

Create `.env` file:

```env
# Database
DATABASE_URL="file:./dev.db"  # SQLite for dev
# DATABASE_URL="postgresql://user:password@localhost:5432/partners"  # PostgreSQL for prod

# NextAuth
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=your-super-secret-nextauth-key-change-in-production

# Backend API
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
BACKEND_API_URL=http://localhost:8000

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
EMAIL_FROM=noreply@booki11partners.com

# Site Configuration
NEXT_PUBLIC_SITE_URL=http://localhost:3001
NEXT_PUBLIC_SITE_NAME="Booki11 Partners"

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000  # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100
```

### Production Environment

```env
# Database
DATABASE_URL="postgresql://user:password@db-host:5432/partners"

# NextAuth
NEXTAUTH_URL=https://partners.booki11.com
NEXTAUTH_SECRET=production-secret-key-very-long-and-random

# Backend API
NEXT_PUBLIC_BACKEND_URL=https://api.booki11.com
BACKEND_API_URL=https://api.booki11.com

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreply@booki11.com
SMTP_PASSWORD=app-password
EMAIL_FROM=noreply@booki11partners.com

# Site
NEXT_PUBLIC_SITE_URL=https://partners.booki11.com
```

---

## Vercel Deployment

### Deployment Steps

#### 1. Prepare Database

**Option A: Vercel Postgres**:
```bash
# In Vercel dashboard:
1. Add Vercel Postgres addon
2. Copy DATABASE_URL
3. Add to environment variables
```

**Option B: External PostgreSQL**:
```bash
# Use any PostgreSQL provider:
- Supabase
- Railway
- Neon
- AWS RDS
```

#### 2. Connect to Vercel

1. Push code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Import repository
4. Select `booki11-partners` directory
5. Configure:
   - Framework: **Next.js**
   - Root Directory: `booki11-partners`
   - Build Command: `npm run build`

#### 3. Environment Variables

Add in Vercel dashboard:

```
DATABASE_URL=postgresql://...
NEXTAUTH_URL=https://partners.booki11.com
NEXTAUTH_SECRET=your-secret
NEXT_PUBLIC_BACKEND_URL=https://api.booki11.com
BACKEND_API_URL=https://api.booki11.com
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=app-password
EMAIL_FROM=noreply@booki11partners.com
```

#### 4. Deploy

Click "Deploy" and wait for build to complete.

#### 5. Run Migrations

After deployment:
```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Link project
vercel link

# Run migrations
vercel env pull .env.production
npx prisma migrate deploy
```

### Post-Deployment

#### Custom Domain

1. Go to Project Settings → Domains
2. Add domain: `partners.booki11.com`
3. Configure DNS
4. Wait for SSL

#### Database Backups

Configure automated backups:
- Vercel Postgres: Automatic
- External: Setup cron job or provider feature

---

## Integration with Backend

### Backend API Proxy

Partners portal proxies certain requests to booki11-backend:

**Purpose**: Access backend features without exposing backend directly

**Implementation**:
```typescript
// app/api/backend-proxy/users/search/route.ts
export async function GET(req: Request) {
  // Verify admin/support role
  const session = await auth();
  if (!isAuthorized(session)) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  // Proxy to backend
  const response = await fetch(
    `${process.env.BACKEND_API_URL}/api/v1/admin/users/search?q=${query}`,
    {
      headers: {
        'Authorization': `Bearer ${adminToken}`
      }
    }
  );
  
  return response;
}
```

**Proxied Features**:
- User management (search, activate, balance adjust)
- Manual settlement
- Re-settlement
- Statistics

### Backend Communication

```
Partners Portal → Backend API
     ↓
1. Admin action in portal
2. API route validates session
3. Makes authenticated request to backend
4. Backend processes and responds
5. Portal displays result
```

**Authentication**: 
- Partners portal maintains its own auth (NextAuth)
- Backend requests use admin API keys or special tokens

---

## Security & Best Practices

### Security Features

1. **Role-Based Access Control**: Strict role checks
2. **NextAuth.js**: Secure session management
3. **OTP Verification**: Email verification required
4. **Password Hashing**: bcryptjs with salt rounds
5. **Rate Limiting**: Prevent brute force
6. **Input Validation**: Zod schemas for all inputs
7. **CSRF Protection**: NextAuth CSRF tokens
8. **Secure Cookies**: HTTP-only, secure flags
9. **SQL Injection Protection**: Prisma parameterized queries

### Best Practices

**Authentication**:
- Enforce strong passwords
- Require email verification
- Implement session timeout
- Use HTTP-only cookies

**Authorization**:
- Check roles on every protected route
- Validate permissions in API routes
- Use middleware for route protection

**Data Handling**:
- Sanitize all inputs
- Validate with Zod schemas
- Use Prisma for type-safe queries
- Implement audit trails

**Production**:
- Use PostgreSQL (not SQLite)
- Enable HTTPS
- Configure CORS properly
- Monitor error logs
- Setup alerting

---

## Troubleshooting

### Common Issues

**1. NextAuth Session Not Working**

```bash
# Check NEXTAUTH_SECRET is set
echo $NEXTAUTH_SECRET

# Verify NEXTAUTH_URL matches your domain
# Clear cookies and try again
```

**2. Database Connection Failed**

```bash
# Check DATABASE_URL
# Run migrations
npx prisma migrate deploy

# Generate client
npx prisma generate
```

**3. Backend Proxy Errors**

```bash
# Verify BACKEND_API_URL
# Check backend is running
curl http://localhost:8000/healthz

# Check CORS in backend
```

**4. Email Not Sending**

```bash
# Test SMTP credentials
# Check spam folder
# Verify SMTP_HOST and SMTP_PORT
# Check firewall rules
```

---

## Production Checklist

- [ ] PostgreSQL database configured
- [ ] All environment variables set
- [ ] NEXTAUTH_SECRET generated (long random string)
- [ ] Database migrations run
- [ ] First admin user created
- [ ] Backend API URL configured
- [ ] SMTP email configured
- [ ] Custom domain setup
- [ ] SSL certificate active
- [ ] Rate limiting enabled
- [ ] Error monitoring setup (optional: Sentry)
- [ ] Database backups configured
- [ ] Audit logging enabled
- [ ] Role permissions tested

---

## Support & Documentation

### Related Documentation

- Backend API: `booki11-backend/README.md`
- Frontend: `booki11-frontend/README.md`
- NextAuth.js: [next-auth.js.org](https://next-auth.js.org)
- Prisma: [prisma.io/docs](https://prisma.io/docs)

---

## License

Proprietary - All rights reserved

---

**Last Updated**: November 24, 2025  
**Version**: 1.0.0  
**Status**: Production Ready ✅  
**Deployment**: Vercel Optimized 🚀
