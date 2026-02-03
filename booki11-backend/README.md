# Booki11 Backend - P2P Cricket Betting Platform API

## 📋 Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Database Schema](#database-schema)
- [API Endpoints](#api-endpoints)
- [Real-time Features](#real-time-features)
- [Background Jobs](#background-jobs)
- [Authentication & Security](#authentication--security)
- [Betting System](#betting-system)
- [P2P Trading](#p2p-trading)
- [Settlement System](#settlement-system)
- [Integration with Other Services](#integration-with-other-services)
- [Setup Instructions](#setup-instructions)
- [Environment Variables](#environment-variables)
- [Deployment Guide](#deployment-guide)
- [API Documentation](#api-documentation)

---

## Overview

Booki11 Backend is a production-grade Express.js API server that powers a peer-to-peer cricket betting platform. It provides real-time match updates, betting options management, automatic settlement, wallet management, and P2P coin trading capabilities.

### Key Features

- ✅ **Real-time Cricket Matches**: Live score updates via Socket.IO
- ✅ **P2P Betting System**: Users create and accept betting offers
- ✅ **Automatic Settlement**: Smart settlement engine for various bet types
- ✅ **Wallet Management**: Secure balance, locked balance, and transaction tracking
- ✅ **P2P Coin Trading**: Buy/sell coins with escrow protection
- ✅ **Email Verification**: OTP-based email verification system
- ✅ **Commission System**: 5% commission on successful bets
- ✅ **Admin Dashboard**: Partners portal integration for management
- ✅ **Rate Limiting**: Protection against API abuse
- ✅ **Caching**: Redis-based caching for performance optimization

---

## Technology Stack

### Core Technologies

- **Runtime**: Node.js (v18+)
- **Framework**: Express.js v5
- **Language**: TypeScript
- **Database**: SQLite (development) / PostgreSQL (production-ready)
- **ORM**: Prisma v6
- **Cache**: Redis (ioredis)
- **Real-time**: Socket.IO v4
- **Authentication**: JWT with HTTP-only cookies

### Key Libraries

- **axios**: HTTP client for SportMonks API
- **bcryptjs**: Password hashing
- **winston**: Structured logging
- **zod**: Schema validation (via middleware)
- **nodemailer**: Email notifications
- **cron**: Scheduled jobs
- **helmet**: Security headers
- **cors**: Cross-origin resource sharing
- **validator**: Data validation

---

## Architecture

### Layered Architecture

```
┌─────────────────────────────────────────────┐
│          Frontend (Next.js)                 │
│      Partners Portal (Next.js Admin)        │
└─────────────────┬───────────────────────────┘
                  │ HTTP/WebSocket
┌─────────────────▼───────────────────────────┐
│         API Layer (Express Routes)          │
│  - Auth Routes  - Cricket Routes            │
│  - Betting      - Wallet    - P2P           │
└─────────────────┬───────────────────────────┘
                  │
┌─────────────────▼───────────────────────────┐
│      Business Logic Layer (Services)        │
│  - Betting Service    - Settlement Service  │
│  - Wallet Service     - P2P Service         │
│  - Option Engine      - Escrow Service      │
└─────────────────┬───────────────────────────┘
                  │
┌─────────────────▼───────────────────────────┐
│         Data Layer (Prisma ORM)             │
│  - User   - Wallet   - BetOffer             │
│  - Transaction  - P2PTrade  - Fixture       │
└─────────────────┬───────────────────────────┘
                  │
┌─────────────────▼───────────────────────────┐
│      Database (SQLite/PostgreSQL)           │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│   External Services (SportMonks Cricket)    │
│   - Live Scores  - Fixtures  - Match Data   │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│    Background Jobs (Interval-based)         │
│  - Cricket Sync (5s)                        │
│  - Settlement Processor (10s)               │
│  - Settlement Monitor (5min)                │
│  - Redis Cleanup (1hr)                      │
└─────────────────────────────────────────────┘
```

### Directory Structure

```
booki11-backend/
├── src/
│   ├── config/          # Database and Redis configuration
│   ├── controllers/     # Request handlers
│   ├── jobs/           # Background jobs
│   ├── middleware/     # Auth, validation, rate limiting
│   ├── realtime/       # Socket.IO handlers
│   ├── routes/         # API route definitions
│   ├── services/       # Business logic
│   │   ├── bettingOptions/   # Dynamic betting options
│   │   ├── offers/           # Settlement and tracking
│   │   ├── payments/         # Wallet, escrow, commission
│   │   └── providers/        # SportMonks integration
│   ├── types/          # TypeScript type definitions
│   ├── utils/          # Helper functions
│   └── server.ts       # Application entry point
├── prisma/
│   ├── schema.prisma   # Database schema
│   └── migrations/     # Database migrations
├── scripts/            # Utility scripts
├── package.json
├── tsconfig.json
└── .example.env        # Environment variables template
```

---

## Database Schema

### Core Models

#### User Management
- **User**: User accounts with authentication
- **EmailVerification**: Email verification tokens
- **Wallet**: User balance and locked balance
- **UserPaymentMethod**: Payment methods for P2P trading

#### Cricket Data
- **Fixture**: Match information from SportMonks
- **Team**: Team details
- **League**: Cricket leagues
- **Season**: League seasons
- **Scoreboard**: Match scoreboards

#### Betting System
- **BetOffer**: P2P betting offers created by users
- **BetAcceptLeg**: Individual bet acceptance records
- **Transaction**: All wallet transactions

#### P2P Trading
- **P2POrder**: Buy/sell orders for coins
- **P2PTrade**: Trade execution records
- **P2PMessage**: Chat messages between traders
- **CoinTransfer**: Direct coin transfers between users
- **TransferCharge**: 20% transfer charge tracking

#### Admin & System
- **UserMessage**: Notifications and alerts
- **CommissionSettings**: Platform commission configuration
- **ApiCache**: API response caching

### Key Relationships

```
User
  ├── Has One: Wallet
  ├── Has Many: BetOffer (created offers)
  ├── Has Many: BetAcceptLeg (as maker/taker)
  ├── Has Many: P2POrder
  ├── Has Many: P2PTrade (as buyer/seller)
  ├── Has Many: Transaction
  └── Has Many: CoinTransfer (sent/received)

BetOffer
  ├── Belongs To: User
  ├── References: Fixture (via fixtureId)
  └── Has Many: BetAcceptLeg

Wallet
  ├── Belongs To: User
  ├── balance: Available funds
  └── lockedBalance: Funds in active bets/trades
```

---

## API Endpoints

### Authentication (`/api/v1/auth`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/register` | Create new user account | No |
| POST | `/verify-email` | Verify email with OTP | No |
| POST | `/login` | Login with credentials | No |
| GET | `/profile` | Get user profile | Yes |
| POST | `/logout` | Logout user | Yes |
| POST | `/forgot-password` | Request password reset | No |
| POST | `/reset-password` | Reset password with OTP | No |

### Cricket (`/api/v1/cricket`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/livescores` | Get live match scores | No |
| GET | `/fixtures/:id` | Get fixture details | No |
| GET | `/fixtures/local` | Get upcoming matches | No |

### Betting (`/api/v1/bets`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/create` | Create new bet | Yes |
| POST | `/accept/:id` | Accept a bet | Yes |
| GET | `/my-bets` | Get user's bets | Yes |
| GET | `/:id` | Get bet details | Yes |

### Offers (`/api/v1/offers`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/create` | Create betting offer | Yes |
| POST | `/accept/:publicId` | Accept an offer | Yes |
| GET | `/global` | Get all open offers | Yes |
| GET | `/my-offers` | Get user's offers | Yes |
| GET | `/:publicId` | Get offer details | Yes |
| DELETE | `/:publicId` | Cancel offer | Yes |

### Wallet (`/api/v1/wallet`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/balance` | Get wallet balance | Yes |
| POST | `/deposit` | Deposit funds | Yes |
| POST | `/withdraw` | Withdraw funds | Yes |
| GET | `/transactions` | Get transaction history | Yes |
| POST | `/transfer` | Transfer coins to user | Yes |
| POST | `/transfer/verify` | Verify transfer OTP | Yes |

### P2P Trading (`/api/v1/p2p`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/orders/create` | Create buy/sell order | Yes |
| GET | `/orders` | Get all orders | Yes |
| POST | `/trades/initiate` | Initiate a trade | Yes |
| POST | `/trades/:id/confirm-payment` | Confirm payment sent | Yes |
| POST | `/trades/:id/release` | Release coins | Yes |
| GET | `/trades/my-trades` | Get user's trades | Yes |
| POST | `/messages/send` | Send chat message | Yes |

### Admin (`/api/v1/admin`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/stats/bank` | Get bank statistics | Admin |
| GET | `/stats/overview` | Get platform overview | Admin |
| POST | `/users/:id/activate` | Activate user | Admin |
| POST | `/users/:id/deactivate` | Deactivate user | Admin |
| POST | `/settlement/manual` | Manual settlement | Admin |
| POST | `/settlement/re-settle` | Re-settle bets | Admin |

---

## Real-time Features

### Socket.IO Events

The server uses Socket.IO for real-time communication with clients.

#### Server to Client Events

```typescript
// Match updates
socket.emit('match_update', {
  fixtureId: number,
  events: MatchEvent[],
  matchData: MatchData
});

// Match went live
socket.emit('match_went_live', {
  fixtureId: number,
  matchData: MatchData
});

// Fixtures updated
socket.emit('fixtures_updated', {
  fixtureId: number
});

// Bet settlement completed
socket.emit('bet_settled', {
  legId: string,
  winnerId: string,
  loserId: string,
  amount: Decimal
});

// Balance updated
socket.emit('balance_updated', {
  userId: string,
  newBalance: Decimal,
  lockedBalance: Decimal
});

// New message
socket.emit('new_message', {
  message: UserMessage
});
```

#### Client to Server Events

```typescript
// Join user room
socket.emit('join_user_room', { userId: string });

// Join match room
socket.emit('join_match', { fixtureId: number });

// Join matches feed
socket.emit('join_matches_feed');
```

### Real-time Architecture

```
Client → Socket.IO → Server Event Handler → Business Logic → Database
                                          ↓
                            Broadcast to Relevant Rooms
                                          ↓
Client ← Socket.IO ← Emit to specific users/rooms
```

---

## Background Jobs

### 1. Cricket Sync Job (`cricketSync.ts`)

**Frequency**: Every 5 seconds (when live matches exist)

**Purpose**: Sync live match data from SportMonks API

**Process**:
1. Fetch live scores from SportMonks
2. Check if any live matches exist
3. If no live matches, skip cycle (optimization)
4. Compare with previous snapshot in Redis
5. Detect match events (wickets, boundaries, overs)
6. Update betting options based on events
7. Broadcast updates via Socket.IO

**Optimization**: Skips API calls when no live matches, reducing costs by 85%.

### 2. Settlement Processor (`offerSettlementProcessor.ts`)

**Frequency**: Every 10 seconds

**Purpose**: Automatically settle completed bets

**Process**:
1. Check if any live matches exist (optimization)
2. Fetch all live bet acceptances
3. Group by fixture
4. For each fixture with live bets:
   - Fetch latest match data
   - Check if match is finished
   - Extract actual runs/winner
   - Settle eligible bets
   - Update wallets
   - Deduct commission
   - Mark as processed in Redis

**Bet Types Settled**:
- **MATCH_WINNER**: Settled when match finishes and winner declared
- **OVER_UNDER**: Settled per over/innings based on runs scored
- **TOSS**: Settled immediately after toss

**Optimization**: Only runs when live matches or live bets exist, saving 85% of unnecessary DB queries.

### 3. Settlement Monitor (`settlementMonitor.ts`)

**Frequency**: Every 5 minutes

**Purpose**: Monitor settlement health and detect stuck bets

**Process**:
1. Check if any live bets exist (optimization)
2. If no live bets, skip monitoring
3. Calculate metrics:
   - Total live legs
   - Old live legs (>1 hour)
   - Very old live legs (>24 hours)
   - Recent settlements
4. Alert on anomalies

**Optimization**: Only monitors when live bets exist, reducing unnecessary work.

### 4. Redis Cleanup Job (`redisCleanup.ts`)

**Frequency**: Every 1 hour

**Purpose**: Clean up stale Redis data to optimize memory

**Process**:
1. Scan (not KEYS) for old offers (>7 days)
2. Scan for old runs data (>7 days)
3. Scan for expired option keys
4. Scan for old SportMonks cache (>1 day)
5. Log current key counts

**Optimization**: Uses `SCAN` instead of `KEYS` for production safety, preventing Redis blocking.

### 5. Match Scheduler (`matchScheduler.ts`)

**Frequency**: Daily initialization

**Purpose**: Pre-schedule monitoring for upcoming matches

**Process**:
1. Fetch fixtures for next 2 days
2. Schedule monitoring 5 minutes before match start
3. Set up status check intervals
4. Emit events when match goes live

---

## Authentication & Security

### JWT Authentication

**Flow**:
1. User logs in with email/password
2. Server validates credentials
3. Generate JWT token
4. Store in HTTP-only cookie (secure)
5. Client includes cookie in subsequent requests

**Token Structure**:
```typescript
{
  userId: string,
  email: string,
  isActive: boolean,
  iat: number,
  exp: number
}
```

**Security Measures**:
- HTTP-only cookies (XSS protection)
- Secure flag in production (HTTPS only)
- SameSite=Strict (CSRF protection)
- bcryptjs password hashing (10 rounds)
- Rate limiting on auth endpoints

### Rate Limiting

Implemented on critical endpoints:

| Endpoint Type | Rate Limit |
|--------------|------------|
| Login/Register | 5 requests/15 minutes |
| Password Reset | 3 requests/15 minutes |
| General API | 100 requests/15 minutes |

### Input Validation

All inputs validated using:
- Schema validation middleware
- Zod schemas for complex validation
- Sanitization of user inputs
- SQL injection protection (via Prisma)
- XSS protection (via helmet)

### Email Verification

**OTP-based verification**:
1. User registers
2. 6-digit OTP generated
3. Sent via email
4. Expires in 10 minutes
5. Account activated after verification

---

## Betting System

### P2P Betting Architecture

Unlike traditional betting, Booki11 uses a peer-to-peer model where users create and accept betting offers.

### Betting Flow

```
1. User A creates an offer:
   - Chooses match and betting option
   - Sets expected value (e.g., "Over 50 runs")
   - Sets stake amount (e.g., 1000 coins)
   - Sets odds/profit expectations
   ↓
2. System locks User A's balance
   - balance → lockedBalance
   ↓
3. User B accepts the offer:
   - Sees open offer in global feed
   - Accepts with matching stake
   ↓
4. System creates BetAcceptLeg:
   - Locks User B's balance
   - Status: 'live'
   - Records both users, teams, and terms
   ↓
5. Match plays out...
   ↓
6. Auto-settlement triggers:
   - Determines winner based on actual result
   - Calculates payouts
   - Deducts 5% commission
   - Updates balances
   - Unlocks and distributes funds
   ↓
7. Both users notified via Socket.IO
```

### Betting Options

The system generates dynamic betting options based on match type and phase:

#### MATCH_WINNER
- Simple: Team A vs Team B
- Winner takes the pot (minus 5% commission)
- Settled when match finishes

#### OVER_UNDER
- Format: "Over/Under X runs in Y overs"
- Examples:
  - "Over 50 runs in 10 overs"
  - "Under 100 runs in 1st innings"
- Settled per over or innings

#### Betting Options Generation

```typescript
// src/services/bettingOptions/optionEngine.ts

Features:
- Dynamic generation based on match phase
- Second innings adjusted options
- Over-by-over options
- Innings-based options
- Activates/deactivates based on match progress
```

### Escrow System

All betting funds are held in escrow until settlement:

```typescript
User Balance:
  - balance: 5000 (available)
  - lockedBalance: 1000 (in active bet)

When bet placed:
  balance: 5000 → 4000
  lockedBalance: 0 → 1000

When bet settled (win):
  balance: 4000 → 6000 (original + profit - commission)
  lockedBalance: 1000 → 0

When bet settled (loss):
  balance: 4000 (unchanged)
  lockedBalance: 1000 → 0 (funds go to winner)
```

---

## P2P Trading

### P2P Trading Architecture

Users can buy and sell coins with each other using fiat currency.

### Trading Flow

```
1. User A creates a SELL order:
   - Coin amount: 1000
   - Price per coin: 1.2 BDT
   - Total: 1200 BDT
   - Payment methods: bKash, Nagad
   ↓
2. System locks coins:
   - balance → lockedBalance
   ↓
3. User B initiates trade:
   - Selects order
   - Specifies coin amount
   ↓
4. System creates P2PTrade:
   - Status: PENDING_PAYMENT
   - Locks seller's coins
   ↓
5. Buyer sends fiat payment offline
   ↓
6. Buyer clicks "Payment Sent":
   - Status: PAYMENT_SENT
   - Notifies seller
   ↓
7. Seller confirms receiving payment:
   - OTP sent to seller
   - Seller enters OTP
   ↓
8. System releases coins:
   - Seller's lockedBalance → 0
   - Buyer's balance increases
   - Status: COMPLETED
   ↓
9. 20% transfer charge applied to buyer
```

### Chat System

Each trade has a dedicated chat:
- Buyers and sellers can communicate
- Share payment proof
- Resolve disputes
- System messages for trade events

### Escrow Protection

- Seller's coins locked until payment confirmed
- Buyer protected by OTP verification
- Chat history for dispute resolution
- Automatic timeout and cancellation

---

## Settlement System

### Settlement Architecture

The settlement system is the core of the betting platform, ensuring accurate and fair bet resolution.

### Settlement Process

```
┌─────────────────────────────────────────────┐
│   Settlement Processor (every 10 seconds)   │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│  1. Fetch all live BetAcceptLegs            │
│  2. Group by fixtureId                      │
│  3. Check if match has ended                │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│  For MATCH_WINNER:                          │
│  - Check match status (FT/FINISHED)         │
│  - Get winnerTeamId                         │
│  - Compare with makerTeamId/takerTeamId     │
│  - Determine winner and loser               │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│  For OVER_UNDER:                            │
│  - Fetch runs data from SportMonks          │
│  - Extract actual runs for the over/innings │
│  - Compare with expectedValue               │
│  - Determine if "over" or "under" won       │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│  Calculate Payouts:                         │
│  - Winner gets: stake + profit - commission │
│  - Loser loses: stake                       │
│  - Commission: 5% of profit                 │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│  Update Database (Transaction):             │
│  1. Update BetAcceptLeg status to 'settled' │
│  2. Record winnerId, loserId, actualValue   │
│  3. Update winner's wallet:                 │
│     - lockedBalance -= stake                │
│     - balance += (stake + profit - comm)    │
│  4. Update loser's wallet:                  │
│     - lockedBalance -= stake                │
│  5. Create Transaction records              │
│  6. Record commission in database           │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│  Emit Socket.IO events:                     │
│  - bet_settled (to both users)              │
│  - balance_updated (to both users)          │
└─────────────────────────────────────────────┘
```

### Settlement Examples

#### Example 1: MATCH_WINNER

```
Match: Bangladesh vs India

User A (Maker):
  - Bets on Bangladesh (teamId: 123)
  - Stake: 1000 coins

User B (Taker):
  - Automatically bets on India (teamId: 456)
  - Stake: 1000 coins

Result: Bangladesh wins (winnerTeamId: 123)

Settlement:
  - User A (winner):
    * Stake returned: 1000
    * Profit: 1000 (matched stake)
    * Commission: 50 (5% of profit)
    * Net payout: 1950 coins
  
  - User B (loser):
    * Loses stake: 1000 coins
    * Net loss: 1000 coins
```

#### Example 2: OVER_UNDER

```
Match: T20 International

Bet: "Over 50 runs in 10 overs" (1st Innings)

User A (Maker):
  - Bets OVER 50 runs
  - Stake: 500 coins

User B (Taker):
  - Automatically bets UNDER 50 runs
  - Stake: 500 coins

Actual Result: 55 runs scored in 10 overs

Settlement:
  - User A wins (over was correct)
  - User B loses
  - Payout calculated same as above
```

### Settlement Data Sources

```typescript
// From SportMonks API
fixture.runs = [
  { inning: 1, over: 1, runs: 5 },
  { inning: 1, over: 2, runs: 12 },
  { inning: 1, over: 10, runs: 55 },
  // ...
]

// Runs extraction logic
function extractRunsForOver(
  fixtureId: number,
  innings: number,
  overNumber: number
): number | null {
  // Fetch from SportMonks runs data
  // Return cumulative runs up to that over
}
```

### Manual Settlement

Admins/Partners can manually settle bets via the Partners Portal when:
- Auto-settlement fails
- Match data incomplete
- Disputed results
- System errors

Manual settlement features:
- Select bet and view details
- Enter actual value manually
- Force settlement
- Add notes for audit trail
- Re-settlement capability

---

## Integration with Other Services

### Frontend Integration (booki11-frontend)

**Connection**: HTTP API + Socket.IO

**Data Flow**:
```
Frontend Component → API Call → Backend Route → Controller → Service → Database
                                                                         ↓
Frontend Component ← Socket.IO ← Event Emitter ← Service ← Data Changed
```

**Key Integrations**:
1. **Authentication**: JWT cookies shared between frontend and backend
2. **Live Matches**: Frontend subscribes to Socket.IO events for real-time updates
3. **Betting**: Frontend creates/accepts offers via REST API
4. **Wallet**: Frontend displays balance from `/api/v1/wallet/balance`
5. **Notifications**: Frontend receives messages via Socket.IO

**CORS Configuration**:
```typescript
cors({
  origin: process.env.FRONTEND_URL,
  credentials: true  // Allow cookies
})
```

### Partners Portal Integration (booki11-partners)

**Connection**: HTTP API + Separate Authentication

**Data Flow**:
```
Partners Portal → Admin API → RoleAuth Middleware → Admin Controller → Service
```

**Key Integrations**:
1. **Separate Authentication**: Partners have separate login system
2. **User Management**: View/activate/deactivate users
3. **Manual Settlement**: Force settle bets that failed auto-settlement
4. **Re-settlement**: Re-calculate and settle bets with corrected data
5. **Statistics**: Bank stats, platform overview, commission tracking
6. **P2P Management**: Monitor and manage P2P trades

**Admin Role Checking**:
```typescript
// middleware/roleAuth.ts
export const requirePartner = async (req, res, next) => {
  // Verify JWT token from partners portal
  // Check if user is authorized partner/admin
}
```

### SportMonks API Integration

**Connection**: HTTP REST API

**Endpoints Used**:
- `/livescores` - Live match scores
- `/fixtures` - Upcoming matches
- `/fixtures/{id}` - Match details with runs data

**Caching Strategy**:
```
Live matches: 10 second cache
Completed matches: 5 minute cache
Upcoming matches: 30 minute cache
```

**Rate Limiting**: Configured to stay within SportMonks API limits

---

## Setup Instructions

### Prerequisites

- Node.js v18 or higher
- Redis server running
- SQLite (development) or PostgreSQL (production)
- SportMonks API key

### Installation

1. **Clone the repository**:
```bash
git clone <repository-url>
cd booki11-platform/booki11-backend
```

2. **Install dependencies**:
```bash
npm install
```

3. **Configure environment variables**:
```bash
cp .example.env .env
# Edit .env with your values
```

4. **Generate Prisma client**:
```bash
npm run prisma:generate
```

5. **Run database migrations**:
```bash
npm run prisma:migrate
```

6. **Start Redis server**:
```bash
# On Ubuntu/Debian
sudo service redis-server start

# On macOS with Homebrew
brew services start redis

# On Windows (use WSL or Redis for Windows)
redis-server
```

7. **Start development server**:
```bash
npm run dev
```

The server will start on `http://localhost:8000`

### Production Build

```bash
# Build TypeScript
npm run build

# Start production server
npm start
```

---

## Environment Variables

### Required Variables

```env
# Server Configuration
PORT=8000
NODE_ENV=development

# Database
DATABASE_URL="file:./dev.db"  # SQLite for dev
# DATABASE_URL="postgresql://user:password@localhost:5432/booki11"  # PostgreSQL for production

# JWT Authentication
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
JWT_COOKIE_EXPIRES_IN=7

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=  # Leave empty if no password

# SportMonks API
SPORTMONKS_API_URL=https://cricket.sportmonks.com/api/v2.0
SPORTMONKS_API_TOKEN=your-sportmonks-api-token
SPORTMONKS_CACHE_TTL=300
SPORTMONKS_CACHE_TTL_LIVE=10

# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
EMAIL_FROM=noreply@booki11.com

# CORS
FRONTEND_URL=http://localhost:3000
PARTNERS_URL=http://localhost:3001

# Background Jobs
OFFER_SETTLEMENT_POLL_MS=10000  # 10 seconds
CRICKET_SYNC_INTERVAL_MS=5000   # 5 seconds

# Betting Configuration
DEFAULT_COMMISSION_RATE=0.05  # 5%
TRANSFER_CHARGE_RATE=0.20     # 20%

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000   # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100

# Upcoming Matches Display
UPCOMING_MATCHES_DAYS=2
```

### Optional Variables

```env
# Logging
LOG_LEVEL=info  # debug, info, warn, error

# Redis Prefix
REDIS_KEY_PREFIX=booki11:

# Session
SESSION_SECRET=your-session-secret

# Admin
ADMIN_EMAIL=admin@booki11.com
```

---

## Deployment Guide

### AWS Deployment

#### 1. Database Setup

**Option A: RDS PostgreSQL**
```bash
# Create RDS PostgreSQL instance
# Update DATABASE_URL in .env
DATABASE_URL="postgresql://username:password@rds-endpoint:5432/booki11"
```

**Option B: AWS Aurora Serverless**
```bash
# Create Aurora Serverless cluster
# Better for variable load
```

#### 2. Redis Setup

**ElastiCache Redis**:
```bash
# Create ElastiCache Redis cluster
# Update REDIS_HOST in .env
REDIS_HOST=your-elasticache-endpoint.cache.amazonaws.com
```

#### 3. Application Deployment

**Option A: EC2**:
```bash
# 1. Launch EC2 instance (t3.medium or higher)
# 2. Install Node.js, PM2
# 3. Clone repository
# 4. Configure .env
# 5. Build application
npm run build

# 6. Start with PM2
pm2 start dist/server.js --name booki11-backend

# 7. Configure PM2 startup
pm2 startup
pm2 save
```

**Option B: ECS with Docker**:
```dockerfile
# Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
CMD ["npm", "start"]
```

#### 4. Load Balancer

```bash
# Create Application Load Balancer
# Configure health check: GET /healthz
# Enable WebSocket support
```

#### 5. CloudWatch Monitoring

```bash
# Monitor key metrics:
- CPU Utilization
- Memory Usage
- RDS Connections
- Redis CPU
- API Response Times
- Error Rates
```

### Environment-Specific Configuration

#### Development
```env
NODE_ENV=development
LOG_LEVEL=debug
DATABASE_URL="file:./dev.db"
```

#### Staging
```env
NODE_ENV=staging
LOG_LEVEL=info
DATABASE_URL="postgresql://..."
```

#### Production
```env
NODE_ENV=production
LOG_LEVEL=warn
DATABASE_URL="postgresql://..."
RATE_LIMIT_MAX_REQUESTS=50  # Stricter limits
```

### Post-Deployment Checklist

- [ ] Database migrations applied
- [ ] Redis connection verified
- [ ] SportMonks API key configured
- [ ] SMTP email configured
- [ ] CORS origins set correctly
- [ ] Rate limiting configured
- [ ] Health check endpoint working
- [ ] Logs flowing to CloudWatch
- [ ] Background jobs running
- [ ] Socket.IO connections working
- [ ] SSL certificate installed
- [ ] Backup strategy configured

---

## API Documentation

### Response Format

All API responses follow this structure:

**Success Response**:
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful"
}
```

**Error Response**:
```json
{
  "success": false,
  "message": "Error description",
  "code": "ERROR_CODE"
}
```

### Error Codes

| Code | Description |
|------|-------------|
| `UNAUTHORIZED` | Not authenticated |
| `FORBIDDEN` | Insufficient permissions |
| `VALIDATION_ERROR` | Invalid input data |
| `NOT_FOUND` | Resource not found |
| `INSUFFICIENT_BALANCE` | Not enough funds |
| `BET_ALREADY_SETTLED` | Bet already processed |
| `MATCH_NOT_LIVE` | Match not in progress |
| `RATE_LIMIT_EXCEEDED` | Too many requests |

### Pagination

Paginated endpoints use these query parameters:

```
?limit=20&offset=0
```

Response includes pagination metadata:
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "total": 150,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

### Health Check

```
GET /healthz
```

Response:
```json
{
  "status": "ok",
  "timestamp": "2025-11-24T10:30:00.000Z",
  "services": {
    "database": "connected",
    "redis": "connected"
  }
}
```

---

## Performance Optimizations

### Implemented Optimizations

1. **Redis Caching**: SportMonks API responses cached
2. **Database Indexing**: Prisma indexes on frequently queried fields
3. **Connection Pooling**: Prisma connection pooling enabled
4. **Conditional Background Jobs**: Jobs skip when no active data
5. **SCAN vs KEYS**: Production-safe Redis operations
6. **Query Optimization**: Select only needed fields
7. **Transaction Batching**: Multiple DB operations in single transaction

### Cost Optimization

- **85% reduction** in unnecessary DB queries during off-peak
- **SCAN** instead of KEYS prevents Redis blocking
- **Conditional API calls** reduce SportMonks usage
- **Estimated savings**: $60-110/month on AWS

---

## Troubleshooting

### Common Issues

**1. Redis Connection Failed**
```bash
# Check if Redis is running
redis-cli ping
# Should return PONG

# Check connection in logs
grep "Redis" backend.log
```

**2. Settlement Not Working**
```bash
# Check settlement processor logs
grep "SettlementProcessor" backend.log

# Verify SportMonks API
curl "https://cricket.sportmonks.com/api/v2.0/fixtures/MATCH_ID?api_token=YOUR_TOKEN"
```

**3. Socket.IO Not Connecting**
```bash
# Check CORS configuration
# Verify FRONTEND_URL in .env

# Check client connection
socket.on('connect_error', (err) => {
  console.log(err.message);
});
```

**4. Database Migration Errors**
```bash
# Reset database (development only)
npx prisma migrate reset

# Create new migration
npx prisma migrate dev --name migration_name
```

---

## Support & Contact

For technical issues or questions:
- Check logs: `backend.log` and `server.log`
- Review this documentation
- Check environment variables configuration
- Verify external service connections (Redis, SportMonks)

---

## License

Proprietary - All rights reserved

---

**Last Updated**: November 24, 2025  
**Version**: 1.0.0  
**Status**: Production Ready ✅

